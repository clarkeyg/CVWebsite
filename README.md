# CV Website

Personal portfolio site for **George Clarke**, plus the marketing site for
**[OptiFuelUK](https://apps.apple.com/gb/app/optifueluk/id6773123227)** and the
**GTC Web Studio** business site, all served from the same Flask app.

- **CV / portfolio**: a single-page site (hero, about, experience timeline,
  projects, contact) at `/`.
- **OptiFuelUK**: a static multi-page marketing site at `/OptiFuelUK/` for the
  iOS app that ranks UK petrol stations along your route by *true total cost*
  (fuel + the fuel burned on the detour).
- **GTC Web Studio**: a single-page marketing site at `/GTC/` for George's
  web-studio business, with a "free mockup" contact form whose enquiries are
  stored locally and (optionally) emailed. See [Contact form](#gtc-web-studio-contact-form).

Live at <https://github.com/clarkeyg/CVWebsite> · hosted privately behind a
reverse proxy.

## Tech stack

| Layer    | Choice                                              |
| -------- | --------------------------------------------------- |
| Backend  | Python 3.12, [Flask](https://flask.palletsprojects.com/) 3 |
| Frontend | Hand-written HTML/CSS/JS, [Google Fonts](https://fonts.google.com/) (Archivo on the home page) |
| Proxy    | Designed to sit behind nginx (uses Werkzeug `ProxyFix`) |

No build step, no frontend framework. Open the templates and edit.

## Project structure

```
.
├── app.py                       # Flask app: routes + wires up the modules below
├── analytics.py                 # Cookieless first-party analytics + /stats
├── gtc.py                       # GTC Web Studio site serving + contact-form backend
├── seo.py                       # /robots.txt + /sitemap.xml, generated per request
├── assets.py                    # Version-stamped CSS/JS URLs so deploys beat the cache
├── requirements.txt             # Pinned Python dependencies
├── .env.example                 # Documented environment variables
├── templates/
│   ├── index.html               # CV page markup (styles & scripts in static/)
│   └── stats.html               # Analytics dashboard
├── cv/                          # Source for the downloadable CV
│   ├── cv.html                  # The CV itself
│   ├── edit.py  edit.html       # Click-and-type editor: python3 cv/edit.py
│   └── build.sh                 # Prints cv.html to PDF with headless Chrome
├── static/
│   ├── css/style.css            # Page styles
│   ├── cv/George-Clarke-CV.pdf  # Built from cv/cv.html
│   ├── images/home/             # Full-screen scenes for the home page (WebP)
│   ├── images/stations.bin      # Petrol station positions and prices for the map
│   ├── images/work/             # Project screenshots (WebP)
│   └── javascript/cv_website_main.js   # Menu, count-ups, petrol station map
├── visuals/                     # Source for images/home/ and stations.bin (not served)
├── optifueluk/                  # Static OptiFuelUK marketing site
│   ├── index.html  features.html  faq.html
│   ├── site.css  site.js
│   └── assets/   (icons, App Store badge, shots/: device renders of real app screens)
└── gtc/                         # Static GTC Web Studio marketing site
    ├── index.html  site.css  site.js
    └── demo/cafe/               # "Maple Street" café demo (linked from Work)
        └── index.html  site.css  site.js
```

## Getting started

Requires Python 3.12+.

```bash
# 1. Clone
git clone https://github.com/clarkeyg/CVWebsite.git
cd CVWebsite

# 2. Create and activate a virtual environment
python3 -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate

# 3. Install dependencies
pip install -r requirements.txt

# 4. (Optional) configure environment, see .env.example
export SECRET_KEY="$(python -c 'import secrets; print(secrets.token_hex(32))')"
export FLASK_DEBUG=1               # local only

# 5. Run
python app.py
```

The site is then at <http://localhost:5000/> and OptiFuelUK at
<http://localhost:5000/OptiFuelUK/>.

## Configuration

All configuration is via environment variables (read directly from the
environment, so `.env` is **not** auto-loaded). See [`.env.example`](.env.example).

| Variable      | Default            | Purpose                                            |
| ------------- | ------------------ | -------------------------------------------------- |
| `SECRET_KEY`  | random per process | Flask session signing key. Set it so sessions survive restarts. |
| `FLASK_DEBUG` | off                | `1`/`true`/`yes` enables the debug server. Never in production. |
| `PORT`        | `5000`             | Port the app binds to.                             |
| `SITE_BASE_URL` | derived from request | Canonical origin (e.g. `https://example.com`) used for `<link rel=canonical>`, `og:url`, JSON-LD and the sitemap. Set it to pin one canonical hostname; leave unset to follow the request host. |

## Routes

| Method | Path                       | Description                          |
| ------ | -------------------------- | ------------------------------------ |
| GET    | `/`                        | CV / portfolio page                  |
| GET    | `/favicon.ico`             | Site icon (legacy location; real set in `static/icons/`) |
| GET    | `/OptiFuelUK/`             | OptiFuelUK landing page              |
| GET    | `/OptiFuelUK/<path>`       | OptiFuelUK pages & assets            |
| GET    | `/GTC/`                    | GTC Web Studio landing page          |
| GET    | `/GTC/demo/cafe/`          | "Maple Street" café demo (example build) |
| GET    | `/GTC/<path>`              | GTC Web Studio assets (site.css/js) & demo assets |
| POST   | `/GTC/contact`             | GTC contact-form submission (form-encoded) |
| GET    | `/gtc`, `/optifueluk`, … | Any casing of a section prefix → 301 to the canonical path |
| GET    | `/robots.txt`              | Crawl rules + sitemap pointer        |
| GET    | `/sitemap.xml`             | Sitemap of the public pages          |
| GET    | `/stats`                   | Analytics dashboard (public)         |

## GTC Web Studio contact form

The GTC site's "free mockup" form posts to `POST /GTC/contact`. Every enquiry is
written to a local SQLite database (`gtc.db`, gitignored) so **no lead is ever
lost**, and is also emailed when SMTP is configured.

- **Email is optional.** Set `SMTP_HOST` (and usually `SMTP_USER` /
  `SMTP_PASSWORD`) to have enquiries emailed to `CONTACT_TO`
  (default `clarkegeorge0509@gmail.com`). With `SMTP_HOST` unset, email is
  disabled and leads are stored only. See [`.env.example`](.env.example).
- **Anti-spam, no cookies or third parties:** a hidden honeypot field,
  strict server-side validation, and a per-IP rate limit (5 / hour). As with
  analytics, raw IPs are never stored — only a daily-salted hash used purely to
  rate-limit.

## Analytics

The app includes **built-in, cookieless, first-party analytics** ([`analytics.py`](analytics.py)).
Every HTML page view is recorded to a local SQLite database (`analytics.db`) via
an `after_request` hook, and surfaced on a dashboard at **`/stats`**.

**Privacy by design:** no cookies, no third parties, and **raw IPs are never
stored**. An IP is used only transiently to look up a country and to build a
unique-visitor hash salted with a secret that rotates daily (so it can't be
reversed or used to track across days). Because it's cookieless and anonymous,
no consent banner is required.

**What it captures:** views & unique visitors, a 30-day trend, top pages, top
referrers (where visitors came from), countries, browser / OS / device split,
an hour-of-day histogram, and recent visits.

**The dashboard:** `/stats` is public and needs no configuration — it shows
only aggregate page-view counts, no personal or sensitive data.

**Country stats (optional):** download a free MaxMind
[GeoLite2-Country](https://dev.maxmind.com/geoip/geolite2-free-geolocation-data)
`.mmdb` to the app directory (or point `GEOIP_DB` at it) and `pip install geoip2`.
Without it, countries show as "Unknown" and everything else works normally.

> The SQLite DB and the GeoIP file are gitignored — visitor data never enters the repo.

## Deployment

The site is designed to run **self-hosted behind a reverse proxy**: the app binds
to localhost, and the proxy terminates TLS and forwards to it.

```
Internet ──▶ nginx (TLS, HTTP/2) ──proxy_pass──▶ 127.0.0.1:5000 (this app)
```

The app trusts `X-Forwarded-Proto` / `X-Forwarded-Host` from one proxy hop
(`ProxyFix` in [`app.py`](app.py)), so generated URLs use HTTPS in production.

### 1. Run it with a production WSGI server

Use gunicorn, not the Flask/Werkzeug dev server (`python app.py`), in production:

```bash
pip install gunicorn
gunicorn --workers 2 --bind 127.0.0.1:5000 app:app
```

### 2. Keep it running with systemd

Example unit (`/etc/systemd/system/cvwebsite.service`) — dedicated unprivileged
user, localhost bind, basic sandboxing:

```ini
[Unit]
Description=CV Website
After=network.target

[Service]
User=cvweb
Group=cvweb
WorkingDirectory=/srv/CVWebsite
Environment=SECRET_KEY=change-me
ExecStart=/srv/CVWebsite/.venv/bin/gunicorn --workers 2 --bind 127.0.0.1:5000 app:app
Restart=on-failure
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=strict
ProtectHome=true
ReadWritePaths=/srv/CVWebsite

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl daemon-reload && sudo systemctl enable --now cvwebsite
```

### 3. nginx reverse proxy

```nginx
server {
    listen 443 ssl;
    server_name example.com;
    ssl_certificate     /path/to/fullchain.pem;
    ssl_certificate_key /path/to/privkey.pem;

    location / {
        proxy_pass http://127.0.0.1:5000;
        proxy_set_header Host              $host;
        proxy_set_header X-Forwarded-For   $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header X-Forwarded-Host  $host;
    }
}
server { listen 80; server_name example.com; return 301 https://$host$request_uri; }
```

### Production checklist

- [ ] Served by **gunicorn** (or similar) — never the Werkzeug dev server.
- [ ] Runs as a **dedicated non-root user**.
- [ ] App bound to **`127.0.0.1`** only; the proxy is the sole public entry point.
- [ ] `SECRET_KEY` set in the environment; `FLASK_DEBUG` unset.
- [ ] **TLS auto-renews** (e.g. certbot) so the cert can't silently expire.

### Deploying an update

```bash
cd /srv/CVWebsite && git pull
sudo systemctl restart cvwebsite      # picks up template/code changes
```

## Notes

- **No frontend build step.** Edit `templates/index.html` (markup),
  `static/css/style.css` (styling) and `static/javascript/cv_website_main.js`
  (behaviour) directly.
- **One runtime CDN** is used: Google Fonts.
  It degrades gracefully offline; self-host the fonts if you need the site to
  work fully air-gapped.

## License & use

Personal project. Code is public for reference; the CV content, branding, and
OptiFuelUK assets are not licensed for reuse.
