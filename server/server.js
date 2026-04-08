const express = require('express');
const Database = require('better-sqlite3');
const crypto = require('crypto');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3001;

// --- Config ---
const ADMIN_USERNAME = 'admin';
const ADMIN_PASSWORD = 'admin123';
const TOKEN_EXPIRY_MS = 2 * 60 * 60 * 1000; // 2 hours

// --- Middleware ---
app.use(cors());
app.use(express.json());

// --- Database Setup ---
const dataDir = path.join(__dirname, 'data');
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir);

const db = new Database(path.join(dataDir, 'banking.db'));
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// --- Create Tables ---
db.exec(`
  CREATE TABLE IF NOT EXISTS customers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    phone TEXT,
    address TEXT,
    pin TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now', 'localtime'))
  );

  CREATE TABLE IF NOT EXISTS accounts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    account_number TEXT UNIQUE NOT NULL,
    customer_id INTEGER NOT NULL,
    account_type TEXT CHECK(account_type IN ('savings', 'current')) DEFAULT 'savings',
    balance REAL DEFAULT 0.00 CHECK(balance >= 0),
    status TEXT CHECK(status IN ('active', 'inactive', 'frozen')) DEFAULT 'active',
    created_at TEXT DEFAULT (datetime('now', 'localtime')),
    FOREIGN KEY (customer_id) REFERENCES customers(id)
  );

  CREATE TABLE IF NOT EXISTS transactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    account_id INTEGER NOT NULL,
    type TEXT CHECK(type IN ('deposit', 'withdrawal', 'transfer_in', 'transfer_out')) NOT NULL,
    amount REAL NOT NULL CHECK(amount > 0),
    balance_after REAL NOT NULL,
    reference_id TEXT,
    description TEXT,
    created_at TEXT DEFAULT (datetime('now', 'localtime')),
    FOREIGN KEY (account_id) REFERENCES accounts(id)
  );

  CREATE INDEX IF NOT EXISTS idx_transactions_account ON transactions(account_id);
  CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions(created_at);
  CREATE INDEX IF NOT EXISTS idx_accounts_customer ON accounts(customer_id);
  CREATE INDEX IF NOT EXISTS idx_accounts_number ON accounts(account_number);
`);

// --- Helper: Generate Account Number ---
function generateAccountNumber() {
  const prefix = '1001';
  const suffix = String(Math.floor(100000 + Math.random() * 900000));
  return prefix + suffix;
}

// --- Helper: Hash PIN ---
function hashPin(pin) {
  return crypto.createHash('sha256').update(pin).digest('hex');
}

// --- Token Store ---
const tokens = new Map();

function generateToken(payload) {
  const token = crypto.randomBytes(32).toString('hex');
  tokens.set(token, { ...payload, expires: Date.now() + TOKEN_EXPIRY_MS });
  return token;
}

function getTokenPayload(token) {
  if (!tokens.has(token)) return null;
  const data = tokens.get(token);
  if (Date.now() > data.expires) {
    tokens.delete(token);
    return null;
  }
  return data;
}

function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  const token = authHeader.split(' ')[1];
  const payload = getTokenPayload(token);
  if (!payload) {
    return res.status(401).json({ error: 'Invalid or expired session' });
  }
  req.user = payload;
  next();
}

function adminMiddleware(req, res, next) {
  if (!req.user || !req.user.isAdmin) {
    return res.status(403).json({ error: 'Admin access required' });
  }
  next();
}

// ==============================
//  CUSTOMER AUTH
// ==============================

