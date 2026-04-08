# Banking Transaction Management System

> **DBMS Mini Project** — A full-stack banking application demonstrating transaction management concepts.

## 🏦 Overview

A database system that manages bank accounts, deposits, withdrawals, and transaction history. It ensures data consistency using transaction management concepts (ACID properties).

## 🛠️ Tech Stack

| Layer     | Technology            |
|-----------|-----------------------|
| Frontend  | React (Vite)          |
| Backend   | Node.js + Express     |
| Database  | SQLite (better-sqlite3)|
| Styling   | Vanilla CSS (Dark Blue Theme) |

## 📋 DBMS Concepts Demonstrated

- **Atomicity**: Transfers use BEGIN/COMMIT/ROLLBACK — both sides succeed or fail together
- **Consistency**: CHECK constraints ensure balances ≥ 0, valid account types, and valid transaction types
- **Isolation**: SQLite WAL mode for concurrent reads with serialized writes
- **Durability**: All committed transactions persisted to disk
- **Referential Integrity**: Foreign keys between customers ↔ accounts ↔ transactions
- **Indexing**: Optimized queries on frequently searched columns

## 🚀 Getting Started

### 1. Start the Backend
```bash
cd server
npm install
npm start
```
Server runs on http://localhost:3001

### 2. Start the Frontend
```bash
cd client
npm install
npm run dev
```
Frontend runs on http://localhost:5173

## 🔐 Demo Credentials

### Customer Login
| Account Number | PIN  | Name           |
|---------------|------|----------------|
| 1001234567    | 1234 | Rahul Sharma   |
| 1001234568    | 5678 | Priya Krishnan |
| 1001234569    | 4321 | Arun Kumar     |

### Admin Login
| Username | Password |
|----------|----------|
| admin    | admin123 |

## ✨ Features

### Customer Portal
- Open new bank account (Savings/Current)
- Login with Account Number + PIN
- Deposit & Withdraw funds
- Transfer money between accounts (ACID)
- View complete transaction history with filters

### Admin Dashboard
- Overview statistics
- Customer management
- Account management (Freeze/Activate)
- Transaction monitoring with filters and search

## 📊 Database Schema

```
customers (id, name, email, phone, address, pin, created_at)
    |
    ├── accounts (id, account_number, customer_id, account_type, balance, status, created_at)
    |       |
    |       └── transactions (id, account_id, type, amount, balance_after, reference_id, description, created_at)
```

## 👥 Team

- **Project**: Banking Transaction Management System
- **Subject**: Database Management Systems (DBMS)
