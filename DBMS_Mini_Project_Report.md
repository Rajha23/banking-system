# Banking Transaction Management System
## DBMS Mini Project Report

---

## 1. ABSTRACT

The **Banking Transaction Management System** is a full-stack web application designed to simulate real-world banking operations while demonstrating core Database Management System (DBMS) concepts. The system enables customers to perform fundamental banking operations — deposits, withdrawals, and fund transfers — while maintaining data integrity through ACID-compliant transactions. An administrative dashboard provides system-wide monitoring and management capabilities. The project is built using **React.js** for the frontend, **Node.js with Express** for the backend, and **SQLite** as the relational database, effectively showcasing practical implementations of transaction management, referential integrity, constraints, and indexing.

---

## 2. INTRODUCTION

### 2.1 Background
In today's digital era, banking systems are among the most data-critical applications in existence. They demand absolute reliability, consistency, and security in managing financial data. A single inconsistency in a bank's database — such as debiting a sender's account without crediting the recipient — can have severe consequences. This project explores how relational databases address these challenges through transaction management and integrity constraints.

### 2.2 Problem Statement
To design and implement a Banking Transaction Management System that:
- Manages customer accounts and financial transactions reliably
- Demonstrates ACID properties in real-world scenarios like fund transfers
- Enforces data integrity through constraints and referential integrity
- Provides a secure, user-friendly interface for both customers and administrators

### 2.3 Objectives
1. Implement a relational database schema with proper normalization
2. Demonstrate ACID transaction properties through atomic fund transfers
3. Enforce referential integrity using foreign key constraints
4. Apply CHECK constraints for business rule validation
5. Optimize query performance using database indexing
6. Build a secure authentication system with hashed credentials
7. Provide an intuitive web-based user interface

---

## 3. SYSTEM REQUIREMENTS

### 3.1 Software Requirements
| Component | Technology | Version |
|-----------|-----------|---------|
| Frontend | React.js (Vite) | 19.x |
| Backend | Node.js + Express | 25.x / 5.x |
| Database | SQLite (better-sqlite3) | 3.x |
| Styling | Vanilla CSS | - |
| Package Manager | npm | 10.x |

### 3.2 Hardware Requirements
| Resource | Minimum |
|----------|---------|
| Processor | Intel i3 or equivalent |
| RAM | 4 GB |
| Storage | 500 MB free space |
| Network | Internet (for initial setup) |

---

## 4. SYSTEM DESIGN

### 4.1 System Architecture

The application follows a **three-tier client-server architecture**:

```
┌──────────────────────────┐
│     PRESENTATION TIER    │
│  React.js (Vite) SPA     │
│  - Landing Page           │
│  - Customer Portal        │
│  - Admin Dashboard        │
└──────────┬───────────────┘
           │ HTTP REST API
┌──────────▼───────────────┐
│     APPLICATION TIER     │
│  Node.js + Express.js     │
│  - Authentication         │
│  - Business Logic         │
│  - Transaction Processing │
└──────────┬───────────────┘
           │ SQL Queries
┌──────────▼───────────────┐
│       DATA TIER          │
│  SQLite Database          │
│  - customers table        │
│  - accounts table         │
│  - transactions table     │
└──────────────────────────┘
```

### 4.2 ER Diagram

```
┌─────────────────┐         ┌─────────────────┐         ┌─────────────────┐
│   CUSTOMERS     │         │    ACCOUNTS     │         │  TRANSACTIONS   │
├─────────────────┤         ├─────────────────┤         ├─────────────────┤
│ *id (PK)        │──1───M──│ *id (PK)        │──1───M──│ *id (PK)        │
│  name           │         │  account_number │         │  account_id(FK) │
│  email (UNIQUE) │         │  customer_id(FK)│         │  type           │
│  phone          │         │  account_type   │         │  amount         │
│  address        │         │  balance        │         │  balance_after  │
│  pin (hashed)   │         │  status         │         │  reference_id   │
│  created_at     │         │  created_at     │         │  description    │
└─────────────────┘         └─────────────────┘         │  created_at     │
                                                        └─────────────────┘
```

