import Database from "better-sqlite3";
import fs from "node:fs";

fs.mkdirSync("data", { recursive: true });

export const db = new Database("data/hrm.sqlite");

db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY,
    name TEXT,
    email TEXT UNIQUE,
    password TEXT,
    role TEXT
  );

  CREATE TABLE IF NOT EXISTS employees (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    employee_id TEXT UNIQUE,
    name TEXT NOT NULL,
    dob TEXT,
    gender TEXT,
    contact TEXT,
    address TEXT,
    designation TEXT,
    department TEXT,
    joining_date TEXT,
    campus TEXT,
    employment_type TEXT,
    reporting_authority TEXT,
    qualification TEXT,
    professional_details TEXT,
    previous_employment TEXT,
    basic_salary REAL,
    allowances REAL,
    gross_salary REAL,
    bank_name TEXT,
    account_number TEXT,
    ifsc TEXT,
    pf_number TEXT,
    uan TEXT,
    esi TEXT,
    emergency_name TEXT,
    emergency_contact TEXT,
    status TEXT DEFAULT 'Active'
  );

  CREATE TABLE IF NOT EXISTS records (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    employee_id TEXT,
    module TEXT,
    payload TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS documents (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    employee_id TEXT,
    category TEXT,
    original_name TEXT,
    stored_name TEXT,
    mime_type TEXT,
    uploaded_at TEXT DEFAULT CURRENT_TIMESTAMP
  );
`);

// Existing database-ku missing columns irundhaal mattum add pannum.
const employeeColumns = {
  dob: "TEXT",
  gender: "TEXT",
  contact: "TEXT",
  address: "TEXT",
  designation: "TEXT",
  department: "TEXT",
  joining_date: "TEXT",
  campus: "TEXT",
  employment_type: "TEXT",
  reporting_authority: "TEXT",
  qualification: "TEXT",
  professional_details: "TEXT",
  previous_employment: "TEXT",
  basic_salary: "REAL",
  allowances: "REAL",
  gross_salary: "REAL",
  bank_name: "TEXT",
  account_number: "TEXT",
  ifsc: "TEXT",
  pf_number: "TEXT",
  uan: "TEXT",
  esi: "TEXT",
  emergency_name: "TEXT",
  emergency_contact: "TEXT",
  status: "TEXT DEFAULT 'Active'"
};

const existingColumns = db
  .prepare("PRAGMA table_info(employees)")
  .all()
  .map(column => column.name);

for (const [column, type] of Object.entries(employeeColumns)) {
  if (!existingColumns.includes(column)) {
    db.exec(`ALTER TABLE employees ADD COLUMN ${column} ${type}`);
  }
}

console.log("PeopleOS database ready");