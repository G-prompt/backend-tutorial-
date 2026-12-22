const mongoose = require("mongoose");

const categories = ["safety", "harassment", "theft", "property_damage", "other"];
const statuses = ["submitted", "in_review", "resolved", "rejected"];

const historyEntrySchema = new mongoose.Schema({
  status: { type: String, enum: statuses, required: true },
  changedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  changedAt: { type: Date, required: true, default: Date.now },
  note: { type: String, maxlength: 2000 }
}, { _id: false });

const reportSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, minlength: 5, maxlength: 120 },
  description: { type: String, required: true, trim: true, minlength: 10, maxlength: 5000 },
  category: { type: String, enum: categories, required: true },
  location: { type: String, trim: true, maxlength: 200 },
  incidentDate: { type: Date, required: true },
  status: { type: String, enum: statuses, default: "submitted", required: true },
  submittedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, immutable: true },
  reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  adminNote: { type: String, trim: true, maxlength: 2000 },
  statusHistory: { type: [historyEntrySchema], default: [] }
}, { timestamps: true, versionKey: false });

reportSchema.index({ submittedBy: 1, createdAt: -1 });
reportSchema.index({ status: 1, createdAt: -1 });
reportSchema.index({ category: 1, createdAt: -1 });

module.exports = mongoose.model("Report", reportSchema);
