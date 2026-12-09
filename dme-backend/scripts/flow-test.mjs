import dotenv from 'dotenv';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../modules/user/user.model.js';
import Payment from '../modules/payment/payment.model.js';
import Quiz from '../modules/quiz/quiz.model.js';
import Question from '../modules/quiz/question.model.js';
import Blog from '../modules/blog/blog.model.js';
import { evaluateEligibility } from '../utils/quizEligibility.js';

dotenv.config();
const BASE = 'http://127.0.0.1:5000/api';
const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
const tomorrow = new Date(Date.UTC(...today.split('-').map((v, i) => i === 1 ? Number(v) - 1 : Number(v)), 1)).toISOString().slice(0, 10);
const tomorrow2 = new Date(new Date(`${today}T00:00:00Z`).getTime() + 86400000).toISOString().slice(0, 10);
const nextDay = tomorrow2;

console.log(`TEST DATE today=${today} nextQuiz=${nextDay}`);

await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/dme');

const suffix = Date.now().toString().slice(-6);
const pw = 'Testpass@123';
const hash = await bcrypt.hash(pw, 12);

async function seedUser(label, phone, paid) {
  const username = `flow_${label}_${suffix}`;
  await User.deleteMany({ phone });
  const u = await User.create({
    role: 'USER',
    name: label === 'paid' ? 'Flow Paid Student' : 'Flow Unpaid Student',
    fullName: label === 'paid' ? 'Flow Paid Student' : 'Flow Unpaid Student',
    username,
    phone,
    passwordHash: hash,
    phoneVerified: true,
    isPhoneVerified: true,
    emailVerified: false,
    age: 16,
    gender: 'Male',
    schoolName: 'Flow Test School',
    class: '10',
    profileCompleted: true,
    hasPdfAccess: !!paid,
    hasPaidBefore: !!paid,
    quizEligibility: paid ? { eligibleDate: new Date(`${today}T00:00:00Z`), isEligible: true } : undefined,
  });
  if (paid) {
    await Payment.deleteMany({ user: u._id, quizDate: today });
    await Payment.create({
      user: u._id, quizDate: today, amount: 5, status: 'SUCCESS',
      paymentType: 'QUIZ_ENTRY', razorpayOrderId: `order_flow_${suffix}`,
      razorpayPaymentId: `pay_flow_${suffix}`,
    });
  }
  const token = jwt.sign({ uid: String(u._id), phone, role: 'USER' }, process.env.JWT_SECRET, { expiresIn: '15m', algorithm: 'HS256' });
  return { user: u, token };
}

const unpaid = await seedUser('unpaid', '7000000001', false);
const paid = await seedUser('paid', '7000000002', true);

await Question.deleteMany({ question: 'Flow test question' });
const question = await Question.create({
  question: 'Flow test question', options: ['A', 'B', 'C', 'D'], correctIndex: 1, classGrade: 'ALL',
});
for (const d of [today, nextDay]) {
  await Quiz.deleteMany({ quizDate: d });
  await Quiz.create({
    quizDate: d, title: `Flow Quiz ${d}`, state: 'LIVE',
    questions: [question._id], classGrade: 'ALL', subscriptionRequired: 'FREE',
    liveAt: new Date(Date.now() - 3600000),
  });
}

const admin = await User.findOne({ phone: '9999999999' });
const adminToken = jwt.sign({ uid: String(admin._id), phone: admin.phone, role: admin.role }, process.env.JWT_SECRET, { expiresIn: '15m', algorithm: 'HS256' });

async function call(label, path, { method = 'GET', token, body, form } = {}) {
  try {
    const headers = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    if (body) headers['Content-Type'] = 'application/json';
    const r = await fetch(BASE + path, { method, headers, body: form || (body ? JSON.stringify(body) : undefined) });
    let data;
    try { data = await r.json(); } catch { data = await r.text(); }
    console.log(`\n[${label}] ${method} ${path} -> ${r.status}`);
    console.log(JSON.stringify(data, null, 2).slice(0, 1800));
    return { status: r.status, data };
  } catch (e) {
    console.log(`\n[${label}] ${method} ${path} -> ERROR ${e.message}`);
    return { status: 0, data: null };
  }
}

console.log('\n===== 1. ROLES / AUTH =====');
await call('unpaid me', '/auth/me', { token: unpaid.token });
await call('paid me', '/auth/me', { token: paid.token });

console.log('\n===== 2. QUIZ STATUS / ELIGIBILITY (API) =====');
await call('unpaid quiz-status', '/payments/quiz-status', { token: unpaid.token });
await call('paid quiz-status', '/payments/quiz-status', { token: paid.token });
await call('unpaid me/eligibility', '/payments/me/eligibility', { token: unpaid.token });
await call('paid me/eligibility', '/payments/me/eligibility', { token: paid.token });
await call('unpaid quiz/today', '/quiz/today', { token: unpaid.token });
await call('paid quiz/today', '/quiz/today', { token: paid.token });

