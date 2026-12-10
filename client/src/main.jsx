
import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import axios from "axios";
import {
  LayoutDashboard, Users, Wallet, FileText, Baby,
  CalendarDays, ShieldAlert, Trophy, BriefcaseBusiness,
  LogOut, Search, Bell, Menu, X, Plus, Upload,
  ArrowUpRight, UserRound, Clock, CheckCircle2,
  AlertCircle, ChevronRight, RefreshCw
} from "lucide-react";
import "./style.css";

const api = axios.create({
  baseURL: "http://localhost:5001/api"
});

api.interceptors.request.use(config => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

const pages = [
  ["Overview", LayoutDashboard],
  ["Employee Master", Users],
  ["Salary & Increments", Wallet],
  ["Documents & OCR", FileText],
  ["Staff-child Concession", Baby],
  ["Leave & Attendance", CalendarDays],
  ["Disciplinary Records", ShieldAlert],
  ["Staff Achievements", Trophy],
  ["Exit Management", BriefcaseBusiness]
];

const moduleNames = {
  "Salary & Increments": "salary",
  "Staff-child Concession": "concession",
  "Disciplinary Records": "disciplinary",
  "Staff Achievements": "achievement",
  "Exit Management": "exit"
};

function App() {
  const [user, setUser] = useState(
    JSON.parse(localStorage.getItem("user") || "null")
  );

  const [page, setPage] = useState("Overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  function logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUser(null);
    setPage("Overview");
    setSidebarOpen(false);
  }

  if (!user) {
    return <Login onLogin={setUser} />;
  }

  function navigate(name) {
    setPage(name);
    setSidebarOpen(false);
  }

  return (
    <div className="app-shell">

      {sidebarOpen && (
        <div
          className="mobile-overlay"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside className={`sidebar ${sidebarOpen ? "sidebar-open" : ""}`}>

        <div className="brand">
          <div className="brand-icon">P</div>

          <div>
            <h2>PeopleOS</h2>
            <span>HR MANAGEMENT</span>
          </div>

          <button
            className="close-sidebar"
            onClick={() => setSidebarOpen(false)}
          >
            <X size={20} />
          </button>
        </div>

        <div className="nav-label">WORKSPACE</div>

        <nav className="nav-menu">
          {pages.map(([name, Icon]) => (
            <button
              key={name}
              className={`nav-item ${page === name ? "nav-active" : ""}`}
              onClick={() => navigate(name)}
            >
              <Icon size={19} />
              <span>{name}</span>
              {page === name && (
                <span className="active-indicator" />
              )}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">

          <div className="help-card">
            <div className="help-icon">✦</div>
            <strong>People support</strong>
            <p>
              Manage your institution's people operations.
            </p>
          </div>

          <div className="profile-mini">

            <div className="avatar">
              {user.name?.charAt(0) || "U"}
            </div>

            <div className="profile-info">
              <strong>{user.name}</strong>
              <span>{user.role}</span>
            </div>

            <button
              type="button"
              className="logout-btn"
              onClick={logout}
              title="Sign Out"
            >
              <LogOut size={18} />
              <span>Sign Out</span>
            </button>

          </div>
        </div>
      </aside>

      <main className="main-area">

        <header className="topbar">

          <div className="topbar-left">

            <button
              className="mobile-menu"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu size={22} />
            </button>

            <div>
              <div className="breadcrumb">
                Workspace <ChevronRight size={13} /> {page}
              </div>
              <h2>{page}</h2>
            </div>

          </div>

          <div className="topbar-right">

            <div className="top-date">
              <span className="status-dot" />
              System active
            </div>

            <button
              className="icon-button"
              title="Notifications"
            >
              <Bell size={19} />
            </button>

            <div className="top-user">
              <div className="avatar small">
                {user.name?.charAt(0) || "U"}
              </div>

              <div>
                <strong>{user.name}</strong>
                <span>{user.role}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={logout}
              title="Sign Out"
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "7px",
                background: "#fff1f1",
                color: "#dc2626",
                border: "1px solid #fecaca",
                borderRadius: "9px",
                padding: "10px 14px",
                fontSize: "13px",
                fontWeight: "700",
                cursor: "pointer",
                whiteSpace: "nowrap"
              }}
            >
              <LogOut size={17} />
              Sign Out
            </button>

          </div>
        </header>

        <div className="page-content">

          {page === "Overview" && <Dashboard />}

          {page === "Employee Master" && (
            <Employees user={user} />
          )}

          {page === "Documents & OCR" && <Documents />}

          {page === "Leave & Attendance" && (
            <Leave user={user} />
          )}

          {moduleNames[page] && (
            <RecordPage
              page={page}
              module={moduleNames[page]}
            />
          )}

        </div>

        <footer className="app-footer">
          <span>© 2026 PeopleOS</span>
          <span>Secure HR & Chairman workspace</span>
        </footer>

      </main>
    </div>
  );
}

function Login({ onLogin }) {
  const [email, setEmail] = useState("hr@demo.com");
  const [password, setPassword] = useState("Hr@12345");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const { data } = await api.post("/auth/login", {
        email,
        password
      });

      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));

      onLogin(data.user);

    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Login failed. Check your credentials and backend."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-screen">

      <div className="login-decoration">

        <div className="login-brand">
          <div className="brand-icon">P</div>
          <h2>PeopleOS</h2>
        </div>

        <div className="login-message">
          <span className="eyebrow light">
            PEOPLE FIRST. ALWAYS.
          </span>

          <h1>
            Build a better workplace, one person at a time.
          </h1>

          <p>
            A connected workspace to manage your institution's
            employee lifecycle.
          </p>

          <div className="login-feature">
            <CheckCircle2 size={18} />
            One workspace for your people operations
          </div>

          <div className="login-feature">
            <CheckCircle2 size={18} />
            Secure HR and management access
          </div>
        </div>

        <span className="login-copyright">
          PEOPLEOS · INSTITUTION MANAGEMENT
        </span>

      </div>

      <div className="login-panel">

        <form className="login-form" onSubmit={submit}>

          <span className="eyebrow">WELCOME BACK</span>

          <h2>Sign in to your account</h2>

          <p className="muted">
            Enter your account details to continue.
          </p>

          <label>Email address</label>

          <input
            type="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            placeholder="name@institution.com"
            required
          />

          <label>Password</label>

          <input
            type="password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            placeholder="Enter password"
            required
          />

          {error && (
            <div className="error-message">
              <AlertCircle size={17} />
              {error}
            </div>
          )}

          <button
            className="primary-button login-submit"
            disabled={loading}
          >
            {loading ? "Signing in..." : "Sign in securely"}
            <ArrowUpRight size={18} />
          </button>

          <div className="demo-credentials">
            <strong>Demo access</strong>
            <p>HR: hr@demo.com / Hr@12345</p>
            <p>Chairman: chairman@demo.com / Chair@12345</p>
          </div>

          <span className="login-note">
            Employee accounts are not enabled.
          </span>

        </form>
      </div>
    </div>
  );
}

function PageHeading({ eyebrow, title, description, action }) {
  return (
    <div className="page-heading">

      <div>
        <span className="eyebrow">{eyebrow}</span>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>

      {action}

    </div>
  );
}

function Dashboard() {
  const [data, setData] = useState({
    total: 0,
    active: 0,
    pending: 0
  });

  const [error, setError] = useState("");

  async function load() {
    try {
      const res = await api.get("/dashboard");
      setData(res.data);
      setError("");
    } catch {
      setError("Dashboard data could not be loaded.");
    }
  }

  useEffect(() => {
    load();
  }, []);

  return (
    <>
      <PageHeading
        eyebrow="INSTITUTION OVERVIEW"
        title="Good day, welcome back."
        description="Here's an overview of your employee operations."
        action={
          <button
            className="secondary-button"
            onClick={load}
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        }
      />

      {error && (
        <div className="error-message">{error}</div>
      )}

      <div className="stats-grid">

        <StatCard
          title="Total employees"
          value={data.total ?? 0}
          icon={Users}
          color="blue"
          note="All employee profiles"
        />

        <StatCard
          title="Active employees"
          value={data.active ?? 0}
          icon={UserRound}
          color="green"
          note="Currently active"
        />

        <StatCard
          title="Pending approvals"
          value={data.pending ?? 0}
          icon={Clock}
          color="orange"
          note="Awaiting review"
        />

        <StatCard
          title="Historical profiles"
          value={data.total ?? 0}
          icon={FileText}
          color="purple"
          note="Records retained"
        />

      </div>

      <div className="dashboard-grid">

        <section className="panel welcome-panel">

          <div className="panel-heading">
            <div>
              <span className="eyebrow">PEOPLE OPERATIONS</span>
              <h3>Your workspace at a glance</h3>
            </div>

            <div className="panel-icon">
              <LayoutDashboard size={20} />
            </div>
          </div>

          <p>
            Manage employee profiles, salary records, documents,
            leave requests and institutional records from one place.
          </p>

          <div className="quick-links">
            <div><Users size={19} /><span>Employee profiles</span></div>
            <div><Wallet size={19} /><span>Salary history</span></div>
            <div><CalendarDays size={19} /><span>Leave management</span></div>
            <div><FileText size={19} /><span>Document records</span></div>
          </div>

        </section>

        <section className="panel">

          <div className="panel-heading">
            <div>
              <span className="eyebrow">SYSTEM ACCESS</span>
              <h3>Workspace information</h3>
            </div>

            <div className="panel-icon green-icon">
              <CheckCircle2 size={20} />
            </div>
          </div>

          <div className="info-row">
            <span>Workspace status</span>
            <strong className="green-text">Active</strong>
          </div>

          <div className="info-row">
            <span>Access permissions</span>
            <strong>HR & Chairman</strong>
          </div>

          <div className="info-row">
            <span>Employee login</span>
            <strong>Disabled</strong>
          </div>

          <div className="info-row">
            <span>Historical records</span>
            <strong>Retained</strong>
          </div>

        </section>
      </div>

      <section className="panel module-panel">

        <div className="panel-heading">
          <div>
            <span className="eyebrow">MANAGEMENT MODULES</span>
            <h3>PeopleOS modules</h3>
          </div>
        </div>

        <div className="module-grid">
          {pages.slice(1).map(([name, Icon]) => (
            <div className="module-tile" key={name}>
              <div className="module-icon">
                <Icon size={20} />
              </div>

              <strong>{name}</strong>
              <ChevronRight size={16} />
            </div>
          ))}
        </div>

      </section>
    </>
  );
}

function StatCard({ title, value, icon: Icon, color, note }) {
  return (
    <div className="stat-card">

      <div className="stat-top">
        <span>{title}</span>

        <div className={`stat-icon ${color}`}>
          <Icon size={20} />
        </div>
      </div>

      <strong className="stat-number">{value}</strong>
      <span className="stat-note">{note}</span>

    </div>
  );
}

function Employees({ user }) {
  const [list, setList] = useState([]);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    employee_id: "",
    name: "",
    designation: "",
    department: "",
    joining_date: "",
    contact: "",
    status: "Active"
  });

  async function load() {
    try {
      const res = await api.get("/employees");
      setList(res.data);
      setError("");
    } catch {
      setError("Unable to load employee records.");
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    setError("");

    try {
      await api.post("/employees", form);

      setForm({
        employee_id: "",
        name: "",
        designation: "",
        department: "",
        joining_date: "",
        contact: "",
        status: "Active"
      });

      setShowForm(false);
      await load();

    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to save employee. Check the required fields."
      );
    } finally {
      setSaving(false);
    }
  }

  const filtered = list.filter(x =>
    [x.name, x.employee_id, x.designation, x.department]
      .some(v =>
        String(v || "")
          .toLowerCase()
          .includes(search.toLowerCase())
      )
  );

  return (
    <>
      <PageHeading
        eyebrow="EMPLOYEE DIRECTORY"
        title="Employee Master"
        description="Create and manage employee profiles and employment records."
        action={
          user.role === "HR" && (
            <button
              className="primary-button"
              onClick={() => setShowForm(!showForm)}
            >
              <Plus size={17} />
              Add employee
            </button>
          )
        }
      />

      {error && <div className="error-message">{error}</div>}

      {showForm && user.role === "HR" && (
        <section className="panel form-panel">

          <div className="panel-heading">
            <div>
              <span className="eyebrow">NEW PROFILE</span>
              <h3>Create employee profile</h3>
            </div>

            <button
              className="icon-button"
              onClick={() => setShowForm(false)}
            >
              <X size={19} />
            </button>
          </div>

          <form className="form-grid" onSubmit={save}>

            <Field label="Employee ID" required>
              <input
                required
                value={form.employee_id}
                onChange={e =>
                  setForm({ ...form, employee_id: e.target.value })
                }
              />
            </Field>

            <Field label="Employee name" required>
              <input
                required
                value={form.name}
                onChange={e =>
                  setForm({ ...form, name: e.target.value })
                }
              />
            </Field>

            <Field label="Designation">
              <input
                value={form.designation}
                onChange={e =>
                  setForm({ ...form, designation: e.target.value })
                }
              />
            </Field>

            <Field label="Department">
              <input
                value={form.department}
                onChange={e =>
                  setForm({ ...form, department: e.target.value })
                }
              />
            </Field>

            <Field label="Joining date">
              <input
                type="date"
                value={form.joining_date}
                onChange={e =>
                  setForm({ ...form, joining_date: e.target.value })
                }
              />
            </Field>

            <Field label="Contact number">
              <input
                value={form.contact}
                onChange={e =>
                  setForm({ ...form, contact: e.target.value })
                }
              />
            </Field>

            <Field label="Employment status">
              <select
                value={form.status}
                onChange={e =>
                  setForm({ ...form, status: e.target.value })
                }
              >
                {["Active", "Resigned", "Terminated", "Retired"].map(x => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </Field>

            <div className="form-actions">
              <button
                type="button"
                className="secondary-button"
                onClick={() => setShowForm(false)}
              >
                Cancel
              </button>

              <button
                className="primary-button"
                disabled={saving}
              >
                {saving ? "Saving..." : "Save employee"}
              </button>
            </div>

          </form>
        </section>
      )}

      <section className="panel">

        <div className="table-toolbar">
          <div>
            <h3>Employee directory</h3>
            <span>{filtered.length} employee records</span>
          </div>

          <div className="search-box">
            <Search size={17} />

            <input
              placeholder="Search employees..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="table-wrap">
          <table>

            <thead>
              <tr>
                <th>EMPLOYEE</th>
                <th>EMPLOYEE ID</th>
                <th>DESIGNATION</th>
                <th>DEPARTMENT</th>
                <th>JOINING DATE</th>
                <th>STATUS</th>
              </tr>
            </thead>

            <tbody>
              {filtered.map(x => (
                <tr key={x.id || x.employee_id}>
                  <td>
                    <div className="employee-cell">
                      <div className="avatar table-avatar">
                        {x.name?.charAt(0) || "E"}
                      </div>
                      <strong>{x.name}</strong>
                    </div>
                  </td>

                  <td>{x.employee_id}</td>
                  <td>{x.designation || "—"}</td>
                  <td>{x.department || "—"}</td>
                  <td>{x.joining_date || "—"}</td>

                  <td>
                    <span className={`status-pill ${String(x.status || "Active").toLowerCase()}`}>
                      {x.status || "Active"}
                    </span>
                  </td>
                </tr>
              ))}

              {filtered.length === 0 && (
                <tr>
                  <td colSpan="6" className="empty-cell">
                    No employee records found.
                  </td>
                </tr>
              )}
            </tbody>

          </table>
        </div>
      </section>
    </>
  );
}

function Documents() {
  const [employees, setEmployees] = useState([]);
  const [employeeId, setEmployeeId] = useState("");
  const [documents, setDocuments] = useState([]);
  const [file, setFile] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.get("/employees")
      .then(res => setEmployees(res.data))
      .catch(() => setError("Unable to load employees."));
  }, []);

  async function chooseEmployee(id) {
    setEmployeeId(id);
    setDocuments([]);
    setError("");

    if (!id) return;

    try {
      const res = await api.get(`/employees/${id}/documents`);
      setDocuments(res.data);
    } catch {
      setError("Unable to load documents for this employee.");
    }
  }

  async function upload(e) {
    e.preventDefault();

    if (!employeeId || !file) return;

    setLoading(true);
    setError("");

    try {
      const body = new FormData();
      body.append("file", file);
      body.append("category", "Employee document");

      await api.post(
        `/employees/${employeeId}/documents`,
        body
      );

      setFile(null);

      const res = await api.get(
        `/employees/${employeeId}/documents`
      );

      setDocuments(res.data);

    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Document upload failed."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <PageHeading
        eyebrow="EMPLOYEE FILES"
        title="Documents & OCR"
        description="Upload and maintain employee documents in one place."
      />

      {error && <div className="error-message">{error}</div>}

      <div className="two-column">

        <section className="panel">

          <div className="panel-heading">
            <div>
              <span className="eyebrow">DOCUMENT UPLOAD</span>
              <h3>Upload employee file</h3>
            </div>

            <div className="panel-icon">
              <Upload size={20} />
            </div>
          </div>

          <form onSubmit={upload}>

            <Field label="Select employee" required>
              <select
                required
                value={employeeId}
                onChange={e => chooseEmployee(e.target.value)}
              >
                <option value="">Choose employee</option>

                {employees.map(x => (
                  <option key={x.id} value={x.id}>
                    {x.name} · {x.employee_id}
                  </option>
                ))}
              </select>
            </Field>

            <label className="upload-zone">
              <Upload size={27} />

              <strong>
                {file
                  ? file.name
                  : "Choose a document to upload"}
              </strong>

              <span>PDF, JPG, PNG or other supported files</span>

              <input
                type="file"
                onChange={e =>
                  setFile(e.target.files?.[0] || null)
                }
                required
              />
            </label>

            <button
              className="primary-button full-button"
              disabled={loading || !employeeId}
            >
              {loading ? "Uploading..." : "Upload document"}
            </button>

          </form>

          <p className="muted small-note">
            Document upload uses the employee's database record ID.
          </p>

        </section>

        <section className="panel">

          <div className="panel-heading">
            <div>
              <span className="eyebrow">DOCUMENT LIBRARY</span>
              <h3>Uploaded documents</h3>
            </div>

            <div className="panel-icon purple-icon">
              <FileText size={20} />
            </div>
          </div>

          {!employeeId ? (
            <div className="empty-state">
              <FileText size={30} />
              <p>Select an employee to view their documents.</p>
            </div>
          ) : documents.length === 0 ? (
            <div className="empty-state">
              <FileText size={30} />
              <p>No documents found for this employee.</p>
            </div>
          ) : (
            documents.map(doc => (
              <div className="document-row" key={doc.id}>
                <div className="document-icon">
                  <FileText size={20} />
                </div>

                <div>
                  <strong>
                    {doc.original_name ||
                      doc.filename ||
                      "Employee document"}
                  </strong>
                  <span>{doc.category || "Document"}</span>
                </div>
              </div>
            ))
          )}

        </section>
      </div>
    </>
  );
}

