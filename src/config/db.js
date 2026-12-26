import { MongoClient, ServerApiVersion } from "mongodb";
import dotenv from "dotenv";

dotenv.config();

const uri = process.env.MONGODB_URI;
if (!uri) {
  throw new Error("MONGODB_URI is missing in environment variables");
}

const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
});

let dbInstance = null;

export async function connectDB() {
  if (dbInstance) return dbInstance;
  await client.connect();
  dbInstance = client.db(process.env.DB_NAME || "rentaxisDB");
  console.log("✅ Connected to MongoDB:", dbInstance.databaseName);
  return dbInstance;
}

export function getCollections() {
  if (!dbInstance) {
    throw new Error("Database not initialized. Call connectDB() first.");
  }
  return {
    usersCollection: dbInstance.collection("users"),
    equipmentCollection: dbInstance.collection("equipment"),
    bookingsCollection: dbInstance.collection("bookings"),
    paymentsCollection: dbInstance.collection("payments"),
    favoritesCollection: dbInstance.collection("favorites"),
    reviewsCollection: dbInstance.collection("reviews"),
  };
}