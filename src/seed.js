import bcrypt from "bcryptjs";
import dotenv from "dotenv";
import { connectDB, getCollections } from "./config/db.js";

dotenv.config();

async function seed() {
  await connectDB();
  const { usersCollection, equipmentCollection, reviewsCollection } = getCollections();

  // 1. Seed Default Users (Admin, Owner, Customer)
  const defaultUsers = [
    {
      name: "Admin Coordinator",
      email: "admin@rentaxis.com",
      password: await bcrypt.hash("Admin123", 10),
      photo: "https://images.unsplash.com/photo-1560250097-0b93528c311a?w=200",
      phone: "+8801711000001",
      address: "Banani, Dhaka",
      role: "admin",
      provider: "credentials",
      createdAt: new Date(),
    },
    {
      name: "Rafiqul Machinery",
      email: "owner@rentaxis.com",
      password: await bcrypt.hash("Owner123", 10),
      photo: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200",
      phone: "+8801711000002",
      address: "Tejgaon Industrial Area, Dhaka",
      role: "owner",
      provider: "credentials",
      createdAt: new Date(),
    },
    {
      name: "Nadia Rahman",
      email: "customer@rentaxis.com",
      password: await bcrypt.hash("Customer123", 10),
      photo: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200",
      phone: "+8801711000003",
      address: "Dhanmondi, Dhaka",
      role: "customer",
      provider: "credentials",
      createdAt: new Date(),
    },
  ];

  for (const u of defaultUsers) {
    await usersCollection.updateOne({ email: u.email }, { $setOnInsert: u }, { upsert: true });
  }

  const owner = await usersCollection.findOne({ email: "owner@rentaxis.com" });

  // 2. Seed 8 Approved Equipment Items
  const existingEqCount = await equipmentCollection.countDocuments();
  if (existingEqCount === 0) {
    await equipmentCollection.insertMany([
      {
        name: "CAT 308 CR Mini Excavator",
        description: "Compact hydraulic excavator ideal for urban trenching, foundation digging, and landscaping projects.",
        category: "Construction Equipment",
        location: "Dhaka, Bangladesh",
        rentalPrice: 185,
        rentalType: "Daily",
        availableQuantity: 3,
        condition: "Excellent",
        brand: "Caterpillar",
        model: "308 CR",
        image: "https://images.unsplash.com/photo-1581094288338-2314dddb7ece?w=800",
        terms: "Certified operator required. Fuel not included. Security inspection upon return.",
        status: "approved",
        ownerId: owner._id.toString(),
        ownerName: owner.name,
        ownerEmail: owner.email,
        createdAt: new Date(),
      },
      {
        name: "Sony FX6 Full-Frame Cinema Camera",
        description: "4K 120p full-frame cinema camera kit with 24-70mm GM lens, dual batteries, and carbon tripod.",
        category: "Photography Equipment",
        location: "Gulshan, Dhaka",
        rentalPrice: 95,
        rentalType: "Daily",
        availableQuantity: 4,
        condition: "Like New",
        brand: "Sony",
        model: "ILME-FX6V",
        image: "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=800",
        terms: "Valid national ID required. Lens caps and carrying case must be returned intact.",
        status: "approved",
        ownerId: owner._id.toString(),
        ownerName: owner.name,
        ownerEmail: owner.email,
        createdAt: new Date(),
      },
      {
        name: "Isuzu NPR 4-Ton Cargo Truck",
        description: "Reliable commercial box truck for event logistics, office relocation, and heavy warehouse freight.",
        category: "Vehicles & Transportation",
        location: "Chattogram, Bangladesh",
        rentalPrice: 480,
        rentalType: "Weekly",
        availableQuantity: 2,
        condition: "Good",
        brand: "Isuzu",
        model: "NPR-HD",
        image: "https://images.unsplash.com/photo-1519003722824-194d4455a60c?w=800",
        terms: "Valid commercial driving license required. Toll fees borne by renter.",
        status: "approved",
        ownerId: owner._id.toString(),
        ownerName: owner.name,
        ownerEmail: owner.email,
        createdAt: new Date(),
      },
      {
        name: "John Deere 5050D Utility Tractor",
        description: "50 HP heavy-duty agricultural tractor equipped with rotary tiller attachment for large-scale farming.",
        category: "Agriculture Equipment",
        location: "Bogura, Bangladesh",
        rentalPrice: 120,
        rentalType: "Daily",
        availableQuantity: 3,
        condition: "Excellent",
        brand: "John Deere",
        model: "5050D",
        image: "https://images.unsplash.com/photo-1592982537447-7440770cbfc9?w=800",
        terms: "Clean equipment before return. Hydraulic maintenance covered by owner.",
        status: "approved",
        ownerId: owner._id.toString(),
        ownerName: owner.name,
        ownerEmail: owner.email,
        createdAt: new Date(),
      },
      {
        name: "Epson EB-L1070U 7000-Lumen Projector",
        description: "High-brightness laser venue projector suitable for conferences, seminars, and outdoor screenings.",
        category: "Electronics",
        location: "Uttara, Dhaka",
        rentalPrice: 75,
        rentalType: "Daily",
        availableQuantity: 5,
        condition: "Like New",
        brand: "Epson",
        model: "EB-L1070U",
        image: "https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?w=800",
        terms: "Indoor or covered outdoor use only. Includes HDMI cables and flight case.",
        status: "approved",
        ownerId: owner._id.toString(),
        ownerName: owner.name,
        ownerEmail: owner.email,
        createdAt: new Date(),
      },
      {
        name: "JBL VRX932LA Line Array Sound System",
        description: "Complete concert-grade PA system with 4 array tops, dual 18-inch subwoofers, and digital mixer.",
        category: "Event Equipment",
        location: "Mirpur, Dhaka",
        rentalPrice: 240,
        rentalType: "Daily",
        availableQuantity: 2,
        condition: "Excellent",
        brand: "JBL Professional",
        model: "VRX932LA-1",
        image: "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=800",
        terms: "Setup technician optional. Keep protected from rain and moisture.",
        status: "approved",
        ownerId: owner._id.toString(),
        ownerName: owner.name,
        ownerEmail: owner.email,
        createdAt: new Date(),
      },
      {
        name: "Honda EU7000iS Silent Inverter Generator",
        description: "7000W ultra-quiet fuel-injected inverter generator for film sets, medical camps, and backup power.",
        category: "Construction Equipment",
        location: "Sylhet, Bangladesh",
        rentalPrice: 65,
        rentalType: "Daily",
        availableQuantity: 6,
        condition: "Excellent",
        brand: "Honda",
        model: "EU7000iS",
        image: "https://images.unsplash.com/photo-1504328345606-18bbc8c9d7d1?w=800",
        terms: "Use unleaded petrol only. Return with full tank.",
        status: "approved",
        ownerId: owner._id.toString(),
        ownerName: owner.name,
        ownerEmail: owner.email,
        createdAt: new Date(),
      },
      {
        name: "DJI Inspire 3 8K Cinema Drone",
        description: "Full-frame 8K aerial cinematography drone with dual-operator controllers and 6 TB51 batteries.",
        category: "Photography Equipment",
        location: "Banani, Dhaka",
        rentalPrice: 890,
        rentalType: "Weekly",
        availableQuantity: 2,
        condition: "Like New",
        brand: "DJI",
        model: "Inspire 3",
        image: "https://images.unsplash.com/photo-1473968512647-3e447244af8f?w=800",
        terms: "Licensed drone pilot required. No-fly zone compliance is renter responsibility.",
        status: "approved",
        ownerId: owner._id.toString(),
        ownerName: owner.name,
        ownerEmail: owner.email,
        createdAt: new Date(),
      },
    ]);
  }

  // 3. Seed 4 Customer Reviews
  const existingReviews = await reviewsCollection.countDocuments();
  if (existingReviews === 0) {
    await reviewsCollection.insertMany([
      {
        customerName: "Tanvir Ahmed",
        customerPhoto: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150",
        rating: 5,
        comment: "Rented the Sony FX6 kit for a commercial shoot. Pickup was seamless and the gear was spotless.",
        createdAt: new Date(),
      },
      {
        customerName: "Farhana Kabir",
        customerPhoto: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150",
        rating: 5,
        comment: "Transparent pricing and instant Stripe confirmation. Saved us huge upfront capital on our event sound system.",
        createdAt: new Date(),
      },
      {
        customerName: "Mahmudul Hasan",
        customerPhoto: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150",
        rating: 4,
        comment: "The CAT mini excavator arrived right on schedule. Great communication with the verified owner.",
        createdAt: new Date(),
      },
      {
        customerName: "Sadia Afrin",
        customerPhoto: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150",
        rating: 5,
        comment: "Best platform for short-term industrial and tech rentals. The dashboard makes tracking invoices effortless.",
        createdAt: new Date(),
      },
    ]);
  }

  console.log("✅ Database seeded successfully!");
  console.log("   Admin:    admin@rentaxis.com / Admin123");
  console.log("   Owner:    owner@rentaxis.com / Owner123");
  console.log("   Customer: customer@rentaxis.com / Customer123");
  process.exit(0);
}

seed().catch((err) => {
  console.error("❌ Seeding failed:", err);
  process.exit(1);
});