**Relationships:**
- **Customers → Accounts**: One-to-Many (A customer can have multiple accounts)
- **Accounts → Transactions**: One-to-Many (An account can have multiple transactions)

### 4.3 Database Schema

#### Table: `customers`
| Column | Data Type | Constraints |
|--------|-----------|-------------|
| id | INTEGER | PRIMARY KEY, AUTOINCREMENT |
| name | TEXT | NOT NULL |
| email | TEXT | UNIQUE, NOT NULL |
| phone | TEXT | — |
| address | TEXT | — |
| pin | TEXT | NOT NULL (stored as SHA-256 hash) |
| created_at | TEXT | DEFAULT current timestamp |

#### Table: `accounts`
| Column | Data Type | Constraints |
|--------|-----------|-------------|
| id | INTEGER | PRIMARY KEY, AUTOINCREMENT |
| account_number | TEXT | UNIQUE, NOT NULL |
| customer_id | INTEGER | NOT NULL, FOREIGN KEY → customers(id) |
| account_type | TEXT | CHECK IN ('savings', 'current'), DEFAULT 'savings' |
| balance | REAL | DEFAULT 0.00, CHECK (balance >= 0) |
| status | TEXT | CHECK IN ('active', 'inactive', 'frozen'), DEFAULT 'active' |
| created_at | TEXT | DEFAULT current timestamp |

#### Table: `transactions`
| Column | Data Type | Constraints |
|--------|-----------|-------------|
| id | INTEGER | PRIMARY KEY, AUTOINCREMENT |
| account_id | INTEGER | NOT NULL, FOREIGN KEY → accounts(id) |
| type | TEXT | CHECK IN ('deposit', 'withdrawal', 'transfer_in', 'transfer_out'), NOT NULL |
| amount | REAL | NOT NULL, CHECK (amount > 0) |
| balance_after | REAL | NOT NULL |
| reference_id | TEXT | — (links transfer pairs) |
| description | TEXT | — |
| created_at | TEXT | DEFAULT current timestamp |

### 4.4 Schema Creation SQL

```sql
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

-- Performance Indexes
CREATE INDEX IF NOT EXISTS idx_transactions_account ON transactions(account_id);
CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions(created_at);
CREATE INDEX IF NOT EXISTS idx_accounts_customer ON accounts(customer_id);
CREATE INDEX IF NOT EXISTS idx_accounts_number ON accounts(account_number);
```

---

## 5. DBMS CONCEPTS DEMONSTRATED

### 5.1 ACID Properties

#### A — Atomicity
Fund transfers are the classic example of atomicity. When transferring ₹10,000 from Account A to Account B, four operations must occur as a single unit:
1. Verify sender has sufficient balance
2. Debit sender's account
3. Credit recipient's account
4. Record transactions for both accounts

**Implementation:**
```javascript
const transfer = db.transaction(() => {
    // Debit sender
    db.prepare('UPDATE accounts SET balance = ? WHERE id = ?')
      .run(senderNewBalance, senderAccountId);

    // Credit recipient
    db.prepare('UPDATE accounts SET balance = ? WHERE id = ?')
      .run(recipientNewBalance, recipientId);

    // Record both transaction entries
    db.prepare('INSERT INTO transactions (...) VALUES (...)').run(/* sender */);
    db.prepare('INSERT INTO transactions (...) VALUES (...)').run(/* recipient */);

    return senderNewBalance;
});

// If ANY step fails, ALL changes are rolled back
try {
    const newBalance = transfer();  // COMMIT
} catch (err) {
    // Automatic ROLLBACK — no partial updates
    res.status(400).json({ error: err.message });
}
```

If the recipient's account is frozen or any constraint is violated, the entire transaction rolls back — the sender's money is never lost.

