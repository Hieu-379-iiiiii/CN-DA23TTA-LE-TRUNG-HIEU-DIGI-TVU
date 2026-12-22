# DIGI TVU

DIGI TVU is a React and Express web application for digital competence learning. It includes a PostgreSQL database with pgvector, a backend API, an OTP email service, and an Nginx web server.

## Docker setup

### Requirements

- Docker Engine or Docker Desktop
- Docker Compose v2
- A Gmail account with an App Password if OTP email delivery is required

### 1. Configure environment variables

From the workspace root:

```bash
cd Project
cp .env.example .env
```

Edit `Project/.env`. The most important values are:

| Variable | Purpose | Example |
|---|---|---|
| `POSTGRES_USER` | PostgreSQL username | `digi_tvu` |
| `POSTGRES_PASSWORD` | PostgreSQL password | A strong password |
| `POSTGRES_DB` | PostgreSQL database name | `digi-tvu` |
| `DB_PORT` | Database port exposed on the host | `5432` |
| `NGINX_PORT` | Web port exposed on the host | `8080` |
| `JWT_SECRET` | Secret used to sign login tokens | A long random string |
| `OTP_SERVICE_API_KEY` | Shared key between backend and OTP service | A different long random string |
| `SMTP_HOST` | SMTP server | `smtp.gmail.com` |
| `SMTP_PORT` | SMTP port | `587` |
| `SMTP_USER` | SMTP login and sender account | `example@gmail.com` |
| `SMTP_PASS` | SMTP password or Google App Password | Google App Password |
| `SMTP_FROM` | Email address shown as sender | `example@gmail.com` |
| `VITE_API_URL` | Public API base used while building the frontend | `/` |
| `VITE_TINYMCE_API_KEY` | Optional TinyMCE API key | TinyMCE key |
| `PUBLIC_BASE_URL` | Public URL used for uploaded image links | `http://localhost:8080` |

`DATABASE_URL` can remain in the form below. Compose automatically replaces the `${...}` values:

```env
DATABASE_URL=postgresql://${POSTGRES_USER}:${POSTGRES_PASSWORD}@db:5432/${POSTGRES_DB}
```

For Docker, `DB_HOST` should remain `db` and `OTP_SERVICE_URL` should remain `http://otp-service:5100`; these are container names on the Docker network.

Generate secrets with:

```bash
openssl rand -hex 32
```

Do not commit the real `.env` file.

### 2. Start the project

```bash
cd Project
docker compose up -d --build
```

Docker Compose creates the PostgreSQL, backend, OTP, and Nginx containers. PostgreSQL initialization scripts run in `database/` when the database volume is created for the first time.

Open:

- Application: `http://localhost:8080`
- Backend through Nginx: `http://localhost:8080/api`
- OTP service health check: `http://localhost:8080` does not expose it publicly

The actual host port is controlled by `NGINX_PORT`.

### 3. Verify the containers

```bash
docker compose ps
docker compose logs --tail=100
```

Check the database first, followed by the backend and OTP service:

```bash
docker compose logs db backend otp-service
```

### 4. Stop or remove the project

Stop containers without deleting data:

```bash
docker compose stop
```

Restart containers:

```bash
docker compose start
```

Stop and remove containers and networks:

```bash
docker compose down
```

To remove database and OTP data as well:

```bash
docker compose down -v
```

### Rebuilding after code changes

```bash
docker compose up -d --build
```

To rebuild only the frontend/Nginx image:

```bash
docker compose build nginx
docker compose up -d nginx
```

### Common problems

- **Port already in use:** change `DB_PORT` or `NGINX_PORT` in `.env`, then recreate containers with `docker compose up -d`.
- **Database data is not initialized:** the SQL scripts run only when `postgres_data` is initially created. Remove the volume with `docker compose down -v` only if you are willing to erase the database.
- **OTP emails are not sent:** verify `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, and `SMTP_FROM`. Gmail requires an App Password; the normal account password may not work.
- **Frontend calls the wrong API:** build with `VITE_API_URL=/` for normal same-origin Docker hosting. `/` lets Nginx route `/api` to the backend.
- **Prisma database connection errors:** make sure `DATABASE_URL` uses host `db` inside Docker and credentials matching `POSTGRES_USER`, `POSTGRES_PASSWORD`, and `POSTGRES_DB`.

For a manual installation without Docker, see [`DOC/README.md`](DOC/README.md).
