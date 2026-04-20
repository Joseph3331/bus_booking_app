import { useState } from "react";
import { bookBus } from "../utils/api";
import Card from "./ui/Card";
import Button from "./ui/Button";
import Input from "./ui/Input";

function Booking({ bus, setPage }) {
  const [name, setName] = useState("");

  const handleBooking = async () => {
    if (!name) return alert("Enter your name");

    await bookBus({
      name,
      bus_id: bus[0],
    });

    alert("✅ Booking Confirmed!");
    setPage("search");
  };

  return (
    <div className="container">
      <Card>
        <h2>Book Ticket</h2>

        <p><strong>{bus[1]} → {bus[2]}</strong></p>
        <p>{bus[3]}</p>

        <Input placeholder="Your Name" onChange={(e) => setName(e.target.value)} />

        <Button text="Confirm Booking" onClick={handleBooking} />
      </Card>
    </div>
  );
}

export default Booking;