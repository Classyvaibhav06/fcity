import dotenv from 'dotenv';
import mongoose from 'mongoose';
import User from '../modules/user/user.model.js';

dotenv.config();
await mongoose.connect(process.env.MONGODB_URI);

for (const p of ['7000000001', '7000000002']) {
  const r = await User.updateOne({ phone: p }, { $set: { phone: '91' + p } });
  console.log(p, '->', '91' + p, 'modified:', r.modifiedCount);
}

await mongoose.disconnect();
