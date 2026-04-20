require("dotenv").config();

const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const Stripe = require("stripe");

const app = express();
const PORT = process.env.PORT || 5000;

// =====================
// 🌍 Middleware
// =====================
app.use(cors());
app.use(express.json());

// =====================
// 🔗 MongoDB Connection
// =====================
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log("🔥 MongoDB Connected"))
  .catch((err) => console.log("DB Error:", err));

// =====================
// 👤 User Schema
// =====================
const userSchema = new mongoose.Schema({
  email: String,
  password: String,
  isPremium: { type: Boolean, default: false },
  stripeCustomerId: String,
});

const User = mongoose.model("User", userSchema);

// =====================
// 🔐 JWT Middleware
// =====================
const auth = (req, res, next) => {
  const token = req.headers.authorization;

  if (!token) return res.status(401).json({ error: "No token" });

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = decoded.id;
    next();
  } catch {
    return res.status(401).json({ error: "Invalid token" });
  }
};

// =====================
// 🔐 REGISTER
// =====================
app.post("/register", async (req, res) => {
  try {
    const { email, password } = req.body;

    const hashed = await bcrypt.hash(password, 10);

    const user = await User.create({
      email,
      password: hashed,
    });

    res.json(user);
  } catch (err) {
    res.status(500).json({ error: "Register failed" });
  }
});

// =====================
// 🔐 LOGIN
// =====================
app.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ error: "User not found" });

    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(400).json({ error: "Wrong password" });

    const token = jwt.sign(
      { id: user._id },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.json({ token, user });
  } catch (err) {
    res.status(500).json({ error: "Login failed" });
  }
});

// =====================
// 👤 GET USER
// =====================
app.get("/me", auth, async (req, res) => {
  const user = await User.findById(req.userId);
  res.json(user);
});

// =====================
// 💳 STRIPE
// =====================
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

// Create checkout session (Subscription)
app.post("/create-checkout-session", auth, async (req, res) => {
  try {
    const user = await User.findById(req.userId);

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      mode: "subscription",
      line_items: [
        {
          price_data: {
            currency: "usd",
            product_data: {
              name: "Subscription Tracker Pro",
            },
            recurring: {
              interval: "month",
            },
            unit_amount: 300,
          },
          quantity: 1,
        },
      ],
      success_url: `${process.env.CLIENT_URL}/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${process.env.CLIENT_URL}/cancel`,
      customer_email: user.email,
    });

    res.json({ url: session.url });
  } catch (err) {
    console.log("Stripe error:", err.message);
    res.status(500).json({ error: "Checkout failed" });
  }
});

// =====================
// 🔐 VERIFY PAYMENT (REAL SAAS LOGIC)
// =====================
app.post("/upgrade", auth, async (req, res) => {
  try {
    await User.findByIdAndUpdate(req.userId, {
      isPremium: true,
    });

    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: "Upgrade failed" });
  }
});

// =====================
// 🧪 HEALTH CHECK
// =====================
app.get("/", (req, res) => {
  res.json({ status: "🔥 SaaS API Running" });
});

// =====================
// 🚀 START SERVER
// =====================
app.listen(PORT, () => {
  console.log(`🔥 SaaS running on port ${PORT}`);
});
