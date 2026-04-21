import { useState } from "react";
import { loginUser } from "../utils/api";
import heroGraphic from "../assets/hero.png";
import GradientText from "./bits/GradientText";
import Card from "./ui/Card";
import Button from "./ui/Button";
import Input from "./ui/Input";
import SelectField from "./ui/SelectField";

function Login({
  initialRole = "user",
  theme,
  onToggleTheme,
  setLoginMode,
  setPage,
  setRole,
  setNotice,
  userEmail,
  setUserEmail,
}) {
  const [role, setLocalRole] = useState(initialRole);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  // eslint-disable-next-line no-unused-vars
  const _userEmail = userEmail;
  // eslint-disable-next-line no-unused-vars
  const _setUserEmail = setUserEmail;

  const handleLogin = async () => {
    if (role === "admin" && (!username.trim() || !password.trim())) {
      setError("Enter the admin username and password to continue.");
      return;
    }

    setError("");
    setIsLoading(true);

    try {
      const payload = { role };

      if (role === "admin") {
        payload.username = username.trim();
        payload.password = password.trim();
      }

      const response = await loginUser(payload);

      if (response.status !== "success") {
        setError(response.message || "The provided credentials were rejected.");
        return;
      }

      setRole(response.role);
      setLoginMode(response.role);
      setPage(response.role === "admin" ? "admin" : "search");
      setNotice({
        type: "success",
        message:
          response.role === "admin"
            ? "Admin dashboard unlocked."
            : "Traveler mode ready. Start searching routes.",
      });
      if (role === "user" && userEmail) {
        localStorage.setItem("busUserEmail", userEmail);
        setUserEmail(userEmail);
      }
    } catch (loginError) {
      setError(loginError.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <section className="page page--login">
      <div className="login-layout">
        <div className="login-copy">
          <span className="eyebrow">Bus booking frontend refresh</span>
          <h1 className="hero-title">
            Plan routes with a
            <br />
            <GradientText
              className="hero-title__gradient"
              colors={["#ffb84d", "#7ad3ff", "#34d0b6"]}
              animationSpeed={6}
            >
              clearer, richer travel flow
            </GradientText>
          </h1>
          <p className="section-lead">
            Search live departures, compare seat availability, and manage trips
            from a more polished interface built around the existing backend.
          </p>

          <div className="feature-strip">
            <span className="feature-pill">Interactive route cards</span>
            <span className="feature-pill">Guided booking steps</span>
            <span className="feature-pill">Admin visibility</span>
          </div>

          <div className="hero-visual">
            <img
              src={heroGraphic}
              alt="Layered interface illustration"
              className="hero-visual__image"
            />
            <div className="hero-visual__note">
              <strong>Designed for quick decisions</strong>
              <p>
                Jump from search to booking with fewer dead ends and better trip
                context.
              </p>
            </div>
          </div>
        </div>

        <Card className="auth-card" tone="accent">
          <div className="auth-card__topbar">
            <span className="eyebrow">Welcome back</span>
            <Button variant="secondary" size="sm" onClick={onToggleTheme}>
              {theme === "dark" ? "Light mode" : "Dark mode"}
            </Button>
          </div>
          <h2>Choose how you want to enter</h2>
          <p className="muted-copy">
            Travelers can continue straight into route discovery. Admins can
            inspect buses, occupancy, and booking activity.
          </p>

          <SelectField
            label="Access mode"
            value={role}
            onChange={(event) => {
              setLocalRole(event.target.value);
              setLoginMode(event.target.value);
            }}
            options={[
              { value: "user", label: "Traveler" },
              { value: "admin", label: "Admin" },
            ]}
            placeholder="Choose access mode"
          />

          {role === "admin" && (
            <>
              <Input
                label="Username"
                placeholder="admin"
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                autoComplete="username"
              />
              <Input
                label="Password"
                type="password"
                placeholder="admin123"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="current-password"
                hint="Demo access: admin / admin123"
              />
            </>
          )}

          <Button
            onClick={handleLogin}
            disabled={isLoading}
            className="auth-card__button"
          >
            {isLoading
              ? "Signing in..."
              : role === "admin"
                ? "Enter admin dashboard"
                : "Continue as traveler"}
          </Button>

          {error && <p className="form-message form-message--error">{error}</p>}
        </Card>
      </div>
    </section>
  );
}

export default Login;
