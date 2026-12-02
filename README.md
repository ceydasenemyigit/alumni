# Alumni Tracking System

[![Node.js](https://img.shields.io/badge/Node.js-20%2B-green.svg)](https://nodejs.org/)
[![Express](https://img.shields.io/badge/Express-5.x-lightgrey.svg)](https://expressjs.com/)
[![PostgreSQL](https://img.shields.io/badge/Database-PostgreSQL%2016-blue.svg)](https://www.postgresql.org/)
[![Docker Compose](https://img.shields.io/badge/Docker%20Compose-Ready-2496ED.svg)](#-docker-setup--the-forgetting-test)
[![Authentication](https://img.shields.io/badge/Auth-HMAC--SHA256%20%26%20RBAC-success.svg)](#-authentication-authorization--user-workspaces-auth-subsystem)
[![Data Design](https://img.shields.io/badge/Documentation-DDD%20Data%20Design-orange.svg)](ddd.md)
[![Brand Guide](https://img.shields.io/badge/Brand%20Guide-Core%20Identity-2563eb.svg)](brand.md)
[![Design Spec](https://img.shields.io/badge/Design%20Spec-Pinky%20Rose%20System-f43f5e.svg)](design.md)
[![Architecture](https://img.shields.io/badge/Architecture-MVC%20Pattern-blueviolet.svg)](#-mvc-architecture-overview)
[![Swagger](https://img.shields.io/badge/Swagger-OpenAPI%203.0-85EA2D.svg)](http://localhost:3000/api/swagger)
[![GitHub](https://img.shields.io/badge/GitHub-Repository-181717.svg)](https://github.com/ceydasenemyigit/alumni)

---

## 📌 About the Project

The **Alumni Tracking System** is a web-based platform designed to maintain academic and professional records of university graduates, support networking between alumni, broadcast events and announcements, and enhance communication with university management. Developed for the Web Programming course at Istanbul University, the project strictly adheres to the **Model-View-Controller (MVC)** architectural pattern while exposing both server-rendered web views and RESTful JSON APIs, accompanied by robust containerization and database persistence.

### 📚 Core Documentation & Design Specifications
- 📘 [**Data Design Documentation (`ddd.md`)**](ddd.md) — Comprehensive entity relationships, normalization proofs, constraints, and data dictionary.
- 🎨 [**Brand Guidelines & Core Identity (`brand.md`)**](brand.md) — Brand philosophy, academic cap emblem architecture (`🎓`), Dark Slate & Cobalt visual hierarchy, and typography guidelines.
- 🌸 [**Visual Design System (`design.md`)**](design.md) — Apple-grade full-bleed tile architecture, Pinky Rose & Velvet Plum palette, dual button grammars (`rounded.pill`), and responsive UI specifications.
- 🔐 [**Authentication & Role Governance (`#auth`)**](#-authentication-authorization--user-workspaces-auth-subsystem) — Zero-dependency HMAC-SHA256 dual-channel tokenization, RBAC route guards (`requireRole`), Admin Control Panel, dynamic role navigation, and user-specific workspaces.
- 🧱 [**Application Layers (`#layers`)**](#-application-layers) — End-to-end layered architecture spanning Presentation, Routing, Middleware, Controllers, Services, Models, Persistence, and Outbound Services.
- 📧 [**Outbound Services — Mailing (`#out-services-mailing`)**](#-outbound-services--mailing) — Decoupled external email notification gateway, SMTP/API provider configuration, and domain event mail triggers.

---

## 🏛️ MVC Architecture Overview

The application is structured following the **Model-View-Controller (MVC)** software design pattern to ensure high separation of concerns, testability, and clean code maintainability across its core modules (**Users** and **Announcements**):

```
                                 +-------------------+
                                 |   Client Browser  |
                                 |   / HTTP Client   |
                                 +---------+---------+
                                           |
                    +----------------------+----------------------+
                    |                                             |
          (HTML View Requests)                          (JSON API Requests)
                    v                                             v
+---------------------------------------+     +---------------------------------------+
|              CONTROLLERS              |     |            API CONTROLLERS            |
|  - UserController (views/users)       |     |  - ApiUserController (/api/users)     |
|  - AnnouncementController             |     |  - ApiAnnouncementController          |
|    (views/announcements)              |     |    (/api/announcements)               |
+-------------------+-------------------+     +-------------------+-------------------+
                    |                                             |
                    |           +---------------------+           |
                    +---------->|       MODELS        |<----------+
                    |           |  - userModel.js     |           |
                    |           |  - announcementModel|           |
                    |           +---------------------+           |
                    v                                             v
+---------------------------------------+     +---------------------------------------+
|               EJS VIEWS               |     |            JSON RESPONSES             |
|   Server-Side Rendered HTML Pages     |     |   Standardized REST JSON Payloads     |
|   (index, show, new, edit templates)  |     |   (200 OK, 201 Created, 400, 404)     |
+---------------------------------------+     +---------------------------------------+
```

### 1. Model Layer (`src/models/`)
- Encapsulates domain data logic, validation, SQL queries, and relational associations with seamless database / in-memory fallback:
  - **`userModel.js`**: Stores student, alumni, and admin profiles (`id`, `email`, `first_name`, `last_name`, `role`, `department_name`, `graduation_year`, `is_verified`). Implements CRUD and relational methods (`getDepartment`, `getProfile`, `getJobPostings`, `findWithRelations`).
  - **`departmentModel.js`**: Manages university faculties and departments. Defines **1:N** relation with users (`getUsers(departmentId)`).
  - **`alumniProfileModel.js`**: Manages extended graduate career details (`current_company`, `current_title`, `industry`, `linkedin_url`, `bio`). Defines **1:1** relation with User (`getUser(userId)`).
  - **`announcementModel.js`**: Stores university and community notices with categories (`Event`, `Career`, `Academic`, `General`). Provides full CRUD helpers (`getAll`, `getById`, `create`, `update`, `delete`).
  - **`jobPostingModel.js`**: Manages job vacancies and internship listings. Defines **N:1** relation with User (`getPoster(jobId)`, `findByUserId(userId)`).
  - **`index.js`**: Central registry exporting all models and defining formal association metadata (`relations`).

### 2. View Layer (`views/`)
- Server-side rendered HTML interfaces powered by the **EJS (Embedded JavaScript)** template engine.
- Organized into modular subdirectories:
  - **`views/users/`**: `index.ejs` (directory list), `new.ejs` (creation form), `show.ejs` (profile details), `edit.ejs` (edit form).
  - **`views/announcements/`**: `index.ejs` (notices list with category filters), `new.ejs` (publish form), `show.ejs` (announcement details), `edit.ejs` (edit form).
  - **`views/partials/`**: `header.ejs` (responsive dark-themed navigation, badges) & `footer.ejs`.
  - **`views/error.ejs`**: Unified user-friendly error display template.

### 3. Controller Layer (`src/controllers/`)
- Separated into dual controllers for each domain resource:
  - **Web Controllers (`userController.js`, `announcementController.js`, `jobController.js`, `applicationController.js`, `authController.js`, `adminController.js`, `portalController.js`)**: Handle browser navigation, parse web forms, invoke services/models, and render EJS templates.
  - **API Controllers (`apiUserController.js`, `apiAnnouncementController.js`, `apiJobController.js`, `apiApplicationController.js`, `apiDepartmentController.js`)**: Handle RESTful JSON/Form requests, validate input, call model/service methods, and return standard JSON responses with HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`).
  - **`healthController.js`**: Provides real-time system diagnostics and health status metrics.

---

## 🧱 Application Layers

Beyond classic MVC, the codebase is organized into **8 distinct architectural layers** enforcing strict separation of concerns, testability, and loose coupling between internal domain logic and external infrastructure:

```mermaid
flowchart TB
    Client(["Web Browser / REST API Client"])

    subgraph L1["1. Presentation & View Layer (views/, public/)"]
        EJS["EJS Templates (Auth, Portal, Admin, Users, Jobs, Applications, Announcements)"]
        Static["Static Assets (index.html, about.html, brand.html)"]
    end

    subgraph L2["2. Routing Layer (src/routes/)"]
        WebRoutes["MVC Web Routes (/users, /jobs, /student, /alumni, /admin, /auth)"]
        ApiRoutes["REST JSON API Routes (/api/users, /api/jobs, /api/me, /api/admin, /api/auth)"]
    end

    subgraph L3["3. Middleware & Security Layer (src/middlewares/, src/utils/)"]
        Logger["loggerMiddleware (Request/Duration Console Log)"]
        Session["sessionMiddleware (Cookie Hydration & Dynamic Nav)"]
        AuthRBAC["authMiddleware & requireRole (HMAC-SHA256 + RBAC)"]
        Guardians["notFoundGuardian (404) & errorGuardian (5xx -> logs/error.logs)"]
    end

    subgraph L4["4. Controller Layer (src/controllers/)"]
        WebCtrl["Web Controllers (HTML Rendering & Redirects)"]
        ApiCtrl["API Controllers (JSON Responses & Status Codes)"]
    end

    subgraph L5["5. Service & Business Logic Layer (src/services/)"]
        DomainSvc["Domain Services (userService.js, Workflow Orchestration)"]
        MailSvc["Outbound Mail Service Adapter (Mailing & Notifications)"]
    end

    subgraph L6["6. Data Access / Model Layer (src/models/)"]
        Models["Domain Models (User, Department, AlumniProfile, Announcement, JobPosting, Application)"]
    end

    subgraph L7["7. Persistence & Infrastructure Layer (src/config/, src/database/, db/)"]
        PG[("PostgreSQL 16 Pool + Migrations/Seeders")]
        Mem[("In-Memory Fallback Store")]
    end

    subgraph L8["8. Outbound / External Services Layer"]
        SMTP["Mailing Provider (SMTP / SendGrid / Resend / Mailtrap)"]
        External["External Links & Specs (LinkedIn, GitHub, OpenAPI 3.0 Swagger)"]
    end

    Client --> L2
    L2 --> L3
    L3 --> L4
    L4 --> L1
    L4 --> L5
    L4 --> L6
    L5 --> L6
    L5 --> L8
    L6 --> L7
```

| # | Layer | Directory / Files | Responsibility |
|---|---|---|---|
| **1** | **Presentation / View Layer** | `views/`, `public/` | Renders server-side EJS templates (Student Portal, Alumni Workspace, Admin Panel, Directory, Job Board, Applications, Announcements, Auth) and static landing/brand pages using the Pinky Rose & Velvet Plum design system (`design.md`). |
| **2** | **Routing Layer** | `src/routes/` | Maps HTTP verbs and URL paths to their corresponding Web or API controllers while attaching route-level guards (`authMiddleware`, `requireRole`). |
| **3** | **Middleware & Security Layer** | `src/middlewares/`, `src/utils/` | Executes cross-cutting pipeline tasks: terminal request logging, session cookie hydration, dynamic role-based navigation injection (`navigation.js`), HMAC-SHA256 token validation, RBAC enforcement, and 404/5xx error guarding. |
| **4** | **Controller Layer** | `src/controllers/` | Thin HTTP entry points that parse `req.params`, `req.query`, `req.body`, and `req.user`, delegate domain operations to Services/Models, and format HTML views, redirects, or JSON payloads. |
| **5** | **Service / Business Logic Layer** | `src/services/` | Houses reusable domain rules, multi-entity workflows (e.g., `userService.js`), and outbound integration gateways so controllers stay thin and decoupled from third-party providers. |
| **6** | **Data Access / Model Layer** | `src/models/` | Encapsulates parameterized SQL queries, schema validation, and relational helpers (`1:1`, `1:N`, `N:M`) with seamless PostgreSQL-to-in-memory fallback for zero-downtime local development and CI tests. |
| **7** | **Persistence & Infrastructure Layer** | `src/config/`, `src/database/`, `db/`, `docker-compose.yml` | Manages the PostgreSQL 16 connection pool (`db.js`), transactional schema migrations (`migrator.js`), Factory & Seeder pipelines, and Docker container orchestration. |
| **8** | **Outbound / External Services Layer** | External Gateways (Mailing / SMTP, APIs) | Isolates communication with external third-party systems—primarily the **Mailing Service** for transactional emails and campus broadcasts—behind replaceable adapters. |

---

## 📧 Outbound Services — Mailing

To keep core HTTP request/response lifecycles fast, fault-tolerant, and provider-agnostic, external communication is isolated in an **Outbound Services** boundary. The primary outbound service in the Alumni Tracking System is the **Mailing Service**, responsible for transactional notifications and university-wide broadcasts.

### Architectural Flow

```mermaid
sequenceDiagram
    participant U as User (Student / Alumni / Admin)
    participant C as Controller (Auth / Application / Admin)
    participant M as Model / Database (PostgreSQL)
    participant S as Outbound Mail Service (Adapter)
    participant P as Mail Provider (SMTP / Resend / SendGrid / Mailtrap)

    U->>C: Trigger Domain Event (e.g. Register / Apply / Status Change)
    C->>M: Persist Domain Record
    M-->>C: Record Committed
    C->>S: dispatchEmail(template, recipient, payload) [Non-blocking]
    alt Provider Configured (SMTP / API)
        S->>P: Send Formatted HTML + Text Email
        P-->>S: 250 OK / Message ID
    else Local Dev / Test Fallback
        S->>S: Log Email Payload to Console / Mailpit
    end
    C-->>U: Return Immediate HTTP Response (200 / 201 / 302)
```

### Design Principles
- **Provider Abstraction (Adapter Pattern):** Controllers never depend directly on a specific vendor SDK. Switching between **Nodemailer (SMTP)**, **Resend**, **SendGrid**, **Amazon SES**, or **Mailtrap** only requires changing environment variables and the mail transport adapter.
- **Non-Blocking & Fault-Tolerant Delivery:** Email dispatching runs asynchronously with graceful error handling (`try/catch` + logging to `logs/error.logs`) so an unreachable SMTP server never blocks user registration, job applications, or admin actions.
- **Dual-Format Templates:** Every outbound message pairs a branded HTML layout (matching the system's Pinky Rose & Academic Cap visual identity) with a plain-text fallback for universal email client compatibility.

### Domain Event Mail Triggers

| Trigger Event | Initiating Route | Recipient | Email Purpose & Payload |
|---|---|---|---|
| **Account Registration** | `POST /register`, `POST /api/auth/register` | New Student / Alumnus | Welcome email with account summary, assigned role (`STUDENT` / `ALUMNI`), and link to `/dashboard`. |
| **Password Recovery (Forgot Password)** | `POST /forgot-password`, `POST /api/auth/forgot-password` | Requesting User | Branded recovery email containing a single-use, 30-minute password reset link (`/reset-password/:token`). |
| **Password Changed Confirmation** | `POST /reset-password/:token`, `POST /api/auth/reset-password` | Account Owner | Security confirmation email verifying the account password was updated. |
| **Verification & Role Elevation** | `PATCH /api/admin/users/:id/verify`, `PATCH /api/admin/users/:id/role` | Target User | Account verification confirmation or notification of role update (`STUDENT` / `ALUMNI` / `ADMIN`). |
| **Job Application Submitted** | `POST /applications`, `POST /api/applications` | Candidate (Student) | Submission receipt confirming target role, company, application ID, and link to `/my/applications`. |
| **New Candidate Alert** | `POST /applications`, `POST /api/applications` | Hiring Alumnus (Job Poster) | Alert notifying the alumnus of a new applicant with quick link to `/alumni` candidate pipeline. |
| **Application Status Updated** | `POST /alumni/applications/:id/status`, `PATCH /api/applications/:id/status` | Candidate (Student) | Real-time pipeline status notification (`REVIEWING`, `ACCEPTED`, `REJECTED`, `WITHDRAWN`). |
| **Campus Announcement Broadcast** | `POST /announcements`, `POST /admin/announcements` | Subscribed Users / Department | Digest or broadcast notice for `Event`, `Career`, `Academic`, or `General` university announcements. |

### Outbound Mailing Environment Configuration (`.env`)

Add the following variables to `.env` when enabling live or sandboxed outbound email delivery:

```env
# Outbound Mailing Service Configuration
MAIL_DRIVER=smtp                          # Options: smtp | resend | sendgrid | console
MAIL_HOST=sandbox.smtp.mailtrap.io        # SMTP host (e.g., smtp.gmail.com, smtp.sendgrid.net, Mailtrap)
MAIL_PORT=2525                            # 587 (STARTTLS), 465 (SSL/TLS), or 2525 (Mailtrap)
MAIL_SECURE=false                         # true for port 465, false for STARTTLS/sandbox
MAIL_USER=your_smtp_username
MAIL_PASS=your_smtp_password
MAIL_FROM_NAME="Istanbul University Alumni Portal"
MAIL_FROM_ADDRESS=no-reply@alumni.istanbul.edu.tr
```

### Local Development & Testing Modes
- **Console / Dry-Run Mode (`MAIL_DRIVER=console`)**: Prints recipient, subject, and preview payload directly to the terminal—ideal for offline development and automated `npm test` runs without sending real emails.
- **Sandbox Testing (Mailtrap / Mailpit)**: Captures all outbound SMTP messages in a local or cloud inbox so HTML rendering, headers, and trigger flows can be visually inspected safely before production deployment.
- **Diagnostic & Test Endpoints (`src/routes/apiMailRoutes.js`)**:
  - `GET /api/mail/status` — Inspect active Mailtrap/SMTP config and mode (`smtp` vs `console`) without exposing passwords.
  - `GET /api/mail/verify` — Run a live SMTP handshake check against Mailtrap.
  - `POST /api/mail/test` — Send a branded test email (`{ "to": "test@example.com", "subject": "...", "message": "..." }`) straight to your Mailtrap Sandbox inbox.
  - `GET /api/mail/outbox` — Inspect recent dispatched emails (`ADMIN` only).

---

## 🐙 Outbound Services — GitHub REST API (Portfolio Enrichment)

As a second outbound external service, the Alumni Tracking System integrates directly with the **GitHub REST API (`https://api.github.com`)** via [`src/services/githubService.js`](src/services/githubService.js) using Node.js 20's native `fetch` (zero additional dependencies):

- **Automatic Alumni Profile Enrichment:** When an alumnus saves their `github_url` in [`/profile`](views/portal/profile.ejs), viewing their profile page ([`/users/:id`](views/users/show.ejs)) automatically renders a live **GitHub Engineering Portfolio** card featuring their avatar, public repository count, followers, bio, and top 4 recently updated repositories.
- **Built-In 5-Minute TTL Cache & Timeout Guard:** Protects against GitHub public rate limits (`60 req/hr` unauthenticated, or `5,000 req/hr` with optional `GITHUB_TOKEN` in `.env`) and gracefully degrades if offline.
- **REST API Endpoints (`src/routes/apiIntegrationRoutes.js`):**
  - `GET /api/integrations/status` — Combined telemetry for both Outbound Services (Mailtrap + GitHub REST API).
  - `GET /api/integrations/github/:username` — Live GitHub profile & top repositories lookup (supports `?refresh=true`).
  - `GET /api/integrations/users/:id/github` — Resolves a registered user's `alumni_profiles.github_url` and returns enriched GitHub portfolio JSON.
- **Admin Panel Integrations Hub ([`/admin/integrations`](views/admin/integrations.ejs)):** Enables admins to test any GitHub username/URL live, inspect rate-limit tiers and cache entries, and clear the TTL cache.

---

## 📊 Data Design Documentation (DDD)

> 📘 Full detailed documentation, data dictionary, normalization proofs, and SQL scripts are located in [**`ddd.md`**](ddd.md).

### Entity-Relationship Diagram (ERD)

```mermaid
erDiagram
    DEPARTMENTS ||--o{ USERS : "belongs to"
    USERS ||--o| ALUMNI_PROFILES : "has profile"
    USERS ||--o{ ANNOUNCEMENTS : "authors / receives"
    USERS ||--o{ JOB_POSTINGS : "posts / manages"
    USERS ||--o{ APPLICATIONS : "submits"
    JOB_POSTINGS ||--o{ APPLICATIONS : "receives"

    DEPARTMENTS {
        int id PK
        varchar name UK
        varchar faculty
        timestamp created_at
    }

    USERS {
        int id PK
        varchar email UK
        varchar first_name
        varchar last_name
        varchar role
        int department_id FK
        int graduation_year
        boolean is_verified
        timestamp created_at
        timestamp updated_at
    }

    ALUMNI_PROFILES {
        int id PK
        int user_id FK, UK
        varchar current_company
        varchar current_title
        varchar industry
        varchar city
        varchar country
        varchar linkedin_url
        varchar github_url
        text bio
    }

    ANNOUNCEMENTS {
        int id PK
        varchar title
        text content
        varchar author
        varchar category
        timestamp created_at
        timestamp updated_at
    }

    JOB_POSTINGS {
        int id PK
        varchar title
        varchar company
        varchar location
        varchar employment_type
        text description
        text requirements
        varchar salary_range
        varchar application_url
        int posted_by_user_id FK
        boolean is_active
        date deadline
        timestamp created_at
        timestamp updated_at
    }

    APPLICATIONS {
        int id PK
        int user_id FK
        int job_posting_id FK
        varchar resume_url
        text cover_letter
        varchar status
        timestamp applied_at
        timestamp updated_at
    }
```

### Database Schema Summary

| Table | Primary Key | Foreign Keys | Key Constraints & Purpose |
|---|---|---|---|
| **`departments`** | `id` (SERIAL) | — | `name UNIQUE` (Departments & Faculties) |
| **`users`** | `id` (SERIAL) | `department_id -> departments(id)` | `email UNIQUE`, `role IN ('STUDENT','ALUMNI','ADMIN')` |
| **`alumni_profiles`** | `id` (SERIAL) | `user_id -> users(id) ON DELETE CASCADE` | `user_id UNIQUE` (1:1 Graduate Career Profile) |
| **`announcements`** | `id` (SERIAL) | — | `category IN ('Event','Career','Academic','General')` |
| **`job_postings`** | `id` (SERIAL) | `posted_by_user_id -> users(id) ON DELETE SET NULL` | `employment_type IN ('Full-Time','Part-Time','Contract','Internship','Remote')` (Career Board) |
| **`applications`** | `id` (SERIAL) | `user_id -> users(id)`, `job_posting_id -> job_postings(id)` | `UNIQUE(user_id, job_posting_id)` (**N:M Action Table** Candidates & Jobs) |

---

## 🎨 Brand Guidelines & Visual Design System

The platform's identity, design philosophy, and UI components are fully defined across two companion specifications:

| Document | Focus & Highlights | Anchor Link |
|---|---|---|
| 🎨 **`brand.md`** | **Core Identity & Values**: Academic excellence, community ethos, logo architecture (`🎓`), high-contrast dark slate (`#0f172a`), cobalt accents (`#2563eb`), and Plus Jakarta Sans typography. | [👉 Read Brand Guidelines (`brand.md`)](brand.md) |
| 🌸 **`design.md`** | **Pinky Rose Design System**: Apple-grade full-bleed tile architecture, Deep Velvet Plum (`#1a101e`) ↔ Rose Parchment (`#fdf5f7`), Action Rose (`#f43f5e`), pill CTAs (`rounded.pill`), and floating glass metric cards. | [👉 Read Visual Design System (`design.md`)](design.md) |

> 💡 **Implementation**: The landing page ([`public/index.html`](public/index.html)) served at `GET /` and `GET /home` implements the complete tile stack and Pinky Rose tokens specified in [**`design.md`**](design.md).

---

## 🧪 Docker Setup & The Forgetting Test

### 1. What is "The Forgetting Test"?

In containerized architectures, container writable filesystems are **ephemeral** by default. If a container is terminated and removed via `docker compose down`, any data written to the container is permanently wiped out. The container **"forgets"** the record!

To make the database **"remember"**, a persistent storage mechanism — a **Docker Named Volume** (`postgres_data`) — is mapped to `/var/lib/postgresql/data`.

**"The Forgetting Test"** empirically verifies that data survives container teardown and re-creation:
1. Start services with `docker compose up -d`.
2. Insert a new record into the database.
3. Bring down all containers and networks with `docker compose down`.
4. Spin up fresh containers with `docker compose up -d`.
5. Check whether the record still exists:
   - **Without Named Volume**: Record is lost (system forgot).
   - **With Named Volume**: Record is preserved (system remembered).

### 2. Manual Reproduction Steps

```bash
# Step 1: Start the Docker stack
docker compose up -d

# Step 2: Insert a record into PostgreSQL
docker exec -i alumni_postgres psql -U alumni_user -d alumni_db -c \
  "INSERT INTO announcements (title, content, author, category) VALUES ('Homecoming 2026', 'Forgetting Test Record', 'Alumni Office', 'Event');"

# Step 3: Verify the record exists
docker exec -i alumni_postgres psql -U alumni_user -d alumni_db -c \
  "SELECT id, title, category, created_at FROM announcements WHERE title = 'Homecoming 2026';"

# Step 4: Tear down containers and networks
docker compose down

# Step 5: Re-launch fresh containers
docker compose up -d

# Step 6: Verify the record survived (The Forgetting Test Passed!)
docker exec -i alumni_postgres psql -U alumni_user -d alumni_db -c \
  "SELECT id, title, author, category, created_at FROM announcements WHERE title = 'Homecoming 2026';"
```

### 3. Automated Forgetting Test Scripts

You can execute the automated test with a single command:
- **Linux/macOS (Bash):**
  ```bash
  chmod +x scripts/forgetting_test.sh
  ./scripts/forgetting_test.sh
  ```
- **Windows (PowerShell):**
  ```powershell
  powershell -ExecutionPolicy Bypass -File scripts/forgetting_test.ps1
  ```

---

## 📂 Directories, Folders & Files Structure

```text
alumni/
├── docker-compose.yml                # Docker Compose orchestration (App + PostgreSQL)
├── docker_compose.yml                # Alternative naming compatibility
├── Dockerfile                        # Multi-stage lightweight Node.js 20 container image
├── .dockerignore                     # Excluded container build files
├── .env.example                      # Template for all environment variables
├── ddd.md                            # Comprehensive Data Design Document (DDD)
├── brand.md                          # Brand Guidelines & Core Visual Identity
├── design.md                         # Visual Design System Specification (Pinky Rose Edition)
├── index.js                          # Server entrypoint (listens on PORT)
├── package.json                      # Project dependencies, scripts, and metadata
├── package-lock.json                 # Dependency tree lockfile
├── swagger.json                      # OpenAPI 3.0.3 specification for Swagger UI
├── test.js                           # Automated test suite (125+ integration & RBAC tests)
├── .gitignore                        # Git exclusion configuration
├── README.md                         # Project documentation
│
├── db/                               # DATABASE SCHEMAS & MIGRATIONS
│   └── init.sql                      # DDL schema, tables, constraints, indexes & seed data
│
├── scripts/                          # AUTOMATION & VERIFICATION SCRIPTS
│   ├── forgetting_test.sh            # The Forgetting Test script (Bash)
│   ├── forgetting_test.ps1           # The Forgetting Test script (PowerShell)
│   ├── migrate.js                    # Database migration CLI runner
│   ├── seed.js                       # Database seeder CLI runner
│   └── setup_db.js                   # One-step database creation, migration & seeding
│
├── public/                           # Static client assets
│   ├── index.html                    # Landing page / Quick API explorer
│   └── about.html                    # About Project & Tech Stack page
│
├── src/                              # Application source code
│   ├── app.js                        # Express app setup, middlewares, view engine, routes
│   │
│   ├── config/                       # ENVIRONMENT & DATABASE CONFIGURATION
│   │   └── db.js                     # PostgreSQL connection pool & health checker
│   │
│   ├── database/                     # MIGRATIONS, FACTORIES & SEEDERS
│   │   ├── migrator.js               # Transactional migration engine & db creator
│   │   ├── migrations/               # Versioned Up/Down migration scripts
│   │   │   ├── 001_create_departments_table.js
│   │   │   ├── 002_create_users_table.js
│   │   │   ├── 003_create_alumni_profiles_table.js
│   │   │   ├── 004_create_announcements_table.js
│   │   │   ├── 005_create_job_postings_table.js
│   │   │   └── 006_create_applications_table.js
│   │   ├── factories/                # Mock data generators (Factory Pattern)
│   │   │   ├── departmentFactory.js
│   │   │   ├── userFactory.js
│   │   │   ├── alumniProfileFactory.js
│   │   │   ├── announcementFactory.js
│   │   │   ├── jobPostingFactory.js
│   │   │   └── applicationFactory.js
│   │   └── seeders/                  # Relational database seeders
│   │       ├── departmentSeeder.js
│   │       ├── userSeeder.js
│   │       ├── announcementSeeder.js
│   │       ├── jobPostingSeeder.js
│   │       └── databaseSeeder.js     # Master database seeder orchestrator
│   │
│   ├── middlewares/                  # MIDDLEWARE & SECURITY LAYER
│   │   ├── index.js                  # Central middleware export registry
│   │   ├── loggerMiddleware.js       # Real-time console terminal request logger
│   │   ├── notFoundGuardian.js       # 404 Guardian with structured JSON/HTML reason
│   │   ├── errorGuardian.js          # 5xx Guardian persisting to logs/error.logs
│   │   ├── sessionMiddleware.js      # Session hydrator, cookies & dynamic nav injector
│   │   └── authMiddleware.js         # Token generator/verifier & requireRole RBAC guard
│   │
│   ├── utils/                        # SHARED UTILITIES
│   │   └── navigation.js             # Role-aware dynamic menu & badge resolver
│   │
│   ├── services/                     # SERVICE & BUSINESS LOGIC LAYER (Internal & Outbound)
│   │   ├── userService.js            # User business rules, validation & in-memory service
│   │   └── mailService.js            # Outbound Mailtrap / SMTP adapter (Nodemailer)
│   │
│   ├── models/                       # [M] MODEL LAYER (PostgreSQL + In-Memory Fallback)
│   │   ├── index.js                  # Central registry & relationship definitions
│   │   ├── userModel.js              # User model with CRUD & relational helpers
│   │   ├── departmentModel.js        # Department model with 1:N users relation
│   │   ├── alumniProfileModel.js     # AlumniProfile model with 1:1 user relation
│   │   ├── announcementModel.js      # Announcement model with CRUD helpers
│   │   ├── jobPostingModel.js        # JobPosting model with N:1 user relation
│   │   └── applicationModel.js       # Application action model resolving User <-> Job N:M
│   │
│   ├── controllers/                  # [C] CONTROLLER LAYER
│   │   ├── userController.js         # Web Controller rendering EJS views for /users
│   │   ├── apiUserController.js      # API Controller serving JSON for /api/users
│   │   ├── announcementController.js # Web Controller rendering EJS views for /announcements
│   │   ├── apiAnnouncementController.js # API Controller serving JSON for /api/announcements
│   │   ├── jobController.js          # Web Controller rendering EJS views for /jobs
│   │   ├── apiJobController.js       # API Controller serving JSON for /api/jobs
│   │   ├── applicationController.js  # Web Controller rendering EJS views for /applications
│   │   ├── apiApplicationController.js # API Controller serving JSON for /api/applications
│   │   ├── apiDepartmentController.js# API Controller serving JSON for /api/departments
│   │   ├── authController.js         # Web & API Controller for /register, /login, /logout
│   │   ├── adminController.js        # Executive Admin Controller & role claim / elevation
│   │   ├── portalController.js       # Dedicated Student, Alumni & Telemetry portal controller
│   │   ├── apiMailController.js      # API Controller for Mailtrap status, verify & test email
│   │   └── healthController.js       # System health check controller
│   │
│   ├── routes/                       # ROUTING LAYER
│   │   ├── userRoutes.js             # Maps /users to userController (Views)
│   │   ├── apiUserRoutes.js          # Maps /api/users to apiUserController (REST API)
│   │   ├── announcementRoutes.js     # Maps /announcements to announcementController (Views)
│   │   ├── apiAnnouncementRoutes.js  # Maps /api/announcements to apiAnnouncementController (REST API)
│   │   ├── jobRoutes.js              # Maps /jobs to jobController (Views)
│   │   ├── apiJobRoutes.js           # Maps /api/jobs to apiJobController (REST API)
│   │   ├── applicationRoutes.js      # Maps /applications to applicationController (Views)
│   │   ├── apiApplicationRoutes.js   # Maps /api/applications to apiApplicationController (REST API)
│   │   ├── apiDepartmentRoutes.js    # Maps /api/departments to apiDepartmentController (REST API)
│   │   ├── authRoutes.js             # Maps /register, /login, /logout (Web Views)
│   │   ├── apiAuthRoutes.js          # Maps /api/auth/* endpoints (REST API)
│   │   ├── adminRoutes.js            # Maps /admin/* governance views
│   │   ├── apiAdminRoutes.js         # Maps /api/admin/* telemetry & mutation API
│   │   ├── portalRoutes.js           # Maps /dashboard, /student, /alumni, /my/*, /profile
│   │   ├── apiPortalRoutes.js        # Maps /api/me/* user telemetry REST API
│   │   ├── apiMailRoutes.js          # Maps /api/mail/* Mailtrap diagnostics & test routes
│   │   └── healthRoutes.js           # Maps /api/health to healthController
│   │
│   └── docs/                         # DOCUMENTATION & SPECS
│       └── swaggerSpec.js            # Exports OpenAPI specification for Swagger UI
│
└── views/                            # [V] VIEW LAYER (EJS Templates)
    ├── error.ejs                     # User-friendly error display template
    ├── partials/                     # Reusable view components
    │   ├── header.ejs                # Dynamic role-aware navigation bar, badges, styles
    │   └── footer.ejs                # Layout footer and quick links
    │
    ├── auth/                         # Authentication view templates
    │   ├── register.ejs              # Account creation form (Student / Alumni)
    │   ├── login.ejs                 # Credential sign-in form with redirect support
    │   ├── forgot-password.ejs       # Password recovery email request form
    │   └── reset-password.ejs        # Single-use token password update form
    │
    ├── admin/                        # Executive Admin view templates
    │   ├── index.ejs                 # Administrative dashboard & domain KPI summary
    │   ├── users.ejs                 # User governance, role elevation & verification
    │   ├── jobs.ejs                  # Job posting moderation & status toggle
    │   ├── applications.ejs          # Cross-entity candidate pipeline reviewer
    │   ├── announcements.ejs         # Campus broadcast publisher
    │   ├── mail.ejs                  # Mailtrap test email console & outbound mail log
    │   └── claim.ejs                 # One-click Admin role elevation portal
    │
    ├── portal/                       # Role-specific user workspaces
    │   ├── student.ejs               # Student portal, live tracker & recommended jobs
    │   ├── alumni.ejs                # Alumni talent workspace & candidate pipeline
    │   ├── my-applications.ejs       # Candidate submitted applications board
    │   ├── my-jobs.ejs               # Alumnus posted job vacancies manager
    │   └── profile.ejs               # Unified account & professional profile editor
    │
    ├── users/                        # User MVC view templates
    │   ├── index.ejs                 # User listing table view
    │   ├── new.ejs                   # New user registration form
    │   ├── show.ejs                  # Single user profile card view
    │   └── edit.ejs                  # User edit form
    │
    ├── announcements/                # Announcement MVC view templates
    │   ├── index.ejs                 # Announcement listing table view with filters
    │   ├── new.ejs                   # Announcement publishing form
    │   ├── show.ejs                  # Single announcement detail view
    │   └── edit.ejs                  # Announcement edit form
    │
    ├── jobs/                         # Job Board MVC view templates
    │   ├── index.ejs                 # Job board listing table with filters
    │   ├── new.ejs                   # Job vacancy creation form
    │   ├── show.ejs                  # Detailed job description view
    │   └── edit.ejs                  # Job posting edit form
    │
    └── applications/                 # Application MVC view templates (N:M Action Table)
        ├── index.ejs                 # Applications listing table with status filter
        ├── new.ejs                   # Candidate job application form
        ├── show.ejs                  # Application details with candidate & job cards
        └── edit.ejs                  # Status update and application edit form
```

---

## 📡 Routes & Endpoints Reference

### 1. Announcements MVC Web Routes (`/announcements` - HTML Views)

Handled by `announcementController.js`:

| Method | URL Route | Description | View Rendered |
|---|---|---|---|
| `GET` | `/announcements` | List all announcements (with search & category filter) | `views/announcements/index.ejs` |
| `GET` | `/announcements/new` | Display announcement creation form | `views/announcements/new.ejs` |
| `POST` | `/announcements` | Publish announcement from form submission | Redirects to `/announcements/:id` |
| `GET` | `/announcements/:id` | Display detailed announcement view | `views/announcements/show.ejs` |
| `GET` | `/announcements/:id/edit` | Display announcement edit form | `views/announcements/edit.ejs` |
| `PUT` / `POST` | `/announcements/:id` | Update announcement from form | Redirects to `/announcements/:id` |
| `DELETE` / `POST` | `/announcements/:id/delete` | Delete announcement | Redirects to `/announcements` |

### 2. Announcements RESTful JSON API (`/api/announcements` - JSON)

Handled by `apiAnnouncementController.js`:

| Method | URL Route | Description | Payload Formats | Status Codes |
|---|---|---|---|---|
| `GET` | `/api/announcements` | Retrieve all announcements | Query params (`category`, `author`, `search`) | `200 OK` |
| `POST` | `/api/announcements` | Create a new announcement | JSON / URL-Encoded / Form-Data | `201 Created` / `400 Bad Request` |
| `GET` | `/api/announcements/:id` | Get announcement by ID | Path parameter `:id` | `200 OK` / `404 Not Found` |
| `PUT` | `/api/announcements/:id` | Full update announcement | JSON / URL-Encoded / Form-Data | `200 OK` / `404 Not Found` |
| `PATCH` | `/api/announcements/:id` | Partial update announcement | JSON / URL-Encoded / Form-Data | `200 OK` / `404 Not Found` |
| `DELETE` | `/api/announcements/:id` | Delete announcement | Path parameter `:id` | `200 OK` / `404 Not Found` |

### 3. Users MVC Web Routes (`/users` - HTML Views)

Handled by `userController.js`:

| Method | URL Route | Description | View Rendered |
|---|---|---|---|
| `GET` | `/users` | List all users (with search & role filter) | `views/users/index.ejs` |
| `GET` | `/users/new` | Display user registration form | `views/users/new.ejs` |
| `POST` | `/users` | Create new user from form submission | Redirects to `/users/:id` |
| `GET` | `/users/:id` | Display detailed user profile | `views/users/show.ejs` |
| `GET` | `/users/:id/edit` | Display user edit form | `views/users/edit.ejs` |
| `PUT` / `POST` | `/users/:id` | Update user details from edit form | Redirects to `/users/:id` |
| `DELETE` / `POST` | `/users/:id/delete` | Delete user profile | Redirects to `/users` |

### 4. Users RESTful JSON API Routes (`/api/users` - JSON)

Handled by `apiUserController.js`:

| Method | URL Route | Description | Payload Formats | Status Codes |
|---|---|---|---|---|
| `GET` | `/api/users` | Retrieve all users | Query params (`role`, `search`) | `200 OK` |
| `POST` | `/api/users` | Create a new user | JSON / URL-Encoded / Form-Data | `201 Created` / `400` / `409` |
| `GET` | `/api/users/:id` | Get user by ID | Path parameter `:id` | `200 OK` / `404 Not Found` |
| `PUT` | `/api/users/:id` | Full update user | JSON / URL-Encoded / Form-Data | `200 OK` / `404 Not Found` |
| `PATCH` | `/api/users/:id` | Partial update user | JSON / URL-Encoded / Form-Data | `200 OK` / `404 Not Found` |
| `DELETE` | `/api/users/:id` | Delete user | Path parameter `:id` | `200 OK` / `404 Not Found` |
| `GET` | `/api/users/:id/profile` | **[1:1 Relation]** Get user's alumni career profile | Path parameter `:id` | `200 OK` / `404 Not Found` |
| `GET` | `/api/users/:id/department`| **[N:1 Relation]** Get user's academic department | Path parameter `:id` | `200 OK` / `404 Not Found` |
| `GET` | `/api/users/:id/jobs` | **[1:N Relation]** Get jobs posted by this user | Path parameter `:id` | `200 OK` |
| `GET` | `/api/users/:id/applications` | **[1:N Relation]** Get job applications submitted by this user | Path parameter `:id` | `200 OK` |
| `GET` | `/api/users/:id/relations` | **[Eager Loading]** Get user populated with department, profile, jobs & applications | Path parameter `:id` | `200 OK` / `404 Not Found` |

### 5. Jobs MVC Web Routes (`/jobs` - HTML Views)

Handled by `jobController.js`:

| Method | URL Route | Description | View Rendered |
|---|---|---|---|
| `GET` | `/jobs` | Job board listing (search & employment type filters) | `views/jobs/index.ejs` |
| `GET` | `/jobs/new` | Display job creation form | `views/jobs/new.ejs` |
| `POST` | `/jobs` | Publish job posting from form submission | Redirects to `/jobs` |
| `GET` | `/jobs/:id` | Display detailed job opportunity & poster profile | `views/jobs/show.ejs` |
| `GET` | `/jobs/:id/edit` | Display job edit form | `views/jobs/edit.ejs` |
| `PUT` / `POST` | `/jobs/:id` | Update job posting from form | Redirects to `/jobs/:id` |
| `DELETE` / `POST` | `/jobs/:id/delete` | Delete job posting | Redirects to `/jobs` |

### 6. Jobs RESTful JSON API Routes (`/api/jobs` - JSON)

Handled by `apiJobController.js`:

| Method | URL Route | Description | Payload Formats | Status Codes |
|---|---|---|---|---|
| `GET` | `/api/jobs` | Retrieve all job postings | Query params (`is_active`, `employment_type`, `company`, `search`) | `200 OK` |
| `POST` | `/api/jobs` | Create a new job posting | JSON / URL-Encoded / Form-Data | `201 Created` / `400 Bad Request` |
| `GET` | `/api/jobs/:id` | Get job posting by ID | Path parameter `:id` | `200 OK` / `404 Not Found` |
| `GET` | `/api/jobs/:id/poster` | **[Relational N:1]** Get user who posted this job | Path parameter `:id` | `200 OK` / `404 Not Found` |
| `GET` | `/api/jobs/:id/applications` | **[Relational 1:N]** Get all applications submitted for this job | Path parameter `:id` | `200 OK` |
| `GET` | `/api/jobs/:id/applicants` | **[Relational N:M]** Get applicants (users) who applied for this job | Path parameter `:id` | `200 OK` |
| `PUT` | `/api/jobs/:id` | Full update job posting | JSON / URL-Encoded / Form-Data | `200 OK` / `404 Not Found` |
| `PATCH` | `/api/jobs/:id` | Partial update job posting | JSON / URL-Encoded / Form-Data | `200 OK` / `404 Not Found` |
| `DELETE` | `/api/jobs/:id` | Delete job posting | Path parameter `:id` | `200 OK` / `404 Not Found` |

### 7. Applications MVC Web Routes (`/applications` - HTML Views)

Handled by `applicationController.js`:

| Method | URL Route | Description | View Rendered |
|---|---|---|---|
| `GET` | `/applications` | List all job applications (with status filter) | `views/applications/index.ejs` |
| `GET` | `/applications/new` | Display application form (links candidate with job) | `views/applications/new.ejs` |
| `POST` | `/applications` | Submit application from form | Redirects to `/applications` |
| `GET` | `/applications/:id` | Display detailed application with candidate & job cards | `views/applications/show.ejs` |
| `GET` | `/applications/:id/edit` | Display application status & materials edit form | `views/applications/edit.ejs` |
| `PUT` / `POST` | `/applications/:id` | Update application status & materials | Redirects to `/applications/:id` |
| `DELETE` / `POST` | `/applications/:id/delete` | Withdraw / delete application | Redirects to `/applications` |

### 8. Applications RESTful JSON API Routes (`/api/applications` - JSON)

Handled by `apiApplicationController.js`:

| Method | URL Route | Description | Payload Formats | Status Codes |
|---|---|---|---|---|
| `GET` | `/api/applications` | Retrieve all applications | Query params (`user_id`, `job_posting_id`, `status`, `with_relations`) | `200 OK` |
| `POST` | `/api/applications` | Submit job application (Action table resolving N:M) | JSON / URL-Encoded / Form-Data (`user_id`, `job_posting_id`, etc.) | `201 Created` / `400` / `409 Conflict` |
| `GET` | `/api/applications/:id` | Get application by ID | Path parameter `:id` (supports `?with_relations=true`) | `200 OK` / `404 Not Found` |
| `GET` | `/api/applications/:id/relations` | **[Eager Loading]** Get application populated with applicant & job | Path parameter `:id` | `200 OK` / `404 Not Found` |
| `PUT` | `/api/applications/:id` | Full update application | JSON / URL-Encoded / Form-Data | `200 OK` / `404 Not Found` |
| `PATCH` | `/api/applications/:id` | Partial update application | JSON / URL-Encoded / Form-Data | `200 OK` / `404 Not Found` |
| `PATCH` | `/api/applications/:id/status` | Update application review status only | JSON / URL-Encoded (`status`) | `200 OK` / `404 Not Found` |
| `DELETE` | `/api/applications/:id` | Withdraw / delete application | Path parameter `:id` | `200 OK` / `404 Not Found` |
| `GET` | `/api/applications/user/:userId` | **[Direct Query]** Applications submitted by user | Path parameter `:userId` | `200 OK` |
| `GET` | `/api/applications/job/:jobId` | **[Direct Query]** Applications received for job posting | Path parameter `:jobId` | `200 OK` |

### 9. Departments RESTful JSON API Routes (`/api/departments` - JSON)

Handled by `apiDepartmentController.js`:

| Method | URL Route | Description | Payload Formats | Status Codes |
|---|---|---|---|---|
| `GET` | `/api/departments` | Retrieve all academic departments | — | `200 OK` |
| `POST` | `/api/departments` | Create academic department | JSON / URL-Encoded (`name`, `faculty`) | `201 Created` / `400 Bad Request` |
| `GET` | `/api/departments/:id` | Get department by ID | Path parameter `:id` | `200 OK` / `404 Not Found` |
| `GET` | `/api/departments/:id/users`| **[1:N Relational]** List all users in this department | Path parameter `:id` | `200 OK` / `404 Not Found` |

### 10. System & Direct Introductory Routes

| Method | URL Route | Description | Response Type |
|---|---|---|---|
| `GET` | `/api/health` | System diagnostics & uptime metrics | `application/json` (`status: "UP"`) |
| `GET` | `/api/swagger` | Interactive Swagger UI documentation | `text/html` |
| `GET` | `/api/swagger.json` | OpenAPI 3.0.3 specification | `application/json` |
| `GET` | `/` | Root landing page / Welcome API | `text/html` or `application/json` |
| `GET` | `/about` | Project description and tech stack | `text/html` |
| `GET` | `/home` | Alternative main portal | `text/html` or `text/plain` |
| `GET` | `/hello` | Basic greeting | `text/plain` (`"Hello World"`) |
| `GET` | `/hello/:name` | Parameterized greeting | `text/plain` (`"Hello {Name}!"`) |
| `GET` | `/sum/:number1/:number2` | Arithmetic addition | `text/plain` (`"toplam= {sum}"`) |

### 11. Authentication & Onboarding Routes (`/register`, `/login`, `/logout`, `/api/auth/*`)

| Method | URL Route | Description | Clearance | Format |
|---|---|---|---|---|
| `GET` | `/register` | Render account self-registration form | Public | HTML |
| `POST` | `/register` | Process web self-registration (Student / Alumni) | Public | Form / Redirect |
| `GET` | `/login` | Render login form (supports `?redirect=` deep-linking) | Public | HTML |
| `POST` | `/login` | Authenticate web session (sets HTTP-only cookie) | Public | Form / Redirect |
| `GET` | `/logout` | Terminate session & clear authentication cookie | Authenticated | Redirect |
| `POST` | `/api/auth/register` | Register student / alumni account via REST API | Public | JSON |
| `POST` | `/api/auth/login` | Authenticate credentials and receive Bearer token | Public | JSON |
| `POST` | `/api/auth/logout` | Terminate API session | Authenticated | JSON |
| `GET` | `/api/auth/me` | Fetch active authenticated identity payload | Authenticated | JSON |
| `GET` | `/forgot-password` | Render password recovery form | Public | HTML |
| `POST` | `/forgot-password` | Generate single-use token & send reset link via Mailtrap | Public | Form / HTML |
| `GET` | `/reset-password/:token` | Render new password form for valid token | Public (Token) | HTML |
| `POST` | `/reset-password/:token` | Update password & send security confirmation email | Public (Token) | Form / Redirect |
| `POST` | `/api/auth/forgot-password` | Trigger password reset email via REST API | Public | JSON |
| `POST` | `/api/auth/reset-password` | Update password with token via REST API | Public (Token) | JSON |

### 12. User Workspaces & Personal Portals (`/dashboard`, `/student`, `/alumni`, `/my/*`, `/profile`, `/api/me/*`)

| Method | URL Route | Description | Clearance | Format |
|---|---|---|---|---|
| `GET` | `/dashboard` | Universal Smart Dispatcher (dispatches by role) | Authenticated | Redirect |
| `GET` | `/student` | Student Portal, active applications & tailored jobs | `STUDENT`, `ADMIN` | HTML |
| `GET` | `/alumni` | Alumni Talent Workspace, posted jobs & candidate pipeline | `ALUMNI`, `ADMIN` | HTML |
| `GET` | `/my/applications` | Candidate submitted applications tracker | Authenticated | HTML |
| `GET` | `/my/jobs` | Alumnus posted job vacancies manager | `ALUMNI`, `ADMIN` | HTML |
| `POST` | `/portal/applications/:id/withdraw` | Withdraw candidate application submission | Candidate / Admin | Form / Redirect |
| `POST` | `/alumni/applications/:id/status` | Update candidate recruitment status in talent pipeline | Job Poster / Admin | Form / Redirect |
| `GET` | `/profile` or `/me` | Unified account credentials and profile editor | Authenticated | HTML |
| `POST` | `/profile` | Update account identity and alumni profile metadata | Authenticated | Form / Redirect |
| `GET` | `/api/me` | Complete user telemetry (identity, profile, apps, jobs) | Authenticated | JSON |
| `GET` | `/api/me/applications` | Candidate application history list | Authenticated | JSON |
| `GET` | `/api/me/jobs` | Alumnus published job opportunities list | Authenticated | JSON |
| `PUT` | `/api/me/profile` | Update user credentials and alumni profile | Authenticated | JSON |

### 13. Executive Admin Panel Routes (`/admin/*`, `/api/admin/*`)

| Method | URL Route | Description | Clearance | Format |
|---|---|---|---|---|
| `GET` | `/admin` | Executive Dashboard with domain KPIs & telemetry | `ADMIN` | HTML |
| `GET` | `/admin/claim` | One-click Administrator role elevation portal | Public / Dev | HTML |
| `POST` | `/api/admin/claim` | Establish Antigravity superuser / elevate role | Public / Dev | JSON |
| `GET` | `/api/admin/stats` | Domain-wide cross-entity telemetry metrics | `ADMIN` | JSON |
| `GET` | `/admin/users` | User management & governance table | `ADMIN` | HTML |
| `PATCH` | `/api/admin/users/:id/role` | Elevate / modify user role (`STUDENT`, `ALUMNI`, `ADMIN`) | `ADMIN` | JSON |
| `PATCH` | `/api/admin/users/:id/verify` | Toggle user verification flag | `ADMIN` | JSON |
| `DELETE` | `/api/admin/users/:id` | Remove user record | `ADMIN` | JSON |
| `GET` | `/admin/jobs` | Job moderation and visibility management | `ADMIN` | HTML |
| `PATCH` | `/api/admin/jobs/:id/status` | Toggle job listing active visibility status | `ADMIN` | JSON |
| `DELETE` | `/api/admin/jobs/:id` | Remove job vacancy | `ADMIN` | JSON |
| `GET` | `/admin/applications` | Global candidate recruitment pipeline board | `ADMIN` | HTML |
| `PATCH` | `/api/admin/applications/:id/status` | Transition application pipeline stage | `ADMIN` | JSON |
| `DELETE` | `/api/admin/applications/:id` | Remove application record | `ADMIN` | JSON |
| `GET` | `/admin/announcements` | Campus announcements publisher and manager | `ADMIN` | HTML |
| `GET` | `/admin/mail` | Mailtrap test email console, SMTP verifier & outbox log | `ADMIN` | HTML |
| `POST` | `/admin/mail/test` | Dispatch custom or welcome test email from Admin Panel | `ADMIN` | Form / HTML |
| `POST` | `/admin/mail/verify` | Verify live SMTP handshake with Mailtrap | `ADMIN` | Form / HTML |

---

## 🔐 Authentication, Authorization & User Workspaces (Auth Subsystem)

The Alumni Tracking System incorporates an enterprise-grade, zero-external-dependency authentication, authorization, and personal workspace subsystem developed following Domain-Driven Design (DDD) principles:

```mermaid
flowchart TD
    Client([Web Browser / REST Client]) --> Session[sessionMiddleware & Token Hydration]
    Session --> AuthMW[authMiddleware: Dual-Channel Verification]
    
    AuthMW -->|Missing / Invalid Token| UnauthDecision{Client Type?}
    UnauthDecision -->|Web Browser| LoginRedirect["Redirect to /login?redirect=path"]
    UnauthDecision -->|REST API| Json401["401 Unauthorized with Explicit Reason"]
    
    AuthMW -->|Valid Token| RoleGuard{requireRole Clearance}
    RoleGuard -->|Insufficient Clearance| Json403["403 Forbidden with Allowed Roles"]
    RoleGuard -->|Authorized Clearance| TargetHandler[Target Controller Action]
    
    TargetHandler --> Workspaces{Target Workspace}
    Workspaces -->|/dashboard| Dispatcher[Universal Dashboard Dispatcher]
    Dispatcher -->|STUDENT| StudentPortal[Student Portal: /student]
    Dispatcher -->|ALUMNI| AlumniWorkspace[Alumni Workspace: /alumni]
    Dispatcher -->|ADMIN| AdminPanel[Admin Executive Panel: /admin]
```

### 1. Dual-Channel Tokenization & Security Architecture
- **Zero-Dependency HMAC-SHA256 Tokenization**: Cryptographically signs user identity (`id`, `email`, `role`, `first_name`) with a secret key (`JWT_SECRET` / secure fallback) without external library bloat or third-party JWT vulnerabilities.
- **Dual-Channel Ingestion**:
  1. `Authorization: Bearer <token>` header for REST API clients, Swagger, mobile apps, and Postman.
  2. `Cookie: auth_token=<token>` (HTTP-only, `SameSite=Lax`, 7-day expiration) for browser navigation and Server-Side Rendered (SSR) views.
- **Unified Diagnostic Reason Handling**:
  - Missing/forged token: returns structured `401 Unauthorized` detailing exact failure cause.
  - Browser requests are seamlessly redirected to `/login?redirect={targetUrl}`.

### 2. User Registration & Onboarding (`/register` & `/api/auth/register`)
- **Self-Registration Workflow**:
  - Allows new users to register as either **`STUDENT`** (current student) or **`ALUMNI`** (university graduate).
  - Collects first name, last name, email, password, password confirmation, academic department, and graduation year.
  - Enforces mandatory acceptance of the Academic Honor Code and Terms of Service (`terms_accepted`).
  - Automatic graduate profile creation: when role is `ALUMNI`, an associated record is automatically created in `alumni_profiles`.
  - Automatic session provisioning: users receive an authenticated session immediately upon registration.

### 3. Authentication Lifecycle: Log In & Log Out
- **Log In (`/login` & `/api/auth/login`)**:
  - Validates credentials against stored database records.
  - Supports deep linking through the `redirect` query parameter (e.g. attempting to access `/dashboard` or `/student` while unauthenticated redirects back after successful login).
  - Sets HTTP-only authentication cookie and returns JSON payload with user identity and token.
- **Log Out (`/logout` & `/api/auth/logout`)**:
  - Clears `auth_token` cookie and invalidates client session state.
- **Session Telemetry (`GET /api/auth/me`)**:
  - Verifies the authenticated caller and returns decoded user profile.

### 4. Role-Based Access Control (RBAC with `requireRole`)
- Protects administrative and persona-specific endpoints using the `requireRole(...allowedRoles)` middleware.
- **Defined Role Hierarchy**:
  - `GUEST`: Public access to Directory, Job Board, Announcements, Brand, and About pages.
  - `STUDENT`: Access to `/student`, `/my/applications`, job application submission, withdrawal, and profile settings.
  - `ALUMNI`: Access to `/alumni`, `/my/jobs`, job posting creation, candidate pipeline review, and profile settings.
  - `ADMIN`: Unrestricted executive governance across all modules, moderation, role elevation, and cross-domain data manipulation.
- **Structured 403 Forbidden Response**:
  ```json
  {
    "success": false,
    "status": 403,
    "error": "Forbidden",
    "reason": "Access denied. Your role 'STUDENT' does not possess required clearance. Allowed role(s): ALUMNI, ADMIN.",
    "path": "/alumni",
    "method": "GET",
    "timestamp": "2026-11-25T23:50:00.000Z"
  }
  ```

### 5. Executive Admin Subsystem & Role Elevation
- **Dedicated Admin Control Panel (`/admin`)**:
  - Aggregated KPI cards: Total registered users, active job vacancies, candidate applications, and campus announcements.
  - Comprehensive management interfaces:
    - **Users Governance (`/admin/users`)**: Elevate roles (`STUDENT` &rarr; `ALUMNI` &rarr; `ADMIN`), toggle student/alumnus verification status, and delete accounts.
    - **Job Moderation (`/admin/jobs`)**: Moderate job vacancies and toggle active recruitment status.
    - **Candidate Pipeline (`/admin/applications`)**: Review and transition candidate applications (`PENDING`, `REVIEWING`, `ACCEPTED`, `REJECTED`, `WITHDRAWN`).
    - **Campus Broadcasts (`/admin/announcements`)**: Publish university announcements and delete obsolete notices.
- **One-Click Role Elevation & Antigravity Superuser**:
  - Web: [`/admin/claim`](views/admin/claim.ejs) enables immediate developer elevation to `ADMIN` or login as the pre-configured Antigravity Superuser (`admin@alumni.istanbul.edu.tr` / `adminpassword`).
  - API: `POST /api/admin/claim` provisions instant superuser JWT tokens for CLI and automated testing.

### 6. Dynamic Role-Based Navigation System
- Centralized navigation resolver ([`src/utils/navigation.js`](src/utils/navigation.js)) dynamically constructs menu links and action buttons based on `req.user.role`:
  - **`GUEST`**: Links to Sign In, Register, Directory, Job Board, Announcements, Brand, and Swagger.
  - **`STUDENT`**: Highlights `🎓 Student Portal`, `My Applications`, `+ Apply to Job`, and displays `🎓 STUDENT` badge.
  - **`ALUMNI`**: Highlights `💼 Alumni Workspace`, `My Posted Vacancies`, `+ Post Job`, and displays `💼 ALUMNI` badge.
  - **`ADMIN`**: Highlights `🛡️ Dashboard`, `Student Portal`, `Alumni Workspace`, `Users Governance`, `Job Moderation`, and glowing `🛡️ ADMIN` badge.

### 7. User-Specific Workspaces & Telemetry
- **Universal Dashboard Dispatcher (`GET /dashboard`)**: Smart redirector routing users directly to their tailored persona workspace.
- **Student Portal (`GET /student`)**:
  - Live candidate application tracking table with recruitment status badges.
  - Academic profile overview with department and graduation year.
  - One-click application withdrawal (`POST /portal/applications/:id/withdraw`).
  - Recommended career opportunities matching the student's department.
- **Alumni Workspace (`GET /alumni`)**:
  - Professional summary card (Current company, title, industry, LinkedIn, GitHub).
  - Posted vacancies manager with applicant counts.
  - Candidate talent pipeline review board to advance applicants through recruitment stages (`POST /alumni/applications/:id/status`).
- **Account & Profile Editor (`GET /profile`, `POST /profile`, `GET /me`)**:
  - Unified configuration surface updating core user credentials and upserting alumni profile metadata into database.
- **Programmatic Telemetry API (`/api/me`)**:
  - `GET /api/me`: Returns complete user identity, profile, submitted applications, and posted jobs.
  - `GET /api/me/applications`: Candidate application history list.
  - `GET /api/me/jobs`: Alumnus posted job vacancies list.
  - `PUT /api/me/profile`: Update user credentials and alumni profile.

---

## 🛠️ Getting Started & Installation

### Option A: Running with Docker (Recommended)

1. **Clone the repository:**
   ```bash
   git clone https://github.com/ceydasenemyigit/alumni.git
   cd alumni
   ```

2. **Configure environment:**
   ```bash
   cp .env.example .env
   ```

3. **Start services with Docker Compose:**
   ```bash
   docker compose up --build -d
   ```

4. **Verify container status:**
   ```bash
   docker compose ps
   ```

5. **Stop services:**
   ```bash
   docker compose down
   ```

---

### Option B: Running Locally with Node.js

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Run server:**
   ```bash
   # Production / Standard run
   node index.js

   # Development mode (with live reload)
   npm run dev
   ```
   The server will start on `http://localhost:3000`.

3. **Run Automated Test Suite:**
   ```bash
   npm test
   ```
   Executes 125+ automated integration tests verifying all introductory routes, Swagger, Users, Announcements, Job Postings, Applications (N:M), Database Migrations, Seeders, Logger Middleware, 404 Guardian, 5xx Guardian, Registration, Log In & Log Out, Auth Middleware (RBAC), Admin Panel, Dynamic Role Navigation, and User-Specific Workspaces.

---

## 🛡️ Middlewares, Guardians & Observability

The application implements a robust middleware pipeline to protect endpoints, maintain clear error contracts with clients, and provide runtime observability:

### 1. Terminal Logger Middleware (`src/middlewares/loggerMiddleware.js`)
Captures all HTTP incoming requests and logs structured access rows directly to the console upon response completion:
* **Log Format**: `time method route res. type duration`
* **Example Output**:
  ```text
  10:20:30 post /api/jobs 201 json 18ms
  10:20:31 get /jobs 200 html 24ms
  10:20:32 get /api/nonexistent 404 json 2ms
  10:20:35 get /api/test/error-500 500 json 6ms
  ```
* **Columns**:
  1. `time`: Local timestamp (`HH:mm:ss`)
  2. `method`: HTTP verb (`get`, `post`, `put`, `patch`, `delete`)
  3. `route`: Full target URL path (`req.originalUrl`)
  4. `res.` / status: HTTP status code (`200`, `201`, `400`, `404`, `500`)
  5. `type`: Response format (`json`, `html`, `text`, `css`, `js`)
  6. `duration`: Wall-clock execution time in milliseconds (`18ms`)

### 2. 404 Guardian Middleware (`src/middlewares/notFoundGuardian.js`)
Intercepts all unmatched routes and returns a descriptive `404 Not Found` response with an **explicit reason**:
* **API / JSON Client**:
  ```json
  {
    "success": false,
    "status": 404,
    "error": "Not Found",
    "reason": "The requested route 'GET /api/nonexistent' does not exist on this server. Check /api/swagger for available endpoints.",
    "path": "/api/nonexistent",
    "method": "GET",
    "timestamp": "2026-11-18T10:20:32.000Z"
  }
  ```
* **Web Browser / HTML**:
  Renders the **Generic 404 Page** (`views/404.ejs`) with a friendly card layout, detailed reason banner, the requested path, and navigation shortcuts back to `/`, `/users`, `/jobs`, `/announcements`, and `/api/swagger`.

### 3. 5xx Guardian & Error Logging (`src/middlewares/errorGuardian.js`)
Catches uncaught exceptions or server errors (status $\ge$ 500):
* Intercepts 5xx exceptions and returns structured JSON/HTML with status and failure reason.
* Automatically persists error details to disk in **`logs/error.logs`**:
  ```text
  [2026-11-18T10:20:35.000Z] [500] GET /api/test/error-500
  Error: Simulated 500 server exception for 5xx Guardian verification
  Reason: Database transaction deadlock simulated for 5xx Guardian
  Stack: Error: Simulated 500 server exception ...
  Body: {}
  Query: {}
  IP: ::1
  --------------------------------------------------------------------------------
  ```

### 4. Auth Middleware & Role-Based Access Control (`src/middlewares/authMiddleware.js`)
Protects sensitive routes, manages dual-channel session state (Bearer token & HTTP-only cookies), and validates user role clearance:
* **Zero-Dependency HMAC-SHA256 Tokenization**: Signs payload with a secure secret key, eliminating third-party JWT vulnerabilities while remaining completely tamper-proof.
* **Dual-Channel Authentication**:
  - `Authorization: Bearer <token>` header (REST API clients, Postman, mobile apps)
  - `Cookie: auth_token=<token>` (Web browsers and session management)
* **Explicit 401 Unauthorized Response (API)**:
  ```json
  {
    "success": false,
    "status": 401,
    "error": "Unauthorized",
    "reason": "Missing, expired, or invalid authentication token. Please authenticate via /api/auth/login or supply a valid Authorization: Bearer <token> header.",
    "path": "/api/protected",
    "method": "GET",
    "timestamp": "2026-11-25T23:12:38.000Z"
  }
  ```
* **Web Redirection**: Unauthenticated browser requests are gracefully redirected to `/login?redirect={path}`.
* **Role-Based Access Control (`requireRole(...allowedRoles)`)**:
  Restricts endpoint execution to specific roles (`STUDENT`, `ALUMNI`, `ADMIN`). If clearance is insufficient, returns a structured `403 Forbidden` response with an explicit reason:
  ```json
  {
    "success": false,
    "status": 403,
    "error": "Forbidden",
    "reason": "Access denied. Your role 'ALUMNI' does not possess required clearance. Allowed role(s): ADMIN.",
    "path": "/api/admin-only",
    "method": "GET",
    "timestamp": "2026-11-25T23:12:38.000Z"
  }
  ```
* **Demonstration Endpoints**:
  - `GET /api/protected` &mdash; Requires any valid authenticated session (`200 OK` or `401 Unauthorized`).
  - `GET /api/admin-only` &mdash; Protected by `requireRole('ADMIN')` (`200 OK`, `401 Unauthorized`, or `403 Forbidden`).
  - `GET /api/alumni-only` &mdash; Protected by `requireRole('ALUMNI', 'ADMIN')`.

---

## 📋 Job Posting Business & Validation Rules

The `job_postings` table and models enforce explicit domain validation rules:
* **Title (`title`)**: **Required**. String value. Strictly capped at **maximum 120 characters**. Submissions exceeding 120 characters or with empty values trigger `400 Bad Request`.
* **Company (`company`)**: **Required**. Name of hiring organization or company. Cannot be empty or whitespace (`400 Bad Request` if omitted).
* **City / Location (`city` / `location`)**: **Optional**. Can be omitted, specified as a city name (e.g. `Istanbul`, `Izmir`), or marked as `Remote`.
* **Description (`description`)**: **Optional**. Detailed overview of the role can be omitted upon posting creation and added/updated later.

---

## 📬 Postman Testing & Invalid Request Scenarios

A ready-to-import Postman collection is included in the root directory: **[`alumni_postman_collection.json`](alumni_postman_collection.json)**.

### Testing Invalid Requests in Postman:
Import `alumni_postman_collection.json` into Postman to test:
1. **400 Bad Request - Missing Job Title**:
   - `POST /api/jobs` with `{ "company": "Tech Corp" }` $\rightarrow$ Rejects with `"Job title is required."`
2. **400 Bad Request - Job Title Exceeds 120 Chars**:
   - `POST /api/jobs` with 121-character title $\rightarrow$ Rejects with `"Job title cannot exceed 120 characters."`
3. **400 Bad Request - Missing Company**:
   - `POST /api/jobs` with `{ "title": "Developer" }` $\rightarrow$ Rejects with `"Company name is required."`
4. **400 Bad Request - Invalid Resource ID Format**:
   - `GET /api/jobs/abc` $\rightarrow$ Returns 400 with invalid ID message.
5. **400 Bad Request - Invalid Arithmetic Sum**:
   - `GET /sum/invalid/10` $\rightarrow$ Returns 400 Bad Request.
6. **404 Guardian - Undefined API Route**:
   - `GET /api/does-not-exist` $\rightarrow$ 404 Guardian returns structured JSON with reason and swagger docs link.
7. **404 Guardian - Undefined Web Route**:
   - `GET /missing-page` (Accept: text/html) $\rightarrow$ Serves generic 404 page (`views/404.ejs`).
8. **409 Conflict - Duplicate Job Application**:
   - `POST /api/applications` with already applied user and job $\rightarrow$ Returns 409 Conflict.
9. **500 Server Error - 5xx Guardian & logs/error.logs**:
   - `GET /api/test/error-500` $\rightarrow$ Returns 500 JSON with reason and appends stack trace to `logs/error.logs`.

---

### 🗄️ Database Migrations, Factories & Seeding CLI

Manage the PostgreSQL database schema and test data using npm scripts:

```bash
# 1. Create database if it does not exist
npm run db:create

# 2. Run all pending migrations
npm run db:migrate

# 3. Rollback the last migration batch
npm run db:rollback

# 4. Inspect current migration status
npm run db:status

# 5. Populate database using Factories & Seeders
npm run db:seed

# 6. One-step full setup (create db + migrate + seed)
npm run db:setup
```

---

## 📖 Interactive API Documentation & Resources

Once the server is running, navigate to:
- **Swagger UI**: [http://localhost:3000/api/swagger](http://localhost:3000/api/swagger)
- **OpenAPI JSON**: [http://localhost:3000/api/swagger.json](http://localhost:3000/api/swagger.json)
- **Universal Dashboard**: [http://localhost:3000/dashboard](http://localhost:3000/dashboard)
- **Student Career Portal**: [http://localhost:3000/student](http://localhost:3000/student)
- **Alumni Talent Workspace**: [http://localhost:3000/alumni](http://localhost:3000/alumni)
- **Executive Admin Panel**: [http://localhost:3000/admin](http://localhost:3000/admin)
- **Account & Profile Settings**: [http://localhost:3000/profile](http://localhost:3000/profile)
- **Account Registration**: [http://localhost:3000/register](http://localhost:3000/register)
- **Sign In Portal**: [http://localhost:3000/login](http://localhost:3000/login)
- **Web UI Directory**: [http://localhost:3000/users](http://localhost:3000/users)
- **Announcements Board**: [http://localhost:3000/announcements](http://localhost:3000/announcements)
- **Job Board**: [http://localhost:3000/jobs](http://localhost:3000/jobs)
- **Applications Board**: [http://localhost:3000/applications](http://localhost:3000/applications)
- **Postman Collection**: [`alumni_postman_collection.json`](alumni_postman_collection.json)
- **Data Design Documentation**: [ddd.md](ddd.md) — Relational schema, normalization proofs, constraints, and SQL DDL
- **Brand Guidelines & Core Identity**: [brand.md](brand.md) — Logo architecture (`🎓`), brand values, dark theme color system, and typography
- **Visual Design System (Pinky Rose Edition)**: [design.md](design.md) — Apple-grade tile architecture, Pinky Rose palette (`#f43f5e`), pill CTAs, and component specs