import express from "express";
import { getCollections } from "../config/db.js";
import { verifyToken, verifyAdmin, verifyOwner } from "../middlewares/auth.js";

const router = express.Router();

const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// Admin Analytics
router.get("/admin", verifyToken, verifyAdmin, async (req, res) => {
  try {
    const {
      usersCollection,
      equipmentCollection,
      bookingsCollection,
      paymentsCollection,
    } = getCollections();

    const [
      totalUsers,
      totalEquipment,
      pendingApprovals,
      totalBookings,
      completedRentals,
      revenueAgg,
      monthlyBookingsAgg,
      categoryBreakdown,
    ] = await Promise.all([
      usersCollection.countDocuments(),
      equipmentCollection.countDocuments(),
      equipmentCollection.countDocuments({ status: "pending" }),
      bookingsCollection.countDocuments(),
      bookingsCollection.countDocuments({ bookingStatus: "completed" }),
      paymentsCollection
        .aggregate([
          { $match: { status: "paid" } },
          { $group: { _id: null, totalRevenue: { $sum: "$amount" } } },
        ])
        .toArray(),
      bookingsCollection
        .aggregate([
          {
            $group: {
              _id: { month: { $month: "$createdAt" }, year: { $year: "$createdAt" } },
              bookings: { $sum: 1 },
              revenue: {
                $sum: { $cond: [{ $eq: ["$paymentStatus", "paid"] }, "$totalAmount", 0] },
              },
            },
          },
          { $sort: { "_id.year": 1, "_id.month": 1 } },
        ])
        .toArray(),
      equipmentCollection
        .aggregate([
          { $group: { _id: "$category", count: { $sum: 1 } } },
          { $project: { name: "$_id", count: 1, _id: 0 } },
        ])
        .toArray(),
    ]);

    const monthlyStats = monthlyBookingsAgg.map((item) => ({
      month: `${MONTH_NAMES[(item._id.month || 1) - 1]} ${item._id.year}`,
      bookings: item.bookings,
      revenue: Number(item.revenue.toFixed(2)),
    }));

    res.json({
      totalUsers,
      totalEquipment,
      pendingApprovals,
      totalBookings,
      completedRentals,
      totalRevenue: Number((revenueAgg[0]?.totalRevenue || 0).toFixed(2)),
      monthlyStats,
      categoryBreakdown,
    });
  } catch (error) {
    res.status(500).json({ message: "Failed to load admin analytics", error: error.message });
  }
});

// Owner Analytics
router.get("/owner", verifyToken, verifyOwner, async (req, res) => {
  try {
    const { equipmentCollection, bookingsCollection, paymentsCollection } = getCollections();
    const ownerEmail = req.user.email;

    const [
      totalListedEquipment,
      approvedEquipment,
      totalBookings,
      completedRentals,
      earningsAgg,
      monthlyEarningsAgg,
    ] = await Promise.all([
      equipmentCollection.countDocuments({ ownerEmail }),
      equipmentCollection.countDocuments({ ownerEmail, status: "approved" }),
      bookingsCollection.countDocuments({ ownerEmail }),
      bookingsCollection.countDocuments({ ownerEmail, bookingStatus: "completed" }),
      paymentsCollection
        .aggregate([
          { $match: { ownerEmail, status: "paid" } },
          { $group: { _id: null, totalEarnings: { $sum: "$amount" } } },
        ])
        .toArray(),
      paymentsCollection
        .aggregate([
          { $match: { ownerEmail, status: "paid" } },
          {
            $group: {
              _id: { month: { $month: "$createdAt" }, year: { $year: "$createdAt" } },
              earnings: { $sum: "$amount" },
              orders: { $sum: 1 },
            },
          },
          { $sort: { "_id.year": 1, "_id.month": 1 } },
        ])
        .toArray(),
    ]);

    const monthlyEarnings = monthlyEarningsAgg.map((item) => ({
      month: `${MONTH_NAMES[(item._id.month || 1) - 1]} ${item._id.year}`,
      earnings: Number(item.earnings.toFixed(2)),
      orders: item.orders,
    }));

    res.json({
      totalListedEquipment,
      approvedEquipment,
      totalBookings,
      completedRentals,
      totalEarnings: Number((earningsAgg[0]?.totalEarnings || 0).toFixed(2)),
      monthlyEarnings,
    });
  } catch (error) {
    res.status(500).json({ message: "Failed to load owner analytics", error: error.message });
  }
});

export default router;