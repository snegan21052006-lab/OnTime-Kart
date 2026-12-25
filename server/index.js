require("dotenv").config();
const express = require("express");
const cors = require("cors");
const mysql = require("mysql2/promise");

const app = express();
app.use(cors());
app.use(express.json());

const db = mysql.createPool({
    host: "localhost",
    port: 3307,
    user: "root",
    password: process.env.DB_PASSWORD,
    database: "ontime_kart",
});

const TIMES = [
    [9, "9 AM - 12 PM"],
    [12, "12 - 3 PM"],
    [15, "3 - 6 PM"],
    [18, "6 - 9 PM"],
];

// A slot is open only if it has not started yet (and is within 7 days)
const OPEN = `TIMESTAMP(slot_date, MAKETIME(start_hour, 0, 0)) > NOW()
  AND slot_date < CURDATE() + INTERVAL 7 DAY`;

// Catch errors so one bad request does not stop the server
const handle = (fn) => (req, res) =>
    fn(req, res).catch((err) => {
        console.error(err);
        res.status(500).json({ error: "Server error. Check the server terminal." });
    });

app.get("/api/products", handle(async (req, res) => {
    const [rows] = await db.query("SELECT * FROM products");
    res.json(rows);
}));

app.get("/api/slots", handle(async (req, res) => {
    // Create slots for the next 7 days if they do not exist
    for (let day = 0; day < 7; day++) {
        for (const [hour, label] of TIMES) {
            await db.query(
                "INSERT IGNORE INTO slots (slot_date, start_hour, label) VALUES (CURDATE() + INTERVAL ? DAY, ?, ?)",
                [day, hour, label]
            );
        }
    }
    const [rows] = await db.query(
        `SELECT id, DATE_FORMAT(slot_date, '%d-%m-%Y') AS date, label, capacity - booked AS places
     FROM slots WHERE ${OPEN} ORDER BY slot_date, start_hour`
    );
    res.json(rows);
}));

// Takes one place in a slot. Fails if the slot is full or has started.
async function takePlace(conn, slotId) {
    const [result] = await conn.query(
        `UPDATE slots SET booked = booked + 1 WHERE id = ? AND booked < capacity AND ${OPEN}`,
        [slotId]
    );
    return result.affectedRows === 1;
}

app.post("/api/orders", handle(async (req, res) => {
    const { name, address, slotId, items } = req.body;
    const valid =
        name && address && slotId && Array.isArray(items) && items.length > 0 &&
        items.every((i) => Number.isInteger(i.quantity) && i.quantity > 0);
    if (!valid) return res.status(400).json({ error: "Fill all details and add a product" });

    const conn = await db.getConnection();
    try {
        await conn.beginTransaction();
        if (!(await takePlace(conn, slotId))) {
            await conn.rollback();
            return res.status(409).json({ error: "That slot is not available. Pick another." });
        }
        const otp = String(Math.floor(1000 + Math.random() * 9000));
        const [order] = await conn.query(
            "INSERT INTO orders (customer_name, address, slot_id, otp) VALUES (?, ?, ?, ?)",
            [name, address, slotId, otp]
        );
        for (const item of items) {
            await conn.query("INSERT INTO order_items VALUES (?, ?, ?)", [order.insertId, item.id, item.quantity]);
        }
        await conn.commit();
        res.json({ orderId: order.insertId, otp });
    } catch (err) {
        await conn.rollback();
        throw err;
    } finally {
        conn.release();
    }
}));

// Order list for tracking and delivery (the OTP is never sent here)
const ORDER_SQL = `SELECT o.id, o.customer_name AS name, o.status,
  DATE_FORMAT(s.slot_date, '%d-%m-%Y') AS date, s.label
  FROM orders o JOIN slots s ON s.id = o.slot_id`;

app.get("/api/orders", handle(async (req, res) => {
    const [rows] = await db.query(`${ORDER_SQL} ORDER BY s.slot_date, s.start_hour`);
    res.json(rows);
}));

app.post("/api/orders/:id/reschedule", handle(async (req, res) => {
    const { slotId, otp } = req.body;
    const conn = await db.getConnection();
    const fail = async (message) => {
        await conn.rollback();
        res.status(400).json({ error: message });
    };
    try {
        await conn.beginTransaction();
        const [[order]] = await conn.query("SELECT * FROM orders WHERE id = ? FOR UPDATE", [req.params.id]);
        if (!order || order.otp !== otp) return await fail("Wrong order ID or OTP");
        if (order.status !== "PLACED") return await fail("Too late to reschedule");
        if (!(await takePlace(conn, slotId))) return await fail("That slot is not available");
        await conn.query("UPDATE slots SET booked = booked - 1 WHERE id = ?", [order.slot_id]);
        await conn.query("UPDATE orders SET slot_id = ? WHERE id = ?", [slotId, order.id]);
        await conn.commit();
        res.json({ message: "Slot changed" });
    } catch (err) {
        await conn.rollback();
        throw err;
    } finally {
        conn.release();
    }
}));

app.post("/api/orders/:id/dispatch", handle(async (req, res) => {
    const [r] = await db.query(
        "UPDATE orders SET status = 'OUT FOR DELIVERY' WHERE id = ? AND status = 'PLACED'",
        [req.params.id]
    );
    if (!r.affectedRows) return res.status(400).json({ error: "Cannot dispatch this order" });
    res.json({ message: "Out for delivery" });
}));

app.post("/api/orders/:id/deliver", handle(async (req, res) => {
    const [r] = await db.query(
        "UPDATE orders SET status = 'DELIVERED' WHERE id = ? AND otp = ? AND status = 'OUT FOR DELIVERY'",
        [req.params.id, req.body.otp ?? ""]
    );
    if (!r.affectedRows) return res.status(400).json({ error: "Wrong OTP" });
    res.json({ message: "Delivered" });
}));

app.listen(5000, () => console.log("Server running on 5000"));