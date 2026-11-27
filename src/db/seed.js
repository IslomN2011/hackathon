import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { config } from '../config.js';
import { connectDB } from './connect.js';
import { User } from './models/User.js';
import { Car } from './models/Car.js';
import { Loan } from './models/Loan.js';
import { Payment } from './models/Payment.js';
import { Transfer } from './models/Transfer.js';
import { FileModel } from './models/File.js';
import { Message } from './models/Message.js';
import { Setting } from './models/Setting.js';
import { calculateLoanPlan, getRateForTerm } from '../services/loanCalc.js';
import { generateCardNumber } from '../utils/luhn.js';
import { addDays } from '../utils/dates.js';

// Kichik 1x1 PNG namunasi (bazani to'ldirib yubormaslik uchun)
const SAMPLE_PNG_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAYAAADED76LAAAAFklEQVR42mNk+M9Qz0AEYBxVSF+FABJADveWkH6oAAAAAElFTkSuQmCC';

const CARS_SEED = [
  { name: 'Chevrolet Damas', brand: 'Chevrolet', bodyType: 'minivan', price: 108_000_000, color: 'oq', colorHex: '#F4F3EE', year: 2025 },
  { name: 'Chevrolet Spark', brand: 'Chevrolet', bodyType: 'hatchback', price: 118_000_000, color: 'qizil', colorHex: '#B9382C', year: 2024 },
  { name: 'Chevrolet Nexia 3', brand: 'Chevrolet', bodyType: 'sedan', price: 128_000_000, color: 'kumush', colorHex: '#B6BDC2', year: 2024 },
  { name: 'Chevrolet Cobalt', brand: 'Chevrolet', bodyType: 'sedan', price: 168_000_000, color: 'qora', colorHex: '#1B2220', year: 2025 },
  { name: 'Chevrolet Gentra', brand: 'Chevrolet', bodyType: 'sedan', price: 195_000_000, color: 'oq', colorHex: '#F4F3EE', year: 2024 },
  { name: 'Chevrolet Onix', brand: 'Chevrolet', bodyType: 'sedan', price: 215_000_000, color: "ko'k", colorHex: '#254E70', year: 2025 },
  { name: 'Chevrolet Tracker', brand: 'Chevrolet', bodyType: 'SUV', price: 275_000_000, color: "to'q qizil", colorHex: '#7A2323', year: 2025 },
  { name: 'Chevrolet Captiva', brand: 'Chevrolet', bodyType: 'SUV', price: 360_000_000, color: 'kulrang', colorHex: '#6E7478', year: 2025 },
  { name: 'Chevrolet Equinox', brand: 'Chevrolet', bodyType: 'SUV', price: 435_000_000, color: 'qora', colorHex: '#1B2220', year: 2025 },
  { name: 'Chevrolet Malibu 2', brand: 'Chevrolet', bodyType: 'sedan', price: 405_000_000, color: 'oq', colorHex: '#F4F3EE', year: 2024 },
  { name: 'Chery Tiggo 7 Pro', brand: 'Chery', bodyType: 'SUV', price: 345_000_000, color: 'yashil', colorHex: '#0C5B49', year: 2025 },
  { name: 'Haval Jolion', brand: 'Haval', bodyType: 'SUV', price: 330_000_000, color: 'kumush', colorHex: '#B6BDC2', year: 2025 },
  { name: 'BYD Chazor', brand: 'BYD', bodyType: 'sedan', price: 380_000_000, color: "ko'k", colorHex: '#254E70', year: 2025 },
  { name: 'BYD Song Plus', brand: 'BYD', bodyType: 'SUV', price: 470_000_000, color: 'oq', colorHex: '#F4F3EE', year: 2025 },
  { name: 'Kia K5', brand: 'Kia', bodyType: 'sedan', price: 490_000_000, color: 'qora', colorHex: '#1B2220', year: 2025 },
];

async function createSampleFile(userId, kind, name) {
  const buf = Buffer.from(SAMPLE_PNG_BASE64, 'base64');
  return FileModel.create({
    userId,
    kind,
    originalName: name,
    mimeType: 'image/png',
    size: buf.length,
    data: buf,
  });
}

