import Button from "./ui/Button";

function Navbar({ page, role, theme, onToggleTheme, setPage, onLogout, userEmail }) {
  const navItems = [
    { id: "search", label: "Search" },
    ...(page === "results" || page === "booking"
      ? [{ id: "results", label: "Departures" }]
      : []),
    ...(page === "booking" ? [{ id: "booking", label: "Booking" }] : []),
    ...(role === "admin" ? [{ id: "admin", label: "Admin" }] : []),
    ...(role === "user" ? [{ id: "history", label: "History" }] : []),
  ];

  return (
    <header className="navbar">
      <button
        type="button"
        className="brand-lockup"
        onClick={() => setPage("search")}
      >
        <span className="brand-lockup__mark">GB</span>
        <span>
          <strong>Gear Head Transit</strong>
          <small>Route planning and booking</small>
        </span>
      </button>

      <nav className="navbar__nav" aria-label="Primary navigation">
        {navItems.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`nav-chip ${page === item.id ? "nav-chip--active" : ""}`}
            onClick={() => setPage(item.id)}
          >
            {item.label}
          </button>
        ))}
      </nav>

      <div className="navbar__actions">
        <span className="role-pill">
          {role === "admin" ? "Admin mode" : "Traveler mode"}
        </span>
        <Button variant="secondary" size="sm" onClick={onToggleTheme}>
          {theme === "dark" ? "Light mode" : "Dark mode"}
        </Button>
        <Button variant="secondary" size="sm" onClick={onLogout}>
          Logout
        </Button>
      </div>
    </header>
  );
}

export default Navbar;
