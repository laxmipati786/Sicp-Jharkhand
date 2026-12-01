// npm run seed  -> creates demo accounts (admin cannot sign up from the form)
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const mongoose = require('mongoose');
const User = require('../src/models/User');

const demo = [
  { name: 'Portal Admin', email: 'admin@sicp.test', password: 'Admin@1234', role: 'admin', organization: 'SICP Team' },
  { name: 'District Officer', email: 'gov@sicp.test', password: 'Govt@1234', role: 'government', organization: 'Dept. of Science & Technology', district: 'Ranchi' },
  { name: 'Ranchi Tech University', email: 'ranchi@sicp.test', password: 'Univ@1234', role: 'university', organization: 'Ranchi Tech University', district: 'Ranchi', expertise: ['Agriculture', 'Water & Sanitation', 'Environment'] },
  { name: 'Dhanbad Institute', email: 'dhanbad@sicp.test', password: 'Univ@1234', role: 'university', organization: 'Dhanbad Institute of Technology', district: 'Dhanbad', expertise: ['Health', 'Education', 'Energy', 'Mining'] },
  { name: 'GreenGrid Startup', email: 'industry@sicp.test', password: 'Indu@1234', role: 'industry', organization: 'GreenGrid Pvt Ltd' },
  { name: 'Sunita Devi', email: 'citizen@sicp.test', password: 'Citi@1234', role: 'citizen', district: 'Gumla' },
];

(async () => {
  const mongoUri = process.env.MONGO_URI;
  if (!mongoUri) {
    throw new Error('MONGO_URI is missing. Add your MongoDB connection string to server/.env.');
  }

  await mongoose.connect(mongoUri);
  try {
    await User.deleteMany({ email: { $in: demo.map((d) => d.email) } });
    for (const d of demo) await User.create(d);
    console.log('Demo users created:');
    demo.forEach((d) => console.log(`  ${d.role.padEnd(10)} ${d.email}  /  ${d.password}`));
  } finally {
    await mongoose.disconnect();
  }
})().catch((err) => {
  console.error('Seeding failed:', err.message);
  process.exitCode = 1;
});
