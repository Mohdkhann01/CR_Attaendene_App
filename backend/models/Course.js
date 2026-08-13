const mongoose = require("mongoose");

const s = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  type: { type: String, enum: ["theory", "lab"], required: true },
  isOptional: { type: Boolean, default: false },
  selectedStudents: [{ type: mongoose.Schema.Types.ObjectId, ref: "Student" }]
}, { timestamps: true });

s.index({ name: 1, type: 1 }, { unique: true });
module.exports = mongoose.model("Course", s);
