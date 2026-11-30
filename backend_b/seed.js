const dotenv = require("dotenv");
const connectDB = require("./config/db");
const Restaurant = require("./models/Restaurant");
const Food = require("./models/Food");

dotenv.config();

const seedData = async () => {
  try {
    await connectDB();

    // Clear existing data to avoid duplicates
    await Food.deleteMany();
    await Restaurant.deleteMany();

    // Insert sample restaurants
    const restaurants = await Restaurant.insertMany([
      {
        name: "Spice Route Kitchen",
        description: "Authentic North Indian curries, biryanis, and tandoori platters.",
        cuisine: ["North Indian", "Mughlai", "Biryani"],
        address: "Connaught Place, Block B",
        city: "Delhi",
        rating: 4.6,
        deliveryTime: 30,
        costForTwo: 500,
        isOpen: true,
      },
      {
        name: "Green Bowl Cafe",
        description: "Fresh smoothie bowls, wraps, and healthy protein meals.",
        cuisine: ["Healthy", "Continental", "Salads"],
        address: "Hauz Khas Village",
        city: "Delhi",
        rating: 4.5,
        deliveryTime: 25,
        costForTwo: 400,
        isOpen: true,
      },
      {
        name: "Midnight Wok",
        description: "Fiery Indo-Chinese noodles, momos, and late-night cravings.",
        cuisine: ["Chinese", "Asian", "Fast Food"],
        address: "Sector 18",
        city: "Noida",
        rating: 4.3,
        deliveryTime: 35,
        costForTwo: 350,
        isOpen: true,
      },
    ]);

    // Insert sample foods linked to the created restaurants
    await Food.insertMany([
      {
        restaurant: restaurants[0]._id,
        name: "Paneer Tikka Masala",
        description: "Char-grilled cottage cheese cubes in rich spiced tomato gravy.",
        price: 260,
        category: "Main Course",
        isVeg: true,
        moodTags: ["Spicy", "Comfort"],
      },
      {
        restaurant: restaurants[0]._id,
        name: "Hyderabadi Chicken Dum Biryani",
        description: "Aromatic basmati rice slow-cooked with marinated chicken and saffron.",
        price: 320,
        category: "Main Course",
        isVeg: false,
        moodTags: ["Spicy", "Comfort", "Celebration"],
      },
      {
        restaurant: restaurants[1]._id,
        name: "Avocado Quinoa Power Bowl",
        description: "Nutrient-packed quinoa with avocado, roasted chickpeas, and lemon dressing.",
        price: 240,
        category: "Mains",
        isVeg: true,
        moodTags: ["Healthy", "Light"],
      },
      {
        restaurant: restaurants[2]._id,
        name: "Chilli Garlic Hakka Noodles",
        description: "Wok-tossed noodles with crunchy veggies and fiery Schezwan sauce.",
        price: 180,
        category: "Noodles",
        isVeg: true,
        moodTags: ["Spicy", "Late Night", "Budget"],
      },
    ]);

    console.log("Database seeded successfully with sample restaurants & foods!");
    process.exit();
  } catch (error) {
    console.error(`Seeding Error: ${error.message}`);
    process.exit(1);
  }
};

seedData();