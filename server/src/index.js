import "dotenv/config";
import express from "express";
import cors from "cors";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import multer from "multer";
import path from "node:path";
import fs from "node:fs";
import { createWorker } from "tesseract.js";
import { db } from "./db.js";

const app = express();
const PORT = process.env.PORT || 5001;

app.use(cors({
  origin: process.env.CLIENT_ORIGIN || "http://localhost:5173"
}));

app.use(express.json({ limit: "5mb" }));

fs.mkdirSync("uploads", { recursive: true });

const upload = multer({
  dest: "uploads/",
  limits: { fileSize: 15 * 1024 * 1024 }
});

const employeeFields = [
  "employee_id",
  "name",
  "dob",
  "gender",
  "contact",
  "address",
  "designation",
  "department",
  "joining_date",
  "campus",
  "employment_type",
  "reporting_authority",
  "qualification",
  "professional_details",
  "previous_employment",
  "basic_salary",
  "allowances",
  "gross_salary",
  "bank_name",
  "account_number",
  "ifsc",
  "pf_number",
  "uan",
  "esi",
  "emergency_name",
  "emergency_contact",
  "status"
];

const validStatuses = [
  "Active",
  "Resigned",
  "Terminated",
  "Retired"
];

function cleanEmployee(data) {
  const result = {};

  for (const field of employeeFields) {
    const value = data[field];

    if (["basic_salary", "allowances", "gross_salary"].includes(field)) {
      result[field] =
        value === "" || value === undefined || value === null
          ? null
          : Number(value);
    } else {
      result[field] =
        value === undefined || value === null
          ? ""
          : String(value).trim();
    }
  }

  if (!result.status) result.status = "Active";

  return result;
}

// Authentication
const auth = (req, res, next) => {
  try {
    const token = (req.headers.authorization || "")
      .replace(/^Bearer /, "");

    if (!token) return res.sendStatus(401);

    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    res.sendStatus(401);
  }
};

// Role permissions
const role = (...allowedRoles) => (req, res, next) => {
  if (allowedRoles.includes(req.user?.role)) {
    return next();
  }

  return res.status(403).json({
    message: "You do not have permission for this action."
  });
};

// Login
app.post("/api/auth/login", (req, res) => {
  const user = db.prepare(
    "SELECT * FROM users WHERE email = ?"
  ).get(req.body.email || "");

  if (!user || !bcrypt.compareSync(
    req.body.password || "",
    user.password
  )) {
    return res.status(401).json({
      message: "Invalid login"
    });
  }

  const token = jwt.sign(
    {
      id: user.id,
      name: user.name,
      role: user.role
    },
    process.env.JWT_SECRET,
    { expiresIn: "8h" }
  );

  res.json({
    token,
    user: {
      name: user.name,
      email: user.email,
      role: user.role
    }
  });
});

// Protect all remaining API routes
app.use("/api", auth);

// Dashboard
app.get("/api/dashboard", (req, res) => {
  const total = db.prepare(
    "SELECT count(*) AS n FROM employees"
  ).get().n;

  const active = db.prepare(
    "SELECT count(*) AS n FROM employees WHERE status = 'Active'"
  ).get().n;

  const pending = db.prepare(`
    SELECT count(*) AS n
    FROM records
    WHERE module = 'leave'
    AND json_extract(payload, '$.status') = 'Pending'
  `).get().n;

  res.json({ total, active, pending });
});

// Get all employees
app.get("/api/employees", (req, res) => {
  const employees = db.prepare(
    "SELECT * FROM employees ORDER BY id DESC"
  ).all();

  res.json(employees);
});

// Get one employee
app.get("/api/employees/:id", (req, res) => {
  const employee = db.prepare(
    "SELECT * FROM employees WHERE id = ?"
  ).get(req.params.id);

  if (!employee) {
    return res.status(404).json({
      message: "Employee not found."
    });
  }

  res.json(employee);
});

