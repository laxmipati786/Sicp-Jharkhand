const mongoose = require('mongoose');

const partnershipSchema = new mongoose.Schema(
  {
    project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
    partner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    type: {
      type: String,
      enum: ['mentorship', 'funding', 'prototyping', 'testing', 'tech_transfer'],
      required: true,
    },
    details: String,
    amount: Number,
    status: { type: String, enum: ['offered', 'accepted', 'declined'], default: 'offered' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Partnership', partnershipSchema);
