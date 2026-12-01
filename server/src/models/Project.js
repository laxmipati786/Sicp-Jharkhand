const mongoose = require('mongoose');

const milestoneSchema = new mongoose.Schema({
  title: { type: String, required: true },
  kind: { type: String, enum: ['deliverable', 'approval', 'testing', 'implementation'], default: 'deliverable' },
  dueDate: Date,
  deliverable: String,
  status: { type: String, enum: ['pending', 'in_progress', 'submitted', 'approved', 'rejected'], default: 'pending' },
});

const projectSchema = new mongoose.Schema(
  {
    problem: { type: mongoose.Schema.Types.ObjectId, ref: 'Problem', required: true },
    proposal: { type: mongoose.Schema.Types.ObjectId, ref: 'Proposal', required: true },
    team: { type: mongoose.Schema.Types.ObjectId, ref: 'Team' },
    university: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    status: { type: String, enum: ['active', 'completed'], default: 'active' },
    milestones: [milestoneSchema],
    ip: [{ type: { type: String, enum: ['patent', 'startup', 'paper', 'other'] }, title: String }],
  },
  { timestamps: true }
);

module.exports = mongoose.model('Project', projectSchema);
