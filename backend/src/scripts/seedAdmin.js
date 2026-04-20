require('dotenv').config();
const bcrypt = require('bcryptjs');
const connectDB = require('../config/db');
const User = require('../models/user.model');

const seedAdmin = async () => {
  await connectDB();

  const adminEmail = process.env.ADMIN_EMAIL;
  const adminPassword = process.env.ADMIN_PASSWORD;
  const adminName = process.env.ADMIN_NAME || 'System Admin';

  if (!adminEmail || !adminPassword) {
    throw new Error('ADMIN_EMAIL and ADMIN_PASSWORD are required in .env');
  }

  const existing = await User.findOne({ email: adminEmail.toLowerCase() });
  if (existing) {
    // eslint-disable-next-line no-console
    console.log('Admin already exists.');
    process.exit(0);
  }

  const passwordHash = await bcrypt.hash(adminPassword, 10);
  await User.create({
    fullName: adminName,
    email: adminEmail.toLowerCase(),
    passwordHash,
    role: 'admin',
  });

  // eslint-disable-next-line no-console
  console.log('Admin user created successfully.');
  process.exit(0);
};

seedAdmin().catch((error) => {
  // eslint-disable-next-line no-console
  console.error(error.message);
  process.exit(1);
});
