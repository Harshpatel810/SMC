const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');
const path = require('path');
dotenv.config({ path: path.join(__dirname, '.env') });
const userSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['admin', 'manager', 'user'], default: 'user' },
  },
  { timestamps: true, collection: 'users' }
);
const User = mongoose.model('User', userSchema);
async function run() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB');
    const users = [
      {
        fullName: 'Admin User',
        email: 'admin@example.com',
        password: 'ChangeMe123!',
        role: 'admin'
      },
      {
        fullName: 'Standard User',
        email: 'user@example.com',
        password: 'User@12345',
        role: 'user'
      }
    ];
    for (const u of users) {
      const passwordHash = await bcrypt.hash(u.password, 10);
      await User.findOneAndUpdate(
        { email: u.email },
        { 
          fullName: u.fullName,
          passwordHash: passwordHash,
          role: u.role
        },
        { upsert: true, new: true }
      );
      console.log('Upserted ' + u.email);
    }
    await mongoose.connection.close();
    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
}
run();
