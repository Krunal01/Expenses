require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const cookieParser = require('cookie-parser');

const User = require('./models/User');
const Transaction = require('./models/Transaction');
const { authMiddleware, COOKIE_NAME } = require('./middleware/auth');

const app = express();
const PORT = process.env.PORT || 5000;

const allowedOrigins = [
  'http://localhost:5173',
  'https://krunal-expenses.vercel.app',
  ...(process.env.CLIENT_URL ? process.env.CLIENT_URL.split(',').map((u) => u.trim().replace(/\/$/, '')) : []),
];

app.set('trust proxy', 1);
app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
}));
app.use(express.json());
app.use(cookieParser());

// Seed single admin user if none exists
async function seedAdmin() {
  const count = await User.countDocuments();
  if (count === 0) {
    await User.create({
      email: 'admin@expensetracker.com',
      password: 'admin123',
      name: 'Krunal',
    });
    console.log('Seeded default admin: admin@expensetracker.com / admin123');
  }
}

// Auth Routes
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user || user.password !== password) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    // 1 day cookie (24 hours)
    const isProd = process.env.NODE_ENV === 'production' || req.secure || req.headers['x-forwarded-proto'] === 'https';
    res.cookie(COOKIE_NAME, user._id.toString(), {
      httpOnly: true,
      maxAge: 24 * 60 * 60 * 1000,
      sameSite: isProd ? 'none' : 'lax',
      secure: isProd,
    });

    res.json({
      user: { id: user._id, email: user.email, name: user.name },
    });
  } catch (err) {
    res.status(500).json({ message: 'Server error during login' });
  }
});

app.post('/api/auth/logout', (req, res) => {
  res.clearCookie(COOKIE_NAME);
  res.json({ message: 'Logged out' });
});

app.get('/api/auth/me', authMiddleware, (req, res) => {
  res.json({ user: req.user });
});

// Transaction Routes
app.get('/api/transactions', authMiddleware, async (req, res) => {
  try {
    const { type, paymentMode, startDate, endDate } = req.query;
    const filter = {};
    if (type && ['expense', 'income'].includes(type)) filter.type = type;
    if (paymentMode && ['online', 'cash', 'netbanking', 'credit', 'debit', 'cheque'].includes(paymentMode)) filter.paymentMode = paymentMode;
    if (startDate || endDate) {
      filter.date = {};
      if (startDate) filter.date.$gte = new Date(startDate);
      if (endDate) filter.date.$lte = new Date(endDate);
    }

    const transactions = await Transaction.find(filter).sort({ date: -1, createdAt: -1 });
    res.json(transactions);
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch transactions' });
  }
});

app.post('/api/transactions', authMiddleware, async (req, res) => {
  try {
    const { type, title, amount, category, paymentMode, date, notes } = req.body;
    const txDate = date ? new Date(date) : new Date();
    const tx = await Transaction.create({
      type,
      title,
      amount: Number(amount),
      category,
      paymentMode: paymentMode || 'online',
      date: txDate,
      dateUTC: txDate.toISOString(),
      notes: notes || '',
    });
    res.status(201).json(tx);
  } catch (err) {
    res.status(400).json({ message: err.message || 'Failed to create transaction' });
  }
});

app.put('/api/transactions/:id', authMiddleware, async (req, res) => {
  try {
    const { type, title, amount, category, paymentMode, date, notes } = req.body;
    const txDate = date ? new Date(date) : undefined;
    const tx = await Transaction.findByIdAndUpdate(
      req.params.id,
      {
        type,
        title,
        amount: Number(amount),
        category,
        paymentMode,
        date: txDate,
        ...(txDate ? { dateUTC: txDate.toISOString() } : {}),
        notes,
      },
      { new: true, runValidators: true }
    );
    if (!tx) return res.status(404).json({ message: 'Transaction not found' });
    res.json(tx);
  } catch (err) {
    res.status(400).json({ message: err.message || 'Failed to update transaction' });
  }
});

app.delete('/api/transactions/:id', authMiddleware, async (req, res) => {
  try {
    const tx = await Transaction.findByIdAndDelete(req.params.id);
    if (!tx) return res.status(404).json({ message: 'Transaction not found' });
    res.json({ message: 'Deleted successfully' });
  } catch (err) {
    res.status(500).json({ message: 'Failed to delete transaction' });
  }
});

