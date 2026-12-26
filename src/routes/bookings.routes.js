import express from "express";
import Stripe from "stripe";
import { ObjectId } from "mongodb";
import { getCollections } from "../config/db.js";
import {
  verifyToken,
  verifyRenter,
  verifyOwner,
  verifyAdmin,
  verifyOwnerOrAdmin,
} from "../middlewares/auth.js";

const router = express.Router();
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || "sk_test_placeholder");

function calculateTotalPrice(rentalPrice, rentalType, startDate, endDate, quantity) {
  const start = new Date(startDate);
  const end = new Date(endDate);
  const diffMs = end.getTime() - start.getTime();
  const days = Math.max(1, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));

  let units = days;
  if (rentalType === "Weekly") units = Math.max(1, Math.ceil(days / 7));
  if (rentalType === "Monthly") units = Math.max(1, Math.ceil(days / 30));

  return {
    days,
    totalAmount: Number((rentalPrice * units * quantity).toFixed(2)),
  };
}

// Create Booking & Stripe Checkout Session
router.post("/create-checkout-session", verifyToken, verifyRenter, async (req, res) => {
  try {
    const {
      equipmentId,
      startDate,
      endDate,
      quantity,
      contactNumber,
      deliveryAddress,
      notes,
    } = req.body;

    if (!equipmentId || !startDate || !endDate || !quantity || !contactNumber || !deliveryAddress) {
      return res.status(400).json({ message: "All required booking fields must be provided" });
    }

    const reqQty = Number(quantity);
    if (reqQty < 1) {
      return res.status(400).json({ message: "Quantity must be at least 1" });
    }

    const { equipmentCollection, bookingsCollection } = getCollections();
    const equipment = await equipmentCollection.findOne({ _id: new ObjectId(equipmentId) });

    if (!equipment || equipment.status !== "approved") {
      return res.status(404).json({ message: "Equipment is not available for rent" });
    }

    if (equipment.availableQuantity < reqQty) {
      return res.status(400).json({
        message: `Only ${equipment.availableQuantity} unit(s) currently available`,
      });
    }

    const { days, totalAmount } = calculateTotalPrice(
      equipment.rentalPrice,
      equipment.rentalType,
      startDate,
      endDate,
      reqQty
    );

    const newBooking = {
      equipmentId: equipment._id.toString(),
      equipmentName: equipment.name,
      equipmentImage: equipment.image,
      equipmentCategory: equipment.category,
      ownerId: equipment.ownerId,
      ownerName: equipment.ownerName,
      ownerEmail: equipment.ownerEmail,
      customerId: req.user.id,
      customerName: req.user.name,
      customerEmail: req.user.email,
      startDate: new Date(startDate),
      endDate: new Date(endDate),
      durationDays: days,
      quantity: reqQty,
      contactNumber,
      deliveryAddress,
      notes: notes || "",
      totalAmount,
      paymentStatus: "unpaid",
      bookingStatus: "pending",
      createdAt: new Date(),
    };

    const insertResult = await bookingsCollection.insertOne(newBooking);
    const bookingId = insertResult.insertedId.toString();

    const clientUrl = process.env.CLIENT_URL || "http://localhost:3000";

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      mode: "payment",
      customer_email: req.user.email,
      line_items: [
        {
          price_data: {
            currency: "usd",
            product_data: {
              name: `${equipment.name} (${days} day${days > 1 ? "s" : ""})`,
              description: `Qty: ${reqQty} • ${equipment.rentalType} Rental`,
              images: equipment.image?.startsWith("http") ? [equipment.image] : [],
            },
            unit_amount: Math.round(totalAmount * 100),
          },
          quantity: 1,
        },
      ],
      metadata: {
        bookingId,
        equipmentId: equipment._id.toString(),
        customerEmail: req.user.email,
      },
      success_url: `${clientUrl}/payment/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${clientUrl}/equipment/${equipment._id.toString()}?cancelled=true`,
    });

    await bookingsCollection.updateOne(
      { _id: insertResult.insertedId },
      { $set: { stripeSessionId: session.id } }
    );

    res.status(201).json({
      url: session.url,
      sessionId: session.id,
      bookingId,
    });
  } catch (error) {
    res.status(500).json({ message: "Failed to initiate payment", error: error.message });
  }
});

