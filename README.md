# CivicFlow – Civic Issue Reporting & Resolution Platform

![Python 3.12](https://img.shields.io/badge/Python-3.12-3776AB?style=for-the-badge&logo=python&logoColor=white)
![Django 5.x](https://img.shields.io/badge/Django-5.x-092E20?style=for-the-badge&logo=django&logoColor=white)
![Django REST Framework](https://img.shields.io/badge/Django_REST_Framework-FF1709?style=for-the-badge&logo=django&logoColor=white)
![React 18](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![PostgreSQL 17](https://img.shields.io/badge/PostgreSQL-17-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![TensorFlow](https://img.shields.io/badge/TensorFlow-FF6F00?style=for-the-badge&logo=tensorflow&logoColor=white)
![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=for-the-badge)

## Overview & Problem Solved

CivicFlow is a full-stack, role-based civic grievance reporting and resolution web application that streamlines the lifecycle of local public infrastructure complaints.

Citizens can report potholes, broken streetlights, overflowing garbage bins, water pipeline leakages, and other civic issues with:

- Live browser GPS coordinates
- Photo evidence
- A title and detailed description
- A priority level
- Tracking of issue status
- Verified before-and-after resolution evidence

Reports move through a structured hierarchy of Citizens, Field Workers, Department Officers, and a Super Admin. CivicFlow combines role-scoped access control, protected evidence delivery, GPS-tagged task assignment, and an experimental AI-assisted image classification workflow with mandatory human review.

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React 18, Vite, React Router DOM, Axios, Tailwind CSS, Leaflet with OpenStreetMap, Recharts |
| Backend | Python 3.12, Django 5.x, Django REST Framework (DRF), SimpleJWT with `CustomTokenSerializer`, Pillow |
| Database | PostgreSQL 17 (`civicflow_db`) using `psycopg[binary]` (v3) and `python-dotenv` |
| AI / Vision (Experimental) | TensorFlow & Keras (`MobileNetV2` pretrained on ImageNet, 224×224 RGB preprocessing) |
| Testing | Django/DRF `APITestCase` & `TestCase` suite with 20 automated backend tests |

## 4-Tier RBAC Matrix

| Role | Provisioning & Scope | Responsibilities |
|---|---|---|
| **Super Admin (`ADMIN`)** | Provisioned via `CustomUserManager.create_superuser`; full city-wide visibility | Creates `OFFICER` and `FIELD_WORKER` accounts, links field workers to supervising officers, activates/deactivates staff accounts, assigns issues to officers, and manages the human-in-the-loop AI Validation Board |
| **Department Officer (`OFFICER`)** | Views department-assigned issues | Delegates tasks strictly to field workers linked under the officer's own `officer` ForeignKey and audits resolution proof |
| **Field Worker (`FIELD_WORKER`)** | Views assigned GPS-tagged tasks | Moves status from `IN_PROGRESS` to `RESOLVED`, uploads mandatory post-repair proof images, and cannot edit tasks marked `REJECTED` |
| **Citizen (`CITIZEN`)** | Public self-registration is strictly enforced to the `CITIZEN` role via `UserRegistrationSerializer` | Submits complaints with title, description, priority, live GPS coordinates, and photo evidence, then tracks before-and-after resolution proof |

## Security & Engineering Highlights

- Backend-enforced Citizen-only public registration prevents privilege escalation.
- `visible_issues_for_user` applies role-scoped queryset filtering across the issue lifecycle.
- `IssueSerializer` and `ProtectedResolutionImageField` harden serialized fields and resolution media access.
- `ResolutionEvidenceView` streams protected media with `FileResponse` and `Cache-Control: private, no-store`.
- Resolution evidence is accessible only to the Super Admin, assigned Officer, assigned Field Worker, and reporting Citizen.
- JWT authentication blocks inactive staff accounts.
- Officer-to-Field-Worker delegation validates the worker's linkage to the supervising officer.
- `IN_PROGRESS` → `RESOLVED` is the field-worker resolution status flow.
- Tasks marked `REJECTED` are locked against further worker edits.
- The experimental MobileNetV2 workflow is paired with a human-in-the-loop AI Validation Board and never automatically rejects citizen reports.

## End-to-End System Workflow

```mermaid
flowchart LR
    A[Citizen Report]
    B[Browser GPS + Photo Evidence]
    C[MobileNetV2 Classification]
    D[AI Validation Board]
    E[Super Admin Review]
    F[Officer Assignment]
    G[Officer Delegation]
    H[Field Worker Proof Upload]
    I[Multi-Role Audit]

    A --> B
    B --> C
    C --> D
    D --> E
    E --> F
    F --> G
    G --> H
    H --> I
```

1. **Citizen Report:** A Citizen submits title, description, priority, live GPS coordinates, and before-repair photo evidence.
2. **MobileNetV2 Classification:** The experimental vision workflow preprocesses the image to 224×224 RGB and applies a MobileNetV2 model pretrained on ImageNet.
3. **AI Validation Board:** Human reviewers inspect the AI-assisted classification; the platform never automatically rejects citizen reports.
4. **Super Admin Review:** The Super Admin reviews city-wide activity and assigns the issue to a Department Officer.
5. **Officer Assignment:** The issue becomes visible and actionable within the assigned officer's department scope.
6. **Officer Delegation:** The officer assigns the task only to a Field Worker linked under that officer's `officer` ForeignKey.
7. **Field Worker Proof Upload:** The worker performs the repair, updates the status from `IN_PROGRESS` to `RESOLVED`, and uploads mandatory post-repair proof images.
8. **Multi-Role Audit:** The protected before-and-after evidence is audited by the applicable Super Admin, Officer, assigned Field Worker, and reporting Citizen.

## Application Walkthrough & Screenshots

### Citizen Dashboard

![Citizen Dashboard](docs/screenshots/localhost_5173_citizen_dashboard.png)

The Citizen dashboard provides an overview of submitted reports and their current resolution status.

### Citizen Report Submission Form

![Report an Issue Form](docs/screenshots/localhost_5173_citizen_issue_db482ad1-09c7-4d36-80e0-f36688de71834.png)

The Citizen report form collects issue details, priority, browser GPS coordinates, and photo evidence.

### Super Admin Command Center

![Super Admin Command Center](docs/screenshots/localhost_5173_admin_AdminDashboard.png)

The Super Admin command center presents city-wide analytics and operational KPIs.

### Super Admin Staff Management & Hierarchy

![Staff Management](docs/screenshots/localhost_5173_admin_staff.png)

The staff management screen supports officer and field-worker provisioning, hierarchy links, and account activation controls.

### Super Admin Issue Command Board

![Issue Command Board](docs/screenshots/localhost_5173_admin_AdminIssues.png)

The issue command board gives the Super Admin a city-wide view for review and officer assignment.

### Department Officer Issue Control Room

![Officer Issue Control Room](docs/screenshots/localhost_5173_dashboard.png)

The Department Officer control room displays department-assigned issues and delegation controls.

### Field Worker Assigned Task Dashboard

![Field Worker Dashboard](docs/screenshots/localhost_5173_worker_dashboard.png)

The Field Worker dashboard lists assigned GPS-tagged tasks and their progress.

### Field Worker Resolution Proof Upload

![Field Worker Proof Upload](docs/screenshots/localhost_5173_worker_update_81466091-128d-4576-bf01-e52c34d51a0d.png)

The resolution update screen supports status changes and mandatory post-repair proof image uploads.

### Before-and-After Resolution Evidence

![Before and After Resolution Evidence](docs/screenshots/localhost_5173_citizen_issue_db482ad1-09c7-4d36-80e0-f36688de7183.png)

The Citizen issue view displays protected before-and-after evidence together with a Leaflet/OpenStreetMap GPS map.

### Human-in-the-Loop AI Validation Board

![AI Validation Board](docs/screenshots/localhost_5173_admin_ai-validation.png)

The AI Validation Board enables human review of MobileNetV2-assisted classifications.

## Project Directory Structure

```text
civic_management/
├── apps/
│   ├── users/                       # Custom users, roles, staff hierarchy, and JWT authentication
│   └── issues/                      # Civic issues, assignments, evidence, and AI validation
├── config/                          # Django settings, URLs, middleware, and ASGI/WSGI configuration
├── civicflow_frontend/              # React 18 + Vite frontend
├── docs/
│   └── screenshots/                 # Embedded application walkthrough screenshots
├── manage.py                        # Django command-line entry point
├── requirements.txt                 # Backend Python dependencies
└── .env                             # Environment-specific database and application settings
```

## Local Setup & Installation Guide

### 1. Clone the Repository

```bash
git clone https://github.com/karangupta12-stack/civic_management.git
cd civic_management
```

### 2. Create the PostgreSQL Database

Using PostgreSQL 17, create the database named `civicflow_db`:

```sql
CREATE DATABASE civicflow_db;
```

### 3. Create and Activate a Python Virtual Environment

```bash
python -m venv .venv
```

Activate it on Windows PowerShell:

```powershell
.venv\Scripts\Activate.ps1
```

### 4. Install Backend Dependencies

```bash
python -m pip install --upgrade pip
pip install django djangorestframework djangorestframework-simplejwt pillow psycopg[binary] python-dotenv tensorflow
```

### 5. Configure Environment Variables

Create a `.env` file in the project root:

```dotenv
SECRET_KEY=your-django-secret-key
DEBUG=True
ALLOWED_HOSTS=localhost,127.0.0.1

DB_NAME=civicflow_db
DB_USER=postgres
DB_PASSWORD=your-postgresql-password
DB_HOST=localhost
DB_PORT=5432
```

### 6. Apply Database Migrations

```bash
python manage.py makemigrations
python manage.py migrate
```

### 7. Create the Super Admin

```bash
python manage.py createsuperuser
```

The Super Admin can also be provisioned through `CustomUserManager.create_superuser`.

### 8. Run the Django Backend

```bash
python manage.py runserver
```

Open:

```text
http://127.0.0.1:8000/
```

### 9. Install and Run the React Frontend

Open a second terminal in the repository root:

```bash
cd civicflow_frontend
npm install
npm run dev
```

Open:

```text
http://localhost:5173/
```

Configure the frontend API base URL through the Axios/environment configuration used by the React application.

## Running Automated Tests

Run the complete Django/DRF backend suite from the project root:

```bash
python manage.py test
```

CivicFlow includes 20 passing automated backend tests built with Django/DRF `APITestCase` and `TestCase` classes.

## Core REST API Endpoints

| Method | Endpoint | Purpose | Primary Role |
|---|---|---|---|
| `POST` | `/api/users/register/` | Citizen-only public registration | Citizen |
| `POST` | `/api/users/login/` | JWT login and role authentication | All roles |
| `GET` | `/api/users/staff/` | List staff accounts | Super Admin |
| `POST` | `/api/users/staff/` | Create Officer or Field Worker accounts | Super Admin |
| `PATCH` | `/api/users/staff/<uuid>/` | Update staff details or activation status | Super Admin |
| `GET` | `/api/issues/` | List role-visible issues | Citizen, Officer, Field Worker, Admin |
| `POST` | `/api/issues/` | Submit an issue with priority, GPS, and photo evidence | Citizen |
| `GET` | `/api/issues/<uuid>/` | Retrieve issue details | Authorized roles |
| `PATCH` | `/api/issues/<uuid>/` | Update status or perform authorized issue actions | Authorized roles |
| `GET` | `/api/issues/<uuid>/resolution-evidence/` | Stream protected resolution proof | Super Admin, assigned Officer, assigned Worker, reporting Citizen |
| `GET` | `/api/issues/ai-validation/` | Review AI-assisted issue classifications | Super Admin |
| `POST` | `/api/issues/<uuid>/assign/` | Assign an issue to a Department Officer | Super Admin |

Endpoint access is enforced by backend authentication, role checks, role-scoped querysets, and hardened serializers.

## Future Roadmap

- Expand notification support for assignments and status changes
- Add mobile-first responsive reporting workflows
- Improve multi-language and document support
- Add offline complaint drafting and synchronization
- Improve AI classification datasets and confidence reporting
- Add department workload and service-level analytics
- Develop native mobile applications
- Integrate with municipal service-management systems
- Add email or SMS status notifications
- Add predictive infrastructure hotspot analysis

## License

This project is licensed under the MIT License – see the [LICENSE](LICENSE) file for details. Copyright © 2025 **Karan Gupta**.

## Author

**Karan Gupta**
