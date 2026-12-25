import { useState } from "react";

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
          <option>9 AM - 12 PM</option>
          <option>12 - 3 PM</option>
          <option>3 - 6 PM</option>
          <option>6 - 9 PM</option>
        </select>
        {slot && <p>Delivery slot: {slot}</p>}
      </div>
    </>
  );
}

export default App;