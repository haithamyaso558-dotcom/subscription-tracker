import dotenv from "dotenv";
dotenv.config();

import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import Stripe from "stripe";

const app = express();
const PORT = process.env.PORT || 5000;

// =====================
// 🌍 Middleware (FIXED FOR PROD)
// =====================
app.use(express.json());

app.use(
  cors({
    origin: process.env.CLIENT_URL,
    credentials: true,
  })
);

// =====================
// 🔗 MongoDB (STABLE CONNECTION)
// =====================
const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("🔥 MongoDB Connected");
  } catch (err) {
    console.log("❌ MongoDB Error:", err.message);
    setTimeout(connectDB, 5000);
  }
};

connectDB();

// =====================
// 👤 User Schema
// =====================
const userSchema = new mongoose.Schema({
  email: { type: String, unique: true },
  password: String,
  isPremium: { type: Boolean, default: false },
  stripeCustomerId: String,
});

const User = mongoose.model("User", userSchema);

// =====================
// 🔐 JWT Middleware
// =====================
const auth = (req, res, next) => {
  const token = req.headers.authorization?.split(" ")[1];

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

    const exists = await User.findOne({ email });
    if (exists) return res.status(400).json({ error: "User exists" });

    const hashed = await bcrypt.hash(password, 10);

    const user = await User.create({ email, password: hashed });

    res.json({ success: true, user });
  } catch {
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

    res.json({
      token,
      user: {
        id: user._id,
        email: user.email,
        isPremium: user.isPremium,
      },
    });
  } catch {
    res.status(500).json({ error: "Login failed" });
  }
});

// =====================
// 👤 PROFILE
// =====================
app.get("/me", auth, async (req, res) => {
  try {
    const user = await User.findById(req.userId).select("-password");
    res.json(user);
  } catch {
    res.status(500).json({ error: "Profile error" });
  }
});

// =====================
// 💳 STRIPE
// =====================
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

app.post("/create-checkout-session", auth, async (req, res) => {
  try {
    const user = await User.findById(req.userId);

    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      payment_method_types: ["card"],
      customer_email: user.email,

      line_items: [
        {
          price_data: {
            currency: "usd",
            product_data: {
              name: "Subscription Tracker Pro",
            },
            unit_amount: 500,
            recurring: {
              interval: "month",
            },
          },
          quantity: 1,
        },
      ],

      success_url: `${process.env.CLIENT_URL}/success`,
      cancel_url: `${process.env.CLIENT_URL}/cancel`,
    });

    res.json({ url: session.url });
  } catch (err) {
    console.log(err);
    res.status(500).json({ error: "Stripe failed" });
  }
});

// =====================
// 🔐 UPGRADE USER
// =====================
app.post("/upgrade", auth, async (req, res) => {
  try {
    await User.findByIdAndUpdate(req.userId, {
      isPremium: true,
    });

    res.json({ success: true });
  } catch {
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
// 🚀 START SERVER (IMPORTANT FOR RAILWAY)
// =====================
app.listen(PORT, "0.0.0.0", () => {
  console.log(`🔥 Server running on port ${PORT}`);
});
