# BINILOGPORTAL

A full-stack web portal built with Angular (frontend) and a backend API service. The system manages bug reports and requests across two separate workflows — **BINI** and **W2F** — with three role-based dashboards for **Admin**, **Tech**, and **Non-Tech** users.

---

## ✨ Features Overview

### 👥 Three Role-Based Dashboards

Each user type gets their own dedicated dashboard with features specific to their role:

| Role | Dashboard Access |
|------|-----------------|
| **Admin** | Full control — users, approvals, all requests |
| **Tech** | View assigned tasks, update status, accept/reject |
| **Non-Tech** | Submit bug reports/requests, track their status |

---

### 🔁 BINI Workflow — Tech User

When a ticket is submitted through the BINI system and assigned to a Tech user:

```
Submitted → Assigned to Tech → In Progress → Resolved → Admin Approves → Closed
```

- Tech user can see all tickets **assigned to them**
- They work through the ticket and mark it as **In Progress**
- Once done, they mark it **Resolved**
- Admin reviews and **approves** → ticket is **Closed**

---

### 🔁 BINI Workflow — Non-Tech User

When a Non-Tech user submits a bug report or request:

```
Submitted → Assigned to Tech → Tech Notified → In Progress → Resolved → Admin Approves → Closed
```

- Non-Tech submits a **bug report** or **request**
- It gets **assigned to a Tech** user
- Tech receives a **notification** and can choose to **Start Work** or **Reject**
- Progresses through **In Progress → Resolved**
- Admin **approves** → ticket is **Closed**

---

### 🔁 W2F Workflow

The W2F workflow follows the same lifecycle as BINI:

```
Submitted → Assigned to Tech → Tech Notified (Start Work / Reject) → In Progress → Resolved → Admin Approves → Closed
```

- Separate page/module from BINI
- Tech users are **notified** upon assignment
- Same approval flow — Admin must approve before closing

---

### 🛡️ Admin Features

Admins have a powerful dashboard with complete control:

- ✅ **Approve** resolved tickets (Bug Reports & Requests) across BINI and W2F
- ✅ **Add individual users** manually
- ✅ **Bulk user upload** via CSV file
- ✅ **Manage users** — view, edit, and manage all registered users
- ✅ **Manage all requests** — full visibility across both workflows
- ✅ Dashboard redirect based on user role upon login

---

### 🔔 Notifications

- Tech users receive **notifications** when a task is assigned to them
- Notification includes prompt to **Start Work** or **Reject** the task

---

### 🔐 Authentication

- Secure **login system** for all user roles
- Role-based **automatic redirect** after login (Admin → Admin Dashboard, Tech → Tech Dashboard, etc.)
- JWT token-based auth managed via **HTTP interceptors**

---

## 📁 Project Structure

```
BINILOGPORTAL/
├── bini-backend/                  # Backend API service
└── bini-frontend/                 # Angular frontend application
    ├── public/
    └── src/
        └── app/
            ├── auth/
            │   ├── login/              # Login page
            │   └── auth-module.ts
            ├── core/
            │   ├── interceptors/       # JWT token interceptor
            │   ├── services/
            │   │   ├── auth.ts         # Auth service
            │   │   └── request.ts      # HTTP request service
            │   └── core-module.ts
            └── dashboard/
                ├── admin-dashboard/    # Admin dashboard
                └── dashboard-redirect/ # Role-based redirect after login
```

---

## 🛠️ Tech Stack

| Layer     | Technology              |
|-----------|-------------------------|
| Frontend  | Angular (TypeScript)    |
| Styling   | CSS                     |
| Backend   | bini-backend (API)      |
| Auth      | JWT via HTTP Interceptors |

---

## ⚙️ Prerequisites

Make sure you have the following installed:

- [Node.js](https://nodejs.org/) v18 or above
- [npm](https://www.npmjs.com/) (comes with Node.js)
- [Angular CLI](https://angular.io/cli)

```bash
npm install -g @angular/cli
```

---

## 🚀 Getting Started (Local Development)

### 1. Extract the ZIP

```bash
unzip BINILOGPORTAL.zip
cd BINILOGPORTAL/bini-frontend
```

### 2. Install dependencies

```bash
npm install
```

### 3. Run the development server

```bash
ng serve
```

Open your browser: [http://localhost:4200](http://localhost:4200)

---

## 📬 Contact

For any questions regarding this project, please reach out to the development team.