#!/bin/sh
echo "Starting Nginx on port ${PORT:-8080}..."
# Replace port (searches for 'listen 80;' in nginx.conf)
sed -i "s/listen 80;/listen ${PORT:-8080};/" /etc/nginx/conf.d/default.conf
# Replace backend URL if provided
if [ -n "$BACKEND_URL" ]; then
  echo "Overriding Backend URL to: $BACKEND_URL"
  sed -i "s|set \$backend_service.*|set \$backend_service \"$BACKEND_URL\";|" /etc/nginx/conf.d/default.conf
fi
echo "Nginx config (partial):"
head -n 25 /etc/nginx/conf.d/default.conf
exec nginx -g "daemon off;"
