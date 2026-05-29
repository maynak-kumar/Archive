import initSqlJs, { Database as SqlJsDatabase } from 'sql.js';
import fs from 'fs';
import path from 'path';

let db: SqlJsDatabase | null = null;
const DB_PATH = path.join(process.cwd(), 'database.sqlite');

export async function getDb(): Promise<SqlJsDatabase> {
  if (db) return db;
  
  const SQL = await initSqlJs();
  
  if (fs.existsSync(DB_PATH)) {
    const buffer = fs.readFileSync(DB_PATH);
    db = new SQL.Database(buffer);
  } else {
    db = new SQL.Database();
    initializeDatabase(db);
  }
  
  return db;
}

export function saveDb(): void {
  if (!db) return;
  const data = db.export();
  fs.writeFileSync(DB_PATH, data);
}

function initializeDatabase(database: SqlJsDatabase): void {
  database.run(`
    CREATE TABLE IF NOT EXISTS companies (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS departments (
      id TEXT PRIMARY KEY,
      company_id TEXT NOT NULL,
      name TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (company_id) REFERENCES companies(id)
    );

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      company_id TEXT NOT NULL,
      department_id TEXT,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      name TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('super_admin', 'manager', 'employee')),
      avatar_url TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (company_id) REFERENCES companies(id),
      FOREIGN KEY (department_id) REFERENCES departments(id)
    );

    CREATE TABLE IF NOT EXISTS wallets (
      id TEXT PRIMARY KEY,
      user_id TEXT,
      department_id TEXT,
      company_id TEXT NOT NULL,
      balance REAL DEFAULT 0,
      daily_limit REAL DEFAULT 5000,
      monthly_limit REAL DEFAULT 50000,
      status TEXT DEFAULT 'active' CHECK(status IN ('active', 'frozen', 'pending')),
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (department_id) REFERENCES departments(id),
      FOREIGN KEY (company_id) REFERENCES companies(id)
    );

    CREATE TABLE IF NOT EXISTS wallet_limits (
      id TEXT PRIMARY KEY,
      wallet_id TEXT NOT NULL,
      category TEXT NOT NULL,
      monthly_limit REAL NOT NULL,
      FOREIGN KEY (wallet_id) REFERENCES wallets(id)
    );

    CREATE TABLE IF NOT EXISTS transactions (
      id TEXT PRIMARY KEY,
      wallet_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      company_id TEXT NOT NULL,
      merchant_name TEXT NOT NULL,
      amount REAL NOT NULL,
      category TEXT NOT NULL,
      status TEXT DEFAULT 'pending' CHECK(status IN ('approved', 'pending', 'flagged', 'rejected')),
      receipt_url TEXT,
      notes TEXT,
      transaction_date TEXT NOT NULL,
      flagged_reason TEXT,
      ai_confidence REAL,
      ai_suggestion TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (wallet_id) REFERENCES wallets(id),
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (company_id) REFERENCES companies(id)
    );

    CREATE TABLE IF NOT EXISTS approvals (
      id TEXT PRIMARY KEY,
      transaction_id TEXT NOT NULL,
      approver_id TEXT NOT NULL,
      status TEXT DEFAULT 'pending' CHECK(status IN ('approved', 'rejected', 'escalated')),
      comments TEXT,
      ai_suggestion TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (transaction_id) REFERENCES transactions(id),
      FOREIGN KEY (approver_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS policies (
      id TEXT PRIMARY KEY,
      company_id TEXT NOT NULL,
      name TEXT NOT NULL,
      type TEXT NOT NULL,
      threshold REAL,
      category TEXT,
      merchant_blacklist TEXT,
      time_restriction TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (company_id) REFERENCES companies(id)
    );

    CREATE TABLE IF NOT EXISTS category_mappings (
      id TEXT PRIMARY KEY,
      company_id TEXT NOT NULL,
      keyword TEXT NOT NULL,
      category TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (company_id) REFERENCES companies(id)
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id TEXT PRIMARY KEY,
      company_id TEXT NOT NULL,
      user_id TEXT,
      action TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id TEXT,
      details TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (company_id) REFERENCES companies(id)
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      read INTEGER DEFAULT 0,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );
  `);

  seedDatabase(database);
}

