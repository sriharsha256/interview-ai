# Interview AI — Interview Guide

A plain-English explanation of this project, so you can explain every part of it confidently in an interview.

## 1-minute project introduction (say this)

> "Interview AI is a full-stack MERN application I built to solve a problem I faced myself: students prepare for interviews without knowing what a specific job actually needs. In my app, the user enters a target role, pastes a job description, and adds their resume — either as text or as a PDF upload. The backend parses the PDF, then sends the resume and job description to the Google Gemini API, which returns a structured report: a match score out of 100, matched skills, skill gaps, likely technical and behavioral questions with hints, and a personalised preparation plan. Reports are saved per user in MongoDB, so users can track their score over time. I also built a local fallback analyzer using skill-keyword matching, so the app still works if the API key is missing or the API fails. Authentication uses JWT with bcrypt password hashing, and on logout the token is blacklisted in the database so it can't be reused."

## The flow, step by step

1. **Register / login** — the server hashes the password with bcrypt, saves the user in MongoDB, and returns a JWT (a signed token). The React app stores the token and sends it with every request as `Authorization: Bearer <token>`.
2. **New analysis form** — the user enters the target role, pastes the job description, and either pastes resume text or uploads a resume PDF (max 3 MB).
3. **Upload handling** — Multer receives the file in memory (not saved to disk), checks it is a PDF and under 3 MB, and `unpdf` extracts the plain text from it.
4. **Analysis** — the server tries Gemini first (if an API key is configured). The prompt asks for **strict JSON** in an exact shape. If there is no key or the API fails, the **local fallback analyzer** runs: it matches skill keywords between the job description and resume and builds questions/plan from templates. The report stores `engine: "gemini"` or `"local"` so we always know which path ran.
5. **Save** — the report is saved in MongoDB linked to the user.
6. **Display** — the React report page shows the score as a ring, skills as chips, questions in an accordion, and the prep plan as steps. The user can export the report as a printable HTML file or delete it.

## Auth + token blacklist flow

- **Why JWT?** After login, the server gives the client a signed token. The client sends it with each request, so the server does not need to store sessions. The auth middleware verifies the signature and expiry, then loads the user.
- **Passwords** are never stored in plain text — only a bcrypt hash (with a random salt). Login compares the entered password against the hash.
- **The logout problem:** a JWT is stateless — once issued, it stays valid until it expires, even after "logout". So on logout we save the token in a `BlacklistedToken` collection, and the auth middleware checks that collection on every request and rejects blacklisted tokens.
- **Cleanup:** each blacklisted token has an expiry date with a MongoDB TTL index, so MongoDB automatically deletes it once the token would have expired anyway. The collection never grows forever.

## The 3 MongoDB models

| Model | What it stores | Key fields |
|---|---|---|
| `User` | Accounts | `name`, unique `email`, bcrypt-hashed `password` (excluded from queries by default) |
| `InterviewReport` | One analysis per document, linked to a user | `user` (ref), `targetRole`, `jobDescription`, `resumeText`, `matchScore`, `matchedSkills[]`, `missingSkills[]`, `technicalQuestions[]`, `behavioralQuestions[]`, `preparationPlan[]`, `engine` |
| `BlacklistedToken` | Logged-out JWTs | `token` (unique), `expiresAt` (TTL index for auto-deletion) |

Questions and plan steps are sub-documents (small objects inside the report) because they are always read together with the report — no need for separate collections or joins.

## API endpoints (9)

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/auth/register` | Create account, return JWT |
| POST | `/api/auth/login` | Verify credentials, return JWT |
| POST | `/api/auth/logout` | Blacklist current token |
| GET | `/api/auth/me` | Current user |
| POST | `/api/reports` | Create report (text and/or PDF upload) |
| GET | `/api/reports` | List my reports |
| GET | `/api/reports/:id` | One full report |
| DELETE | `/api/reports/:id` | Delete a report |
| GET | `/api/reports/:id/export` | Download printable HTML |

Every report query filters by the logged-in user's ID, so one user can never see or delete another user's report (ownership check).

## Likely interview questions — with short answers

**Q: Why did you choose the MERN stack?**
A: One language (JavaScript) across frontend and backend, a huge ecosystem, and MongoDB's document model fits reports naturally since a report is one nested JSON-like document.

**Q: How does your app work without a Gemini API key?**
A: I wrote a local fallback analyzer. It has a dictionary of about 70 skills with aliases, finds which skills the job description requires and which the resume mentions, computes the score as matched ÷ required × 100, and generates questions and a prep plan from templates using those skills. The report records which engine ran, so the UI labels it honestly.

**Q: How do you make sure Gemini returns usable data?**
A: The prompt demands strict JSON in an exact schema, and I also set the API's JSON response mode. On the server I parse, validate and normalise everything (clamp the score to 0–100, filter invalid items) before saving. If anything is wrong, I fall back to the local analyzer instead of crashing.

**Q: How is authentication implemented?**
A: bcrypt hashes passwords with a salt. On login the server signs a JWT containing the user ID. Protected routes use middleware that verifies the token and loads the user. On logout the token goes into a blacklist collection that the middleware checks, with a TTL index so old entries delete themselves.

**Q: Why not just delete the token on logout?**
A: The token lives on the client; deleting it there doesn't stop someone who copied it from reusing it. The server-side blacklist is what actually revokes it.

**Q: How do you handle PDF uploads?**
A: Multer with in-memory storage, a 3 MB size limit, and a file-type filter that only accepts PDFs. `unpdf` extracts the text; if extraction fails or the PDF has no readable text (e.g. a scanned image), the user gets a clear error asking them to paste the text instead.

**Q: How do you stop users accessing each other's reports?**
A: Every report query includes the authenticated user's ID (`findOne({ _id, user })`). If the report belongs to someone else, it looks identical to "not found" — 404.

**Q: What is CORS and why did you need it?**
A: Browsers block a page on one origin (localhost:5173) from calling an API on another (localhost:5000) unless the API allows it. The `cors` middleware allows only my client's origin. In development, Vite also proxies `/api` to the server.

**Q: How does the React app manage login state?**
A: An `AuthContext` holds the current user. On page load it checks for a saved token and calls `/api/auth/me` to restore the session. A `ProtectedRoute` component redirects logged-out users to the login page.

**Q: What would you improve next?**
A: Add tests (Jest/Supertest), deploy it (client on Vercel, server on Render, MongoDB Atlas), add rate limiting on the analysis endpoint, support DOCX resumes, and show score history as a chart so users can see improvement over time.

**Q: What was the hardest part?**
A: Making the AI output reliable. LLMs can return almost-JSON or missing fields, so I had to design the prompt, validation, and fallback together — the app must never break just because an external API misbehaves.

## Quick facts to remember

- 3 MongoDB models, 9 API endpoints, 6 frontend pages (Home, Login, Register, Dashboard, New Analysis, Report detail).
- PDF limit: 3 MB, PDF only, parsed in memory — files are never stored on disk.
- Score formula (local engine): matched skills ÷ required skills × 100.
- Export is a printable HTML download (print to PDF from the browser) — no Puppeteer.
- Plain CSS, no Tailwind — I wanted to understand layout fundamentals first.