// Create employee — HR only
app.post("/api/employees", role("HR"), (req, res) => {
  const data = cleanEmployee(req.body);

  if (!data.employee_id || !data.name) {
    return res.status(400).json({
      message: "Employee ID and employee name are required."
    });
  }

  if (!validStatuses.includes(data.status)) {
    return res.status(400).json({
      message: "Invalid employee status."
    });
  }

  const invalidSalary = [
    data.basic_salary,
    data.allowances,
    data.gross_salary
  ].some(value => value !== null && (
    !Number.isFinite(value) || value < 0
  ));

  if (invalidSalary) {
    return res.status(400).json({
      message: "Salary values must be valid non-negative numbers."
    });
  }

  try {
    const result = db.prepare(`
      INSERT INTO employees (${employeeFields.join(",")})
      VALUES (${employeeFields.map(() => "?").join(",")})
    `).run(...employeeFields.map(field => data[field]));

    res.status(201).json({
      message: "Employee created successfully.",
      id: result.lastInsertRowid
    });
  } catch (error) {
    if (error.code === "SQLITE_CONSTRAINT_UNIQUE") {
      return res.status(409).json({
        message: "This Employee ID already exists."
      });
    }

    res.status(500).json({
      message: "Unable to create employee."
    });
  }
});

// Update employee — HR only
app.put("/api/employees/:id", role("HR"), (req, res) => {
  const existing = db.prepare(
    "SELECT * FROM employees WHERE id = ?"
  ).get(req.params.id);

  if (!existing) {
    return res.status(404).json({
      message: "Employee not found."
    });
  }

  const data = cleanEmployee({
    ...existing,
    ...req.body
  });

  if (!data.employee_id || !data.name) {
    return res.status(400).json({
      message: "Employee ID and employee name are required."
    });
  }

  if (!validStatuses.includes(data.status)) {
    return res.status(400).json({
      message: "Invalid employee status."
    });
  }

  const invalidSalary = [
    data.basic_salary,
    data.allowances,
    data.gross_salary
  ].some(value => value !== null && (
    !Number.isFinite(value) || value < 0
  ));

  if (invalidSalary) {
    return res.status(400).json({
      message: "Salary values must be valid non-negative numbers."
    });
  }

  try {
    const updateFields = employeeFields
      .filter(field => field !== "employee_id");

    db.prepare(`
      UPDATE employees
      SET ${updateFields.map(field => `${field} = ?`).join(", ")}
      WHERE id = ?
    `).run(
      ...updateFields.map(field => data[field]),
      req.params.id
    );

    res.json({
      message: "Employee updated successfully."
    });
  } catch (error) {
    if (error.code === "SQLITE_CONSTRAINT_UNIQUE") {
      return res.status(409).json({
        message: "This Employee ID already exists."
      });
    }

    res.status(500).json({
      message: "Unable to update employee."
    });
  }
});

// General HR records
app.get("/api/records", (req, res) => {
  let sql = "SELECT * FROM records WHERE 1=1";
  const params = [];

  if (req.query.module) {
    sql += " AND module = ?";
    params.push(req.query.module);
  }

  const records = db.prepare(
    sql + " ORDER BY id DESC"
  ).all(...params);

  res.json(records.map(record => ({
    ...record,
    payload: JSON.parse(record.payload)
  })));
});

// Create general record
app.post("/api/records", (req, res) => {
  const {
    employee_id,
    module,
    payload = {}
  } = req.body;

  if (!employee_id || !module) {
    return res.status(400).json({
      message: "Employee and module are required."
    });
  }

  if (typeof payload !== "object" || Array.isArray(payload)) {
    return res.status(400).json({
      message: "Invalid record details."
    });
  }

  const employee = db.prepare(
    "SELECT id FROM employees WHERE employee_id = ?"
  ).get(employee_id);

  if (!employee) {
    return res.status(404).json({
      message: "Employee not found."
    });
  }

  const result = db.prepare(`
    INSERT INTO records (employee_id, module, payload)
    VALUES (?, ?, ?)
  `).run(employee_id, module, JSON.stringify(payload));

  res.status(201).json({
    id: result.lastInsertRowid
  });
});

