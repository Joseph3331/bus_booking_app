function Navbar({ setPage }) {
  return (
    <div className="navbar">
      <h2>BusApp</h2>

      <div>
        <button className="btn" onClick={() => setPage("search")}>Home</button>
        <button className="btn" onClick={() => setPage("admin")}>Admin</button>
        <button className="btn" onClick={() => setPage("login")}>Logout</button>
      </div>
    </div>
  );
}

export default Navbar;