#### C — Consistency
The database moves from one valid state to another through constraints:
- **CHECK constraint**: `balance >= 0` prevents negative balances
- **CHECK constraint**: `amount > 0` prevents zero/negative transaction amounts
- **CHECK constraint**: `account_type IN ('savings', 'current')` ensures valid types
- **UNIQUE constraint**: Prevents duplicate emails and account numbers
- **NOT NULL constraints**: Ensures required fields are always populated

#### I — Isolation
SQLite uses **WAL (Write-Ahead Logging)** mode, enabled via:
```javascript
db.pragma('journal_mode = WAL');
```
This allows multiple concurrent readers while writes are serialized, preventing dirty reads and ensuring each transaction operates in isolation.

#### D — Durability
Once a transaction is committed, the data is written to the SQLite database file on disk (`banking.db`). Even in the event of a system crash or power failure, all committed transactions are preserved and recoverable.

### 5.2 Referential Integrity

Foreign key constraints enforce parent-child relationships:
```sql
FOREIGN KEY (customer_id) REFERENCES customers(id)
FOREIGN KEY (account_id) REFERENCES accounts(id)
```

Enabled at runtime via:
```javascript
db.pragma('foreign_keys = ON');
```

This ensures:
- An account cannot be created for a non-existent customer
- A transaction cannot reference a non-existent account
- Prevents orphaned records in the database

### 5.3 Indexing

Indexes are created on frequently queried columns to optimize read performance:

| Index | Column(s) | Purpose |
|-------|-----------|---------|
| idx_accounts_number | account_number | Fast account lookup during login/transfer |
| idx_accounts_customer | customer_id | Quick retrieval of all accounts for a customer |
| idx_transactions_account | account_id | Efficient transaction history queries |
| idx_transactions_date | created_at | Sorted chronological queries |

### 5.4 Data Security
- **PIN Hashing**: Customer PINs are stored as SHA-256 hashes, never in plaintext
- **Token-based Authentication**: Session tokens with 2-hour expiry
- **Input Validation**: Server-side validation on all API endpoints

---

## 6. MODULES AND FEATURES

### 6.1 Customer Module
| Feature | Description |
|---------|-------------|
| Registration | Create a new account with name, email, phone, PIN |
| Login | Authenticate using account number + 4-digit PIN |
| Dashboard | View balance, account details, recent transactions |
| Deposit | Add funds with instant balance update |
| Withdrawal | Withdraw funds with balance verification |
| Transfer | ACID-compliant fund transfer to another account |
| History | View complete transaction history with filters |

### 6.2 Admin Module
| Feature | Description |
|---------|-------------|
| Dashboard | System-wide statistics and analytics |
| Customer Management | View and search all registered customers |
| Account Management | View accounts, freeze/activate accounts |
| Transaction Monitoring | Search and filter all system transactions |

### 6.3 API Endpoints

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | /api/register | Create new customer + account | No |
| POST | /api/auth/login | Customer login | No |
| GET | /api/account | Get account details | Customer |
| POST | /api/deposit | Deposit funds | Customer |
| POST | /api/withdraw | Withdraw funds | Customer |
| POST | /api/transfer | Transfer funds (ACID) | Customer |
| GET | /api/transactions | Transaction history | Customer |
| POST | /api/admin/login | Admin login | No |
| GET | /api/admin/stats | Dashboard statistics | Admin |
| GET | /api/admin/customers | List all customers | Admin |
| GET | /api/admin/accounts | List all accounts | Admin |
| GET | /api/admin/transactions | List all transactions | Admin |
| PUT | /api/admin/accounts/:id/status | Freeze/Activate account | Admin |

---

## 7. USER INTERFACE

### 7.1 Design Specifications
- **Theme**: Premium dark mode with blue accent colors
- **Typography**: System fonts with monospace for account numbers
- **Layout**: Responsive design for all screen sizes
- **Animations**: Smooth CSS transitions and fade-in effects
- **Components**: Glassmorphism cards, gradient buttons, animated bank cards

