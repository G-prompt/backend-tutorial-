const test = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");

process.env.NODE_ENV = "test";
process.env.MONGODB_URI = "mongodb://127.0.0.1:27017/complaint_reporting_test";
process.env.JWT_SECRET = "test-only-secret-that-is-long-enough-to-meet-the-minimum";

const app = require("../src/app");
const {
  createReportSchema,
  updateReportSchema,
  loginSchema
} = require("../src/validation/schemas");
const { allowedTransitions, serializeReport } = require("../src/services/reportService");
const authorizeRoles = require("../src/middleware/authorizeRoles");
const AppError = require("../src/errors/AppError");

test("registration rejects a client-supplied administrator role", async () => {
  const response = await request(app)
    .post("/api/v1/auth/register")
    .send({
      name: "Alex Reporter",
      email: "alex@example.com",
      password: "a-unique-password",
      role: "admin"
    });

  assert.equal(response.status, 400);
  assert.equal(response.body.error.code, "VALIDATION_ERROR");
});

test("registration validates required fields before database access", async () => {
  const response = await request(app)
    .post("/api/v1/auth/register")
    .send({ email: "not-an-email", password: "short" });

  assert.equal(response.status, 400);
  assert.equal(response.body.success, false);
  assert.ok(response.body.error.details.length > 0);
});

test("protected routes reject missing and malformed bearer tokens", async () => {
  const missing = await request(app).get("/api/v1/reports");
  const malformed = await request(app)
    .get("/api/v1/reports")
    .set("Authorization", "Bearer not-a-jwt");

  assert.equal(missing.status, 401);
  assert.equal(malformed.status, 401);
});

test("health endpoint reports a missing database and applies security headers", async () => {
  const response = await request(app).get("/api/v1/health");

  assert.equal(response.status, 503);
  assert.equal(response.body.error.code, "SERVICE_UNAVAILABLE");
  assert.ok(response.headers["x-content-type-options"]);
});

test("report validation rejects impossible dates and ownership overrides", () => {
  const base = {
    title: "Broken security light",
    description: "The security light by the west entrance has not worked since yesterday.",
    category: "safety",
    incidentDate: "2026-02-30"
  };

  assert.equal(createReportSchema.safeParse(base).success, false);
  assert.equal(createReportSchema.safeParse({
    ...base,
    incidentDate: "2026-02-28",
    submittedBy: "attacker-selected-id"
  }).success, false);
  assert.equal(updateReportSchema.safeParse({}).success, false);
});

test("login rejects passwords that exceed bcrypt's byte limit", () => {
  const result = loginSchema.safeParse({
    email: "alex@example.com",
    password: "é".repeat(40)
  });

  assert.equal(result.success, false);
});

test("report workflow permits only forward review transitions", () => {
  assert.deepEqual(allowedTransitions.submitted, ["in_review", "rejected"]);
  assert.deepEqual(allowedTransitions.in_review, ["resolved", "rejected"]);
  assert.deepEqual(allowedTransitions.resolved, []);
  assert.deepEqual(allowedTransitions.rejected, []);
});

test("report serialization hides administrator notes from reporters", () => {
  const id = { toString: () => "user-id" };
  const report = {
    _id: { toString: () => "report-id" },
    title: "Broken security light",
    description: "The security light by the west entrance has not worked since yesterday.",
    category: "safety",
    incidentDate: new Date("2026-12-20T00:00:00.000Z"),
    status: "in_review",
    submittedBy: id,
    reviewedBy: id,
    adminNote: "Internal review note",
    statusHistory: [{
      status: "in_review",
      changedBy: id,
      changedAt: new Date("2026-12-21T00:00:00.000Z"),
      note: "Internal review note"
    }],
    createdAt: new Date("2026-12-20T00:00:00.000Z"),
    updatedAt: new Date("2026-12-21T00:00:00.000Z")
  };

  const reporterView = serializeReport(report);
  const adminView = serializeReport(report, true);

  assert.equal("adminNote" in reporterView, false);
  assert.equal("note" in reporterView.statusHistory[0], false);
  assert.equal(adminView.adminNote, "Internal review note");
  assert.equal(adminView.statusHistory[0].note, "Internal review note");
});

test("role middleware denies a reporter on an admin-only action", () => {
  let forwardedError;
  authorizeRoles("admin")(
    { user: { role: "user" } },
    {},
    (error) => { forwardedError = error; }
  );

  assert.ok(forwardedError instanceof AppError);
  assert.equal(forwardedError.status, 403);
});
