# Bibhuti Ranjan Das — Portfolio

Personal portfolio site rebuilt as a **React + TypeScript + Vite + Tailwind + shadcn/ui** project, with a
multi-stage **Docker → nginx** deploy setup.

Design system (theme, colours, fonts, components, icons) is aligned with `ai-skill-forge` (PeopleFirst):
deep black/navy neutrals, orange primary, orange → yellow signature gradient, **Outfit** display / **Inter** UI /
**Manrope** body / **Instrument Serif** accent, **lucide-react** icons, shadcn/ui components.

## Stack

| Layer | Choice |
|---|---|
| Framework | React 18 + TypeScript |
| Build | Vite 5 (`@vitejs/plugin-react-swc`) |
| Styling | Tailwind CSS 3 + shadcn/ui tokens (`src/styles/tokens.css`) |
| Components | shadcn/ui (`src/components/ui/*`) — button, badge, card, input, textarea, label, progress, separator, tooltip, sonner |
| Icons | `lucide-react` |
| Motion | CSS reveal on scroll (`useReveal`) + Tailwind transitions |
| Container | `node:20-alpine` build → `nginx:1.27-alpine` runtime, port `8080` |
| Backend | Python 3.11 + FastAPI + SQLAlchemy (SQLite), port `8000`, proxied at `/api` |

## Project structure

```
.
├── Dockerfile               # multi-stage build → nginx (dev/local/CI)
├── Dockerfile.prod          # explicit production target
├── docker-compose.yml       # app on http://localhost:8080
├── docker-compose.prod.yml
├── nginx.conf               # gzip, security headers, SPA fallback, /health
├── .dockerignore
├── components.json          # shadcn/ui config (add more components with `npx shadcn@latest add <name>`)
├── index.html               # fonts + meta
├── public/
│   ├── images/              # project screenshots, hero background, profile photo, favicon
│   └── RESUME.pdf
├── src/
│   ├── App.tsx
│   ├── main.tsx
│   ├── index.css            # landing utilities + light/dark overrides
│   ├── styles/tokens.css    # colour / type / motion tokens (from ai-skill-forge)
│   ├── assets/fonts/inter/  # self-hosted Inter woff2
│   ├── components/
│   │   ├── ui/              # shadcn/ui primitives
│   │   ├── Navbar.tsx       # sticky nav + project search + theme toggle
│   │   ├── Hero.tsx
│   │   ├── About.tsx
│   │   ├── Projects.tsx
│   │   ├── Skills.tsx
│   │   ├── Contact.tsx      # validated form (mailto by default, or VITE_CONTACT_ENDPOINT)
│   │   ├── Footer.tsx
│   │   ├── SocialRail.tsx
│   │   └── SectionHeading.tsx
│   ├── data/portfolio.ts    # all content (profile, socials, projects, skills)
│   ├── hooks/               # useTheme, useReveal
│   └── lib/utils.ts         # cn()
├── backend/                 # FastAPI backend (ai-skill-forge style: app/, tests/, routers/)
│   ├── Dockerfile / Dockerfile.prod / entrypoint.sh
│   ├── requirements.txt, pyproject.toml, pytest.ini, .env.example
│   ├── app/
│   │   ├── main.py          # create_app(): CORS, error handler, lifespan, routers
│   │   ├── config.py        # pydantic-settings (env / .env)
│   │   ├── database.py      # SQLAlchemy engine + session (SQLite by default)
│   │   ├── models.py        # ContactMessage table
│   │   ├── schemas.py       # pydantic request/response models
│   │   ├── data.py          # profile / projects / skills content
│   │   ├── routers/         # health, content, contact
│   │   └── services/email.py  # optional SMTP notification
│   └── tests/               # pytest: health, content, contact validation + rate limit
├── mail.php / smtp/         # legacy PHP contact endpoint (not used by the React build)
```

## Local development

```bash
npm install
npm run dev        # http://localhost:8080
npm run build      # typecheck + production build to dist/
npm run preview    # serve the production build
```

## Backend (FastAPI)

The Python backend lives in `backend/` and mirrors the `ai-skill-forge` layout (app factory, routers,
services, tests, pinned requirements, multi-stage-free slim Dockerfile).

| Method | Path | Description |
|---|---|---|
| GET | `/health`, `/api/health` | health probe |
| GET | `/api/profile` | profile, socials, projects, skills |
| GET | `/api/projects` | recent works |
| GET | `/api/skills` | skill levels |
| POST | `/api/contact` | validated + rate-limited contact form → stored in SQLite |
| GET | `/api/docs` | Swagger UI |

`POST /api/contact` accepts `{ "name", "email", "message" }` (pydantic-validated, 10–5000 char message),
rate-limits to 5 requests / 10 min per IP (in memory), persists to SQLite (`backend/data/portfolio.db`,
or the `backend_data` Docker volume), and — only if `SMTP_HOST` etc. are configured in `backend/.env` —
sends a notification email. Copy `backend/.env.example` to `backend/.env` to configure.

Run locally:

```bash
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000     # http://localhost:8000/api/docs
pytest                                         # 9 tests
```

In Docker, nginx proxies `/api/` to the `backend:8000` service (and the Vite dev server proxies `/api`
to `localhost:8000`). The frontend contact form posts to `/api/contact` by default; set
`VITE_CONTACT_ENDPOINT=mailto` at build time to use the visitor's mail client instead.

## Docker

```bash
# build + run with compose (app + backend)
docker compose up --build -d     # frontend http://localhost:8080 · API http://localhost:8000/api/docs

# or plain Docker
docker build -t bibhuti-portfolio:local .
docker run --rm -p 8080:8080 bibhuti-portfolio:local

# production compose
docker compose -f docker-compose.prod.yml up --build -d

# health checks
curl http://localhost:8080/health        # nginx -> healthy
curl http://localhost:8000/health        # FastAPI JSON
curl http://localhost:8080/api/health    # through nginx /api proxy
```

The nginx config adds gzip, security headers (CSP, X-Frame-Options, nosniff, etc.), long-lived caching for
hashed `/assets/`, no-store for `index.html`, SPA fallback, and a `/health` endpoint.
