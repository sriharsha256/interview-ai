# Interview AI

**Paste a job description and your resume — get a match score, your skill gaps, likely interview questions, and a personalised preparation plan.**

Interview AI is a full-stack MERN application that helps students and job seekers prepare for a specific role instead of preparing blindly. It uses the Google Gemini API to analyse a resume against a job description, and includes a built-in local analyzer so the app still works end-to-end when no API key is configured.

## Features

- **Authentication** — register, login and logout with JWT; passwords hashed with bcrypt; logged-out tokens are blacklisted in MongoDB so they cannot be reused.
- **Resume input, two ways** — paste resume text, or upload a PDF (max 3 MB) that is parsed on the server.
- **AI analysis with Google Gemini** — strict-JSON prompting returns a structured report (score, skills, questions, plan).
- **Local fallback analyzer** — if no Gemini key is set (or the API call fails), a keyword-matching engine produces the same report shape, so demos never break. Every report records which engine produced it (`gemini` or `local`) and the UI labels it honestly.
- **Match score (0–100)** with matched skills and missing skills / skill gaps shown as chips.
- **Technical and behavioral questions**, each with "why they ask" and a hint, in an accordion UI.
- **Personalised preparation plan** — ordered steps with suggested durations.
- **Saved reports** — list, view and delete your reports; reports are private to your account.
- **Export** — download any report as a printable HTML file (open it in a browser and print/save as PDF).
- **Responsive UI** — plain CSS, no framework; works on mobile and desktop.

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 18 (Vite), React Router, plain CSS |
| Backend | Node.js, Express 4 |
| Database | MongoDB with Mongoose (3 models: `User`, `InterviewReport`, `BlacklistedToken`) |
| Auth | JWT (`jsonwebtoken`) + `bcryptjs` password hashing + token blacklist on logout |
| AI | Google Gemini API (`gemini-2.0-flash` by default, configurable) via `fetch` |
| File upload | Multer (in-memory, PDF only, 3 MB limit) + `unpdf` for PDF text extraction |
| Config | `dotenv`, CORS |

## Architecture

```mermaid
flowchart LR
    subgraph Client["React client (Vite)"]
        UI["Pages: Home, Login, Register,<br/>Dashboard, New Analysis, Report"]
    end
    subgraph Server["Express server"]
        AUTH["Auth routes +<br/>JWT/blacklist middleware"]
        REPORTS["Report routes"]
        ANALYZER{"Analyzer"}
        GEMINI["Gemini service"]
        LOCAL["Local fallback analyzer<br/>(skill keyword matching)"]
        PDF["PDF parser (unpdf)"]
    end
    DB[("MongoDB<br/>User · InterviewReport · BlacklistedToken")]
    API["Google Gemini API"]

    UI -->|"REST + JWT"| AUTH
    UI -->|"REST + JWT + resume PDF/text"| REPORTS
    REPORTS --> PDF
    REPORTS --> ANALYZER
    ANALYZER -->|"key set"| GEMINI
    GEMINI --> API
    ANALYZER -->|"no key / API error"| LOCAL
    AUTH --> DB
    REPORTS --> DB
```

## Folder structure

```
interview-ai/
├── client/                  # React (Vite) frontend
│   └── src/
│       ├── components/      # Navbar, ProtectedRoute, ScoreRing, SkillChips, QuestionAccordion
│       ├── context/         # AuthContext (session state)
│       ├── pages/           # Home, Login, Register, Dashboard, NewAnalysis, ReportDetail
│       └── services/        # api.js — fetch wrapper with JWT handling
├── server/                  # Express backend
│   ├── config/              # MongoDB connection
│   ├── middleware/          # auth (JWT + blacklist), upload (multer), error handler
│   ├── models/              # User, InterviewReport, BlacklistedToken
│   ├── routes/              # auth.js, reports.js
│   ├── services/            # analyzer, geminiService, fallbackAnalyzer, pdfParser, reportExporter
│   └── utils/               # JWT signing helper
├── docs/
│   └── INTERVIEW_GUIDE.md   # plain-English project explanation + likely interview Q&A
├── .env.example
└── package.json             # root scripts to run client + server together
```

## Getting started

### Prerequisites

