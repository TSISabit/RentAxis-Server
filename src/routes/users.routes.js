import express from "express";
import { ObjectId } from "mongodb";
import { getCollections } from "../config/db.js";
import { verifyToken, verifyAdmin } from "../middlewares/auth.js";

const router = express.Router();

// Get own profile
router.get("/profile", verifyToken, async (req, res) => {
  try {
    const { usersCollection } = getCollections();
    const user = await usersCollection.findOne(
      { _id: new ObjectId(req.user.id) },
      { projection: { password: 0 } }
    );
    res.json({ user });
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch profile", error: error.message });
  }
});

// Update own profile
router.patch("/profile", verifyToken, async (req, res) => {
  try {
    const { name, photo, phone, address } = req.body;
    const { usersCollection } = getCollections();

    const updateDoc = {
      $set: {
        ...(name && { name: name.trim() }),
        ...(photo !== undefined && { photo }),
        ...(phone !== undefined && { phone }),
        ...(address !== undefined && { address }),
        updatedAt: new Date(),
      },
    };

    await usersCollection.updateOne({ _id: new ObjectId(req.user.id) }, updateDoc);
    const updatedUser = await usersCollection.findOne(
      { _id: new ObjectId(req.user.id) },
      { projection: { password: 0 } }
    );

    res.json({ message: "Profile updated successfully", user: updatedUser });
  } catch (error) {
    res.status(500).json({ message: "Failed to update profile", error: error.message });
  }
});

// Admin: Get all users
router.get("/", verifyToken, verifyAdmin, async (req, res) => {
  try {
    const { usersCollection } = getCollections();
    const users = await usersCollection
      .find({}, { projection: { password: 0 } })
      .sort({ createdAt: -1 })
      .toArray();
    res.json({ users });
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch users", error: error.message });
  }
});

// Admin: Change user role
router.patch("/:id/role", verifyToken, verifyAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { role } = req.body;

    if (!["customer", "owner", "admin"].includes(role)) {
      return res.status(400).json({ message: "Invalid role specified" });
    }

    const { usersCollection } = getCollections();
    const result = await usersCollection.updateOne(
      { _id: new ObjectId(id) },
      { $set: { role, updatedAt: new Date() } }
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json({ message: `User role updated to ${role}` });
  } catch (error) {
    res.status(500).json({ message: "Failed to update role", error: error.message });
  }
});

// Admin: Delete user
router.delete("/:id", verifyToken, verifyAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    if (id === req.user.id) {
      return res.status(400).json({ message: "Admins cannot delete their own account" });
    }

    const { usersCollection } = getCollections();
    const result = await usersCollection.deleteOne({ _id: new ObjectId(id) });

    if (result.deletedCount === 0) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json({ message: "User deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: "Failed to delete user", error: error.message });
  }
});

export default router;