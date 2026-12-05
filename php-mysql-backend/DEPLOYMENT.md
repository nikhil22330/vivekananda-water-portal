# Deployment Guide — Swami Vivekanand Pani Vapar Sanstha Portal

## Option A: Cloud Run / Node.js + Firebase (Currently Running Live)
1. Configure `DATA_ENCRYPTION_KEY` (64-character hex string) in environment secrets for persistent AES-256-GCM encryption of Aadhaar & Date of Birth across restarts.
2. Build and start:
   ```bash
   npm install
   npm run build
   npm start
   ```
3. Official A4 Marathi PDFs are generated via `POST /api/pdf/generate` with embedded `NotoSansDevanagari-Regular.ttf` and `NotoSansDevanagari-Bold.ttf` fonts for true selectable Marathi Unicode text.

## Option B: Traditional PHP 8.1+ / MySQL 8.0 Hosting (cPanel / VPS)
1. **Create MySQL Database**:
   ```bash
   mysql -u root -p < php-mysql-backend/schema.sql
   ```
2. **Create First Admin Account** (using PHP `password_hash` with `PASSWORD_ARGON2ID`):
   ```bash
   php -r "echo password_hash('CHANGE_THIS_STRONG_PASSWORD', PASSWORD_ARGON2ID) . PHP_EOL;"
   ```
   Insert the resulting hash into the `admins` table via prepared SQL.
3. **Configure Environment Variables** (Apache `SetEnv` or `.env` outside web root):
   - `DB_HOST=127.0.0.1`
   - `DB_NAME=svpvs_water_portal`
   - `DB_USER=svpvs_app_user`
   - `DB_PASS=<strong-password>`
   - `DATA_ENCRYPTION_KEY=<64-hex-chars>` (generate via `openssl rand -hex 32`)
4. **PDF Generation in PHP**:
   Install `mpdf/mpdf` via Composer (`composer require mpdf/mpdf`) and register `NotoSansDevanagari-Regular.ttf` & `NotoSansDevanagari-Bold.ttf` with `useOTL => 0xFF, useKashida => 75` for native Devanagari OpenType shaping.
5. **HTTPS & Data Security**:
   - Force HTTPS (TLS 1.2+) so `Secure; HttpOnly; SameSite=Strict` session cookies work properly.
   - Never log `$_POST['aadhaar']` or raw request bodies in access/error logs.
   - Schedule a monthly cron job to purge applications older than `institution_settings.retention_days`.
