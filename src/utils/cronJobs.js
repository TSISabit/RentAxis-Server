import cron from "node-cron";
import { ObjectId } from "mongodb";
import { getCollections } from "../config/db.js";

export function startBookingStatusCron() {
  // Runs every hour at minute 0
  cron.schedule("0 * * * *", async () => {
    try {
      const { bookingsCollection, equipmentCollection } = getCollections();
      const now = new Date();

      const expiredBookings = await bookingsCollection
        .find({
          bookingStatus: "confirmed",
          endDate: { $lt: now },
        })
        .toArray();

      for (const booking of expiredBookings) {
        await bookingsCollection.updateOne(
          { _id: booking._id },
          { $set: { bookingStatus: "completed", completedAt: now } }
        );
        await equipmentCollection.updateOne(
          { _id: new ObjectId(booking.equipmentId) },
          { $inc: { availableQuantity: booking.quantity } }
        );
      }

      if (expiredBookings.length > 0) {
        console.log(`⏰ Cron: Auto-completed ${expiredBookings.length} expired rental(s).`);
      }
    } catch (error) {
      console.error("Cron job error:", error.message);
    }
  });
}