// Verify Stripe Session & Finalize Payment + Booking Record
router.post("/verify-payment", verifyToken, async (req, res) => {
  try {
    const { sessionId } = req.body;
    if (!sessionId) return res.status(400).json({ message: "Session ID is required" });

    const session = await stripe.checkout.sessions.retrieve(sessionId);
    if (session.payment_status !== "paid") {
      return res.status(400).json({ message: "Payment not completed" });
    }

    const bookingId = session.metadata?.bookingId;
    const { bookingsCollection, paymentsCollection, equipmentCollection } = getCollections();

    const booking = await bookingsCollection.findOne({ _id: new ObjectId(bookingId) });
    if (!booking) return res.status(404).json({ message: "Booking not found" });

    // Idempotency check: avoid double processing if page reloads
    if (booking.paymentStatus === "paid") {
      const existingPayment = await paymentsCollection.findOne({ stripeSessionId: sessionId });
      return res.json({
        message: "Payment already verified",
        booking,
        payment: existingPayment,
      });
    }

    await bookingsCollection.updateOne(
      { _id: booking._id },
      {
        $set: {
          paymentStatus: "paid",
          bookingStatus: "confirmed",
          transactionId: session.payment_intent || session.id,
          paidAt: new Date(),
        },
      }
    );

    // Decrement available equipment quantity
    await equipmentCollection.updateOne(
      { _id: new ObjectId(booking.equipmentId), availableQuantity: { $gte: booking.quantity } },
      { $inc: { availableQuantity: -booking.quantity } }
    );

    const paymentDoc = {
      bookingId: booking._id.toString(),
      equipmentId: booking.equipmentId,
      equipmentName: booking.equipmentName,
      customerEmail: booking.customerEmail,
      ownerEmail: booking.ownerEmail,
      amount: booking.totalAmount,
      currency: session.currency || "usd",
      stripeSessionId: session.id,
      transactionId: session.payment_intent || session.id,
      status: "paid",
      createdAt: new Date(),
    };

    await paymentsCollection.insertOne(paymentDoc);
    const updatedBooking = await bookingsCollection.findOne({ _id: booking._id });

    res.json({
      message: "Payment verified and booking confirmed",
      booking: updatedBooking,
      payment: paymentDoc,
    });
  } catch (error) {
    res.status(500).json({ message: "Payment verification failed", error: error.message });
  }
});

// Customer: My Rentals (with Pagination)
router.get("/my-rentals", verifyToken, verifyRenter, async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.max(1, parseInt(req.query.limit, 10) || 8);
    const skip = (page - 1) * limit;

    const { bookingsCollection } = getCollections();
    const query = { customerEmail: req.user.email };

    const [bookings, total] = await Promise.all([
      bookingsCollection.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit).toArray(),
      bookingsCollection.countDocuments(query),
    ]);

    res.json({
      bookings,
      pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch rentals", error: error.message });
  }
});

// Owner: My Equipment Rentals
router.get("/owner-rentals", verifyToken, verifyOwner, async (req, res) => {
  try {
    const { bookingsCollection } = getCollections();
    const bookings = await bookingsCollection
      .find({ ownerEmail: req.user.email })
      .sort({ createdAt: -1 })
      .toArray();
    res.json({ bookings });
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch owner rentals", error: error.message });
  }
});

// Admin: All Rentals
router.get("/admin/all", verifyToken, verifyAdmin, async (req, res) => {
  try {
    const { bookingsCollection } = getCollections();
    const bookings = await bookingsCollection.find({}).sort({ createdAt: -1 }).toArray();
    res.json({ bookings });
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch all rentals", error: error.message });
  }
});

// Owner or Admin: Update booking status
router.patch("/:id/status", verifyToken, verifyOwnerOrAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { bookingStatus } = req.body;

    if (!["pending", "confirmed", "completed", "cancelled"].includes(bookingStatus)) {
      return res.status(400).json({ message: "Invalid booking status" });
    }

    const { bookingsCollection, equipmentCollection } = getCollections();
    const existing = await bookingsCollection.findOne({ _id: new ObjectId(id) });
    if (!existing) return res.status(404).json({ message: "Booking not found" });

    if (req.user.role === "owner" && existing.ownerEmail !== req.user.email) {
      return res.status(403).json({ message: "Forbidden: Not your equipment booking" });
    }

    // Restore stock when transitioning from confirmed -> completed or cancelled
    if (
      existing.bookingStatus === "confirmed" &&
      (bookingStatus === "completed" || bookingStatus === "cancelled")
    ) {
      await equipmentCollection.updateOne(
        { _id: new ObjectId(existing.equipmentId) },
        { $inc: { availableQuantity: existing.quantity } }
      );
    }

    await bookingsCollection.updateOne(
      { _id: existing._id },
      { $set: { bookingStatus, updatedAt: new Date() } }
    );

    res.json({ message: `Booking status updated to ${bookingStatus}` });
  } catch (error) {
    res.status(500).json({ message: "Failed to update booking status", error: error.message });
  }
});

export default router;