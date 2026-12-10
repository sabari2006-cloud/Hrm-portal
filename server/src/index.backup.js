import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import multer from 'multer';
import path from 'node:path';
import fs from 'node:fs';
import { createWorker } from 'tesseract.js';
import { db } from './db.js';

const app = express();

app.use(cors({
  origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173'
}));

app.use(express.json({ limit: '5mb' }));

fs.mkdirSync('uploads', { recursive: true });

const upload = multer({
  dest: 'uploads/',
  limits: { fileSize: 15 * 1024 * 1024 }
});

const auth = (req, res, next) => {
  try {
    const token = (req.headers.authorization || '').replace(/^Bearer /, '');
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch (error) {
    res.sendStatus(401);
  }
};

const role = (...allowedRoles) => (req, res, next) => {
  if (allowedRoles.includes(req.user?.role)) {
    return next();
  }
  return res.sendStatus(403);
};

// Login
app.post('/api/auth/login', (req, res) => {
  const user = db.prepare(
    'SELECT * FROM users WHERE email = ?'
  ).get(req.body.email || '');

  if (!user || !bcrypt.compareSync(req.body.password || '', user.password)) {
    return res.status(401).json({ message: 'Invalid login' });
  }

  const token = jwt.sign(
    { id: user.id, name: user.name, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: '8h' }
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

app.use('/api', auth);

// Dashboard
app.get('/api/dashboard', (req, res) => {
  const total = db.prepare(
    'SELECT count(*) AS n FROM employees'
  ).get().n;

  const active = db.prepare(
    "SELECT count(*) AS n FROM employees WHERE status = 'Active'"
  ).get().n;

  const pending = db.prepare(
    "SELECT count(*) AS n FROM records WHERE module = 'leave' AND json_extract(payload, '$.status') = 'Pending'"
  ).get().n;

  res.json({ total, active, pending });
});

// Employees
app.get('/api/employees', (req, res) => {
  res.json(
    db.prepare('SELECT * FROM employees ORDER BY id DESC').all()
  );
});

app.post('/api/employees', role('HR'), (req, res) => {
  const data = req.body;

  const fields = [
    'employee_id', 'name', 'dob', 'gender', 'contact', 'address',
    'designation', 'department', 'joining_date', 'campus',
    'employment_type', 'reporting_authority', 'qualification',
    'professional_details', 'previous_employment', 'basic_salary',
    'allowances', 'gross_salary', 'bank_name', 'account_number',
    'ifsc', 'pf_number', 'uan', 'esi', 'emergency_name',
    'emergency_contact', 'status'
  ];

  if (!data.employee_id || !data.name) {
    return res.status(400).json({
      message: 'Employee ID and name required'
    });
  }

  try {
    const result = db.prepare(
      `INSERT INTO employees (${fields.join(',')})
       VALUES (${fields.map(() => '?').join(',')})`
    ).run(...fields.map(field => data[field] ?? ''));

    res.status(201).json({ id: result.lastInsertRowid });
  } catch (error) {
    res.status(400).json({
      message: 'Employee ID already exists'
    });
  }
});

// General HR records
app.get('/api/records', (req, res) => {
  let sql = 'SELECT * FROM records WHERE 1=1';
  const params = [];

  if (req.query.module) {
    sql += ' AND module = ?';
    params.push(req.query.module);
  }

  const records = db.prepare(
    sql + ' ORDER BY id DESC'
  ).all(...params);

  res.json(records.map(record => ({
    ...record,
    payload: JSON.parse(record.payload)
  })));
});

app.post('/api/records', (req, res) => {
  const {
    employee_id,
    module,
    payload = {}
  } = req.body;

  if (!employee_id || !module) {
    return res.status(400).json({
      message: 'Employee and module required'
    });
  }

  const result = db.prepare(
    'INSERT INTO records (employee_id, module, payload) VALUES (?, ?, ?)'
  ).run(employee_id, module, JSON.stringify(payload));

  res.status(201).json({ id: result.lastInsertRowid });
});

// Chairman leave decision
app.patch('/api/records/:id/decision', role('CHAIRMAN'), (req, res) => {
  const record = db.prepare(
    "SELECT * FROM records WHERE id = ? AND module = 'leave'"
  ).get(req.params.id);

  if (!record) {
    return res.sendStatus(404);
  }

  const payload = JSON.parse(record.payload);

  Object.assign(payload, {
    status: req.body.status,
    approved_days: Number(req.body.approved_days || 0),
    approval_date: req.body.approval_date ||
      new Date().toISOString().slice(0, 10),
    chairman_remarks: req.body.chairman_remarks || ''
  });

  db.prepare(
    'UPDATE records SET payload = ? WHERE id = ?'
  ).run(JSON.stringify(payload), record.id);

  res.json({ ok: true });
});

// Upload employee documents
app.post(
  '/api/employees/:id/documents',
  role('HR'),
  upload.single('file'),
  (req, res) => {
    if (!req.file) {
      return res.sendStatus(400);
    }

    const result = db.prepare(
      `INSERT INTO documents
       (employee_id, category, original_name, stored_name, mime_type)
       VALUES (?, ?, ?, ?, ?)`
    ).run(
      req.params.id,
      req.body.category || 'Other',
      req.file.originalname,
      req.file.filename,
      req.file.mimetype
    );

    res.json({ id: result.lastInsertRowid });
  }
);

// List employee documents
app.get('/api/employees/:id/documents', (req, res) => {
  const documents = db.prepare(
    `SELECT id, employee_id, category, original_name, uploaded_at
     FROM documents WHERE employee_id = ?`
  ).all(req.params.id);

  res.json(documents);
});

// Download document
app.get('/api/documents/:id/download', (req, res) => {
  const document = db.prepare(
    'SELECT * FROM documents WHERE id = ?'
  ).get(req.params.id);

  if (!document) {
    return res.sendStatus(404);
  }

  res.download(
    path.resolve('uploads', document.stored_name),
    document.original_name
  );
});

// OCR
app.post('/api/documents/:id/ocr', role('HR'), async (req, res) => {
  const document = db.prepare(
    'SELECT * FROM documents WHERE id = ?'
  ).get(req.params.id);

  if (!document) {
    return res.sendStatus(404);
  }

  let worker;

  try {
    worker = await createWorker('eng');

    const result = await worker.recognize(
      path.resolve('uploads', document.stored_name)
    );

    res.json({
      text: result.data.text,
      confidence: result.data.confidence,
      notice: 'OCR draft: HR must verify.'
    });
  } catch (error) {
    res.status(500).json({
      message: 'OCR failed; use a clear image scan.'
    });
  } finally {
    if (worker) {
      await worker.terminate();
    }
  }
});

app.listen(process.env.PORT || 5000, () => {
  console.log('HRM API ready');
});