### 7.2 Key Screens
1. **Landing Page** — Hero section with animated bank cards, feature highlights, ACID concepts
2. **Registration Page** — Multi-field form with real-time validation
3. **Login Page** — Account number + PIN authentication with demo credentials
4. **Customer Dashboard** — Balance card, quick action buttons, recent transactions
5. **Deposit/Withdraw Pages** — Amount input with quick-select buttons
6. **Transfer Page** — Recipient lookup, amount entry, transfer summary
7. **Transaction History** — Filterable list with type badges and balance tracking
8. **Admin Dashboard** — Statistics cards, tabbed tables for customers/accounts/transactions

---

## 8. IMPLEMENTATION

### 8.1 Project Structure

```
banking-system/
├── package.json                 # Root build & deploy scripts
├── render.yaml                  # Deployment configuration
├── README.md                    # Project documentation
├── .gitignore
│
├── server/                      # Backend
│   ├── package.json
│   ├── server.js                # Express API + SQLite DB (700 lines)
│   └── data/
│       └── banking.db           # SQLite database (auto-created)
│
└── client/                      # Frontend
    ├── package.json
    ├── vite.config.js            # Vite config with API proxy
    ├── index.html
    └── src/
        ├── main.jsx              # App entry point
        ├── App.jsx               # Router + Auth context
        ├── index.css             # Design system (CSS variables)
        ├── App.css               # Page-level styles
        ├── components/
        │   ├── Navbar.jsx        # Responsive navigation
        │   └── Toast.jsx         # Notification component
        └── pages/
            ├── Landing.jsx       # Home page
            ├── Register.jsx      # Account registration
            ├── Login.jsx         # Customer login
            ├── Dashboard.jsx     # Account overview
            ├── Deposit.jsx       # Deposit funds
            ├── Withdraw.jsx      # Withdraw funds
            ├── Transfer.jsx      # Fund transfer
            ├── History.jsx       # Transaction history
            ├── AdminLogin.jsx    # Admin authentication
            └── Admin.jsx         # Admin dashboard
```

### 8.2 Key Implementation Details

**1. Atomic Transfer (server.js)**
The fund transfer operation wraps four SQL statements inside `db.transaction()`, ensuring atomicity. If the recipient's account is frozen or the sender has insufficient funds, all changes are rolled back automatically.

**2. Authentication Flow**
- Customer PINs are hashed using SHA-256 before storage
- On login, a cryptographically random 32-byte token is generated
- Tokens are stored server-side with a 2-hour expiry
- All protected routes use middleware to validate tokens

**3. State Management (App.jsx)**
- React Context API manages global authentication state
- `localStorage` persists session data across page refreshes
- Protected routes redirect unauthenticated users to login

---

## 9. TESTING

### 9.1 Test Cases

| # | Test Case | Input | Expected Output | Result |
|---|-----------|-------|-----------------|--------|
| 1 | Customer Registration | Valid name, email, PIN | Account created with unique number | ✅ Pass |
| 2 | Duplicate Email Registration | Existing email | Error: "Account already exists" | ✅ Pass |
| 3 | Invalid PIN (3 digits) | PIN: "123" | Error: "PIN must be 4 digits" | ✅ Pass |
| 4 | Customer Login | Valid account + PIN | Dashboard with balance | ✅ Pass |
| 5 | Wrong PIN Login | Correct account, wrong PIN | Error: "Incorrect PIN" | ✅ Pass |
| 6 | Deposit ₹5,000 | Amount: 5000 | Balance increases by ₹5,000 | ✅ Pass |
| 7 | Withdraw > Balance | Amount > current balance | Error: "Insufficient balance" | ✅ Pass |
| 8 | Valid Withdrawal | Amount ≤ balance | Balance decreases correctly | ✅ Pass |
| 9 | Fund Transfer | ₹10,000 to valid account | Sender debited, recipient credited | ✅ Pass |
| 10 | Transfer to Frozen Account | Recipient frozen | Error: "Account not active" | ✅ Pass |
| 11 | Transfer to Self | Same account number | Error: "Cannot transfer to same account" | ✅ Pass |
| 12 | Transaction History | Filter by type | Correct filtered results | ✅ Pass |
| 13 | Admin Login | Valid credentials | Admin dashboard loads | ✅ Pass |
| 14 | Admin Freeze Account | Active account | Status changes to "frozen" | ✅ Pass |
| 15 | Negative Balance Prevention | Withdraw all + more | CHECK constraint prevents it | ✅ Pass |