- Node.js 18 or newer
- MongoDB — either [local MongoDB](https://www.mongodb.com/try/download/community) or a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster
- (Optional) A free Gemini API key from [Google AI Studio](https://aistudio.google.com/apikey). Without it, the local fallback analyzer is used automatically.

### 1. Install dependencies

```bash
git clone https://github.com/sriharsha256/interview-ai.git
cd interview-ai
npm run install:all
```

### 2. Configure environment variables

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

`server/.env`:

| Variable | Description | Example |
|---|---|---|
| `PORT` | Server port | `5000` |
| `MONGO_URI` | MongoDB connection string | `mongodb://127.0.0.1:27017/interview-ai` |
| `JWT_SECRET` | Secret used to sign JWTs (use a long random string) | `change-this-to-a-long-random-secret` |
| `JWT_EXPIRES_IN` | Token lifetime | `7d` |
| `GEMINI_API_KEY` | Google Gemini API key (optional; empty = local fallback) | `AIza...` |
| `GEMINI_MODEL` | Gemini model name | `gemini-2.0-flash` |
| `CLIENT_URL` | Allowed CORS origin | `http://localhost:5173` |

`client/.env`:

| Variable | Description | Example |
|---|---|---|
| `VITE_API_URL` | API base URL (Vite proxies `/api` to the server in development) | `/api` |

### 3. Run the app

```bash
npm run dev
```

This starts the Express server on `http://localhost:5000` and the React client on `http://localhost:5173`. Open the client URL, create an account, and run your first analysis.

Other scripts: `npm run server`, `npm run client`, `npm run build` (production client build), `npm start` (server only).

## API endpoints

All report endpoints and `logout`/`me` require an `Authorization: Bearer <token>` header.

| Method | Endpoint | Description | Auth |
|---|---|---|---|
| POST | `/api/auth/register` | Create an account, returns user + JWT | No |
| POST | `/api/auth/login` | Log in, returns user + JWT | No |
| POST | `/api/auth/logout` | Blacklist the current token | Yes |
| GET | `/api/auth/me` | Get the current user | Yes |
| POST | `/api/reports` | Create a report (`targetRole`, `jobDescription`, `resumeText` and/or `resumeFile` PDF) | Yes |
| GET | `/api/reports` | List my reports (summary, newest first) | Yes |
| GET | `/api/reports/:id` | Get one full report | Yes |
| DELETE | `/api/reports/:id` | Delete one of my reports | Yes |
| GET | `/api/reports/:id/export` | Download the report as printable HTML | Yes |

## How the analysis works

1. The user submits a target role, a job description, and a resume (pasted text or an uploaded PDF, parsed server-side with `unpdf`).
2. If `GEMINI_API_KEY` is set, the server sends the resume + job description to Gemini with a prompt that demands strict JSON in the exact report shape. The response is validated and normalised before saving.
3. If there is no key, or the Gemini call fails for any reason, the **local fallback analyzer** runs instead:
   - It has a dictionary of ~70 skills with aliases (e.g. `Node.js` also matches `nodejs`).
   - It finds which skills the job description requires and which the resume mentions.
   - `matchScore = matched skills ÷ required skills × 100`.
   - Questions and the prep plan are generated from templates personalised with the matched/missing skills and target role.
4. The report is saved in MongoDB with an `engine` field (`"gemini"` or `"local"`) so the UI can show which path produced it.

## Screenshots

> _Screenshots coming soon — landing page, dashboard, and report detail._

<!-- Add screenshots here, e.g. ![Dashboard](docs/screenshots/dashboard.png) -->

## What I learned

- Building a complete MERN app end-to-end: REST API design, Mongoose models, and a React SPA with protected routes.
- How JWT authentication really works — and why logout needs a server-side token blacklist, since JWTs are stateless.
- Integrating an LLM API responsibly: strict-JSON prompting, validating/normalising model output before trusting it, and designing a graceful fallback so the product still works when the API is unavailable.
- Handling file uploads safely with Multer (type/size validation, in-memory processing) and extracting text from PDFs.
- Writing code I can explain: small single-purpose modules (routes, middleware, services) instead of one big file.

## Author

Built by [Harsha](https://github.com/sriharsha256).