// POST /api/register — Create new customer + account
app.post('/api/register', (req, res) => {
  const { name, email, phone, address, pin, accountType } = req.body;

  if (!name || !email || !pin) {
    return res.status(400).json({ error: 'Name, email, and PIN are required.' });
  }
  if (pin.length !== 4 || !/^\d{4}$/.test(pin)) {
    return res.status(400).json({ error: 'PIN must be exactly 4 digits.' });
  }
  if (!email.includes('@')) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }

  const existing = db.prepare('SELECT id FROM customers WHERE email = ?').get(email);
  if (existing) {
    return res.status(409).json({ error: 'An account with this email already exists.' });
  }

  const hashedPin = hashPin(pin);
  const accountNumber = generateAccountNumber();
  const type = accountType === 'current' ? 'current' : 'savings';

  const insertCustomer = db.prepare(`
    INSERT INTO customers (name, email, phone, address, pin) VALUES (?, ?, ?, ?, ?)
  `);
  const insertAccount = db.prepare(`
    INSERT INTO accounts (account_number, customer_id, account_type, balance) VALUES (?, ?, ?, ?)
  `);

  // ACID Transaction: create customer + account atomically
  const createAccount = db.transaction(() => {
    const customerResult = insertCustomer.run(name, email, phone || '', address || '', hashedPin);
    const customerId = customerResult.lastInsertRowid;
    insertAccount.run(accountNumber, customerId, type, 0);
    return { customerId, accountNumber };
  });

  try {
    const result = createAccount();
    res.status(201).json({
      success: true,
      message: 'Account created successfully!',
      accountNumber: result.accountNumber,
      customerId: result.customerId
    });
  } catch (err) {
    console.error('Registration error:', err);
    res.status(500).json({ error: 'Failed to create account. Please try again.' });
  }
});

// POST /api/auth/login — Customer login
app.post('/api/auth/login', (req, res) => {
  const { accountNumber, pin } = req.body;

  if (!accountNumber || !pin) {
    return res.status(400).json({ error: 'Account number and PIN are required.' });
  }

  const account = db.prepare(`
    SELECT a.*, c.name, c.email, c.phone, c.address
    FROM accounts a
    JOIN customers c ON a.customer_id = c.id
    WHERE a.account_number = ?
  `).get(accountNumber);

  if (!account) {
    return res.status(401).json({ error: 'Account not found.' });
  }

  const customer = db.prepare('SELECT pin FROM customers WHERE id = ?').get(account.customer_id);
  if (customer.pin !== hashPin(pin)) {
    return res.status(401).json({ error: 'Incorrect PIN.' });
  }

  if (account.status !== 'active') {
    return res.status(403).json({ error: 'This account is ' + account.status + '.' });
  }

  const token = generateToken({
    customerId: account.customer_id,
    accountId: account.id,
    accountNumber: account.account_number,
    isAdmin: false
  });

  res.json({
    success: true,
    token,
    customer: {
      name: account.name,
      email: account.email,
      phone: account.phone,
      accountNumber: account.account_number,
      accountType: account.account_type,
      balance: account.balance,
      status: account.status,
      createdAt: account.created_at
    }
  });
});

// ==============================
//  CUSTOMER OPERATIONS
// ==============================

// GET /api/account — Get account details
app.get('/api/account', authMiddleware, (req, res) => {
  const account = db.prepare(`
    SELECT a.*, c.name, c.email, c.phone, c.address
    FROM accounts a
    JOIN customers c ON a.customer_id = c.id
    WHERE a.id = ?
  `).get(req.user.accountId);

  if (!account) {
    return res.status(404).json({ error: 'Account not found.' });
  }

  // Get all accounts for this customer
  const allAccounts = db.prepare(`
    SELECT id, account_number, account_type, balance, status, created_at
    FROM accounts WHERE customer_id = ?
  `).all(req.user.customerId);

  res.json({
    customer: {
      name: account.name,
      email: account.email,
      phone: account.phone,
      address: account.address
    },
    accounts: allAccounts
  });
});

