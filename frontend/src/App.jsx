import { useState } from "react";
import Login from "./components/Login";
import Search from "./components/Search";
import Results from "./components/Results";
import Booking from "./components/Booking";
import AdminDashboard from "./components/AdminDashboard";
import Navbar from "./components/Navbar";

function App() {
  const [page, setPage] = useState("login");
  const [role, setRole] = useState("");
  const [buses, setBuses] = useState([]);
  const [selectedBus, setSelectedBus] = useState(null);

  return (
    <>
      {page !== "login" && <Navbar setPage={setPage} />}

      {page === "login" && (
        <Login setPage={setPage} setRole={setRole} />
      )}

      {page === "search" && (
        <Search setBuses={setBuses} setPage={setPage} />
      )}

      {page === "results" && (
        <Results
          buses={buses}
          setSelectedBus={setSelectedBus}
          setPage={setPage}
        />
      )}

      {page === "booking" && (
        <Booking bus={selectedBus} setPage={setPage} />
      )}

      {page === "admin" && <AdminDashboard />}
    </>
  );
}

export default App;