// Chairman leave decision
app.patch(
  "/api/records/:id/decision",
  role("CHAIRMAN"),
  (req, res) => {
    const record = db.prepare(
      "SELECT * FROM records WHERE id = ? AND module = 'leave'"
    ).get(req.params.id);

    if (!record) return res.sendStatus(404);

    const payload = JSON.parse(record.payload);

    if (payload.status !== "Pending") {
      return res.status(400).json({
        message: "This leave request has already been reviewed."
      });
    }

    const status = req.body.status || "Approved";

    if (!["Approved", "Rejected"].includes(status)) {
      return res.status(400).json({
        message: "Invalid leave decision."
      });
    }

    const approvedDays = Number(req.body.approved_days || 0);

    if (
      !Number.isFinite(approvedDays) ||
      approvedDays < 0 ||
      approvedDays > Number(payload.requested_days || 0)
    ) {
      return res.status(400).json({
        message: "Approved days must be within the requested days."
      });
    }

    Object.assign(payload, {
      status,
      approved_days: status === "Approved" ? approvedDays : 0,
      approval_date: new Date().toISOString().slice(0, 10),
      chairman_remarks: req.body.chairman_remarks || ""
    });

    db.prepare(
      "UPDATE records SET payload = ? WHERE id = ?"
    ).run(JSON.stringify(payload), record.id);

    res.json({ ok: true });
  }
);

// Upload employee documents — HR only
app.post(
  "/api/employees/:id/documents",
  role("HR"),
  upload.single("file"),
  (req, res) => {
    if (!req.file) {
      return res.status(400).json({
        message: "Please select a document."
      });
    }

    const employee = db.prepare(
      "SELECT id FROM employees WHERE id = ?"
    ).get(req.params.id);

    if (!employee) {
      fs.unlinkSync(req.file.path);

      return res.status(404).json({
        message: "Employee not found."
      });
    }

    const result = db.prepare(`
      INSERT INTO documents
      (employee_id, category, original_name, stored_name, mime_type)
      VALUES (?, ?, ?, ?, ?)
    `).run(
      req.params.id,
      req.body.category || "Other",
      req.file.originalname,
      req.file.filename,
      req.file.mimetype
    );

    res.status(201).json({
      id: result.lastInsertRowid,
      message: "Document uploaded successfully."
    });
  }
);

// List employee documents
app.get("/api/employees/:id/documents", (req, res) => {
  const documents = db.prepare(`
    SELECT id, employee_id, category, original_name, uploaded_at
    FROM documents
    WHERE employee_id = ?
    ORDER BY id DESC
  `).all(req.params.id);

  res.json(documents);
});

// Download document
app.get("/api/documents/:id/download", (req, res) => {
  const document = db.prepare(
    "SELECT * FROM documents WHERE id = ?"
  ).get(req.params.id);

  if (!document) return res.sendStatus(404);

  const filePath = path.resolve("uploads", document.stored_name);

  if (!fs.existsSync(filePath)) {
    return res.status(404).json({
      message: "Document file not found."
    });
  }

  res.download(filePath, document.original_name);
});

// OCR — HR only
app.post(
  "/api/documents/:id/ocr",
  role("HR"),
  async (req, res) => {
    const document = db.prepare(
      "SELECT * FROM documents WHERE id = ?"
    ).get(req.params.id);

    if (!document) return res.sendStatus(404);

    const filePath = path.resolve("uploads", document.stored_name);

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({
        message: "Document file not found."
      });
    }

    let worker;

    try {
      worker = await createWorker("eng");

      const result = await worker.recognize(filePath);

      res.json({
        text: result.data.text,
        confidence: result.data.confidence,
        notice: "OCR draft: HR must verify."
      });
    } catch {
      res.status(500).json({
        message: "OCR failed. Please use a clear image scan."
      });
    } finally {
      if (worker) await worker.terminate();
    }
  }
);

app.listen(PORT, () => {
  console.log(`HRM API ready at http://localhost:${PORT}`);
});