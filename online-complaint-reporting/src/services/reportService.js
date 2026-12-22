const AppError = require("../errors/AppError");
const Report = require("../models/Report");

const allowedTransitions = {
  submitted: ["in_review", "rejected"],
  in_review: ["resolved", "rejected"],
  resolved: [],
  rejected: []
};

function serializeReport(report, includeReporter = false) {
  const submittedBy = report.submittedBy;
  const reporter = submittedBy && submittedBy.name
    ? {
        id: submittedBy._id.toString(),
        name: submittedBy.name,
        ...(includeReporter ? { email: submittedBy.email } : {})
      }
    : submittedBy.toString();

  return {
    id: report._id.toString(),
    title: report.title,
    description: report.description,
    category: report.category,
    ...(report.location ? { location: report.location } : {}),
    incidentDate: report.incidentDate.toISOString().slice(0, 10),
    status: report.status,
    submittedBy: reporter,
    reviewedBy: report.reviewedBy ? report.reviewedBy.toString() : null,
    ...(includeReporter && report.adminNote ? { adminNote: report.adminNote } : {}),
    statusHistory: report.statusHistory.map((entry) => ({
      status: entry.status,
      changedBy: entry.changedBy.toString(),
      changedAt: entry.changedAt,
      ...(includeReporter && entry.note ? { note: entry.note } : {})
    })),
    createdAt: report.createdAt,
    updatedAt: report.updatedAt
  };
}

async function createReport(user, data) {
  const report = await Report.create({
    ...data,
    incidentDate: new Date(`${data.incidentDate}T00:00:00.000Z`),
    submittedBy: user._id,
    status: "submitted",
    statusHistory: [{ status: "submitted", changedBy: user._id }]
  });
  return serializeReport(report);
}

async function listReports(user, { status, category, page, limit }) {
  const filter = {};
  if (user.role !== "admin") filter.submittedBy = user._id;
  if (status) filter.status = status;
  if (category) filter.category = category;

  const query = Report.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit);
  if (user.role === "admin") query.populate("submittedBy", "name email");

  const [reports, total] = await Promise.all([
    query,
    Report.countDocuments(filter)
  ]);

  return {
    reports: reports.map((report) => serializeReport(report, user.role === "admin")),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit)
    }
  };
}

async function getReport(user, reportId) {
  const filter = { _id: reportId };
  if (user.role !== "admin") filter.submittedBy = user._id;

  const query = Report.findOne(filter);
  if (user.role === "admin") query.populate("submittedBy", "name email");
  const report = await query;
  if (!report) throw new AppError(404, "NOT_FOUND", "Report not found");
  return serializeReport(report, user.role === "admin");
}

async function updateReport(user, reportId, data) {
  const report = await Report.findOne({ _id: reportId, submittedBy: user._id });
  if (!report) throw new AppError(404, "NOT_FOUND", "Report not found");
  if (report.status !== "submitted") {
    throw new AppError(409, "REPORT_LOCKED", "Only submitted reports can be edited");
  }

  const updates = { ...data };
  if (updates.incidentDate) {
    updates.incidentDate = new Date(`${updates.incidentDate}T00:00:00.000Z`);
  }
  Object.assign(report, updates);
  await report.save();
  return serializeReport(report);
}

async function updateReportStatus(admin, reportId, { status, adminNote }) {
  const report = await Report.findById(reportId);
  if (!report) throw new AppError(404, "NOT_FOUND", "Report not found");
  const nextStatuses = allowedTransitions[report.status] || [];
  if (!nextStatuses.includes(status)) {
    throw new AppError(409, "INVALID_STATUS_TRANSITION", `Cannot change a ${report.status} report to ${status}`);
  }

  report.status = status;
  report.reviewedBy = admin._id;
  if (adminNote !== undefined) report.adminNote = adminNote;
  report.statusHistory.push({ status, changedBy: admin._id, note: adminNote });
  await report.save();

  const updated = await Report.findById(report._id).populate("submittedBy", "name email");
  return serializeReport(updated, true);
}

module.exports = {
  createReport,
  listReports,
  getReport,
  updateReport,
  updateReportStatus,
  allowedTransitions,
  serializeReport
};