### 9.2 ACID Transaction Verification

**Test Scenario**: Transfer ₹10,000 from Rahul (₹75,000) to Priya (₹38,000)

| Step | Action | Rahul's Balance | Priya's Balance |
|------|--------|----------------|-----------------|
| Before | — | ₹75,000 | ₹38,000 |
| After | Successful transfer | ₹65,000 | ₹48,000 |
| Total | Sum unchanged | ₹1,13,000 | ₹1,13,000 ✅ |

**Atomicity verified**: Total funds in the system remain constant.

---

## 10. SAMPLE DATA

The system auto-seeds with sample data for demonstration:

### Customers
| Name | Account Number | PIN | Initial Balance |
|------|---------------|-----|-----------------|
| Rahul Sharma | 1001234567 | 1234 | ₹75,000 |
| Priya Krishnan | 1001234568 | 5678 | ₹38,000 |
| Arun Kumar | 1001234569 | 4321 | ₹85,000 |

### Admin Credentials
| Username | Password |
|----------|----------|
| admin | admin123 |

---

## 11. HOW TO RUN

### Step 1: Install Dependencies
```bash
cd banking-system/server && npm install
cd ../client && npm install
```

### Step 2: Start Backend Server
```bash
cd server && npm start
# Server runs on http://localhost:3001
```

### Step 3: Start Frontend
```bash
cd client && npm run dev
# App runs on http://localhost:5173
```

### Step 4: Open in Browser
Navigate to **http://localhost:5173** and use the demo credentials to explore.

---

## 12. CONCLUSION

The **Banking Transaction Management System** successfully demonstrates the practical application of core DBMS concepts in a real-world scenario. Key achievements include:

1. **ACID Compliance**: Fund transfers are fully atomic — partial updates are impossible, ensuring financial data integrity.
2. **Referential Integrity**: Foreign key constraints maintain valid relationships between customers, accounts, and transactions.
3. **Data Validation**: CHECK constraints enforce business rules (non-negative balances, valid transaction types) at the database level.
4. **Performance Optimization**: Strategic indexing on frequently queried columns ensures efficient data retrieval.
5. **Security**: PIN hashing and token-based authentication protect sensitive customer data.
6. **Full-Stack Integration**: A modern React frontend seamlessly communicates with an Express backend, providing a professional user experience.

The project bridges the gap between theoretical DBMS concepts learned in the classroom and their practical implementation in production-grade applications.

---

## 13. FUTURE ENHANCEMENTS

1. **Multi-Currency Support** — Enable transactions in different currencies with live exchange rates
2. **Recurring Payments** — Scheduled automatic transfers (standing instructions)
3. **Two-Factor Authentication** — OTP-based login for enhanced security
4. **PDF Statements** — Generate downloadable monthly account statements
5. **Interest Calculation** — Automatic interest computation for savings accounts
6. **Audit Logging** — Track all admin actions for regulatory compliance
7. **Mobile Responsive PWA** — Progressive Web App for mobile banking

---

## 14. REFERENCES

1. Silberschatz, A., Korth, H.F., & Sudarshan, S. — *Database System Concepts*, 7th Edition
2. SQLite Documentation — https://www.sqlite.org/docs.html
3. Express.js Documentation — https://expressjs.com/
4. React Documentation — https://react.dev/
5. MDN Web Docs — https://developer.mozilla.org/
6. Node.js Documentation — https://nodejs.org/docs/

---

*Report prepared for DBMS Mini Project submission.*
