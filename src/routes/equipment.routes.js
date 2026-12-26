import express from "express";
import { ObjectId } from "mongodb";
import { getCollections } from "../config/db.js";
import {
  verifyToken,
  verifyOwner,
  verifyAdmin,
  verifyOwnerOrAdmin,
} from "../middlewares/auth.js";

const router = express.Router();

// Public: Featured Equipment (MongoDB limit 6 approved items)
router.get("/featured", async (req, res) => {
  try {
    const { equipmentCollection } = getCollections();
    const equipment = await equipmentCollection
      .find({ status: "approved" })
      .sort({ createdAt: -1 })
      .limit(6)
      .toArray();
    res.json({ equipment });
  } catch (error) {
    res.status(500).json({ message: "Failed to load featured equipment", error: error.message });
  }
});

// Public: All Approved Equipment with Server-Side Search, Filter, Sort & Pagination
router.get("/", async (req, res) => {
  try {
    const {
      search = "",
      category = "",
      rentalType = "",
      minPrice = "",
      maxPrice = "",
      availability = "",
      sort = "newest",
      page = "1",
      limit = "9",
    } = req.query;

    const query = { status: "approved" };

    if (search.trim()) {
      const regex = new RegExp(search.trim(), "i");
      query.$or = [
        { name: regex },
        { location: regex },
        { category: regex },
        { brand: regex },
      ];
    }

    if (category && category !== "all") {
      query.category = category;
    }

    if (rentalType && rentalType !== "all") {
      query.rentalType = rentalType;
    }

    if (minPrice || maxPrice) {
      query.rentalPrice = {};
      if (minPrice) query.rentalPrice.$gte = Number(minPrice);
      if (maxPrice) query.rentalPrice.$lte = Number(maxPrice);
    }

    if (availability === "available") {
      query.availableQuantity = { $gt: 0 };
    } else if (availability === "unavailable") {
      query.availableQuantity = { $lte: 0 };
    }

    let sortOption = { createdAt: -1 };
    if (sort === "price_asc") sortOption = { rentalPrice: 1 };
    if (sort === "price_desc") sortOption = { rentalPrice: -1 };

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.max(1, Math.min(50, parseInt(limit, 10) || 9));
    const skip = (pageNum - 1) * limitNum;

    const { equipmentCollection } = getCollections();
    const [items, total] = await Promise.all([
      equipmentCollection.find(query).sort(sortOption).skip(skip).limit(limitNum).toArray(),
      equipmentCollection.countDocuments(query),
    ]);

    res.json({
      equipment: items,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum),
      },
    });
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch equipment", error: error.message });
  }
});

// Owner: Get own listed equipment
router.get("/owner/my-equipment", verifyToken, verifyOwner, async (req, res) => {
  try {
    const { equipmentCollection } = getCollections();
    const equipment = await equipmentCollection
      .find({ ownerEmail: req.user.email })
      .sort({ createdAt: -1 })
      .toArray();
    res.json({ equipment });
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch owner equipment", error: error.message });
  }
});

// Admin: Get all equipment (pending, approved, rejected)
router.get("/admin/all", verifyToken, verifyAdmin, async (req, res) => {
  try {
    const { equipmentCollection } = getCollections();
    const equipment = await equipmentCollection.find({}).sort({ createdAt: -1 }).toArray();
    res.json({ equipment });
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch all equipment", error: error.message });
  }
});

// Private: Get single equipment details
router.get("/:id", verifyToken, async (req, res) => {
  try {
    const { id } = req.params;
    if (!ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid equipment ID" });
    }
    const { equipmentCollection } = getCollections();
    const item = await equipmentCollection.findOne({ _id: new ObjectId(id) });
    if (!item) return res.status(404).json({ message: "Equipment not found" });
    res.json({ equipment: item });
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch equipment details", error: error.message });
  }
});

