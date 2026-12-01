const mongoose = require('mongoose');

const problemSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    submittedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },

    // filled by the AI service (stage 2)
    domain: { type: String, default: 'General' },
    urgency: { type: Number, min: 1, max: 5, default: 1 },
    impact: { type: Number, min: 1, max: 5, default: 1 },
    priorityScore: { type: Number, default: 0 },
    duplicateOf: { type: mongoose.Schema.Types.ObjectId, ref: 'Problem', default: null },

    location: {
      district: String,
      block: String,
      village: String,
      lat: Number,
      lng: Number,
    },
    attachments: [{ url: String, name: String, type: { type: String } }],

    assignedUniversity: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    status: {
      type: String,
      enum: ['submitted', 'validated', 'assigned', 'in_progress', 'completed', 'rejected', 'duplicate'],
      default: 'submitted',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Problem', problemSchema);
