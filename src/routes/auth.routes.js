import express from "express";
import bcrypt from "bcryptjs";
import { ObjectId } from "mongodb";
import { getCollections } from "../config/db.js";
import { generateToken, verifyToken } from "../middlewares/auth.js";

const router = express.Router();

// Register (Email & Password)
router.post("/register", async (req, res) => {
  try {
    const { name, email, password, photo, role } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: "Name, email, and password are required" });
    }

    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z]).{6,}$/;
    if (!passwordRegex.test(password)) {
      return res.status(400).json({
        message: "Password must be at least 6 characters with 1 uppercase and 1 lowercase letter",
      });
    }

    const { usersCollection } = getCollections();
    const normalizedEmail = email.toLowerCase().trim();
    const existing = await usersCollection.findOne({ email: normalizedEmail });

    if (existing) {
      return res.status(409).json({ message: "An account with this email already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const allowedRole = role === "owner" ? "owner" : "customer";

    const newUser = {
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      photo: photo || "",
      phone: "",
      address: "",
      role: allowedRole,
      provider: "credentials",
      createdAt: new Date(),
    };

    const result = await usersCollection.insertOne(newUser);
    const createdUser = { ...newUser, _id: result.insertedId };
    const token = generateToken(createdUser);

    const { password: _, ...safeUser } = createdUser;
    res.status(201).json({
      message: "Registration successful",
      token,
      user: safeUser,
    });
  } catch (error) {
    res.status(500).json({ message: "Registration failed", error: error.message });
  }
});

// Login (Email & Password)
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }

    const { usersCollection } = getCollections();
    const user = await usersCollection.findOne({ email: email.toLowerCase().trim() });

    if (!user || !user.password) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    const token = generateToken(user);
    const { password: _, ...safeUser } = user;

    res.json({
      message: "Login successful",
      token,
      user: safeUser,
    });
  } catch (error) {
    res.status(500).json({ message: "Login failed", error: error.message });
  }
});

// Google Social Login Sync (Default role: customer)
router.post("/social-login", async (req, res) => {
  try {
    const { name, email, photo } = req.body;
    if (!email) {
      return res.status(400).json({ message: "Email is required for social login" });
    }

    const { usersCollection } = getCollections();
    const normalizedEmail = email.toLowerCase().trim();
    let user = await usersCollection.findOne({ email: normalizedEmail });

    if (!user) {
      const newUser = {
        name: name || normalizedEmail.split("@")[0],
        email: normalizedEmail,
        photo: photo || "",
        phone: "",
        address: "",
        role: "customer",
        provider: "google",
        createdAt: new Date(),
      };
      const result = await usersCollection.insertOne(newUser);
      user = { ...newUser, _id: result.insertedId };
    }

    const token = generateToken(user);
    const { password: _, ...safeUser } = user;

    res.json({
      message: "Social login successful",
      token,
      user: safeUser,
    });
  } catch (error) {
    res.status(500).json({ message: "Social login failed", error: error.message });
  }
});

// Get Current Authenticated User
router.get("/me", verifyToken, async (req, res) => {
  try {
    const { usersCollection } = getCollections();
    const user = await usersCollection.findOne(
      { _id: new ObjectId(req.user.id) },
      { projection: { password: 0 } }
    );
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json({ user });
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch session", error: error.message });
  }
});

export default router;