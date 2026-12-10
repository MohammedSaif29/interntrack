# InternTrack

A small web app for students to track internship applications, from "want to apply" to an offer or a rejection. You log each application once, move it through the stages as things happen, and the dashboard shows what is due in the next two weeks.

Built with MongoDB, Express, React and Node (MERN).

![Dashboard](docs/screenshots/dashboard.png)

I built InternTrack because applying for internships means keeping track of many companies at once, each with its own rounds, online assessments and deadlines. A spreadsheet works at first, but it quickly gets hard to see which applications need something from me this week, which round each one is in, and which have gone quiet. InternTrack keeps every application in one place with a clear stage, and the dashboard shows what's coming up next. It's for students like me who are applying to lots of internships in the same season.

## Features

- **Accounts.** Register, log in and log out. Each user only ever sees their own applications.
- **Applications.** Add, view, edit and delete an application: company, role, stage, location, work mode, stipend, job link, date applied, next step with a due date, and notes.
- **Six stages.** Wishlist, Applied, Assessment, Interview, Offer, Rejected. You can change the stage from the list or the detail page without opening the edit form.
- **Stage history.** Every stage change is recorded with a date, so the detail page shows how an application moved (Applied on 27 Nov → Assessment on 1 Dec → Interview on 5 Dec).
- **Dashboard.** A count of applications in each stage, the next steps due in the next 14 days, and the five most recently updated applications.
- **Filter, search and sort.** Filter the list by stage (each tab shows a count), search by company or role, and sort by last updated, due date or company name. The filter and search live in the URL, so a filtered view can be bookmarked and the back button works.
- **Validation on both sides.** The form checks input before sending it, and the API checks it again. Errors appear next to the field they belong to.
- **Works on phones.** The table turns into stacked cards on small screens.
- **Light and dark mode.** Follows the operating system setting.

## Screenshots

| Applications list                                                          | Application detail                                             |
| -------------------------------------------------------------------------- | -------------------------------------------------------------- |
| ![Applications list with stage filters](docs/screenshots/applications.png) | ![Detail page with stage history](docs/screenshots/detail.png) |

| Form validation                                                        | Dark mode                                                      | Phone                                                        |
| ---------------------------------------------------------------------- | -------------------------------------------------------------- | ------------------------------------------------------------ |
| ![Add form showing field errors](docs/screenshots/form-validation.png) | ![Dashboard in dark mode](docs/screenshots/dashboard-dark.png) | ![Applications list on a phone](docs/screenshots/mobile.png) |

## Technologies

| Layer        | What                                                      | Why                                                                                       |
| ------------ | --------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Database     | MongoDB with Mongoose 9                                   | Schemas, validation and indexes on top of MongoDB                                         |
| API          | Node.js 22, Express 5                                     | Express 5 passes errors from `async` handlers to the error handler without extra wrappers |
| Validation   | Zod 4                                                     | One schema per request body, query and URL parameter; gives readable per-field messages   |
| Auth         | JSON Web Token in an httpOnly cookie, bcryptjs            | The browser's JavaScript cannot read the token, which protects it from XSS                |
| Security     | helmet, express-rate-limit                                | Security headers; limits login and register attempts                                      |
| Frontend     | React 19, React Router 7, Vite                            |                                                                                           |
| Styling      | Plain CSS with custom properties                          | No UI library; the fonts are Barlow and Barlow Condensed                                  |
| Tests        | Vitest, Supertest, mongodb-memory-server, Testing Library | API tests run against a real, temporary MongoDB in memory                                 |
| Code quality | ESLint, Prettier                                          |                                                                                           |

## Architecture

The repository is an npm workspaces monorepo with two packages: `server` (the Express API) and `client` (the React app).

```mermaid
flowchart LR
    Browser["React app<br/>(client/)"] -- "fetch /api/... + session cookie" --> API["Express API<br/>(server/)"]
    API --> MW["helmet → json → cookies<br/>→ requireAuth → validate"]
    MW --> C["Controllers"]
    C --> M["Mongoose models"]
    M --> DB[("MongoDB")]
    C -. "thrown errors" .-> EH["Error handler<br/>{ error: { message, fields } }"]
```

