import { useState, useEffect } from "react";

const API = "https://subscription-tracker-production-f122.up.railway.app";

// Success Page
function Success() {
  useEffect(() => {
    const token = localStorage.getItem("token");

    if (token) {
      fetch(`${API}/upgrade`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
    }
  }, []);

  return (
    <div style={{ padding: 20 }}>
      <h1>💰 Payment Successful</h1>
      <p>You are now Premium 🔥</p>
      <a href="/">Go to Dashboard</a>
    </div>
  );
}

// Cancel Page
function Cancel() {
  return (
    <div style={{ padding: 20 }}>
      <h1>❌ Payment Cancelled</h1>
      <a href="/">Go back</a>
    </div>
  );
}

export default function App() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [token, setToken] = useState(localStorage.getItem("token") || "");
  const [user, setUser] = useState(null);
  const [msg, setMsg] = useState("");

  const login = async () => {
    const res = await fetch(`${API}/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });

    const data = await res.json();

    if (data.token) {
      localStorage.setItem("token", data.token);
      setToken(data.token);
      setMsg("✅ Logged in");
    } else {
      setMsg("❌ " + data.error);
    }
  };

  const getProfile = async () => {
    const res = await fetch(`${API}/me`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    const data = await res.json();
    setUser(data);
  };

  const upgrade = async () => {
    const res = await fetch(`${API}/create-checkout-session`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
    });

    const data = await res.json();

    if (data.url) {
      window.location.href = data.url;
    }
  };

  useEffect(() => {
    if (token) getProfile();
  }, [token]);

  const path = window.location.pathname;

  if (path === "/success") return <Success />;
  if (path === "/cancel") return <Cancel />;

  if (!token) {
    return (
      <div style={{ padding: 20 }}>
        <h1>Login</h1>

        <input placeholder="email" onChange={(e) => setEmail(e.target.value)} />
        <br />

        <input
          placeholder="password"
          type="password"
          onChange={(e) => setPassword(e.target.value)}
        />
        <br />

        <button onClick={login}>Login</button>

        <p>{msg}</p>
      </div>
    );
  }

  return (
    <div style={{ padding: 20 }}>
      <h1>Dashboard</h1>

      {user && (
        <>
          <p>📧 {user.email}</p>
          <p>⭐ Premium: {user.isPremium ? "YES 🔥" : "NO"}</p>
        </>
      )}

      <button onClick={getProfile}>Refresh</button>
      <button onClick={upgrade}>Upgrade 💳</button>

      <p>{msg}</p>
    </div>
  );
}
console.log("TEST-123-CHANGE");
