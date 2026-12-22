const app = require("./app");
const { getConfig } = require("./config/env");
const { connectDatabase } = require("./config/database");

async function start() {
  const { PORT } = getConfig();
  await connectDatabase();
  app.listen(PORT, () => {
    console.log(`Complaint Reporting API listening on http://localhost:${PORT}`);
  });
}

if (require.main === module) {
  start().catch((error) => {
    console.error("Failed to start Complaint Reporting API", error);
    process.exitCode = 1;
  });
}

module.exports = { start };
