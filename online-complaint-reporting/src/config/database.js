const mongoose = require("mongoose");
const { getConfig } = require("./env");

async function connectDatabase() {
  const { MONGODB_URI } = getConfig();
  await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
  return mongoose.connection;
}

function isDatabaseConnected() {
  return mongoose.connection.readyState === 1;
}

module.exports = { connectDatabase, isDatabaseConnected };