function seedDatabase(database: SqlJsDatabase): void {
  const companyId = 'comp_nexus_001';

  database.run(`INSERT INTO companies (id, name) VALUES (?, ?)`, [companyId, 'Nexus Technologies Pvt Ltd']);
  
  const departments = [
    { id: 'dept_eng_001', name: 'Engineering' },
    { id: 'dept_mkt_001', name: 'Marketing' },
    { id: 'dept_ops_001', name: 'Operations' }
  ];
  
  departments.forEach(dept => {
    database.run(`INSERT INTO departments (id, company_id, name) VALUES (?, ?, ?)`, [dept.id, companyId, dept.name]);
  });
  
  database.run(`INSERT INTO users (id, company_id, department_id, email, password_hash, name, role) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    ['user_admin_001', companyId, null, 'admin@nexustech.com', '$2a$10$Ml67/DIoWq1JQe2NrSbEVOX4LqxdJ9I63Y8yNUqj3g/jazGt2PSSu', 'Rajesh Kumar', 'super_admin']);
  database.run(`INSERT INTO users (id, company_id, department_id, email, password_hash, name, role) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    ['user_mgr_001', companyId, 'dept_eng_001', 'manager@nexustech.com', '$2a$10$Ml67/DIoWq1JQe2NrSbEVOX4LqxdJ9I63Y8yNUqj3g/jazGt2PSSu', 'Priya Sharma', 'manager']);
  database.run(`INSERT INTO users (id, company_id, department_id, email, password_hash, name, role) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    ['user_emp_001', companyId, 'dept_eng_001', 'employee@nexustech.com', '$2a$10$Ml67/DIoWq1JQe2NrSbEVOX4LqxdJ9I63Y8yNUqj3g/jazGt2PSSu', 'Amit Patel', 'employee']);
  database.run(`INSERT INTO users (id, company_id, department_id, email, password_hash, name, role) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    ['user_emp_002', companyId, 'dept_eng_001', 'sneha@nexustech.com', '$2a$10$Ml67/DIoWq1JQe2NrSbEVOX4LqxdJ9I63Y8yNUqj3g/jazGt2PSSu', 'Sneha Gupta', 'employee']);
  database.run(`INSERT INTO users (id, company_id, department_id, email, password_hash, name, role) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    ['user_emp_003', companyId, 'dept_mkt_001', 'rahul@nexustech.com', '$2a$10$Ml67/DIoWq1JQe2NrSbEVOX4LqxdJ9I63Y8yNUqj3g/jazGt2PSSu', 'Rahul Verma', 'employee']);
  database.run(`INSERT INTO users (id, company_id, department_id, email, password_hash, name, role) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    ['user_emp_004', companyId, 'dept_mkt_001', 'anita@nexustech.com', '$2a$10$Ml67/DIoWq1JQe2NrSbEVOX4LqxdJ9I63Y8yNUqj3g/jazGt2PSSu', 'Anita Desai', 'employee']);
  database.run(`INSERT INTO users (id, company_id, department_id, email, password_hash, name, role) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    ['user_emp_005', companyId, 'dept_ops_001', 'vikram@nexustech.com', '$2a$10$Ml67/DIoWq1JQe2NrSbEVOX4LqxdJ9I63Y8yNUqj3g/jazGt2PSSu', 'Vikram Singh', 'employee']);
  database.run(`INSERT INTO users (id, company_id, department_id, email, password_hash, name, role) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    ['user_emp_006', companyId, 'dept_ops_001', 'meera@nexustech.com', '$2a$10$Ml67/DIoWq1JQe2NrSbEVOX4LqxdJ9I63Y8yNUqj3g/jazGt2PSSu', 'Meera Joshi', 'employee']);

  database.run(`INSERT INTO wallets (id, user_id, company_id, balance, daily_limit, monthly_limit, status) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    ['wallet_admin_001', 'user_admin_001', companyId, 500000, 100000, 1000000, 'active']);
  database.run(`INSERT INTO wallets (id, user_id, department_id, company_id, balance, daily_limit, monthly_limit, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    ['wallet_eng_001', null, 'dept_eng_001', companyId, 150000, 30000, 300000, 'active']);
  database.run(`INSERT INTO wallets (id, user_id, department_id, company_id, balance, daily_limit, monthly_limit, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    ['wallet_mkt_001', null, 'dept_mkt_001', companyId, 80000, 20000, 200000, 'active']);
  database.run(`INSERT INTO wallets (id, user_id, department_id, company_id, balance, daily_limit, monthly_limit, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    ['wallet_ops_001', null, 'dept_ops_001', companyId, 60000, 15000, 150000, 'active']);
  
  const users = ['user_emp_001', 'user_emp_002', 'user_emp_003', 'user_emp_004', 'user_emp_005', 'user_emp_006'];
  users.forEach((userId, idx) => {
    const walletId = `wallet_user_00${idx + 1}`;
    const balance = Math.floor(Math.random() * 20000) + 5000;
    database.run(`INSERT INTO wallets (id, user_id, company_id, balance, daily_limit, monthly_limit, status) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [walletId, userId, companyId, balance, 5000, 50000, 'active']);
  });

  const merchants = [
    { name: 'Swiggy', category: 'Meals' },
    { name: 'Zomato', category: 'Meals' },
    { name: 'Uber', category: 'Travel' },
    { name: 'Ola', category: 'Travel' },
    { name: 'MakeMyTrip', category: 'Travel' },
    { name: 'Marriott', category: 'Accommodation' },
    { name: 'Treebo', category: 'Accommodation' },
    { name: 'AWS', category: 'Software' },
    { name: 'GitHub', category: 'Software' },
    { name: 'Figma', category: 'Software' },
    { name: 'Amazon', category: 'Office Supplies' },
    { name: 'Flipkart', category: 'Office Supplies' },
    { name: 'Google Ads', category: 'Marketing' },
    { name: 'Facebook Ads', category: 'Marketing' },
    { name: 'BSES', category: 'Utilities' },
    { name: 'Tata Power', category: 'Utilities' }
  ];

  const statuses = ['approved', 'approved', 'approved', 'pending', 'flagged'];
  
  for (let i = 0; i < 60; i++) {
    const daysAgo = Math.floor(Math.random() * 30);
    const date = new Date();
    date.setDate(date.getDate() - daysAgo);
    const transactionDate = date.toISOString().split('T')[0];
    
    const merchant = merchants[Math.floor(Math.random() * merchants.length)];
    const amount = Math.floor(Math.random() * 8000) + 500;
    const status = statuses[Math.floor(Math.random() * statuses.length)];
    const userId = users[Math.floor(Math.random() * users.length)];
    const walletId = `wallet_user_00${users.indexOf(userId) + 1}`;
    
    let flaggedReason = null;
    if (status === 'flagged') {
      if (amount > 10000) {
        flaggedReason = `Exceeds single transaction limit of ₹10,000 by ₹${amount - 10000}`;
      } else if (merchant.name === 'Swiggy' && amount > 500) {
        flaggedReason = 'Meals transaction exceeds ₹500 per transaction limit';
      } else {
        flaggedReason = 'Duplicate transaction detected within 24 hours';
      }
    }

    database.run(`INSERT INTO transactions (id, wallet_id, user_id, company_id, merchant_name, amount, category, status, transaction_date, flagged_reason, ai_confidence) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [`txn_${String(i + 1).padStart(3, '0')}`, walletId, userId, companyId, merchant.name, amount, merchant.category, status, transactionDate, flaggedReason, Math.random() * 0.3 + 0.7]);
  }

  database.run(`INSERT INTO policies (id, company_id, name, type, threshold, category) VALUES (?, ?, ?, ?, ?, ?)`,
    ['pol_001', companyId, 'Single Transaction Limit', 'amount_threshold', 10000, null]);
  database.run(`INSERT INTO policies (id, company_id, name, type, threshold, category) VALUES (?, ?, ?, ?, ?, ?)`,
    ['pol_002', companyId, 'Meals Per Transaction', 'category_limit', 500, 'Meals']);
  database.run(`INSERT INTO policies (id, company_id, name, type, time_restriction) VALUES (?, ?, ?, ?, ?)`,
    ['pol_003', companyId, 'Late Night Spending', 'time_restriction', '23:00-06:00']);
  database.run(`INSERT INTO policies (id, company_id, name, type) VALUES (?, ?, ?, ?)`,
    ['pol_004', companyId, 'Weekend Non-Travel Spend', 'weekend_flag']);
  database.run(`INSERT INTO policies (id, company_id, name, type, merchant_blacklist) VALUES (?, ?, ?, ?, ?)`,
    ['pol_005', companyId, 'Vendor Blacklist', 'merchant_blacklist', 'Casino, Liquor Store, Poker']);

  database.run(`INSERT INTO category_mappings (id, company_id, keyword, category) VALUES (?, ?, ?, ?)`,
    ['cm_001', companyId, 'Swiggy', 'Meals']);
  database.run(`INSERT INTO category_mappings (id, company_id, keyword, category) VALUES (?, ?, ?, ?)`,
    ['cm_002', companyId, 'Zomato', 'Meals']);
  database.run(`INSERT INTO category_mappings (id, company_id, keyword, category) VALUES (?, ?, ?, ?)`,
    ['cm_003', companyId, 'Uber', 'Travel']);
  database.run(`INSERT INTO category_mappings (id, company_id, keyword, category) VALUES (?, ?, ?, ?)`,
    ['cm_004', companyId, 'AWS', 'Software']);
  database.run(`INSERT INTO category_mappings (id, company_id, keyword, category) VALUES (?, ?, ?, ?)`,
    ['cm_005', companyId, 'GitHub', 'Software']);

  saveDb();
}