function Leave({ user }) {
  const [employees, setEmployees] = useState([]);
  const [records, setRecords] = useState([]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [decision, setDecision] = useState({});

  const [form, setForm] = useState({
    employee_id: "",
    type: "CL",
    requested_days: "",
    start_date: "",
    end_date: ""
  });

  async function load() {
    try {
      const [emp, rec] = await Promise.all([
        api.get("/employees"),
        api.get("/records", {
          params: { module: "leave" }
        })
      ]);

      setEmployees(emp.data);
      setRecords(rec.data);
      setError("");

    } catch {
      setError("Unable to load leave records.");
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    setError("");

    try {
      await api.post("/records", {
        employee_id: form.employee_id,
        module: "leave",
        payload: {
          ...form,
          requested_days: Number(form.requested_days),
          status: "Pending"
        }
      });

      setForm({
        employee_id: "",
        type: "CL",
        requested_days: "",
        start_date: "",
        end_date: ""
      });

      await load();

    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to save leave request."
      );
    } finally {
      setSaving(false);
    }
  }

  async function decide(id) {
    try {
      await api.patch(`/records/${id}/decision`, {
        status: "Approved",
        approved_days: Number(decision[id]?.days || 0),
        chairman_remarks: decision[id]?.remarks || ""
      });

      await load();

    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to update approval."
      );
    }
  }

  return (
    <>
      <PageHeading
        eyebrow="TIME & ATTENDANCE"
        title="Leave & Attendance"
        description="Record leave requests and manage approval history."
      />

      {error && <div className="error-message">{error}</div>}

      <div className="two-column">

        <section className="panel">

          <div className="panel-heading">
            <div>
              <span className="eyebrow">LEAVE MANAGEMENT</span>
              <h3>Create leave record</h3>
            </div>

            <div className="panel-icon">
              <CalendarDays size={20} />
            </div>
          </div>

          <form onSubmit={save}>

            <Field label="Employee" required>
              <select
                required
                value={form.employee_id}
                onChange={e =>
                  setForm({
                    ...form,
                    employee_id: e.target.value
                  })
                }
              >
                <option value="">Select employee</option>

                {employees.map(x => (
                  <option key={x.id} value={x.employee_id}>
                    {x.name}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Leave type">
              <select
                value={form.type}
                onChange={e =>
                  setForm({
                    ...form,
                    type: e.target.value
                  })
                }
              >
                {["CL", "Medical", "Maternity"].map(x => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </Field>

            <Field label="Requested days" required>
              <input
                type="number"
                min="1"
                required
                value={form.requested_days}
                onChange={e =>
                  setForm({
                    ...form,
                    requested_days: e.target.value
                  })
                }
              />
            </Field>

            <div className="form-grid">

              <Field label="Start date">
                <input
                  type="date"
                  value={form.start_date}
                  onChange={e =>
                    setForm({
                      ...form,
                      start_date: e.target.value
                    })
                  }
                />
              </Field>

              <Field label="End date">
                <input
                  type="date"
                  value={form.end_date}
                  onChange={e =>
                    setForm({
                      ...form,
                      end_date: e.target.value
                    })
                  }
                />
              </Field>

            </div>

            <div className="notice-box">
              <AlertCircle size={17} />
              <span>
                Current policy reference: CL entitlement is
                12 days for 2026–27. Medical and maternity
                requests require appropriate review.
              </span>
            </div>

            <button
              className="primary-button full-button"
              disabled={saving}
            >
              {saving ? "Saving..." : "Save leave request"}
            </button>

          </form>
        </section>

        <section className="panel">

          <div className="panel-heading">
            <div>
              <span className="eyebrow">REVIEW CENTRE</span>
              <h3>Leave request history</h3>
            </div>

            <span className="count-badge">
              {records.length}
            </span>
          </div>

          {records.length === 0 && (
            <div className="empty-state">
              <CalendarDays size={30} />
              <p>No leave records yet.</p>
            </div>
          )}

          {records.map(x => (
            <div className="leave-record" key={x.id}>

              <div className="record-top">
                <div>
                  <strong>
                    {x.employee_id} · {x.payload?.type}
                  </strong>
                  <span>
                    {x.payload?.start_date || "Date not specified"}
                  </span>
                </div>

                <span
                  className={`status-pill ${(x.payload?.status || "Pending").toLowerCase()}`}
                >
                  {x.payload?.status || "Pending"}
                </span>
              </div>

              <div className="leave-numbers">
                <span>
                  Requested <strong>{x.payload?.requested_days ?? 0}</strong>
                </span>

                <span>
                  Approved <strong>{x.payload?.approved_days ?? "—"}</strong>
                </span>
              </div>

              {user.role === "CHAIRMAN" &&
                x.payload?.status === "Pending" && (
                  <div className="approval-box">

                    <Field label="Approved days">
                      <input
                        type="number"
                        min="0"
                        max={x.payload?.requested_days}
                        value={decision[x.id]?.days || ""}
                        onChange={e =>
                          setDecision({
                            ...decision,
                            [x.id]: {
                              ...decision[x.id],
                              days: e.target.value
                            }
                          })
                        }
                      />
                    </Field>

                    <Field label="Chairman remarks">
                      <textarea
                        value={decision[x.id]?.remarks || ""}
                        onChange={e =>
                          setDecision({
                            ...decision,
                            [x.id]: {
                              ...decision[x.id],
                              remarks: e.target.value
                            }
                          })
                        }
                      />
                    </Field>

                    <button
                      className="primary-button"
                      onClick={() => decide(x.id)}
                    >
                      Approve request
                    </button>

                  </div>
                )}

            </div>
          ))}

        </section>
      </div>
    </>
  );
}

function RecordPage({ page, module }) {
  const [employees, setEmployees] = useState([]);
  const [records, setRecords] = useState([]);
  const [employeeId, setEmployeeId] = useState("");
  const [type, setType] = useState("");
  const [date, setDate] = useState("");
  const [details, setDetails] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function load() {
    try {
      const [emp, rec] = await Promise.all([
        api.get("/employees"),
        api.get("/records", {
          params: { module }
        })
      ]);

      setEmployees(emp.data);
      setRecords(rec.data);
      setError("");

    } catch {
      setError("Unable to load this module's records.");
    }
  }

  useEffect(() => {
    load();
  }, [module]);

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    setError("");

    try {
      await api.post("/records", {
        employee_id: employeeId,
        module,
        payload: {
          type,
          effective_date: date,
          details,
          status: "Recorded"
        }
      });

      setType("");
      setDate("");
      setDetails("");

      await load();

    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to save record."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <PageHeading
        eyebrow="EMPLOYEE RECORDS"
        title={page}
        description={`Create and review ${page.toLowerCase()} records.`}
      />

      {error && <div className="error-message">{error}</div>}

      <div className="two-column">

        <section className="panel">

          <div className="panel-heading">
            <div>
              <span className="eyebrow">NEW ENTRY</span>
              <h3>{page} entry</h3>
            </div>

            <div className="panel-icon">
              <Plus size={20} />
            </div>
          </div>

          <form onSubmit={save}>

            <Field label="Employee" required>
              <select
                required
                value={employeeId}
                onChange={e => setEmployeeId(e.target.value)}
              >
                <option value="">Select employee</option>

                {employees.map(x => (
                  <option key={x.id} value={x.employee_id}>
                    {x.name}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Title / type / amount" required>
              <input
                required
                value={type}
                onChange={e => setType(e.target.value)}
                placeholder="Enter record title or type"
              />
            </Field>

            <Field label="Effective date">
              <input
                type="date"
                value={date}
                onChange={e => setDate(e.target.value)}
              />
            </Field>

            <Field label="Details">
              <textarea
                rows="4"
                value={details}
                onChange={e => setDetails(e.target.value)}
                placeholder="Add relevant details..."
              />
            </Field>

            <button
              className="primary-button full-button"
              disabled={saving}
            >
              {saving ? "Saving..." : "Save record"}
            </button>

          </form>
        </section>

        <section className="panel">

          <div className="panel-heading">
            <div>
              <span className="eyebrow">RECORD HISTORY</span>
              <h3>Previous entries</h3>
            </div>

            <span className="count-badge">
              {records.length}
            </span>
          </div>

          {records.length === 0 && (
            <div className="empty-state">
              <FileText size={30} />
              <p>No records available yet.</p>
            </div>
          )}

          {records.map(x => (
            <div className="history-item" key={x.id}>

              <div className="history-dot" />

              <div className="history-content">
                <strong>
                  {x.employee_id} · {x.payload?.type || "Record"}
                </strong>

                <span>
                  {x.payload?.effective_date || "No date"}
                </span>

                <p>
                  {x.payload?.details || "No additional details."}
                </p>
              </div>

            </div>
          ))}

        </section>
      </div>
    </>
  );
}

function Field({ label, required, children }) {
  return (
    <label className="field">
      <span>
        {label}
        {required && <i> *</i>}
      </span>
      {children}
    </label>
  );
}

createRoot(document.getElementById("root")).render(<App />);