export async function runSeed({ reset = false } = {}) {
  if (reset) {
    await Promise.all([
      User.deleteMany({}),
      Car.deleteMany({}),
      Loan.deleteMany({}),
      Payment.deleteMany({}),
      Transfer.deleteMany({}),
      FileModel.deleteMany({}),
      Message.deleteMany({}),
      Setting.deleteMany({}),
    ]);
  }

  const existingCars = await Car.countDocuments();
  const existingUsers = await User.countDocuments();
  if (!reset && existingCars > 0 && existingUsers > 0) {
    console.log("Bazada ma'lumotlar allaqachon mavjud. O'zgartirilmadi.");
    return;
  }

  const settings = await Setting.findOneAndUpdate(
    { key: 'global' },
    {
      $setOnInsert: {
        key: 'global',
        rates: { '12': 22, '24': 23.5, '36': 25, '48': 26, '60': 27 },
        minDownPaymentPercent: 20,
        maxDownPaymentPercent: 70,
        penaltyDailyPercent: 0.05,
        penaltyMaxPercent: 20,
        transferMinAmount: 1000,
        transferMaxAmount: 5000000,
        transferDailyLimit: 20000000,
      },
    },
    { upsert: true, new: true }
  );

  const cars = await Car.insertMany(CARS_SEED);

  const adminHash = await bcrypt.hash(config.adminPassword, 10);
  await User.create({
    fullName: 'Karvon Administrator',
    phone: config.adminPhone,
    passwordHash: adminHash,
    role: 'admin',
    balance: 0,
    cardNumber: generateCardNumber('humo'),
    cardBrand: 'humo',
    cardExpiry: '12/29',
  });

  const demoHash = await bcrypt.hash('Demo#2026', 10);
  const demoProfiles = [
    { fullName: 'Azizbek Karimov', phone: '+998901111111', balance: 12_500_000, brand: 'humo' },
    { fullName: 'Dilnoza Rahimova', phone: '+998902222222', balance: 6_800_000, brand: 'uzcard' },
    { fullName: 'Sardor Toshmatov', phone: '+998903333333', balance: 9_200_000, brand: 'humo' },
    { fullName: 'Madina Usmonova', phone: '+998904444444', balance: 4_500_000, brand: 'uzcard' },
    { fullName: 'Jasur Alimov', phone: '+998905555555', balance: 2_000_000, brand: 'humo' },
  ];

  const users = [];
  for (const p of demoProfiles) {
    const u = await User.create({
      fullName: p.fullName,
      phone: p.phone,
      passwordHash: demoHash,
      role: 'user',
      balance: p.balance,
      cardNumber: generateCardNumber(p.brand),
      cardBrand: p.brand,
      cardExpiry: '12/29',
    });

    const avatar = await createSampleFile(u._id, 'avatar', 'avatar.png');
    const passFront = await createSampleFile(u._id, 'passport_front', 'passport_front.png');
    const passBack = await createSampleFile(u._id, 'passport_back', 'passport_back.png');
    u.avatarFileId = avatar._id;
    u.documents.passportFrontId = passFront._id;
    u.documents.passportBackId = passBack._id;
    await u.save();
    users.push(u);
  }

  const now = new Date();

  // 1. O'z vaqtida to'layotgan (2 oyi to'langan, keyingisi 18 kundan keyin)
  const car1 = cars[3]; // Cobalt
  const start1 = addDays(now, -72);
  const plan1 = calculateLoanPlan({
    price: car1.price,
    downPayment: Math.round(car1.price * 0.25),
    months: 36,
    annualRate: getRateForTerm(36, settings.rates),
    startDate: start1,
  });
  plan1.schedule[0].status = 'paid';
  plan1.schedule[0].paidAt = addDays(start1, 29);
  plan1.schedule[0].paidAmount = plan1.schedule[0].payment;
  plan1.schedule[0].paidBy = users[0]._id;
  plan1.schedule[1].status = 'paid';
  plan1.schedule[1].paidAt = addDays(start1, 59);
  plan1.schedule[1].paidAmount = plan1.schedule[1].payment;
  plan1.schedule[1].paidBy = users[0]._id;
  const loan1 = await Loan.create({
    userId: users[0]._id,
    carId: car1._id,
    carName: car1.name,
    ...plan1,
    status: 'active',
    approvedAt: start1,
  });
  await Payment.create([
    { userId: users[0]._id, loanId: loan1._id, scheduleIndex: 1, type: 'monthly', amount: plan1.schedule[0].payment, idempotencyKey: 'seed-p1-1', createdAt: addDays(start1, 29) },
    { userId: users[0]._id, loanId: loan1._id, scheduleIndex: 2, type: 'monthly', amount: plan1.schedule[1].payment, idempotencyKey: 'seed-p1-2', createdAt: addDays(start1, 59) },
  ]);

  // 2. 2 kundan keyin to'lovi bor
  const car2 = cars[5]; // Onix
  const start2 = addDays(now, -28);
  const plan2 = calculateLoanPlan({
    price: car2.price,
    downPayment: Math.round(car2.price * 0.2),
    months: 24,
    annualRate: getRateForTerm(24, settings.rates),
    startDate: start2,
  });
  await Loan.create({
    userId: users[1]._id,
    carId: car2._id,
    carName: car2.name,
    ...plan2,
    status: 'active',
    approvedAt: start2,
  });

  // 3. 5 kun kechikkan
  const car3 = cars[6]; // Tracker
  const start3 = addDays(now, -35);
  const plan3 = calculateLoanPlan({
    price: car3.price,
    downPayment: Math.round(car3.price * 0.3),
    months: 36,
    annualRate: getRateForTerm(36, settings.rates),
    startDate: start3,
  });
  await Loan.create({
    userId: users[2]._id,
    carId: car3._id,
    carName: car3.name,
    ...plan3,
    status: 'active',
    approvedAt: start3,
  });

  // 4. Yopilgan kredit
  const car4 = cars[1]; // Spark
  const start4 = addDays(now, -400);
  const plan4 = calculateLoanPlan({
    price: car4.price,
    downPayment: Math.round(car4.price * 0.5),
    months: 12,
    annualRate: getRateForTerm(12, settings.rates),
    startDate: start4,
  });
  for (const row of plan4.schedule) {
    row.status = 'paid';
    row.paidAt = row.dueDate;
    row.paidAmount = row.payment;
    row.paidBy = users[3]._id;
  }
  await Loan.create({
    userId: users[3]._id,
    carId: car4._id,
    carName: car4.name,
    ...plan4,
    status: 'closed',
    approvedAt: start4,
    closedAt: addDays(now, -35),
  });

  // 5. Pending ariza
  const car5 = cars[12]; // BYD Chazor
  const plan5 = calculateLoanPlan({
    price: car5.price,
    downPayment: Math.round(car5.price * 0.25),
    months: 48,
    annualRate: getRateForTerm(48, settings.rates),
  });
  await Loan.create({
    userId: users[4]._id,
    carId: car5._id,
    carName: car5.name,
    ...plan5,
    status: 'pending',
    schedule: [],
  });

  // Demo o'tkazma
  await Transfer.create({
    userId: users[0]._id,
    type: 'phone',
    targetPhone: '+998901234567',
    operator: 'Beeline',
    amount: 50_000,
    status: 'demo',
    idempotencyKey: 'seed-tr-1',
  });

  // Aloqa xabarlari
  await Message.create([
    {
      name: 'Sherzod Bekmurodov',
      phone: '+998935554433',
      text: "Assalomu alaykum, Chevrolet Cobalt uchun boshlang'ich to'lov 25% bo'lsa yillik foiz qancha bo'ladi?",
      isRead: false,
    },
    {
      name: 'Nilufar Qodirova',
      phone: '+998977778899',
      text: "Kreditni muddatidan oldin yopganda jarima olinadimi?",
      isRead: true,
    },
  ]);

  console.log("Seed muvaffaqiyatli yakunlandi: 15 ta avtomobil, 5 ta demo foydalanuvchi, 1 ta admin.");
}

const isDirectRun = process.argv[1] && process.argv[1].endsWith('seed.js');
if (isDirectRun) {
  const reset = process.argv.includes('--reset');
  connectDB()
    .then(() => runSeed({ reset }))
    .then(() => mongoose.disconnect())
    .then(() => process.exit(0))
    .catch((err) => {
      console.error(err.message || err);
      process.exit(1);
    });
}
