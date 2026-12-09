import dotenv from 'dotenv';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import User from '../modules/user/user.model.js';

dotenv.config();
await mongoose.connect(process.env.MONGODB_URI);

const pw = 'Testpass@123';
const hash = await bcrypt.hash(pw, 12);

const reset = async (phone, extra = {}) => {
  const u = await User.findOneAndUpdate(
    { phone },
    {
      $set: {
        passwordHash: hash,
        phoneVerified: true,
        isPhoneVerified: true,
        isPaid: true,
        isProfileComplete: true,
        name: extra.name || 'Aarav Sharma',
        username: extra.username || 'aarav_sharma',
        classGrade: '12',
        ...extra,
      },
    },
    { new: true, upsert: false }
  );
  console.log(phone, '->', u ? 'updated' : 'NOT FOUND');
};

await reset('7000000002', { name: 'Aarav Sharma', username: 'aarav_sharma' });
await reset('7000000001', { name: 'Diya Verma', username: 'diya_verma' });

await mongoose.disconnect();
