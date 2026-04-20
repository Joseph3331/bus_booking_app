import { useEffect, useState } from "react";
import { getAdminData } from "../utils/api";
import Card from "./ui/Card";

function AdminDashboard() {
  const [data, setData] = useState({ buses: [], bookings: [], total: 0 });

  useEffect(() => {
    getAdminData().then(setData);
  }, []);

  return (
    <div className="container">
      <h2>Admin Dashboard</h2>

      <Card>
        <h3>Total Bookings: {data.total}</h3>
      </Card>

      <h3>Buses</h3>
      {data.buses.map((bus) => (
        <Card key={bus[0]}>
          {bus[1]} → {bus[2]} |  {bus[3]} |  {bus[5]} seats
        </Card>
      ))}

      <h3>Bookings</h3>
      {data.bookings.map((b) => (
        <Card key={b[0]}>
           {b[1]} booked Bus ID: {b[2]}
        </Card>
      ))}
    </div>
  );
}

export default AdminDashboard;