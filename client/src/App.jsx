import { useState, useEffect } from "react";

const API = "http://localhost:5000/api";

// One helper for all server calls
async function api(path, body) {
  const res = await fetch(API + path, body && {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error);
  return data;
}

function ProductCard({ name, image, price, onBuy }) {
  return (
    <div className="card">
      <h2>{name}</h2>
      <img src={image} alt={name} />
      <p>Rs. {Number(price)}</p>
      <button onClick={onBuy}>Buy Now</button>
    </div>
  );
}

function SlotSelect({ slots, value, onChange }) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">Select date and time</option>
      {slots.map((s) => (
        <option key={s.id} value={s.id} disabled={s.places <= 0}>
          {s.date}, {s.label} {s.places <= 0 ? "(Full)" : `(${s.places} left)`}
        </option>
      ))}
    </select>
  );
}

function App() {
  const [products, setProducts] = useState([]);
  const [slots, setSlots] = useState([]);
  const [orders, setOrders] = useState([]);
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState({}); // { productId: quantity }
  const [form, setForm] = useState({ name: "", address: "", slotId: "" });
  const [placed, setPlaced] = useState(null);
  const [change, setChange] = useState({ id: "", otp: "", slotId: "" });
  const [error, setError] = useState("");
  const [admin, setAdmin] = useState(false);

  function load() {
    Promise.all([api("/products"), api("/slots"), api("/orders")])
      .then(([p, s, o]) => {
        setProducts(p);
        setSlots(s);
        setOrders(o);
        setError("");
      })
      .catch(() => setError("Cannot load data. Check the server terminal (node index.js)."));
  }

  useEffect(load, []);

  // Runs a server action, shows any error, then refreshes the data
  async function run(action) {
    try {
      await action();
    } catch (err) {
      alert(err.message);
    }
    load();
  }

  const items = products.filter((p) => cart[p.id]).map((p) => ({ ...p, quantity: cart[p.id] }));
  const count = items.reduce((sum, i) => sum + i.quantity, 0);
  const total = items.reduce((sum, i) => sum + i.quantity * i.price, 0);

  function placeOrder(e) {
    e.preventDefault();
    if (count === 0) return alert("Your cart is empty");
    if (!form.slotId) return alert("Please select a delivery slot first");
    run(async () => {
      setPlaced(await api("/orders", { ...form, items }));
      setCart({});
      setForm({ name: "", address: "", slotId: "" });
    });
  }

  function reschedule(e) {
    e.preventDefault();
    if (!change.slotId) return alert("Please select the new slot");
    run(async () => {
      await api(`/orders/${change.id}/reschedule`, change);
      alert("Slot changed");
      setChange({ id: "", otp: "", slotId: "" });
    });
  }

  function deliver(id) {
    const otp = prompt("Enter the customer's OTP");
    if (otp) run(() => api(`/orders/${id}/deliver`, { otp }));
  }

  return (
    <>
      <header>
        <h1>OnTime Kart</h1>
        <input placeholder="Search for products" value={search} onChange={(e) => setSearch(e.target.value)} />
        <button>Cart ({count})</button>
        <button onClick={() => { setAdmin(!admin); load(); }}>{admin ? "Shop" : "Admin"}</button>
      </header>

      {error && <p className="slot-box">{error}</p>}

      {admin ? (
        <div className="slot-box wide">
          <h2>Orders by delivery slot</h2>
          {orders.map((o) => (
            <p key={o.id}>
              #{o.id} {o.name} | {o.date}, {o.label} | <b>{o.status}</b>{" "}
              {o.status === "PLACED" && (
                <button onClick={() => run(() => api(`/orders/${o.id}/dispatch`, {}))}>Send out</button>
              )}
              {o.status === "OUT FOR DELIVERY" && <button onClick={() => deliver(o.id)}>Deliver</button>}
            </p>
          ))}
        </div>
      ) : (
        <>
          <div className="products">
            {products
              .filter((p) => p.name.toLowerCase().includes(search.toLowerCase()))
              .map((p) => (
                <ProductCard key={p.id} {...p} onBuy={() => setCart({ ...cart, [p.id]: (cart[p.id] || 0) + 1 })} />
              ))}
          </div>

          <form className="slot-box" onSubmit={placeOrder}>
            <h2>Checkout</h2>
            {items.map((i) => <p key={i.id}>{i.name} x {i.quantity}</p>)}
            <p><b>Total: Rs. {total}</b></p>
            <input required placeholder="Your name" value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <input required placeholder="Address" value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })} />
            <SlotSelect slots={slots} value={form.slotId} onChange={(slotId) => setForm({ ...form, slotId })} />
            <button>Place Order</button>
            {placed && <p>Order #{placed.orderId} placed. Your delivery OTP is <b>{placed.otp}</b></p>}
          </form>

          <form className="slot-box" onSubmit={reschedule}>
            <h2>Track or change slot</h2>
            <input required placeholder="Order ID" value={change.id}
              onChange={(e) => setChange({ ...change, id: e.target.value })} />
            {orders.filter((o) => String(o.id) === change.id).map((o) => (
              <p key={o.id}>Status: {o.status} | {o.date}, {o.label}</p>
            ))}
            <input required placeholder="OTP" value={change.otp}
              onChange={(e) => setChange({ ...change, otp: e.target.value })} />
            <SlotSelect slots={slots} value={change.slotId} onChange={(slotId) => setChange({ ...change, slotId })} />
            <button>Reschedule</button>
          </form>
        </>
      )}
    </>
  );
}

export default App;