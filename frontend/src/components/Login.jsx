import { useState } from "react";
import { loginUser } from "../utils/api";
import Card from "./ui/Card";
import Button from "./ui/Button";
import Input from "./ui/Input";

function Login({ setPage, setRole }) {
  const [role, setLocalRole] = useState("user");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const handleLogin = async () => {
    const data = { role };

    if (role === "admin") {
      data.username = username;
      data.password = password;
    }

    const res = await loginUser(data);

    if (res.status === "success") {
      setRole(res.role);
      setPage(res.role === "admin" ? "admin" : "search");
    } else {
      setError("Invalid admin credentials");
    }
  };

  return (
    <div className="container">
      <Card>
        <h2>🚌 Bus Booking</h2>

        <select onChange={(e) => setLocalRole(e.target.value)}>
          <option value="user">User</option>
          <option value="admin">Admin</option>
        </select>

        {role === "admin" && (
          <>
            <Input placeholder="Username" onChange={(e) => setUsername(e.target.value)} />
            <Input type="password" placeholder="Password" onChange={(e) => setPassword(e.target.value)} />
          </>
        )}

        <Button text="Login" onClick={handleLogin} />

        {error && <p style={{ color: "red" }}>{error}</p>}
      </Card>
    </div>
  );
}

export default Login;