// POST /api/deposit — Deposit money
app.post('/api/deposit', authMiddleware, (req, res) => {
  const { amount, description } = req.body;
  const accountId = req.user.accountId;

  const amt = parseFloat(amount);
  if (!amt || amt <= 0) {
    return res.status(400).json({ error: 'Please enter a valid amount greater than 0.' });
  }
  if (amt > 1000000) {
    return res.status(400).json({ error: 'Maximum deposit amount is ₹10,00,000.' });
  }

  const deposit = db.transaction(() => {
    const account = db.prepare('SELECT balance, status FROM accounts WHERE id = ?').get(accountId);
    if (!account || account.status !== 'active') {
      throw new Error('Account is not active');
    }

    const newBalance = account.balance + amt;

    db.prepare('UPDATE accounts SET balance = ? WHERE id = ?').run(newBalance, accountId);

    db.prepare(`
      INSERT INTO transactions (account_id, type, amount, balance_after, description)
      VALUES (?, 'deposit', ?, ?, ?)
    `).run(accountId, amt, newBalance, description || 'Cash Deposit');

    return newBalance;
  });

  try {
    const newBalance = deposit();
    res.json({
      success: true,
      message: `₹${amt.toLocaleString('en-IN')} deposited successfully!`,
      newBalance
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// POST /api/withdraw — Withdraw money
app.post('/api/withdraw', authMiddleware, (req, res) => {
  const { amount, description } = req.body;
  const accountId = req.user.accountId;

  const amt = parseFloat(amount);
  if (!amt || amt <= 0) {
    return res.status(400).json({ error: 'Please enter a valid amount greater than 0.' });
  }

  const withdraw = db.transaction(() => {
    const account = db.prepare('SELECT balance, status FROM accounts WHERE id = ?').get(accountId);
    if (!account || account.status !== 'active') {
      throw new Error('Account is not active');
    }
    if (account.balance < amt) {
      throw new Error('Insufficient balance');
    }

    const newBalance = account.balance - amt;

    db.prepare('UPDATE accounts SET balance = ? WHERE id = ?').run(newBalance, accountId);

    db.prepare(`
      INSERT INTO transactions (account_id, type, amount, balance_after, description)
      VALUES (?, 'withdrawal', ?, ?, ?)
    `).run(accountId, amt, newBalance, description || 'Cash Withdrawal');

    return newBalance;
  });

  try {
    const newBalance = withdraw();
    res.json({
      success: true,
      message: `₹${amt.toLocaleString('en-IN')} withdrawn successfully!`,
      newBalance
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// POST /api/transfer — Transfer money (ACID Transaction Demo)
app.post('/api/transfer', authMiddleware, (req, res) => {
  const { recipientAccount, amount, description } = req.body;
  const senderAccountId = req.user.accountId;

  const amt = parseFloat(amount);
  if (!amt || amt <= 0) {
    return res.status(400).json({ error: 'Please enter a valid amount greater than 0.' });
  }
  if (!recipientAccount) {
    return res.status(400).json({ error: 'Recipient account number is required.' });
  }

  const recipient = db.prepare('SELECT id, account_number, status, customer_id FROM accounts WHERE account_number = ?').get(recipientAccount);
  if (!recipient) {
    return res.status(404).json({ error: 'Recipient account not found.' });
  }
  if (recipient.id === senderAccountId) {
    return res.status(400).json({ error: 'Cannot transfer to the same account.' });
  }
  if (recipient.status !== 'active') {
    return res.status(400).json({ error: 'Recipient account is not active.' });
  }

  // Get recipient name for description
  const recipientCustomer = db.prepare('SELECT name FROM customers WHERE id = ?').get(recipient.customer_id);
  const senderCustomer = db.prepare('SELECT c.name FROM customers c JOIN accounts a ON a.customer_id = c.id WHERE a.id = ?').get(senderAccountId);

  const referenceId = 'TXN' + Date.now() + Math.floor(Math.random() * 1000);

  // ACID Transaction: debit sender + credit recipient atomically
  const transfer = db.transaction(() => {
    const sender = db.prepare('SELECT balance, status, account_number FROM accounts WHERE id = ?').get(senderAccountId);
    if (!sender || sender.status !== 'active') {
      throw new Error('Your account is not active');
    }
    if (sender.balance < amt) {
      throw new Error('Insufficient balance');
    }

    const senderNewBalance = sender.balance - amt;
    const recipientAccount_row = db.prepare('SELECT balance FROM accounts WHERE id = ?').get(recipient.id);
    const recipientNewBalance = recipientAccount_row.balance + amt;

    // Debit sender
    db.prepare('UPDATE accounts SET balance = ? WHERE id = ?').run(senderNewBalance, senderAccountId);

    // Credit recipient
    db.prepare('UPDATE accounts SET balance = ? WHERE id = ?').run(recipientNewBalance, recipient.id);

    // Record sender transaction
    db.prepare(`
      INSERT INTO transactions (account_id, type, amount, balance_after, reference_id, description)
      VALUES (?, 'transfer_out', ?, ?, ?, ?)
    `).run(senderAccountId, amt, senderNewBalance, referenceId,
      description || `Transfer to ${recipientCustomer.name} (${recipient.account_number})`);

    // Record recipient transaction
    db.prepare(`
      INSERT INTO transactions (account_id, type, amount, balance_after, reference_id, description)
      VALUES (?, 'transfer_in', ?, ?, ?, ?)
    `).run(recipient.id, amt, recipientNewBalance, referenceId,
      `Transfer from ${senderCustomer.name} (${sender.account_number})`);

    return senderNewBalance;
  });

  try {
    const newBalance = transfer();
    res.json({
      success: true,
      message: `₹${amt.toLocaleString('en-IN')} transferred successfully to ${recipientCustomer.name}!`,
      newBalance,
      referenceId
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// GET /api/transactions — Get transaction history
app.get('/api/transactions', authMiddleware, (req, res) => {
  const accountId = req.user.accountId;
  const { type, limit, offset } = req.query;

  let query = 'SELECT * FROM transactions WHERE account_id = ?';
  const params = [accountId];

  if (type && ['deposit', 'withdrawal', 'transfer_in', 'transfer_out'].includes(type)) {
    query += ' AND type = ?';
    params.push(type);
  }

  query += ' ORDER BY created_at DESC';

  const lim = parseInt(limit) || 50;
  const off = parseInt(offset) || 0;
  query += ` LIMIT ? OFFSET ?`;
  params.push(lim, off);

  const transactions = db.prepare(query).all(...params);
  const total = db.prepare('SELECT COUNT(*) as count FROM transactions WHERE account_id = ?').get(accountId).count;

  res.json({ transactions, total });
});

// ==============================
//  ADMIN API
// ==============================

// POST /api/admin/login
app.post('/api/admin/login', (req, res) => {
  const { username, password } = req.body;
  if (username !== ADMIN_USERNAME || password !== ADMIN_PASSWORD) {
    return res.status(401).json({ error: 'Invalid credentials.' });
  }
  const token = generateToken({ isAdmin: true });
  res.json({ success: true, token });
});

// GET /api/admin/stats
app.get('/api/admin/stats', authMiddleware, adminMiddleware, (req, res) => {
  const totalCustomers = db.prepare('SELECT COUNT(*) as count FROM customers').get().count;
  const totalAccounts = db.prepare('SELECT COUNT(*) as count FROM accounts').get().count;
  const totalTransactions = db.prepare('SELECT COUNT(*) as count FROM transactions').get().count;
  const totalBalance = db.prepare('SELECT COALESCE(SUM(balance), 0) as total FROM accounts').get().total;

  const today = new Date().toISOString().split('T')[0];
  const todayTransactions = db.prepare("SELECT COUNT(*) as count FROM transactions WHERE date(created_at) = ?").get(today).count;

  const totalDeposits = db.prepare("SELECT COALESCE(SUM(amount), 0) as total FROM transactions WHERE type = 'deposit'").get().total;
  const totalWithdrawals = db.prepare("SELECT COALESCE(SUM(amount), 0) as total FROM transactions WHERE type = 'withdrawal'").get().total;
  const totalTransfers = db.prepare("SELECT COALESCE(SUM(amount), 0) as total FROM transactions WHERE type = 'transfer_out'").get().total;

  // Recent transactions
  const recentTransactions = db.prepare(`
    SELECT t.*, a.account_number, c.name as customer_name
    FROM transactions t
    JOIN accounts a ON t.account_id = a.id
    JOIN customers c ON a.customer_id = c.id
    ORDER BY t.created_at DESC LIMIT 10
  `).all();

  res.json({
    totalCustomers,
    totalAccounts,
    totalTransactions,
    totalBalance,
    todayTransactions,
    totalDeposits,
    totalWithdrawals,
    totalTransfers,
    recentTransactions
  });
});

// GET /api/admin/customers
app.get('/api/admin/customers', authMiddleware, adminMiddleware, (req, res) => {
  const { search } = req.query;
  let query = `
    SELECT c.*, 
      (SELECT COUNT(*) FROM accounts WHERE customer_id = c.id) as account_count,
      (SELECT COALESCE(SUM(balance), 0) FROM accounts WHERE customer_id = c.id) as total_balance
    FROM customers c
  `;
  const params = [];

  if (search) {
    query += ' WHERE c.name LIKE ? OR c.email LIKE ? OR c.phone LIKE ?';
    const s = `%${search}%`;
    params.push(s, s, s);
  }

  query += ' ORDER BY c.created_at DESC';

  const customers = db.prepare(query).all(...params);
  res.json({ customers });
});

// GET /api/admin/accounts
app.get('/api/admin/accounts', authMiddleware, adminMiddleware, (req, res) => {
  const { search, status } = req.query;
  let query = `
    SELECT a.*, c.name as customer_name, c.email as customer_email
    FROM accounts a
    JOIN customers c ON a.customer_id = c.id
    WHERE 1=1
  `;
  const params = [];

  if (search) {
    query += ' AND (a.account_number LIKE ? OR c.name LIKE ? OR c.email LIKE ?)';
    const s = `%${search}%`;
    params.push(s, s, s);
  }
  if (status) {
    query += ' AND a.status = ?';
    params.push(status);
  }

  query += ' ORDER BY a.created_at DESC';

  const accounts = db.prepare(query).all(...params);
  res.json({ accounts });
});

// GET /api/admin/transactions
app.get('/api/admin/transactions', authMiddleware, adminMiddleware, (req, res) => {
  const { search, type, limit } = req.query;
  let query = `
    SELECT t.*, a.account_number, c.name as customer_name
    FROM transactions t
    JOIN accounts a ON t.account_id = a.id
    JOIN customers c ON a.customer_id = c.id
    WHERE 1=1
  `;
  const params = [];

  if (search) {
    query += ' AND (a.account_number LIKE ? OR c.name LIKE ? OR t.reference_id LIKE ?)';
    const s = `%${search}%`;
    params.push(s, s, s);
  }
  if (type) {
    query += ' AND t.type = ?';
    params.push(type);
  }

  query += ` ORDER BY t.created_at DESC LIMIT ?`;
  params.push(parseInt(limit) || 100);

  const transactions = db.prepare(query).all(...params);
  res.json({ transactions });
});

// PUT /api/admin/accounts/:id/status — Freeze/Activate account
app.put('/api/admin/accounts/:id/status', authMiddleware, adminMiddleware, (req, res) => {
  const { status } = req.body;
  const { id } = req.params;

  if (!['active', 'inactive', 'frozen'].includes(status)) {
    return res.status(400).json({ error: 'Invalid status.' });
  }

  const result = db.prepare('UPDATE accounts SET status = ? WHERE id = ?').run(status, id);
  if (result.changes === 0) {
    return res.status(404).json({ error: 'Account not found.' });
  }

  res.json({ success: true, message: `Account status updated to ${status}.` });
});

// --- Seed sample data if DB is empty ---
const customerCount = db.prepare('SELECT COUNT(*) as count FROM customers').get().count;
if (customerCount === 0) {
  console.log('  📦 Seeding sample data...');

  const seedData = db.transaction(() => {
    // Create sample customers
    const customers = [
      { name: 'Rahul Sharma', email: 'rahul@example.com', phone: '9876543210', address: 'Chennai, Tamil Nadu', pin: '1234' },
      { name: 'Priya Krishnan', email: 'priya@example.com', phone: '9876543211', address: 'Coimbatore, Tamil Nadu', pin: '5678' },
      { name: 'Arun Kumar', email: 'arun@example.com', phone: '9876543212', address: 'Madurai, Tamil Nadu', pin: '4321' }
    ];

    const insertCust = db.prepare('INSERT INTO customers (name, email, phone, address, pin) VALUES (?, ?, ?, ?, ?)');
    const insertAcc = db.prepare('INSERT INTO accounts (account_number, customer_id, account_type, balance) VALUES (?, ?, ?, ?)');
    const insertTxn = db.prepare('INSERT INTO transactions (account_id, type, amount, balance_after, description, created_at) VALUES (?, ?, ?, ?, ?, ?)');

    const custIds = [];
    const accIds = [];
    const accNums = ['1001234567', '1001234568', '1001234569'];

    customers.forEach((c, i) => {
      const r = insertCust.run(c.name, c.email, c.phone, c.address, hashPin(c.pin));
      custIds.push(r.lastInsertRowid);
      const ar = insertAcc.run(accNums[i], r.lastInsertRowid, 'savings', 0);
      accIds.push(ar.lastInsertRowid);
    });

    // Sample transactions for Rahul (account 1)
    const txns = [
      { type: 'deposit', amount: 50000, desc: 'Initial Deposit', days: 30 },
      { type: 'deposit', amount: 15000, desc: 'Salary Credit', days: 25 },
      { type: 'withdrawal', amount: 5000, desc: 'ATM Withdrawal', days: 20 },
      { type: 'deposit', amount: 8000, desc: 'Freelance Payment', days: 15 },
      { type: 'withdrawal', amount: 3000, desc: 'Online Purchase', days: 10 },
      { type: 'transfer_out', amount: 10000, desc: 'Transfer to Priya (1001234568)', days: 5 },
      { type: 'deposit', amount: 20000, desc: 'Salary Credit', days: 2 }
    ];

    let balance = 0;
    txns.forEach(t => {
      if (t.type === 'deposit' || t.type === 'transfer_in') balance += t.amount;
      else balance -= t.amount;
      const date = new Date(Date.now() - t.days * 86400000).toISOString().replace('T', ' ').slice(0, 19);
      insertTxn.run(accIds[0], t.type, t.amount, balance, t.desc, date);
    });
    db.prepare('UPDATE accounts SET balance = ? WHERE id = ?').run(balance, accIds[0]);

    // Priya gets the transfer + some deposits
    let balance2 = 0;
    const txns2 = [
      { type: 'deposit', amount: 30000, desc: 'Initial Deposit', days: 28 },
      { type: 'transfer_in', amount: 10000, desc: 'Transfer from Rahul (1001234567)', days: 5 },
      { type: 'withdrawal', amount: 2000, desc: 'Shopping', days: 3 }
    ];
    txns2.forEach(t => {
      if (t.type === 'deposit' || t.type === 'transfer_in') balance2 += t.amount;
      else balance2 -= t.amount;
      const date = new Date(Date.now() - t.days * 86400000).toISOString().replace('T', ' ').slice(0, 19);
      insertTxn.run(accIds[1], t.type, t.amount, balance2, t.desc, date);
    });
    db.prepare('UPDATE accounts SET balance = ? WHERE id = ?').run(balance2, accIds[1]);

    // Arun gets some deposits
    let balance3 = 0;
    const txns3 = [
      { type: 'deposit', amount: 100000, desc: 'Business Deposit', days: 20 },
      { type: 'withdrawal', amount: 15000, desc: 'Rent Payment', days: 10 }
    ];
    txns3.forEach(t => {
      if (t.type === 'deposit' || t.type === 'transfer_in') balance3 += t.amount;
      else balance3 -= t.amount;
      const date = new Date(Date.now() - t.days * 86400000).toISOString().replace('T', ' ').slice(0, 19);
      insertTxn.run(accIds[2], t.type, t.amount, balance3, t.desc, date);
    });
    db.prepare('UPDATE accounts SET balance = ? WHERE id = ?').run(balance3, accIds[2]);
  });

  seedData();
  console.log('  ✅ Sample data seeded successfully.');
}

// --- Serve React Frontend (Production) ---
const clientBuildPath = path.join(__dirname, '..', 'client', 'dist');
if (fs.existsSync(clientBuildPath)) {
  app.use(express.static(clientBuildPath));
  // For any non-API route, serve the React app (SPA routing)
  app.get('*', (req, res) => {
    if (!req.path.startsWith('/api')) {
      res.sendFile(path.join(clientBuildPath, 'index.html'));
    }
  });
  console.log('  📂 Serving React build from client/dist');
}

// --- Start Server ---
app.listen(PORT, () => {
  console.log(`\n  🏦 Banking Transaction Management System`);
  console.log(`  ──────────────────────────────────────────`);
  console.log(`  📡 API Server:  http://localhost:${PORT}`);
  console.log(`  🔐 Admin Login: username: admin | password: admin123`);
  console.log(`  👤 Sample Login: account: 1001234567 | PIN: 1234\n`);
});