// Owner: Add new equipment (default status: pending)
router.post("/", verifyToken, verifyOwner, async (req, res) => {
  try {
    const {
      name,
      description,
      category,
      location,
      rentalPrice,
      rentalType,
      availableQuantity,
      condition,
      brand,
      model,
      image,
      terms,
    } = req.body;

    if (!name || !category || !location || !rentalPrice || !rentalType || !image) {
      return res.status(400).json({ message: "Please fill all required equipment fields" });
    }

    const { equipmentCollection } = getCollections();
    const newEquipment = {
      name: name.trim(),
      description: description || "",
      category,
      location: location.trim(),
      rentalPrice: Number(rentalPrice),
      rentalType,
      availableQuantity: Math.max(0, Number(availableQuantity) || 1),
      condition: condition || "Excellent",
      brand: brand || "Generic",
      model: model || "Standard",
      image,
      terms: terms || "Standard rental terms apply. Return in good condition.",
      status: "pending",
      ownerId: req.user.id,
      ownerName: req.user.name,
      ownerEmail: req.user.email,
      createdAt: new Date(),
    };

    const result = await equipmentCollection.insertOne(newEquipment);
    res.status(201).json({
      message: "Equipment submitted for admin approval",
      equipment: { ...newEquipment, _id: result.insertedId },
    });
  } catch (error) {
    res.status(500).json({ message: "Failed to add equipment", error: error.message });
  }
});

// Owner or Admin: Update equipment
router.patch("/:id", verifyToken, verifyOwnerOrAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    if (!ObjectId.isValid(id)) return res.status(400).json({ message: "Invalid ID" });

    const { equipmentCollection } = getCollections();
    const existing = await equipmentCollection.findOne({ _id: new ObjectId(id) });
    if (!existing) return res.status(404).json({ message: "Equipment not found" });

    if (req.user.role === "owner" && existing.ownerEmail !== req.user.email) {
      return res.status(403).json({ message: "Forbidden: You can only edit your own equipment" });
    }

    const allowedFields = [
      "name",
      "description",
      "category",
      "location",
      "rentalPrice",
      "rentalType",
      "availableQuantity",
      "condition",
      "brand",
      "model",
      "image",
      "terms",
    ];
    const updates = {};
    for (const key of allowedFields) {
      if (req.body[key] !== undefined) {
        updates[key] =
          key === "rentalPrice" || key === "availableQuantity"
            ? Number(req.body[key])
            : req.body[key];
      }
    }
    updates.updatedAt = new Date();

    await equipmentCollection.updateOne({ _id: new ObjectId(id) }, { $set: updates });
    const updated = await equipmentCollection.findOne({ _id: new ObjectId(id) });

    res.json({ message: "Equipment updated successfully", equipment: updated });
  } catch (error) {
    res.status(500).json({ message: "Failed to update equipment", error: error.message });
  }
});

// Admin: Approve or Reject equipment
router.patch("/:id/status", verifyToken, verifyAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!["pending", "approved", "rejected"].includes(status)) {
      return res.status(400).json({ message: "Invalid status value" });
    }

    const { equipmentCollection } = getCollections();
    const result = await equipmentCollection.updateOne(
      { _id: new ObjectId(id) },
      { $set: { status, updatedAt: new Date() } }
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({ message: "Equipment not found" });
    }

    res.json({ message: `Equipment marked as ${status}` });
  } catch (error) {
    res.status(500).json({ message: "Failed to update status", error: error.message });
  }
});

// Owner or Admin: Delete equipment
router.delete("/:id", verifyToken, verifyOwnerOrAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    if (!ObjectId.isValid(id)) return res.status(400).json({ message: "Invalid ID" });

    const { equipmentCollection } = getCollections();
    const existing = await equipmentCollection.findOne({ _id: new ObjectId(id) });
    if (!existing) return res.status(404).json({ message: "Equipment not found" });

    if (req.user.role === "owner" && existing.ownerEmail !== req.user.email) {
      return res.status(403).json({ message: "Forbidden: You can only delete your own equipment" });
    }

    await equipmentCollection.deleteOne({ _id: new ObjectId(id) });
    res.json({ message: "Equipment deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: "Failed to delete equipment", error: error.message });
  }
});

export default router;