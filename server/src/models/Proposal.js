const mongoose = require('mongoose');

const proposalSchema = new mongoose.Schema(
  {
    problem: { type: mongoose.Schema.Types.ObjectId, ref: 'Problem', required: true },
    team: { type: mongoose.Schema.Types.ObjectId, ref: 'Team' },
    submittedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true },
    summary: { type: String, required: true },
    methodology: String,
    timeline: String,
    budget: Number,
    status: { type: String, enum: ['submitted', 'approved', 'rejected'], default: 'submitted' },
    reviewNote: String,
  },
  { timestamps: true }
);

module.exports = mongoose.model('Proposal', proposalSchema);
