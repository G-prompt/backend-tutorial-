const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const { z } = require("zod");
const { getConfig } = require("../src/config/env");
const User = require("../src/models/User");

const adminSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().toLowerCase().email().max(254),
  password: z.string().min(12).max(72)
    .refine((value) => Buffer.byteLength(value, "utf8") <= 72, "Password must be at most 72 bytes")
});

async function createAdmin() {
  const { name, email, password } = adminSchema.parse({
    name: process.env.ADMIN_NAME,
    email: process.env.ADMIN_EMAIL,
    password: process.env.ADMIN_PASSWORD
  });

  await mongoose.connect(getConfig().MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw new Error("An account with ADMIN_EMAIL already exists; no role changes were made");
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await User.create({ name, email, passwordHash, role: "admin" });
  console.log(`Created administrator account ${user.email} (${user._id})`);
}

createAdmin()
  .catch((error) => {
    console.error("Failed to create administrator account", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
  });
