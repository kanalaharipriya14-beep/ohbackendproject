const dotenv = require('dotenv');
const path = require('path');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');

dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

const seedAdmin = async () => {
  const adminName = process.env.ADMIN_NAME || 'OpportunityHub Admin';
  const adminEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || '';

  if (!adminEmail || !adminPassword || adminPassword === 'change_this_password') {
    throw new Error(
      'Please set valid ADMIN_EMAIL and ADMIN_PASSWORD (not the default placeholder) in backend/.env before seeding the admin account.'
    );
  }

  if (adminPassword.length < 8) {
    throw new Error('ADMIN_PASSWORD must be at least 8 characters long.');
  }

  await connectDB();

  const existing = await User.findOne({ email: adminEmail }).select('+password');
  if (existing) {
    if (existing.role !== 'admin') {
      throw new Error(`Account with email ${adminEmail} already exists with role "${existing.role}".`);
    }
    console.log(`Admin account already exists for ${adminEmail}. No duplicate created.`);
    return existing;
  }

  const admin = await User.create({
    name: adminName,
    email: adminEmail,
    password: adminPassword,
    role: 'admin',
    isVerified: true,
    verificationStatus: 'verified',
    isActive: true,
  });

  console.log(`Admin account created successfully: ${admin.email}`);
  return admin;
};

if (require.main === module) {
  seedAdmin()
    .then(() => mongoose.connection.close())
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Admin seed failed:', err.message);
      mongoose.connection.close().finally(() => process.exit(1));
    });
}

module.exports = { seedAdmin };
