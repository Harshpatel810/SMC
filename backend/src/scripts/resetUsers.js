require('dotenv').config();
const bcrypt = require('bcryptjs');
const connectDB = require('../config/db');
const User = require('../models/user.model');

const resetUsers = async () => {
  await connectDB();

  const adminEmail = (process.env.ADMIN_EMAIL || 'admin@example.com').toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || 'ChangeMe123!';

  const userEmail = (process.env.TEST_USER_EMAIL || 'user@example.com').toLowerCase();
  const userPassword = process.env.TEST_USER_PASSWORD || 'User@12345';

  const managerEmail = (process.env.TEST_MANAGER_EMAIL || 'manager@example.com').toLowerCase();
  const managerPassword = process.env.TEST_MANAGER_PASSWORD || 'Manager@12345';

  const adminHash = await bcrypt.hash(adminPassword, 10);
  const userHash = await bcrypt.hash(userPassword, 10);
  const managerHash = await bcrypt.hash(managerPassword, 10);

  await User.findOneAndUpdate(
    { email: adminEmail },
    {
      fullName: 'System Admin',
      email: adminEmail,
      passwordHash: adminHash,
      role: 'admin',
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  await User.findOneAndUpdate(
    { email: userEmail },
    {
      fullName: 'Test User',
      phone: '9999999999',
      email: userEmail,
      passwordHash: userHash,
      role: 'user',
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  await User.findOneAndUpdate(
    { email: managerEmail },
    {
      fullName: 'Test Manager',
      phone: '8888888888',
      email: managerEmail,
      passwordHash: managerHash,
      role: 'manager',
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  // eslint-disable-next-line no-console
  console.log('Users reset successfully.');
  process.exit(0);
};

resetUsers().catch((error) => {
  // eslint-disable-next-line no-console
  console.error(error.message);
  process.exit(1);
});
