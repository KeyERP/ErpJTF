# Public URL Setup Guide (VIS ERP System)

This guide explains step by step how to run the **VIS ERP** project on your own laptop and expose both the Frontend and Backend through **one public HTTPS URL** with a custom name—without `400`, `404`, or `502 Bad Gateway` errors.

> **Important:** The public URL runs from **your** laptop. Your laptop must stay turned on, awake, and connected to the internet while anyone accesses the link.

---

## What Is Already Pre-Configured in This Project

If this project folder was copied from the working setup, these changes are already in place:
- **`Frontend/vite.config.ts`**:
  - `host: "0.0.0.0"` (accepts IPv4 and IPv6 connections cleanly)
  - `allowedHosts: true` (prevents Vite from blocking external tunnel domains)
  - `/api` proxy forwarding to `http://localhost:8000` with `changeOrigin: true` for both `server` and `preview`
- **Frontend report exports** (`Frontend/src/pages/reports/*.tsx`): Updated to use relative `/api/...` URLs instead of hardcoded `http://localhost:8000`.

---

## Step 1: Prerequisites & First-Time Setup

1. **Install Node.js (LTS)** if not already installed (`node -v` and `npm -v` should work in PowerShell/Terminal).
2. **Install & open XAMPP** (for MySQL).
3. **Install dependencies** (skip if `node_modules` was copied and works, or run if you see missing-module errors):
   ```powershell
   cd c:\ERP_Project
   npm --prefix Backend install
   npm --prefix Frontend install
   ```
   *(Replace `c:\ERP_Project` with wherever you placed the copied folder.)*

---

## Step 2: Start MySQL (XAMPP) & Verify Database

1. Open **XAMPP Control Panel**.
2. Click **Start** next to **MySQL** (port `3306`).
3. Make sure the database `vis_erp_db` exists in phpMyAdmin (`http://localhost/phpmyadmin`):
   - If you do not have `vis_erp_db` yet, create a database named `vis_erp_db` and import `scripts\db\vis_erp_db.sql`.
4. Check `Backend\.env` and confirm it matches your XAMPP MySQL settings:
   ```env
   DB_ENABLED=true
   DB_HOST=localhost
   DB_PORT=3306
   DB_USER=root
   DB_PASSWORD=
   DB_NAME=vis_erp_db

   PORT=8000
   ```
   *(If you want to test without MySQL, set `DB_ENABLED=false` to use the JSON fallback.)*

---

## Step 3: Start the Backend Server (Terminal 1)

Open **PowerShell #1** in the project root folder:

```powershell
cd c:\ERP_Project
npm --prefix Backend start
```

Wait until you see:
```text
✅ VIS ERP Backend running on http://localhost:8000
✅ MySQL connected
```

Keep **PowerShell #1** open.

---

## Step 4: Build & Start the Bundled Frontend Server (Terminal 2)

> **Why build + `vite preview` instead of `npm run dev`?**
> Localtunnel's free public relay limits each tunnel to **2 concurrent connections**. `npm run dev` sends 100+ separate `.tsx` module requests at once, which overflows that limit and causes `502 (Bad Gateway)` blank pages. Building the production bundle reduces the initial load to just a few static files so it loads cleanly every time.

Open **PowerShell #2** in the project root folder:

```powershell
cd c:\ERP_Project\Frontend
npx vite build
npx vite preview --port 5174
```

Wait until you see:
```text
  ➜  Local:   http://localhost:5174/
  ➜  Network: http://<your-local-ip>:5174/
```

> **Note:** If port `5174` is already in use, Vite may pick another port (like `5175`). Check the exact port printed next to `Local:` and use that same port in Step 5.

Verify the local frontend + backend proxy before opening the tunnel (optional quick check in a separate terminal):
```powershell
Invoke-RestMethod -Uri "http://127.0.0.1:5174/api/health"
```
Expected response: `ok: True`, `message: Frontend ↔ Backend connected ✅`.

Keep **PowerShell #2** open.

---

## Step 5: Expose Your Custom Public URL

Choose **Option A** (free, no domain needed, uses `*.loca.lt`) or **Option B** (requires your own domain name on Cloudflare).

### Option A: Localtunnel with a Custom Subdomain (`https://<your-name>.loca.lt`)

Open **PowerShell #3** and pick a **unique** custom name (lowercase letters, numbers, and hyphens only—for example `vis-erp-rahul` or `my-company-erp-2026`):

