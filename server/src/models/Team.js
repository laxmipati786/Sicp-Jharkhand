const mongoose = require('mongoose');

const person = { name: String, email: String };

const teamSchema = new mongoose.Schema(
  {
    problem: { type: mongoose.Schema.Types.ObjectId, ref: 'Problem', required: true },
    university: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    members: [person], // students and faculty
    mentor: person, // faculty mentor
  },
  { timestamps: true }
);

module.exports = mongoose.model('Team', teamSchema);
