import { useState, useEffect } from "react";
import "./App.css";

const API = "http://localhost:5000";

export default function App() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);

  const [subs, setSubs] = useState([]);
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");

  // ======================
  // 💾 Load from storage
  // ======================
  useEffect(() => {
    const savedToken = localStorage.getItem("token");
    if (savedToken) {
      setToken(savedToken);
      fetchMe(savedToken);
    }
  }, []);

  // ======================
  // 👤 Get user profile
  // ======================
  const fetchMe = async (tok) => {
    try {
      const res = await fetch(`${API}/me`, {
        headers: {
          Authorization: tok,
        },
      });

      const data = await res.json();
      setUser(data);
    } catch (err) {
      console.log(err);
    }
  };

  // ======================
  // 🔐 REGISTER
  // ======================
  const register = async () => {
    await fetch(`${API}/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });

    alert("Registered! Now login");
  };

  // ======================
  // 🔐 LOGIN
  // ======================
  const login = async () => {
    const res = await fetch(`${API}/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });

    const data = await res.json();

    if (data.token) {
      setToken(data.token);
      localStorage.setItem("token", data.token);
      setUser(data.user);
    }
  };

  // ======================
  // 💳 BUY PREMIUM
  // ======================
  const buyPremium = async () => {
    const res = await fetch(`${API}/create-checkout-session`, {
      method: "POST",
      headers: {
        Authorization: token,
      },
    });

    const data = await res.json();
    window.location.href = data.url;
  };

  // ======================
  // 🔥 AFTER PAYMENT
  // ======================
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const session_id = params.get("session_id");

    if (session_id && token) {
      upgradeUser();
    }
  }, [token]);

  const upgradeUser = async () => {
    await fetch(`${API}/upgrade`, {
      method: "POST",
      headers: {
        Authorization: token,
      },
    });

    fetchMe(token);
  };

  // ======================
  // ➕ Add subscription
  // ======================
  const addSub = () => {
    if (!name || !price) return;

    setSubs([
      ...subs,
      {
        id: Date.now(),
        name,
        price: Number(price),
      },
    ]);

    setName("");
    setPrice("");
  };

  const total = subs.reduce((a, b) => a + b.price, 0);

  // ======================
  // 🚪 LOGOUT
  // ======================
  const logout = () => {
    localStorage.removeItem("token");
    setToken(null);
    setUser(null);
  };

  // ======================
  // UI
  // ======================

  if (!user) {
    return (
      <div style={{ padding: 20, fontFamily: "Arial" }}>
        <h1>🔐 SaaS Login</h1>

        <input
          placeholder="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />

        <input
          placeholder="password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        <div style={{ marginTop: 10 }}>
          <button onClick={login}>Login</button>
          <button onClick={register}>Register</button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ padding: 20, fontFamily: "Arial" }}>
      <h1>💸 SaaS Dashboard</h1>

      {/* 👤 User Info */}
      <h3>👤 {user.email}</h3>

      {user.isPremium ? (
        <h2>🔥 Premium User</h2>
      ) : (
        <button onClick={buyPremium}>💳 Upgrade to Premium ($2)</button>
      )}

      <button onClick={logout} style={{ marginLeft: 10 }}>
        Logout
      </button>

      <hr />

      {/* ➕ Subscriptions */}
      <h3>Subscriptions</h3>

      <input
        placeholder="name"
        value={name}
        onChange={(e) => setName(e.target.value)}
      />

      <input
        placeholder="price"
        type="number"
        value={price}
        onChange={(e) => setPrice(e.target.value)}
      />

      <button onClick={addSub}>Add</button>

      {subs.map((s) => (
        <div key={s.id}>
          {s.name} - ${s.price}
        </div>
      ))}

      <h3>Total: ${total}</h3>
    </div>
  );
}
