# SICP: Societal Innovation Collaboration Portal (Jharkhand)

MERN app: Node + Express + MongoDB + React (Vite).

## Run

### 1. Backend
```bash
cd server
npm install
cp .env.example .env      # set MONGO_URI and a long random JWT_SECRET; CLIENT_URL accepts comma-separated origins
npm run seed              # creates demo accounts
npm run dev               # http://localhost:5000
```

### 2. Frontend
```bash
cd client
npm install
cp .env.example .env
npm run dev               # http://localhost:5173
```

## Demo accounts (after `npm run seed`)
| Role | Email | Password |
|---|---|---|
| Admin | admin@sicp.test | Admin@1234 |
| Government | gov@sicp.test | Govt@1234 |
| University (Agri, Water, Environment) | ranchi@sicp.test | Univ@1234 |
| University (Health, Education, Energy) | dhanbad@sicp.test | Univ@1234 |
| Industry | industry@sicp.test | Indu@1234 |
| Citizen | citizen@sicp.test | Citi@1234 |

## Try the whole flow (use a different browser profile or incognito per role)
1. Citizen: Submit a problem, e.g. "No drinking water in our village. About 300 families depend on one broken handpump. Children are falling sick."
   The AI service tags it Water & Sanitation, scores urgency and impact, and routes it to the Ranchi university.
2. University (ranchi): Assigned challenges, open it, Form team and write proposal.
3. Admin or Government: Review proposals, Approve. A project is created.
4. University: add milestones, Start, Submit for approval.
5. Industry: Projects to support, Offer support. University accepts the offer.
6. Admin or Government: approve milestones, Mark project complete.
7. Everyone: Dashboard charts update, Notifications bell, project chat.

## Folder map
```
server/src
  models/       User, Problem, Team, Proposal, Project, Partnership, Notification, Message
  services/     aiService.js (categorize, prioritize, de-duplicate, route), notificationService.js
  controllers/  auth, problem, collab (teams+proposals), project (milestones, partners, chat), misc (analytics, notifications)
  routes/       one file per area
client/src
  pages/        auth, problems, proposals, projects, Dashboard, Notifications
  components/   Layout (role-based sidebar), ProtectedRoute, AuthShell, StatusBadge
```

## Deploy on Render

The root `render.yaml` Blueprint creates a Node API service and a static React site.

1. Push the `sicp` directory to a GitHub repository. Do not commit either `.env` file; the server and client ignore them.
2. In Render, choose **New → Blueprint**, connect the repository, and apply the `render.yaml` Blueprint.
3. When prompted, enter the MongoDB Atlas connection string for `MONGO_URI`. Render generates `JWT_SECRET`.
4. In Atlas, allow connections from Render and use a dedicated database user with a strong password. Render free services may need Atlas network access opened to `0.0.0.0/0`; if so, restrict database permissions and use a unique password. Do not put database credentials in the repository.
5. After deployment, check `https://sicp-api.onrender.com/api/health`. Open the static site URL shown in Render to use the app.

The Blueprint expects `sicp-api.onrender.com` and `sicp-web.onrender.com`. If Render assigns different URLs, update `CLIENT_URL` on the API and `VITE_API_URL` on the static site, then redeploy both.

The API currently stores uploaded files on local disk. Render's free service filesystem is ephemeral, so uploaded files can be lost when the service restarts or redeploys. Use persistent storage before relying on uploads in production. Free web services may also sleep when idle.

## Where to improve next (good interview talking points)
- Replace rule-based `aiService.js` with an LLM call or embeddings (same function signatures).
- Add Leaflet map of problems by district using the saved lat/lng.
- Swap polling (notifications every 30s, chat every 8s) for Socket.IO.
- Add rate limiting (express-rate-limit), input validation (zod or express-validator) and tests (Jest + Supertest).
- Move uploads to persistent object storage such as S3 or Cloudinary.
