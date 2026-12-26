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
  const baseOwner = {
    status: "approved",
    ownerId: owner._id.toString(),
    ownerName: owner.name,
    ownerEmail: owner.email,
  };

  // 2. Seed 20 Approved Equipment Items across all 6 Categories
  const sampleEquipment = [
    // --- Construction Equipment (4) ---
    {
      name: "CAT 308 CR Mini Excavator",
      description: "Compact hydraulic excavator ideal for urban trenching, foundation digging, and landscaping projects.",
      category: "Construction Equipment",
      location: "Tejgaon, Dhaka",
      rentalPrice: 185,
      rentalType: "Daily",
      availableQuantity: 3,
      condition: "Excellent",
      brand: "Caterpillar",
      model: "308 CR",
      image: "https://images.unsplash.com/photo-1581094288338-2314dddb7ece?w=800",
      terms: "Certified operator required. Fuel not included. Security inspection upon return.",
    },
    {
      name: "Honda EU7000iS Silent Inverter Generator",
      description: "7000W ultra-quiet fuel-injected inverter generator for construction sites, film sets, and backup power.",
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
    },
    {
      name: "Bosch GSH 16-30 Heavy Demolition Hammer",
      description: "41J impact energy concrete breaker with vibration control and wheeled steel carrying case.",
      category: "Construction Equipment",
      location: "Mirpur, Dhaka",
      rentalPrice: 35,
      rentalType: "Daily",
      availableQuantity: 8,
      condition: "Good",
      brand: "Bosch",
      model: "GSH 16-30",
      image: "https://images.unsplash.com/photo-1504917595217-d4dc5ebe6122?w=800",
      terms: "Includes 2 pointed chisels. Return clean after use.",
    },
    {
      name: "Genie GS-1930 Electric Scissor Lift",
      description: "19-ft working height electric scissor lift with non-marking tires for warehouse and ceiling installations.",
      category: "Construction Equipment",
      location: "Gazipur, Dhaka",
      rentalPrice: 420,
      rentalType: "Weekly",
      availableQuantity: 2,
      condition: "Like New",
      brand: "Genie",
      model: "GS-1930",
      image: "https://images.unsplash.com/photo-1541888946425-d81bb19240f5?w=800",
      terms: "Indoor flat surface use only. Charger included.",
    },

    // --- Photography Equipment (4) ---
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
    },
    {
      name: "Canon EOS R5 Commercial Photo Kit",
      description: "45MP mirrorless camera paired with RF 70-200mm f/2.8L lens, CFexpress cards, and Profoto trigger.",
      category: "Photography Equipment",
      location: "Dhanmondi, Dhaka",
      rentalPrice: 70,
      rentalType: "Daily",
      availableQuantity: 5,
      condition: "Excellent",
      brand: "Canon",
      model: "EOS R5",
      image: "https://images.unsplash.com/photo-1502920917128-1aa500764cbd?w=800",
      terms: "Sensor and lens inspected before and after rental.",
    },
    {
      name: "Aputure 600d Pro Studio LED Lighting Kit",
      description: "Daylight-balanced 600W COB LED studio light with Light Dome II softbox and heavy-duty C-stand.",
      category: "Photography Equipment",
      location: "Uttara, Dhaka",
      rentalPrice: 45,
      rentalType: "Daily",
      availableQuantity: 6,
      condition: "Excellent",
      brand: "Aputure",
      model: "LS 600d Pro",
      image: "https://images.unsplash.com/photo-1524253482453-3fed8d2fe12b?w=800",
      terms: "Allow lamp to cool before packing into rolling case.",
    },

    // --- Vehicles & Transportation (3) ---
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
    },
    {
      name: "Toyota HiAce High-Roof Cargo Van",
      description: "Spacious air-conditioned utility van suitable for production crew transport and equipment hauling.",
      category: "Vehicles & Transportation",
      location: "Mohakhali, Dhaka",
      rentalPrice: 85,
      rentalType: "Daily",
      availableQuantity: 4,
      condition: "Excellent",
      brand: "Toyota",
      model: "HiAce GL",
      image: "https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?w=800",
      terms: "Driver optional. Return with matching fuel level.",
    },
    {
      name: "Toyota 8FGU25 2.5-Ton Warehouse Forklift",
      description: "LPG-powered counterbalanced forklift with 4.5m lift mast for pallet handling and loading docks.",
      category: "Vehicles & Transportation",
      location: "Narayanganj, Dhaka",
      rentalPrice: 1250,
      rentalType: "Monthly",
      availableQuantity: 2,
      condition: "Excellent",
      brand: "Toyota",
      model: "8FGU25",
      image: "https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?w=800",
      terms: "Certified forklift operator required on site.",
    },

    // --- Agriculture Equipment (3) ---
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
    },
    {
      name: "DJI Agras T40 Agricultural Spraying Drone",
      description: "40kg payload precision crop spraying and spreading drone covering up to 21 hectares per hour.",
      category: "Agriculture Equipment",
      location: "Rajshahi, Bangladesh",
      rentalPrice: 160,
      rentalType: "Daily",
      availableQuantity: 2,
      condition: "Like New",
      brand: "DJI",
      model: "Agras T40",
      image: "https://images.unsplash.com/photo-1508614589041-895b88991e3e?w=800",
      terms: "Flush chemical tank thoroughly with clean water after every session.",
    },
    {
      name: "Kubota DC-70G Plus Combine Harvester",
      description: "High-efficiency paddy and wheat combine harvester engineered for muddy and soft soil fields.",
      category: "Agriculture Equipment",
      location: "Mymensingh, Bangladesh",
      rentalPrice: 950,
      rentalType: "Weekly",
      availableQuantity: 1,
      condition: "Good",
      brand: "Kubota",
      model: "DC-70G Plus",
      image: "https://images.unsplash.com/photo-1625246333195-78d9c38ad449?w=800",
      terms: "Includes operator training briefing. Diesel excluded.",
    },

    // --- Electronics (3) ---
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
    },
    {
      name: "Apple Mac Studio M2 Ultra Editing Workstation",
      description: "128GB unified memory, 4TB SSD workstation with Studio Display for 8K video editing and 3D rendering.",
      category: "Electronics",
      location: "Banani, Dhaka",
      rentalPrice: 320,
      rentalType: "Weekly",
      availableQuantity: 3,
      condition: "Like New",
      brand: "Apple",
      model: "Mac Studio M2 Ultra",
      image: "https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?w=800",
      terms: "Data wiped automatically upon return. Surge protector required.",
    },
    {
      name: "Blackmagic ATEM Television Studio Pro 4K",
      description: "8-input 12G-SDI live production switcher with integrated hardware control panel for multi-cam streaming.",
      category: "Electronics",
      location: "Dhanmondi, Dhaka",
      rentalPrice: 80,
      rentalType: "Daily",
      availableQuantity: 4,
      condition: "Excellent",
      brand: "Blackmagic Design",
      model: "ATEM Pro 4K",
      image: "https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?w=800",
      terms: "Includes SDI cables and protective rack case.",
    },

    // --- Event Equipment (3) ---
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
    },
    {
      name: "Chauvet Rogue R2X Beam Stage Lighting Pack",
      description: "Set of 6 motorized moving-head beam lights with DMX512 controller and aluminum truss clamps.",
      category: "Event Equipment",
      location: "Gulshan, Dhaka",
      rentalPrice: 150,
      rentalType: "Daily",
      availableQuantity: 3,
      condition: "Excellent",
      brand: "Chauvet Pro",
      model: "Rogue R2X",
      image: "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=800",
      terms: "Includes DMX cabling and road cases.",
    },
    {
      name: "P3.91 Outdoor Modular LED Video Wall (12x8 ft)",
      description: "Ultra-bright weatherproof LED display wall with Novastar video processor for concerts and corporate expos.",
      category: "Event Equipment",
      location: "Bashundhara, Dhaka",
      rentalPrice: 390,
      rentalType: "Daily",
      availableQuantity: 0,
      condition: "Like New",
      brand: "Absen",
      model: "PL3.9 Pro",
      image: "https://images.unsplash.com/photo-1505373877841-8d25f7d46678?w=800",
      terms: "Requires dedicated 3-phase power supply. Technician included.",
    },
  ];

  for (let i = 0; i < sampleEquipment.length; i++) {
    const item = sampleEquipment[i];
    await equipmentCollection.updateOne(
      { name: item.name },
      {
        $setOnInsert: {
          ...item,
          ...baseOwner,
          createdAt: new Date(Date.now() - i * 3600 * 1000),
        },
      },
      { upsert: true }
    );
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

  const totalCount = await equipmentCollection.countDocuments();
  console.log(`✅ Database seeded successfully! Total equipment in DB: ${totalCount}`);
  process.exit(0);
}

seed().catch((err) => {
  console.error("❌ Seeding failed:", err);
  process.exit(1);
});