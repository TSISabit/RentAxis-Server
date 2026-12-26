import express from "express";
import { getCollections } from "../config/db.js";
import { verifyToken } from "../middlewares/auth.js";

const router = express.Router();

// Public: Get customer reviews
router.get("/", async (req, res) => {
  try {
    const { reviewsCollection } = getCollections();
    const reviews = await reviewsCollection.find({}).sort({ createdAt: -1 }).limit(8).toArray();
    res.json({ reviews });
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch reviews", error: error.message });
  }
});

// Private: Post a new review
router.post("/", verifyToken, async (req, res) => {
  try {
    const { rating, comment } = req.body;
    if (!rating || !comment) {
      return res.status(400).json({ message: "Rating and comment are required" });
    }

    const { reviewsCollection } = getCollections();
    const doc = {
      customerName: req.user.name,
      customerEmail: req.user.email,
      customerPhoto: req.user.photo || "",
      rating: Math.min(5, Math.max(1, Number(rating))),
      comment: comment.trim(),
      createdAt: new Date(),
    };

    const result = await reviewsCollection.insertOne(doc);
    res.status(201).json({
      message: "Review submitted",
      review: { ...doc, _id: result.insertedId },
    });
  } catch (error) {
    res.status(500).json({ message: "Failed to submit review", error: error.message });
  }
});

export default router;