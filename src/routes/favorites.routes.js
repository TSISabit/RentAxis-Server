import express from "express";
import { ObjectId } from "mongodb";
import { getCollections } from "../config/db.js";
import { verifyToken, verifyRenter } from "../middlewares/auth.js";

const router = express.Router();

// Customer: Get all favorites with equipment details
router.get("/", verifyToken, verifyRenter, async (req, res) => {
  try {
    const { favoritesCollection } = getCollections();
    const favorites = await favoritesCollection
      .aggregate([
        { $match: { userEmail: req.user.email } },
        { $sort: { createdAt: -1 } },
        {
          $lookup: {
            from: "equipment",
            localField: "equipmentObjectId",
            foreignField: "_id",
            as: "equipment",
          },
        },
        { $unwind: "$equipment" },
      ])
      .toArray();

    res.json({ favorites });
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch favorites", error: error.message });
  }
});

// Customer: Add equipment to favorites
router.post("/", verifyToken, verifyRenter, async (req, res) => {
  try {
    const { equipmentId } = req.body;
    if (!ObjectId.isValid(equipmentId)) {
      return res.status(400).json({ message: "Invalid equipment ID" });
    }

    const { favoritesCollection } = getCollections();
    const existing = await favoritesCollection.findOne({
      userEmail: req.user.email,
      equipmentId,
    });

    if (existing) {
      return res.status(200).json({ message: "Already in favorites", favorite: existing });
    }

    const doc = {
      userId: req.user.id,
      userEmail: req.user.email,
      equipmentId,
      equipmentObjectId: new ObjectId(equipmentId),
      createdAt: new Date(),
    };

    const result = await favoritesCollection.insertOne(doc);
    res.status(201).json({
      message: "Added to favorites",
      favorite: { ...doc, _id: result.insertedId },
    });
  } catch (error) {
    res.status(500).json({ message: "Failed to add favorite", error: error.message });
  }
});

// Customer: Remove from favorites
router.delete("/:equipmentId", verifyToken, verifyRenter, async (req, res) => {
  try {
    const { equipmentId } = req.params;
    const { favoritesCollection } = getCollections();

    await favoritesCollection.deleteOne({
      userEmail: req.user.email,
      equipmentId,
    });

    res.json({ message: "Removed from favorites" });
  } catch (error) {
    res.status(500).json({ message: "Failed to remove favorite", error: error.message });
  }
});

export default router;