const express = require("express");
const verifyAuth = require("../middleware/verifyAuth");
const { serializeUser } = require("../services/userService");

const router = express.Router();

router.get("/me", verifyAuth, (req, res) => {
  res.json({ success: true, data: { user: serializeUser(req.user) } });
});

module.exports = router;
