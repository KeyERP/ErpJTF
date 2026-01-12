#!/bin/sh
echo "Starting Nginx on port ${PORT:-80}..."
sed -i "s/listen 80;/listen ${PORT:-80};/" /etc/nginx/conf.d/default.conf
echo "Nginx config (partial):"
head -n 20 /etc/nginx/conf.d/default.conf
exec nginx -g "daemon off;"
