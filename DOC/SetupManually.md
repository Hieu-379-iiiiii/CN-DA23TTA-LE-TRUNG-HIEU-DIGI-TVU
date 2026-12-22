# Manual setup (without Docker)

This guide starts the frontend, backend, OTP service, PostgreSQL, and Nginx directly on the host. Docker setup is documented in the repository root [`README.md`](../README.md).

## Requirements

- Node.js 20 or newer
- npm
- PostgreSQL 16
- PostgreSQL `vector`/pgvector extension support
- Nginx, optional for a production-style reverse proxy
- Open ports: PostgreSQL `5432`, backend `5000`, OTP service `5100`, and frontend `5173`

Check versions:

```bash
node --version
npm --version
psql --version
nginx -v
```

## 1. Prepare PostgreSQL

Start PostgreSQL and open a shell as an administrator:

```bash
sudo -u postgres psql
```

Create a database user and database. Replace the password:

```sql
CREATE USER digi_tvu WITH PASSWORD 'replace-with-a-strong-password';
CREATE DATABASE "digi-tvu" OWNER digi_tvu;
\c "digi-tvu"
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS vector;
\q
```

Run the project SQL files from the workspace root in numeric order:

```bash
cd Project
psql -h localhost -U digi_tvu -d digi-tvu -f database/00-extension.sql
psql -h localhost -U digi_tvu -d digi-tvu -f database/01-schema.sql
psql -h localhost -U digi_tvu -d digi-tvu -f database/02-trigger.sql
psql -h localhost -U digi_tvu -d digi-tvu -f database/03-seed.sql
```

Enter the database password when prompted. If `03-seed.sql` is optional for your data, you may skip it, but the application will have no initial seed data.

For a completely fresh database, the Docker image also initializes these files automatically. Never run seed scripts repeatedly against a database unless you intend to insert duplicate or replacement seed data.

## 2. Configure the backend

Create `Project/backend/.env`:

```env
NODE_ENV=development
PORT=5000
DATABASE_URL=postgresql://digi_tvu:replace-with-a-strong-password@localhost:5432/digi-tvu
JWT_SECRET=replace-with-a-long-random-secret
JWT_EXPIRES_IN=7d
CORS_ORIGIN=http://localhost:5173
BACKEND_PUBLIC_URL=http://localhost:5000

OTP_SERVICE_URL=http://localhost:5100
OTP_SERVICE_API_KEY=replace-with-a-different-long-random-secret

DB_HOST=localhost
DB_PORT=5432
DB_USER=digi_tvu
DB_PASSWORD=replace-with-a-strong-password
DB_NAME=digi-tvu
```

Generate secrets:

```bash
openssl rand -hex 32
```

Install dependencies and generate the Prisma client:

```bash
cd Project/backend
npm install
npm run prisma:generate
npm run prisma:validate
```

Start the backend:

```bash
npm run dev
```

The API should listen on `http://localhost:5000`.

## 3. Configure the OTP service

Create `Project/otp-service/.env`:

```env
PORT=5100
OTP_SERVICE_API_KEY=replace-with-a-different-long-random-secret
SQLITE_PATH=./data/otp.sqlite
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-gmail-address@gmail.com
SMTP_PASS=your-16-character-google-app-password
SMTP_FROM=your-gmail-address@gmail.com
```

The OTP service API key must exactly match `OTP_SERVICE_API_KEY` in the backend environment.

The OTP service loads environment variables only if the process environment is provided by a shell or process manager. Since it does not call `dotenv`, exporting values is also possible:

```bash
cd Project/otp-service
npm install
npm start
```

With a `.env` file, load it automatically by exporting variables before starting:

```bash
set -a
source .env
set +a
npm start
```

The health endpoint is:

```text
http://localhost:5100/health
```

For Gmail, enable 2-Step Verification and create a Google App Password. Do not put a normal account password in `SMTP_PASS`.

## 4. Configure the frontend

Create `Project/frontend/.env`:

```env
VITE_API_URL=http://localhost:5000
VITE_TINYMCE_API_KEY=your-tinymce-api-key
```

