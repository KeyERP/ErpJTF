# Deployment Guide: VIS ERP System (Inventory Module Included)

This guide covers the deployment process for both the robust Node.js (+ MySQL) backend and the Vite+React frontend application.

## Prerequisites
- Node.js (v18 or higher recommended)
- MySQL / MariaDB (or PostgreSQL if modified)
- Server access with PM2 (for Backend production) and NGINX (for Frontend serving)

---

## 1. Backend Setup

### Installation
1. Navigate to the backend directory:
   \`\`\`bash
   cd Backend
   \`\`\`
2. Install dependencies:
   \`\`\`bash
   npm install
   \`\`\`

### Environment Configuration
1. Create a `.env` file from the sample or configure the following:
   \`\`\`env
   DB_ENABLED=true
   DB_HOST=192.168.2.9
   DB_PORT=3306
   DB_USER=vis_user
   DB_PASSWORD=your_secure_password
   DB_NAME=vis_erp_db
   PORT=8000
   
   JWT_SECRET=your_jwt_signing_key_here
   \`\`\`

### Execution
1. For development, use `npm run dev` (starts with nodemon usually).
2. For production, it is highly recommended to use **PM2**:
   \`\`\`bash
   npm install -g pm2
   pm2 start server.js --name "vis-erp-backend"
   pm2 save
   \`\`\`

---

## 2. Frontend Setup

### Installation
1. Navigate to the frontend directory:
   \`\`\`bash
   cd frontend
   \`\`\`
2. Install dependencies:
   \`\`\`bash
   npm install
   \`\`\`

### Configuration
Set the backend public URL in the frontend environment before building. Vite embeds
`VITE_*` values in the generated static assets, so rebuild and redeploy the frontend
after changing this value:
\`\`\`env
VITE_API_URL=https://erpjt.duckdns.org
\`\`\`

For this deployment, set the backend environment variable `FRONTEND_URL` to
`https://jtferp.com.lk` so the API allows browser requests from the frontend origin.
Do not put `/api/health` in `VITE_API_URL`; frontend API calls add their own `/api/...` paths.

### Building for Production
The frontend uses Vite. Run the build command to generate static files:
\`\`\`bash
npm run build
\`\`\`
This will output a `dist/` directory containing minified, optimized static assets.

### Serving with NGINX
Map an NGINX server block to serve the `dist/` folder and proxy API requests.

\`\`\`nginx
server {
    listen 80;
    server_name erp.yourdomain.com;

    # Serve React App
    location / {
        root /path/to/VIS_ERP_system/frontend/dist;
        index index.html;
        try_files $uri $uri/ /index.html;
    }

    # Proxy API Requests
    location /api/ {
        proxy_pass http://localhost:8000/api/;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }
}
\`\`\`

---

## 3. Post Deployment Best Practices
- Run `docs/inventory_sample_dataset.sql` against the database to initialize test values for presentation if needed.
- Monitor PM2 error logs via `pm2 logs`.
- Protect the `.env` database credentials properly by restricting root privileges.