console.log('\n===== 3. QUIZ ENTRY + ANSWER =====');
const joinU = await call('unpaid join', '/quiz/join', { method: 'POST', token: unpaid.token, body: { deviceId: 'dev-unpaid', deviceFingerprint: 'fp-unpaid' } });
const joinP = await call('paid join', '/quiz/join', { method: 'POST', token: paid.token, body: { deviceId: 'dev-paid', deviceFingerprint: 'fp-paid' } });
await call('unpaid answer', '/quiz/answer', { method: 'POST', token: unpaid.token, body: { questionId: String(question._id), selectedOptionIndex: 1, deviceId: 'dev-unpaid', deviceFingerprint: 'fp-unpaid' } });
await call('paid answer', '/quiz/answer', { method: 'POST', token: paid.token, body: { questionId: String(question._id), selectedOptionIndex: 1, deviceId: 'dev-paid', deviceFingerprint: 'fp-paid' } });
await call('unpaid enter', '/quiz/enter', { method: 'POST', token: unpaid.token, body: {} });
await call('paid enter', '/quiz/enter', { method: 'POST', token: paid.token, body: {} });

console.log('\n===== 4. BLOG POSTS (TEXT) =====');
const title = `Flow test post ${suffix}`;
const content = 'This is a flow verification post used to confirm where a student blog post is stored and who can see it. It is longer than twenty characters.';
const blogU = await call('unpaid create blog', '/blogs', { method: 'POST', token: unpaid.token, body: { title: `${title} unpaid`, content } });
const blogP = await call('paid create blog', '/blogs', { method: 'POST', token: paid.token, body: { title: `${title} paid`, content } });
await call('unpaid my blogs', '/blogs/user/me', { token: unpaid.token });
await call('paid my blogs', '/blogs/user/me', { token: paid.token });
await call('public feed before approval', '/blogs?getAll=true');

console.log('\n===== 5. PDF UPLOAD GATING =====');
function pdfForm(titleText) {
  const f = new FormData();
  f.append('title', titleText);
  f.append('content', content);
  f.append('pdf', new Blob(['%PDF-1.4 test'], { type: 'application/pdf' }), 'flow-test.pdf');
  return f;
}
await call('unpaid pdf upload', '/blogs', { method: 'POST', token: unpaid.token, form: pdfForm(`${title} unpaid pdf`) });
await call('paid pdf upload', '/blogs', { method: 'POST', token: paid.token, form: pdfForm(`${title} paid pdf`) });

console.log('\n===== 6. ADMIN MODERATION =====');
await call('admin login', '/admin-auth/login', { method: 'POST', body: { phone: '9999999999', password: '@bnn1niSE' } });
await call('admin pending blogs', '/admin/blogs/pending', { token: adminToken });
const pending = await call('admin pending blogs 2', '/admin/blogs/pending', { token: adminToken });
const blogId = blogP.data?._id;
if (blogId) {
  await call('admin approve paid blog', `/admin/blogs/${blogId}/approve`, { method: 'PUT', token: adminToken });
  await call('public feed after approval', '/blogs?getAll=true');
}

console.log('\n===== 7. PAYMENT SCOPE: TODAY vs NEXT QUIZ (pure rule evaluation) =====');
const plainUser = { fullName: 'Flow Paid Student', name: 'Flow Paid Student', username: 'flow_paid', age: 16, classGrade: '10th', schoolName: 'Flow Test School', gender: 'Male', subscriptionTier: 'FREE' };
const payment = { status: 'SUCCESS', quizDate: today };
const quizToday = { state: 'LIVE', quizDate: today, subscriptionRequired: 'FREE' };
const quizNext = { state: 'LIVE', quizDate: nextDay, subscriptionRequired: 'FREE' };
console.log('paid + today quiz =>', JSON.stringify(evaluateEligibility({ user: plainUser, payment, quiz: quizToday })));
console.log('paid + next quiz  =>', JSON.stringify(evaluateEligibility({ user: plainUser, payment, quiz: quizNext })));
console.log('unpaid + today quiz =>', JSON.stringify(evaluateEligibility({ user: plainUser, payment: null, quiz: quizToday })));

console.log('\n===== 8. DB EVIDENCE =====');
const blogs = await Blog.find({ title: { $regex: `^Flow test post ${suffix}` } }).lean();
console.log('blogs collection:', JSON.stringify(blogs.map(b => ({ id: String(b._id), title: b.title, status: b.status, visibility: b.visibility, pdfUrl: b.pdfUrl, author: String(b.author) })), null, 2));
const attempts = await mongoose.connection.db.collection('quizattempts').find({ quizDate: today }).toArray();
console.log('attempts count:', attempts.length);
console.log('paid user flags:', JSON.stringify(await User.findById(paid.user._id).lean().then(u => ({ hasPdfAccess: u.hasPdfAccess, hasPaidBefore: u.hasPaidBefore, quizEligibility: u.quizEligibility }))));
await mongoose.disconnect();
console.log('\nDONE');