Install and start Vite:

```bash
cd Project/frontend
npm install
npm run dev
```

Open `http://localhost:5173`.

For a production build:

```bash
npm run build
```

The generated static files are written to `Project/frontend/dist/`.

## 5. Run all services

Use four terminals:

```bash
# Terminal 1: PostgreSQL service
sudo systemctl start postgresql

# Terminal 2: backend
cd Project/backend
set -a && source .env && set +a
npm run dev

# Terminal 3: OTP service
cd Project/otp-service
set -a && source .env && set +a
npm start

# Terminal 4: frontend
cd Project/frontend
npm run dev
```

Keep the backend and OTP service running while using the web application.

## 6. Optional Nginx production setup

The repository's `Project/nginx/nginx.conf` expects an Nginx container and the backend hostname `backend:5000`. For host-based Nginx, copy the configuration only after changing those proxy targets:

```nginx
proxy_pass http://127.0.0.1:5000;
```

Build and serve the frontend instead of running Vite:

```bash
cd Project/frontend
npm run build
sudo cp -r dist/* /var/www/digi-tvu/
```

Example `/etc/nginx/sites-available/digi-tvu` server block:

```nginx
server {
    listen 80;
    server_name your-domain.example;

    root /var/www/digi-tvu;
    index index.html;

    location /api/ {
        proxy_pass http://127.0.0.1:5000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    location /uploads/ {
        proxy_pass http://127.0.0.1:5000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

Enable and test the site:

```bash
sudo ln -s /etc/nginx/sites-available/digi-tvu /etc/nginx/sites-enabled/digi-tvu
sudo nginx -t
sudo systemctl reload nginx
```

Set `VITE_API_URL=/` when building for same-origin Nginx hosting, then rebuild:

```bash
cd Project/frontend
printf 'VITE_API_URL=/\n' > .env
npm run build
sudo rm -rf /var/www/digi-tvu/*
sudo cp -r dist/* /var/www/digi-tvu/
```

## Environment variable reference

| Variable | Used by | Required | Description |
|---|---|---:|---|
| `DATABASE_URL` | Backend/Prisma | Yes | PostgreSQL connection URL |
| `JWT_SECRET` | Backend | Yes | Secret for authentication tokens |
| `JWT_EXPIRES_IN` | Backend | No | Token lifetime, default `7d` |
| `CORS_ORIGIN` | Backend | No | Comma-separated allowed frontend origins |
| `BACKEND_PUBLIC_URL` | Backend | Yes | Public base URL used for uploaded image links |
| `OTP_SERVICE_URL` | Backend | Yes | OTP service URL |
| `OTP_SERVICE_API_KEY` | Backend/OTP | Yes | Shared OTP service key |
| `SMTP_HOST` | OTP service | For email | SMTP hostname |
| `SMTP_PORT` | OTP service | For email | SMTP port |
| `SMTP_USER` | OTP service | For email | SMTP username |
| `SMTP_PASS` | OTP service | For email | SMTP password/App Password |
| `SMTP_FROM` | OTP service | No | Sender email, defaults to `SMTP_USER` |
| `SQLITE_PATH` | OTP service | No | OTP SQLite database path |
| `VITE_API_URL` | Frontend build | Yes | Frontend API base URL |
| `VITE_TINYMCE_API_KEY` | Frontend build | Optional | TinyMCE editor key |

## Troubleshooting

- **Database extension error:** install pgvector and enable `vector` inside the target database.
- **Prisma cannot connect:** verify `DATABASE_URL`, PostgreSQL status, credentials, host, port, and database name.
- **OTP requests fail:** confirm both sides use the exact same `OTP_SERVICE_API_KEY` and the OTP service is running on port `5100`.
- **Emails are not delivered:** test SMTP credentials and, for Gmail, use an App Password instead of the account password.
- **Frontend returns a CORS error:** set `CORS_ORIGIN` to the frontend origin, or serve the frontend through Nginx as the same-origin proxy.
- **Upload links use the wrong host:** set `BACKEND_PUBLIC_URL` to the publicly reachable origin, including the protocol and port.
