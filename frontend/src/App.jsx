import { useEffect, useState } from "react";
import Login from "./components/Login";
import Search from "./components/Search";
import Results from "./components/Results";
import Booking from "./components/Booking";
import AdminDashboard from "./components/AdminDashboard";
import Navbar from "./components/Navbar";
import BookingHistory from "./components/BookingHistory";

const defaultSearch = {
  source: "",
  destination: "",
};

function getInitialTheme() {
  if (typeof window === "undefined") {
    return "dark";
  }

  return window.localStorage.getItem("bus-booking-theme") || "dark";
}

function App() {
  const [page, setPage] = useState("login");
  const [role, setRole] = useState("");
  const [loginMode, setLoginMode] = useState("user");
  const [buses, setBuses] = useState([]);
  const [selectedBus, setSelectedBus] = useState(null);
  const [searchDraft, setSearchDraft] = useState(defaultSearch);
  const [notice, setNotice] = useState(null);
  const [theme, setTheme] = useState(getInitialTheme);
  const [userEmail, setUserEmail] = useState(() => {
    if (typeof window !== "undefined") {
      return window.localStorage.getItem("busUserEmail") || "";
    }
    return "";
  });

  useEffect(() => {
    if (!notice) {
      return undefined;
    }

    const timeoutId = setTimeout(() => setNotice(null), 3600);
    return () => clearTimeout(timeoutId);
  }, [notice]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    window.localStorage.setItem("bus-booking-theme", theme);
  }, [theme]);

  const handleLogout = () => {
    setRole("");
    setLoginMode("user");
    setBuses([]);
    setSelectedBus(null);
    setSearchDraft(defaultSearch);
    setPage("login");
    setUserEmail("");
    localStorage.removeItem("busUserEmail");
    setNotice({
      type: "info",
      message: "You have been signed out of the dashboard.",
    });
  };

  const toggleTheme = () => {
    setTheme((currentTheme) => (currentTheme === "dark" ? "light" : "dark"));
  };

  return (
    <div className="app-shell">
      <div className="app-shell__backdrop" aria-hidden="true" />
      <div className="app-shell__grid" aria-hidden="true" />

      {page !== "login" && (
        <Navbar
          page={page}
          role={role}
          theme={theme}
          onToggleTheme={toggleTheme}
          setPage={setPage}
          onLogout={handleLogout}
          userEmail={userEmail}
        />
      )}

      <main
        className={`page-stage ${page !== "login" ? "page-stage--with-nav" : "page-stage--login"}`}
      >
      {page === "login" && (
        <Login
          key={`login-${loginMode}`}
          initialRole={loginMode}
          theme={theme}
          onToggleTheme={toggleTheme}
          setLoginMode={setLoginMode}
          setPage={setPage}
          setRole={setRole}
          setNotice={setNotice}
          userEmail={userEmail}
          setUserEmail={setUserEmail}
        />
      )}

        {page === "search" && (
        <Search
          role={role}
          searchDraft={searchDraft}
          setSearchDraft={setSearchDraft}
          setBuses={setBuses}
          setPage={setPage}
          setLoginMode={setLoginMode}
          setNotice={setNotice}
        />
      )}

        {page === "results" && (
          <Results
            buses={buses}
            searchDraft={searchDraft}
            setSelectedBus={setSelectedBus}
            setPage={setPage}
            setNotice={setNotice}
          />
        )}

        {page === "booking" && (
          <Booking
            key={selectedBus?.id ?? "booking"}
            bus={selectedBus}
            setPage={setPage}
            setNotice={setNotice}
            userEmail={userEmail}
            setUserEmail={setUserEmail}
          />
        )}

        {page === "admin" && <AdminDashboard />}
        {page === "history" && (
          <BookingHistory 
            userEmail={userEmail} 
            setNotice={setNotice}
            setPage={setPage}
          />
        )}
      </main>

      {notice && (
        <div className={`app-toast app-toast--${notice.type || "info"}`}>
          {notice.message}
        </div>
      )}
    </div>
  );
}

export default App;
