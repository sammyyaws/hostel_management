# TYB Hostel – backend

Django + Django REST Framework API for the hostel management frontend.

## Setup

```bash
python3 -m venv ../venv
../venv/bin/pip install -r requirements.txt
cp .env.example .env          # then set SECRET_KEY
../venv/bin/python manage.py migrate
../venv/bin/python manage.py createsuperuser   # becomes an ADMIN
../venv/bin/python manage.py runserver
../venv/bin/python manage.py test core         # end-to-end API tests
```

Run `manage.py expire_bookings` from cron (e.g. every 15 minutes) to release beds whose payment window has passed. Lists and booking calls also expire overdue bookings when they run.

## Run with Docker

Starts the API, a PostgreSQL database and the job that expires unpaid bookings.

```bash
cp .env.example .env          # set SECRET_KEY and POSTGRES_PASSWORD
docker compose up --build -d
docker compose exec api python manage.py createsuperuser
```

The API is at http://localhost:8000/api/. Migrations run each time it starts.

| To | Run |
|---|---|
| Update after a `git pull` | `docker compose up --build -d` |
| See the logs | `docker compose logs -f api` |
| Back up the database | `docker compose exec -T db pg_dump -U hostel hostel > backup.sql` |
| Stop, keeping all data | `docker compose down` |

`docker compose down -v` also deletes the database and every uploaded file. The Docker database starts empty: it does not use `db.sqlite3`.

## Going live

Set these in `.env` (see `.env.example`):

| Setting | Why |
|---|---|
| `DEBUG=False`, a new `SECRET_KEY`, `ALLOWED_HOSTS` | Basic safety |
| `HOSTEL_NAME`, `FRONTEND_URL`, `CORS_ALLOWED_ORIGINS` | The hostel's name and website |
| `DATABASE_URL` | PostgreSQL instead of the SQLite file |
| `BEHIND_PROXY=True` | Needed on most hosts, so upload links use `https` and rate limits see real visitors |
| `MEDIA_ROOT` | A disk that survives deployments, or uploads will disappear |
| `EMAIL_HOST` and friends | Password reset links and booking emails |

```bash
python manage.py migrate && python manage.py collectstatic --noinput
gunicorn hostel_Back.wsgi
```

## Auth

JWT. Send `Authorization: Bearer <access>`. Everything requires sign-in unless noted.
Roles: `ADMIN`, `PORTER` (together: "management"), `STUDENT`, `STAFF`.

| Endpoint | Who | Notes |
|---|---|---|
| `POST /api/auth/register/` | public | Student sign-up: email, password, full_name, student_id, gender, phone |
| `POST /api/auth/login/` | public | `{login, password}`: login is an email or student ID |
| `POST /api/auth/token/refresh/` | public | `{refresh}` |
| `POST /api/auth/password-reset/` | public | `{email}`: emails a link to the frontend's `/reset-password` page |
| `POST /api/auth/password-reset/confirm/` | public | `{uid, token, password}`: also signs the account out everywhere |
| `GET /api/auth/me/` | any | |
| `GET/PATCH /api/auth/student/profile/` | student | student_id and gender are read-only |

Sign-in, sign-up, password reset and eligibility checks are rate limited (429). The rates are in `settings.py`.

## Resources

| Endpoint | Who | Notes |
|---|---|---|
| `POST /api/uploads/` | any | multipart `file` (image, mp4/webm/mov, pdf) → `{url}` |
| `/api/rooms/` | read: public · write: management | Published rooms only for the public. Beds are created from `capacity`. Media as `bedroom_photos`, `kitchen_photos`, `washroom_photos`, `room_video` URLs. `room_type_name` creates the type if needed. |
| `/api/beds/` | management | `PATCH {status: AVAILABLE\|MAINTENANCE}` |
| `/api/room-types/`, `/api/hostels/`, `/api/settings/` | admin (types are publicly readable) | |
| `POST /api/bookings/check-eligibility/` | public | `{email, gender, room_id, bed_id}` |
| `/api/bookings/` | students (own), management (all) | `POST {bed_id}` (student). Actions: `current/`, `{id}/payment-proof/`, `{id}/cancel/` (student); `{id}/confirm/`, `{id}/reject/`, `{id}/reject-proof/` (management) |
| `/api/allocations/` | management | `POST {student, bed}` (direct allocation), `{id}/reallocate/ {bed}`, `{id}/release/`, `{id}/cancel/` |
| `/api/payments/` | students (own), management | `POST` records an office payment; `{id}/verify/` (also confirms the booking), `{id}/reject/`, `stats/` |
| `/api/residents/` | management | `PATCH {status: ACTIVE\|SUSPENDED}`, `stats/` |
| `/api/students/` | management | Student lookup for allocations |
| `/api/staff/` | admin | position MANAGER→ADMIN, PORTER→PORTER, CLEANER/OTHER→STAFF role; DELETE deactivates the account; returns `temporary_password` once if none was given |
| `/api/complaints/` | residents (own), management | `stats/` |
| `/api/maintenance/` | residents (own), assigned staff, management | `stats/` |
| `/api/announcements/` | management (CRUD), anyone (`feed/`, `{id}/read/`) | audience ALL / RESIDENTS (+ `block`) / STAFF / PORTERS / ADMIN; status derived from `published_at` (Draft / Scheduled / Published / Expired); `publish_now`, `{id}/publish/` |
| `/api/notifications/` | own | `{id}/read/`, `read-all/`, `unread-count/` |
| `GET /api/dashboard/` | management | occupancy, finance, counts, recent activity |
| `GET /api/student/dashboard/` | student | booking, accommodation, payment summary, announcements |
| `/api/reports/` | admin | `POST {title, report_type: OCCUPANCY\|FINANCIAL\|RESIDENTS\|COMPLAINTS, start_date?, end_date?}` stores a snapshot |
| `/api/audit-logs/` | admin | |

## Booking lifecycle

```
PENDING_PAYMENT --proof--> PAYMENT_PROOF_SUBMITTED --confirm--> CONFIRMED --release--> COMPLETED
      |                           (proof rejected: back to PENDING_PAYMENT)
      |--hold ends (BOOKING_HOLD_HOURS)--> EXPIRED
      |--student cancels--> CANCELLED
      `--management rejects--> REJECTED
```

A bed can have only one active booking and one active allocation; the database enforces both. The rules live in `bookings/services.py`.
