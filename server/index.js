const express = require("express");
const cors = require("cors");

const app = express();
app.use(cors());

const slots = [
    { id: 1, time: "9 AM - 12 PM", capacity: 5, booked: 0 },
    { id: 2, time: "12 - 3 PM", capacity: 5, booked: 5 },
    { id: 3, time: "3 PM - 6 PM", capacity: 5, booked: 0 },
    { id: 4, time: "6PM- 9 PM", capacity: 5, booked: 5 },
];

app.get("/api/slots", (req, res) => {
    res.json(slots);
});

app.listen(5000, () => console.log("Server running on 5000"));