**How a request flows.** Take changing an application's stage on the list page:

1. `ApplicationsPage` calls `updateApplication(id, { status })` in `client/src/api/applications.js`.
2. `client/src/api/client.js` sends `PATCH /api/applications/:id` with the session cookie. In development, Vite forwards `/api` to the API on port 4000.
3. On the server, `requireAuth` reads the cookie, verifies the token and loads the user into `req.user`.
4. `validate()` checks the URL id and the body against Zod schemas, then puts the cleaned values on `req.valid`.
5. The controller loads the application with `{ _id, user: req.user._id }`, so nobody can touch another user's data. It applies the change, adds a `statusHistory` entry because the stage changed, and saves.
6. If anything throws, `errorHandler` turns it into a JSON error. The client shows the message and highlights any fields it names.

**Folder structure**

```
server/
  src/
    config/        env.js (reads and checks environment variables), db.js (connects to MongoDB)
    models/        User, Application (Mongoose schemas)
    validators/    Zod schemas for every request
    middleware/    requireAuth, validate, errorHandler
    controllers/   request handlers for auth and applications
    routes/        URL → middleware → controller
    utils/         AppError, session cookie helpers
    scripts/       seed.js (demo account with sample data)
    app.js         builds the Express app (used by server.js and the tests)
    server.js      connects the database and starts listening
  tests/           API tests (Vitest + Supertest)
client/
  src/
    api/           fetch wrapper and one function per endpoint
    context/       AuthProvider: who is logged in
    hooks/         useAuth, useFetch, useDocumentTitle
    pages/         one component per screen
    components/    form, table, badges, dialog, layout
    lib/           stage names, date and money formatting, form validation
    styles/        tokens.css (colours, fonts) and app.css
```

**Data model**

| User           |                                        |
| -------------- | -------------------------------------- |
| `name`         | required, up to 60 characters          |
| `email`        | required, unique, stored lowercase     |
| `passwordHash` | bcrypt hash; never returned by the API |

| Application             |                                                                                             |
| ----------------------- | ------------------------------------------------------------------------------------------- |
| `user`                  | the owner (reference to User), required                                                     |
| `company`, `role`       | required, up to 100 characters                                                              |
| `status`                | one of `wishlist`, `applied`, `oa`, `interview`, `offer`, `rejected`; defaults to `applied` |
| `location`, `workMode`  | optional; work mode is `onsite`, `hybrid` or `remote`                                       |
| `stipend`               | optional, whole rupees per month                                                            |
| `jobUrl`                | optional, must start with `http://` or `https://`                                           |
| `appliedOn`, `deadline` | optional dates; `deadline` is the due date of the next step                                 |
| `nextStep`              | optional short text, e.g. "Technical interview, round 2"                                    |
| `notes`                 | optional, up to 2000 characters                                                             |
| `statusHistory`         | list of `{ status, changedAt }`, added to whenever the stage changes                        |

Indexes: `{ user, status }` for the filtered list and `{ user, deadline }` for the dashboard.

**API**

All application routes need a logged-in session.

| Method | Path                                      | What it does                                                                                                              |
| ------ | ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| POST   | `/api/auth/register`                      | Create an account and log in                                                                                              |
| POST   | `/api/auth/login`                         | Log in                                                                                                                    |
| POST   | `/api/auth/logout`                        | Log out (clears the cookie)                                                                                               |
| GET    | `/api/auth/me`                            | The logged-in user                                                                                                        |
| GET    | `/api/applications?status=&sort=&search=` | List your applications. `search` matches company or role (case-insensitive); `sort` is `updated`, `deadline` or `company` |
| POST   | `/api/applications`                       | Add an application                                                                                                        |
| GET    | `/api/applications/stats`                 | Dashboard data: counts per stage, upcoming next steps, recent updates                                                     |
| GET    | `/api/applications/:id`                   | One application, with notes and history                                                                                   |
| PATCH  | `/api/applications/:id`                   | Change some fields. Send `null` to clear an optional field                                                                |
| DELETE | `/api/applications/:id`                   | Delete an application                                                                                                     |
| GET    | `/api/health`                             | Health check: `{ status, database }`                                                                                      |

