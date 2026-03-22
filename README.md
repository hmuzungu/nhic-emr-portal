# NHIC EMR Upload Portal

**National Health Intelligence Center — Ministry of Health, Rwanda**

A web portal for tracking EMR database dump submissions from registered health facilities. Facilities submit `.sql.gz` files via SFTP; the portal indexes what has arrived and provides compliance dashboards for NHIC administrators.

---

## Table of Contents

1. [Architecture Overview](#architecture-overview)
2. [Local Development Setup](#local-development-setup)
3. [Running Without Docker](#running-without-docker)
4. [Creating the First Admin User](#creating-the-first-admin-user)
5. [Crontab Setup (scan_drops)](#crontab-setup)
6. [SFTP Server Provisioning](#sftp-server-provisioning)
7. [Environment Variables](#environment-variables)
8. [Production Deployment Notes](#production-deployment-notes)

---

## Architecture Overview

```
nhic-portal/
├── backend/          Django 5 + DRF — REST API, session auth, cron command
│   ├── nhic/         Django project (settings, urls, wsgi)
│   └── apps/
│       ├── accounts/ Custom User model (role: admin | facility)
│       ├── facilities/ Facility model + CRUD API
│       └── uploads/  UploadRecord model + scan_drops management command
└── frontend/         React 18 + Vite + Tailwind CSS
    └── src/
        ├── api/      Axios instances for each resource
        ├── components/ Shared UI components
        ├── pages/
        │   ├── admin/    Dashboard, Facilities, Uploads, Credentials
        │   └── facility/ MyUploads, HowToUpload
        └── router/   AuthContext, ProtectedRoute
```

**Request flow:**

```
Browser  →  Vite dev server (5173) -- proxy /api --> Django (8000)
                                                          ↓
                                                    PostgreSQL (5432)
```

In production, Nginx serves the compiled React bundle and proxies `/api` to Gunicorn.

---

## Local Development Setup

### Prerequisites

- Docker Desktop (recommended) **or** Python 3.12 + Node 20 + PostgreSQL 16

### With Docker (recommended)

```bash
# 1. Copy environment file
cp backend/.env.example backend/.env

# 2. Start all services (db + backend + frontend)
docker compose up --build

# 3. Create a superuser / NHIC admin (in another terminal)
docker compose exec backend python manage.py createsuperuser_nhic \
    --username admin --password admin123 --role admin

# 4. Open the portal
open http://localhost:5173

# 5. Open Django admin (optional)
open http://localhost:8000/admin/
```

The first time Docker starts the backend it automatically runs `migrate` and
`collectstatic`.

---

## Running Without Docker

### Backend

```bash
cd backend

# Create and activate virtual environment
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Configure environment
cp .env.example .env
# Edit .env — set DATABASE_URL to point to your local PostgreSQL instance

# Run migrations
python manage.py migrate

# Create first admin user
python manage.py shell -c "
from apps.accounts.models import User
User.objects.create_superuser('admin', 'admin@nhic.gov.rw', 'admin123', role='admin')
"

# Start development server
python manage.py runserver
```

### Frontend

```bash
cd frontend

npm install
npm run dev
```

The Vite dev server proxies `/api` requests to `http://localhost:8000`, so CORS
is handled transparently in development.

---

## Creating the First Admin User

After running migrations, open a Django shell:

```bash
python manage.py shell
```

```python
from apps.accounts.models import User

# Create NHIC admin
admin = User.objects.create_superuser(
    username='nhic_admin',
    email='hirwa.muzungu@moh.gov.rw',
    password='secure-password-here',
)
admin.role = 'admin'
admin.save()
```

Or use the Django admin at `/admin/` once you have a superuser.

---

## Crontab Setup

The `scan_drops` management command scans `/data/emr_drops/{FACILITY_CODE}/` for
new `.sql.gz` files every 6 hours and registers them as `UploadRecord` rows.

**Add to crontab** (`crontab -e` as the app user):

```cron
# NHIC — scan EMR drop folders every 6 hours
0 */6 * * * /path/to/venv/bin/python /path/to/nhic-portal/backend/manage.py \
    scan_drops --settings=nhic.settings.production \
    >> /var/log/nhic/scan_drops.log 2>&1
```

**Manual run:**

```bash
python manage.py scan_drops                     # scan all facilities
python manage.py scan_drops --facility KFH      # single facility
python manage.py scan_drops --dry-run           # preview only
```

**Log output example:**
```
INFO 2026-03-22 06:00:01 scan_drops Scanning /data/emr_drops/KFH
INFO 2026-03-22 06:00:03 scan_drops Ingested new file: KFH_openmrs_2026-03-20.sql.gz
INFO 2026-03-22 06:00:03 scan_drops Ack email sent to it@kigaliforces.rw
INFO 2026-03-22 06:00:03 scan_drops scan_drops complete — new=1 skipped=3 invalid=0
```

---

## SFTP Server Provisioning

SFTP file transfer is **out of scope** for this portal; the portal only indexes
files already on disk. Below are the steps to set up the SFTP server:

### 1. Install and configure OpenSSH (Ubuntu/Debian)

```bash
sudo apt-get install openssh-server
```

### 2. Create the chroot group

```bash
sudo groupadd sftpusers
```

Add to `/etc/ssh/sshd_config`:

```
Match Group sftpusers
    ChrootDirectory /data/emr_drops/%u
    ForceCommand internal-sftp
    AllowTcpForwarding no
    X11Forwarding no
```

### 3. Provision a new facility

For each new facility (e.g. code `KFH`):

```bash
# Create OS user (SFTP username = facility code lowercase)
sudo useradd -m -s /sbin/nologin -G sftpusers kfh
sudo passwd kfh                        # set SFTP password

# Create drop directory owned by root (chroot requirement)
sudo mkdir -p /data/emr_drops/KFH
sudo chown root:root /data/emr_drops/KFH
sudo chmod 755 /data/emr_drops/KFH

# Create uploads sub-dir writable by the facility user
sudo mkdir -p /data/emr_drops/KFH/uploads
sudo chown kfh:kfh /data/emr_drops/KFH/uploads
sudo chmod 755 /data/emr_drops/KFH/uploads

# Restart SSHD
sudo systemctl restart sshd
```

> **Important:** The `ChrootDirectory` must be owned by `root:root` with permissions
> `755`. The facility user can only write to the `uploads/` subdirectory.

### 4. Update the portal

After provisioning, update the `Facility` record in the portal:
- Set `sftp_provisioned = True`
- Communicate credentials to the facility IT officer

---

## Environment Variables

All variables are read from `backend/.env` via `django-environ`.

| Variable | Description | Default |
|---|---|---|
| `SECRET_KEY` | Django secret key | (required in prod) |
| `DEBUG` | `True` in dev, `False` in prod | `False` |
| `DATABASE_URL` | PostgreSQL connection string | — |
| `ALLOWED_HOSTS` | Comma-separated hostnames | `localhost` |
| `CORS_ALLOWED_ORIGINS` | Comma-separated frontend origins | `http://localhost:5173` |
| `EMAIL_HOST` | SMTP server hostname | `smtp.gmail.com` |
| `EMAIL_PORT` | SMTP port | `587` |
| `EMAIL_HOST_USER` | SMTP username | — |
| `EMAIL_HOST_PASSWORD` | SMTP password | — |
| `DEFAULT_FROM_EMAIL` | Sender address | `NHIC Portal <noreply@nhic.moh.gov.rw>` |
| `EMR_DROPS_BASE_DIR` | Base path for SFTP drop folders | `/data/emr_drops` |

---

## Production Deployment Notes

1. **Set `DEBUG=False`** and a strong `SECRET_KEY` in `.env`.

2. **Static files:** Run `python manage.py collectstatic` and serve `/static/`
   from Nginx. WhiteNoise handles this automatically when using Gunicorn.

3. **Gunicorn:**
   ```bash
   gunicorn nhic.wsgi:application --bind 0.0.0.0:8000 --workers 4
   ```

4. **Nginx config** (minimal):
   ```nginx
   server {
       listen 80;
       server_name portal.nhic.moh.gov.rw;

       location /api/ {
           proxy_pass http://127.0.0.1:8000;
           proxy_set_header Host $host;
           proxy_set_header X-Real-IP $remote_addr;
       }

       location /static/ {
           alias /path/to/nhic-portal/backend/staticfiles/;
       }

       location / {
           root /path/to/nhic-portal/frontend/dist;
           try_files $uri /index.html;
       }
   }
   ```

5. **Build frontend for production:**
   ```bash
   cd frontend && npm run build
   ```
   The output is in `frontend/dist/`.

6. **HTTPS:** Use Certbot / Let's Encrypt.

7. **Crontab:** See [Crontab Setup](#crontab-setup) above.

---

*Contact: hirwa.muzungu@moh.gov.rw — National Health Intelligence Center, Ministry of Health, Rwanda*
