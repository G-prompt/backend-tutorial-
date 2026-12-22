const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const AppError = require("../errors/AppError");
const User = require("../models/User");
const { getConfig } = require("../config/env");

function serializeUser(user) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt
  };
}

async function registerUser({ name, email, password }) {
  const passwordHash = await bcrypt.hash(password, 12);
  const user = await User.create({ name, email, passwordHash });
  return serializeUser(user);
}

async function authenticateUser(email, password) {
  const user = await User.findOne({ email }).select("+passwordHash");
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new AppError(401, "UNAUTHORIZED", "Invalid email or password");
  }

  const accessToken = jwt.sign(
    { sub: user._id.toString() },
    getConfig().JWT_SECRET,
    { algorithm: "HS256", expiresIn: getConfig().JWT_EXPIRES_IN }
  );
  return { user: serializeUser(user), accessToken };
}

module.exports = { registerUser, authenticateUser, serializeUser };