Every error has the same shape, so the client handles them all the same way:

```json
{
  "error": {
    "message": "Please fix the highlighted fields.",
    "fields": { "role": "Role is required" }
  }
}
```

| Status | When                                                                                                        |
| ------ | ----------------------------------------------------------------------------------------------------------- |
| 400    | Invalid input (with `fields`), a malformed id or malformed JSON                                             |
| 401    | Not logged in, or wrong email or password                                                                   |
| 404    | No such application, **or it belongs to someone else** (so the API never confirms another user's ids exist) |
| 409    | The email is already registered                                                                             |
| 429    | Too many login or register attempts                                                                         |
| 500    | Unexpected error; details are logged on the server, not sent to the browser                                 |

## Setup

You need **Node.js 20.12 or newer** (22 recommended; there is an `.nvmrc`). You do **not** need to install MongoDB: in development the API starts a local MongoDB for you and keeps its data in `server/.data/`.

```bash
git clone https://github.com/MohammedSaif29/interntrack.git
cd interntrack
npm install
```

The first `npm install` also downloads a MongoDB binary (about 100 MB) for the local database and the tests.

Optional: to use your own MongoDB (for example a free MongoDB Atlas cluster), copy `server/.env.example` to `server/.env` and set `MONGODB_URI`. The file explains every setting.

## How to run

**Development** (API on port 4000, React app on port 5173):

```bash
npm run dev
```

Open http://localhost:5173 and create an account.

**Demo data.** To log in with ten sample applications already filled in, stop `npm run dev` first (the seed script and the API share the local database folder), then run:

```bash
npm run seed
```

Start `npm run dev` again and log in with `demo@interntrack.test` / `demo-password-2026`. Running the seed again resets the demo account's data.

**Tests and lint:**

```bash
npm test
npm run lint
```

The API tests start their own in-memory MongoDB, so they never touch your data. They cover registration and login, the session cookie, tampered tokens and deleted accounts, validation messages, every CRUD route, sorting and filtering, search (including characters like `C++` and `[` that mean something in a regex), stage history, the dashboard numbers, and that one user can never read, change or delete another user's applications.

**Production build:** the API serves the built React app, so only one process runs.

```bash
npm run build
NODE_ENV=production MONGODB_URI="mongodb+srv://..." JWT_SECRET="<at least 32 random characters>" npm start
```

Then open http://localhost:4000. In production the API refuses to start without `MONGODB_URI` and `JWT_SECRET`, and the session cookie is only sent over HTTPS.

## Known limitations

- The list is not paginated. That is fine for one student's applications (tens, not thousands), but it would need pages or infinite scroll for more.
- Search is a simple case-insensitive match on company and role. It doesn't look inside notes, and it isn't full-text search.
- The list of stages is written twice, once in `server/src/models/Application.js` and once in `client/src/lib/status.js`. Adding a stage means changing both.
- "Due in the next two weeks" is computed with the server's date in UTC, so close to midnight it can be a few hours off from your local date.
- No password reset or email verification.

## AI-assisted development with Code0

I built most of InternTrack with help from Claude Code, an AI coding assistant, and then went through the code until I understood how each part works. I used Code0 (the CodeZero AI IDE extension for VS Code) to question and review that code: tracing the login flow, checking the security decisions in the auth code, and mapping how the server files connect. I also used it to build one feature: searching applications by company or role.

Code0 was good at finding the right files and quoting exact line numbers, especially when my question named the files. On broad "why" questions it often added details that weren't true, such as a JWT in the login response and 403 admin endpoints that don't exist. So I checked every claim: I opened the cited code, searched the codebase and called the running API. When I challenged a wrong answer, it re-read the code and corrected itself. I also hit OpenRouter's free limit of 50 requests a day, which taught me to ask focused questions that name the files instead of open-ended ones.

For the search feature, Code0 wrote a plan with correct line numbers, but I sent it back twice before approving: once for two real bugs in the search box, and once because its fix failed the project's lint.

![CodeZero's map of how the server files connect](docs/screenshots/codezero-functions-trace.jpg)

### Code0 tasks

**1. Tracing the login flow from the button to the dashboard**

- **What I asked Code0:** to walk me through what happens from clicking "Log in" in `LoginPage.jsx` until the dashboard loads, file by file. Then two follow-ups: what runs on the server before the login controller (naming `app.js` and `auth.routes.js`), and where `location.state.from` is actually set.
- **What it produced:** a correct trace of the client side (`handleSubmit` → `AuthProvider` → the API client → the `GuestOnly` redirect → `DashboardPage`) and of the login controller. The narrower follow-up listed the server middleware (helmet, JSON parsing, cookies, rate limiter, Zod validation) in the right order with correct line numbers.
- **What I verified myself:** I opened every file and line it cited. The first answer had mistakes. It said `location.state.from` comes from a `<Link>`'s `state` prop, but it's set by `RequireAuth` in `RouteGuards.jsx` (line 12). It said `Layout` renders `<Routes>`, but it renders an `<Outlet />`. It also skipped the rate limiter and validation completely.
- **Outcome:** when I challenged the `location.state.from` claim, it re-read the file and corrected itself with the exact line. Broad questions gave plausible but partly wrong answers; questions that named specific files were accurate.

**2. Checking the security decisions in the auth code**

- **What I asked Code0:**
  - why the session token is an httpOnly cookie instead of `localStorage`;
  - why login compares against `DUMMY_HASH` when the email doesn't exist;
  - why another user's application returns 404 instead of 403;
  - what happens if a user is deleted while their cookie is still valid.
- **What it produced:** correct core explanations with correct line numbers: the cookie options in `session.js`, the timing protection in `auth.controller.js` (lines 12 and 36), the ownership check in `findOwnApplication`, and the per-request user lookup in `requireAuth`.
- **What I verified myself:** several answers contained invented details:
  - It claimed the login response body contains the JWT. I checked the real response (with help from Claude Code): the body only has the user's name, email and id; the token is only in the `HttpOnly` `Set-Cookie` header.
  - It said the app uses 403 elsewhere for admin endpoints. A search of the code shows no admin endpoints and no 403 responses.
  - It cited a `client/src/controllers` folder that doesn't exist.
  - It mixed up `RequireAuth` and `GuestOnly`.
- **Outcome:** I kept the explanations that matched the code and noted what it missed. The dummy hash must use the same bcrypt cost as real passwords, or the timing differs. The register route still reveals taken emails (a normal trade-off). The full security review I asked for didn't finish because I reached OpenRouter's free daily limit.

**3. Adding search by company or role**

- **What I asked Code0:** one prompt naming the files: an optional `search` field in the list query schema; a case-insensitive match on company or role with regex special characters escaped; a search box on the applications page that keeps the text in the URL as `?q=` after a ~300 ms pause; and API tests (company, role, no match, `C++`, and another user's data). I asked to see the plan and the diff before anything was applied.
- **What it produced:** a plan with correct line numbers for every file, the server change (the match stays inside the `{ user }` filter, so search can't return another user's applications), the search box, and six API tests.
- **What I verified myself:** I reviewed the diff before approving and sent it back twice:
  - The 300 ms timer used the URL parameters from when typing started, so clicking a stage tab inside that window would be undone.
  - The box never updated from the URL, so clicking "Applications" in the nav couldn't clear a search: the timer wrote it back.
  - It used `useEffect` without importing it, and claimed the client had no tests (it has Vitest tests).
  - Its fix for the second bug claimed lint would pass. Running the project's ESLint on that code (with Claude Code) gave an error, `react-hooks/set-state-in-effect`, so I asked for React's "adjust state during render" pattern instead.
  - After building, it said nothing was committed, but it had made three commits: the first held every change and the other two only ticked boxes in its notes. I combined them into one commit.
  - I then ran `npm test` (44 server and 10 client tests), lint and the build, and checked the browser cases with a script Claude Code wrote: one request after typing stops, the nav link clears the search, a stage-tab click inside 300 ms keeps both, `C++` matches literally, and a reload keeps the search.
- **Outcome:** search works together with the stage filter and sort, and six API tests cover it. The plan looked complete, but it took two review rounds to get correct code. The most useful habit was making Code0 show the plan and diff before applying anything.

![Searching the applications list for "north"](docs/screenshots/search.png)