```powershell
npx --yes localtunnel --port 5174 --subdomain your-custom-name
```

> **Important:**
> - **Do NOT add `--local-host 127.0.0.1`.** Vite is already configured with `host: "0.0.0.0"` and `allowedHosts: true`; adding `--local-host` enables Localtunnel's header-rewrite stream, which can cause `400` and `502` errors on parallel requests.
> - **Check the URL printed by Localtunnel.** If `your-custom-name` is already taken by someone else on `loca.lt`, Localtunnel will print a random URL instead. If that happens, press `Ctrl + C` and try a more unique name (e.g., `vis-erp-yourname-01`).

Once it prints:
```text
your url is: https://your-custom-name.loca.lt
```
Keep **PowerShell #3** open.

#### First-Time Tunnel Password Prompt (`511` Page)
The first time a phone or another laptop opens `https://your-custom-name.loca.lt`, Localtunnel shows a **Tunnel Password** reminder page:
1. On **your laptop** (the one running Localtunnel), run this command in a terminal or open it in your browser:
   ```powershell
   Invoke-RestMethod -Uri "https://loca.lt/mytunnelpassword"
   ```
   *(Or visit `https://loca.lt/mytunnelpassword` on your laptop.)*
2. It will display your public IPv4 address (for example `xxx.xxx.xxx.xxx`).
3. Give that IP address to anyone testing the link—they enter it once on the Localtunnel page and click **Click to Submit** to unlock the app.

---

### Option B: Permanent Custom Domain (`https://erp.yourdomain.com`) via Cloudflare Tunnel

If you own a real domain name (for example `yourdomain.com`) managed in Cloudflare DNS and want a permanent URL with **no** tunnel password screen and **no** 2-connection limit:

1. Install `cloudflared` (Windows):
   ```powershell
   winget install --id Cloudflare.cloudflared
   ```
2. Log in and link your Cloudflare account:
   ```powershell
   cloudflared tunnel login
   ```
3. Create a named tunnel and route your custom domain to it:
   ```powershell
   cloudflared tunnel create vis-erp
   cloudflared tunnel route dns vis-erp erp.yourdomain.com
   ```
4. Run the tunnel pointing to your Frontend preview port:
   ```powershell
   cloudflared tunnel run --url http://127.0.0.1:5174 vis-erp
   ```
5. Open `https://erp.yourdomain.com` from any device.

---

## Step 6: Whenever You Edit Frontend Code

Because `vite preview` serves the compiled `Frontend/dist` folder, if you make changes to any file in `Frontend/src/`:
1. Stop `vite preview` in **PowerShell #2** (`Ctrl + C`).
2. Rebuild and restart:
   ```powershell
   npx vite build
   npx vite preview --port 5174
   ```
*(Backend edits only require restarting **PowerShell #1**.)*

---

## Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| Blank page + `502 Bad Gateway` on `.tsx` files | Running `npm run dev` instead of bundled `vite preview` | Stop dev server, run `npx vite build` then `npx vite preview --port 5174`. |
| `HTTP ERROR 400` or `502` on Localtunnel | Passed `--local-host`, or Frontend isn't running on that port | Remove `--local-host` and make sure `npx vite preview --port 5174` is running on the exact same port passed to `localtunnel --port`. |
| `404` from `loca.lt` | Localtunnel stopped or disconnected | Restart `npx --yes localtunnel --port 5174 --subdomain your-custom-name` in **PowerShell #3**. |
| Tunnel password screen appears | Normal Localtunnel security check for new visitors | On the host laptop, get the IP from `https://loca.lt/mytunnelpassword` and submit it on that page. |
| Subdomain gave a random URL instead | Someone else on `loca.lt` is currently using that subdomain | Stop Localtunnel (`Ctrl + C`) and pick a more unique `--subdomain` name. |
| API calls fail / login doesn't work | Backend (`8000`) or XAMPP MySQL (`3306`) is stopped | Check **PowerShell #1** and XAMPP Control Panel, then test `https://your-custom-name.loca.lt/api/health` and `/api/db-health`. |
| `Blocked request. This host is not allowed.` | `allowedHosts: true` missing from `Frontend/vite.config.ts` | Ensure both `server` and `preview` in `Frontend/vite.config.ts` have `allowedHosts: true`. |
