// Usage (from backend_b):  node makeAdmin.js user@example.com
require("dotenv").config();
const connectDB = require("./config/db");
const User = require("./models/User");

const run = async () => {
  const email = (process.argv[2] || "").toLowerCase();

  if (!email) {
    console.log("Please give an email: node makeAdmin.js user@example.com");
    process.exit(1);
  }

  await connectDB();

  const user = await User.findOneAndUpdate(
    { email },
    { role: "admin" },
    { new: true }
  );

  if (!user) {
    console.log(`No user found with email ${email}. Register first.`);
    process.exit(1);
  }

  console.log(`${user.email} is now an admin.`);
  process.exit(0);
};

run().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