// Dashboard Stats Route
app.get('/api/dashboard/stats', authMiddleware, async (req, res) => {
  try {
    const { range = 'month' } = req.query;
    const now = new Date();
    const startDate = new Date(now);

    let endDate = new Date(now);

    switch (range) {
      case 'day':
        startDate.setHours(0, 0, 0, 0);
        break;
      case 'week':
        startDate.setDate(now.getDate() - 7);
        break;
      case 'month':
        startDate.setDate(1);
        startDate.setHours(0, 0, 0, 0);
        break;
      case 'lastMonth':
        startDate.setMonth(now.getMonth() - 1, 1);
        startDate.setHours(0, 0, 0, 0);
        endDate = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);
        break;
      case '3month':
        startDate.setMonth(now.getMonth() - 3);
        break;
      case '6month':
        startDate.setMonth(now.getMonth() - 6);
        break;
      case 'year':
        startDate.setFullYear(now.getFullYear() - 1);
        break;
      default:
        startDate.setMonth(now.getMonth() - 1);
    }

    const transactions = await Transaction.find({
      date: { $gte: startDate, $lte: endDate },
    }).sort({ date: 1 });

    // Find latest 1-month Salary entry up to now (carries forward across months/years; new salary overrides onwards)
    const latestSalaryTx = await Transaction.findOne({
      type: 'income',
      category: 'Salary',
      date: { $lte: endDate },
    }).sort({ date: -1, createdAt: -1 });

    const monthlySalary = latestSalaryTx ? Number(latestSalaryTx.amount || 0) : 0;
    const rangeMonthsMap = {
      day: 1,
      week: 1,
      month: 1,
      lastMonth: 1,
      '3month': 3,
      '6month': 6,
      year: 12,
    };
    const expectedSalaryForRange = monthlySalary * (rangeMonthsMap[range] || 1);

    let nonSalaryIncome = 0;
    let actualSalaryInRange = 0;
    let totalExpense = 0;
    let onlineExpense = 0;
    let cashExpense = 0;
    let onlineIncome = 0;
    let cashIncome = 0;
    const categoryMap = {};
    const timelineMap = {};

    transactions.forEach((tx) => {
      const amt = tx.amount || 0;
      const dateKey = new Date(tx.date).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
      });

      if (!timelineMap[dateKey]) {
        timelineMap[dateKey] = { date: dateKey, income: 0, expense: 0 };
      }

      if (tx.type === 'income') {
        if (tx.category === 'Salary') {
          actualSalaryInRange += amt;
        } else {
          nonSalaryIncome += amt;
        }
        timelineMap[dateKey].income += amt;
        if (tx.paymentMode === 'cash') cashIncome += amt;
        else onlineIncome += amt;
      } else {
        totalExpense += amt;
        timelineMap[dateKey].expense += amt;
        if (tx.paymentMode === 'cash') cashExpense += amt;
        else onlineExpense += amt;

        categoryMap[tx.category] = (categoryMap[tx.category] || 0) + amt;
      }
    });

    const effectiveSalary = Math.max(actualSalaryInRange, expectedSalaryForRange);
    const totalIncome = nonSalaryIncome + effectiveSalary;

    const categoryBreakdown = Object.entries(categoryMap).map(([name, value]) => ({
      name,
      value,
    }));

    const timeline = Object.values(timelineMap);

    res.json({
      range,
      totalIncome,
      totalExpense,
      balance: totalIncome - totalExpense,
      monthlySalary,
      onlineExpense,
      cashExpense,
      onlineIncome,
      cashIncome,
      categoryBreakdown,
      timeline,
      recentTransactions: transactions.slice(-8).reverse(),
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to load dashboard stats' });
  }
});

mongoose
  .connect(process.env.MONGO_URI)
  .then(async () => {
    console.log('Connected to MongoDB Atlas');
    await seedAdmin();
    app.listen(PORT, () => console.log(`Backend running on http://localhost:${PORT}`));
  })
  .catch((err) => {
    console.error('MongoDB connection error:', err);
    process.exit(1);
  });
