const fs = require("fs");
const path = require("path");
const dotenv = require("dotenv");
const connectDB = require("./config/db");
const Restaurant = require("./models/Restaurant");
const Food = require("./models/Food");

dotenv.config();

// RFC-4180 compliant CSV parser (handles quoted fields containing commas)
function parseCSV(filePath) {
  const raw = fs.readFileSync(filePath, "utf-8").replace(/\r\n/g, "\n").trim();
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    const next = raw[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ",") {
        row.push(field.trim());
        field = "";
      } else if (ch === "\n") {
        row.push(field.trim());
        rows.push(row);
        row = [];
        field = "";
      } else {
        field += ch;
      }
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field.trim());
    rows.push(row);
  }

  const headers = rows[0];
  return rows
    .slice(1)
    .filter((r) => r.length > 1 && r[0])
    .map((r) => {
      const obj = {};
      headers.forEach((h, idx) => {
        obj[h] = r[idx] !== undefined ? r[idx] : "";
      });
      return obj;
    });
}

const seedData = async () => {
  try {
    await connectDB();

    const restaurantsPath = path.join(__dirname, "data", "restaurants_clean.csv");
    const foodsPath = path.join(__dirname, "data", "food_menu_clean.csv");

    const restaurantRows = parseCSV(restaurantsPath);
    const foodRows = parseCSV(foodsPath);

    // Group menu rows by restaurant_id to derive cuisines & average costForTwo
    const foodsByRestCode = new Map();
    for (const f of foodRows) {
      if (!foodsByRestCode.has(f.restaurant_id)) {
        foodsByRestCode.set(f.restaurant_id, []);
      }
      foodsByRestCode.get(f.restaurant_id).push(f);
    }

    // Clear existing collections
    await Food.deleteMany();
    await Restaurant.deleteMany();

    // Map CSV restaurant_id (e.g., "R001") -> created MongoDB Restaurant doc
    const restaurantIdMap = new Map();

    for (const r of restaurantRows) {
      const menuForRest = foodsByRestCode.get(r.restaurant_id) || [];

      // Derive unique cuisines from this outlet's menu items (fallback to restaurant_type)
      const derivedCuisines = [
        ...new Set(menuForRest.map((m) => m.cuisine).filter(Boolean)),
      ];
      const cuisines =
        derivedCuisines.length > 0
          ? derivedCuisines
          : [r.restaurant_type || "Multi-cuisine"];

      // Compute realistic costForTwo from average menu price * 2 (default 200)
      const avgPrice =
        menuForRest.length > 0
          ? menuForRest.reduce((sum, m) => sum + (Number(m.price_inr) || 0), 0) /
            menuForRest.length
          : 100;
      const costForTwo = Math.max(100, Math.round((avgPrice * 2) / 10) * 10);

      const prepTime =
        Number(r.average_preparation_time_min) ||
        Math.round(Number(r.menu_avg_preparation_time_min)) ||
        15;

      const cleanAddress = r.campus_location
        ? r.campus_location.replace(/\s*-\s*exact location to be verified/i, "")
        : "MNNIT Campus";

      const createdRest = await Restaurant.create({
        name: r.restaurant_name,
        description: `${r.restaurant_type} at ${cleanAddress}`,
        cuisine: cuisines,
        address: cleanAddress,
        city: "Prayagraj",
        rating: Number(r.average_rating) || 4.2,
        deliveryTime: prepTime + 10,
        costForTwo,
        isOpen: String(r.is_active).toLowerCase() === "true",
      });

      restaurantIdMap.set(r.restaurant_id, createdRest);
    }

    // Build Food documents linked to the newly created Restaurant ObjectIds
    const foodDocs = [];
    for (const f of foodRows) {
      const parentRestaurant = restaurantIdMap.get(f.restaurant_id);
      if (!parentRestaurant) continue;

      const moodTags = f.mood_tags
        ? f.mood_tags.split("|").map((t) => t.trim()).filter(Boolean)
        : [];
      const flavourTags = f.flavour_tags
        ? f.flavour_tags.split("|").map((t) => t.trim()).filter(Boolean)
        : [];

      const dietary = String(f.dietary_type).toLowerCase();
      const isVeg =
        dietary === "vegetarian" ||
        dietary === "vegan" ||
        dietary === "veg";

      const descParts = [];
      if (f.portion_size) descParts.push(`${f.portion_size} portion`);
      if (f.ingredients) descParts.push(`Ingredients: ${f.ingredients}`);
      if (f.calorie_estimate_kcal) descParts.push(`${f.calorie_estimate_kcal} kcal`);

      foodDocs.push({
        restaurant: parentRestaurant._id,
        name: f.food_name,
        description: descParts.join(" • "),
        price: Number(f.price_inr) || 100,
        category: f.food_category || "Main Course",
        isVeg,
        moodTags: [...new Set([...moodTags, ...flavourTags])],
        rating: 4.2,
        isAvailable: String(f.availability).toLowerCase() === "true",
      });
    }

    const insertedFoods = await Food.insertMany(foodDocs);

    console.log(
      `Seeded ${restaurantIdMap.size} MNNIT restaurants and ${insertedFoods.length} menu items!`
    );

    // Print 3 sample IDs so you can immediately copy-paste them into Postman
    const sampleRest = restaurantIdMap.get("R001");
    const sampleFoods = insertedFoods
      .filter((item) => String(item.restaurant) === String(sampleRest._id))
      .slice(0, 3);

    console.log("\n--- Ready-to-Use Demo IDs (Cafe '96) ---");
    console.log(`Restaurant ID: ${sampleRest._id}`);
    sampleFoods.forEach((item) => {
      console.log(`Food: ${item.name} (₹${item.price}) -> ID: ${item._id}`);
    });

    process.exit(0);
  } catch (error) {
    console.error(`Seeding Error: ${error.message}`);
    process.exit(1);
  }
};

seedData();