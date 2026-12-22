const express = require("express");
const { registerUser, authenticateUser } = require("../services/userService");
const validate = require("../middleware/validate");
const { registerSchema, loginSchema } = require("../validation/schemas");

const router = express.Router();

router.post("/register", validate(registerSchema), async (req, res) => {
  const user = await registerUser(req.body);
  res.status(201).json({ success: true, data: { user } });
});

router.post("/login", validate(loginSchema), async (req, res) => {
  const session = await authenticateUser(req.body.email, req.body.password);
  res.json({ success: true, data: session });
});

module.exports = router;
