import { useState, useEffect } from "react";

function ProductCard({ name, image, price, onBuy }) {
  return (
    <div className="card">
      <h2>{name}</h2>
      <img src={image} alt={name} />
      <p>Rs. {price}</p>
      <button onClick={onBuy}>Buy Now</button>
    </div>
  );
}

function App() {
  const [count, setCount] = useState(0);
  const [slot, setSlot] = useState("");
  const [slots, setSlots] = useState([]);

  useEffect(() => {
    fetch("http://localhost:5000/api/slots")
      .then((res) => res.json())
      .then((data) => setSlots(data))
      .catch((err) => console.log(err));
  }, []);

  function handleBuy() {
    if (slot === "") {
      alert("Please select a delivery slot first");
      return;
    }
    setCount(count + 1);
  }

  return (
    <>
      <header>
        <h1>OnTime Kart</h1>
        <input type="text" placeholder="Search for products" />
        <button>Cart ({count})</button>
      </header>

      <div className="products">
        <ProductCard name="Headphones" image="/headphones.webp" price={999} onBuy={handleBuy} />
        <ProductCard name="Watch" image="/shopping.webp" price={999} onBuy={handleBuy} />
      </div>

      <div className="slot-box">
        <h2>Choose Delivery Slot</h2>
        <select value={slot} onChange={(e) => setSlot(e.target.value)}>
          <option value="">Select a time</option>
          {slots.map((s) => (
            <option key={s.id} value={s.time} disabled={s.booked >= s.capacity}>
              {s.time} {s.booked >= s.capacity ? "(Full)" : ""}
            </option>
          ))}
        </select>
        {slot && <p>Delivery slot: {slot}</p>}
      </div>
    </>
  );
}

export default App;