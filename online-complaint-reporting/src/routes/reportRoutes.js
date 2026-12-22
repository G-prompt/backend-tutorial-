const express = require("express");
const verifyAuth = require("../middleware/verifyAuth");
const authorizeRoles = require("../middleware/authorizeRoles");
const validate = require("../middleware/validate");
const {
  createReportSchema,
  updateReportSchema,
  updateReportStatusSchema,
  reportQuerySchema
} = require("../validation/schemas");
const {
  createReport,
  listReports,
  getReport,
  updateReport,
  updateReportStatus
} = require("../services/reportService");

const router = express.Router();

router.use(verifyAuth);

router.post("/", validate(createReportSchema), async (req, res) => {
  const report = await createReport(req.user, req.body);
  res.status(201).json({ success: true, data: { report } });
});

router.get("/", validate(reportQuerySchema, "query"), async (req, res) => {
  const result = await listReports(req.user, req.validatedQuery);
  res.json({ success: true, data: result });
});

router.get("/:id", async (req, res) => {
  const report = await getReport(req.user, req.params.id);
  res.json({ success: true, data: { report } });
});

router.patch("/:id/status", authorizeRoles("admin"), validate(updateReportStatusSchema), async (req, res) => {
  const report = await updateReportStatus(req.user, req.params.id, req.body);
  res.json({ success: true, data: { report } });
});

router.patch("/:id", validate(updateReportSchema), async (req, res) => {
  const report = await updateReport(req.user, req.params.id, req.body);
  res.json({ success: true, data: { report } });
});

module.exports = router;
