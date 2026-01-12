#!/bin/sh
echo "Starting Nginx on port ${PORT:-8080}..."
# Replace port (searches for 'listen 80;' in nginx.conf)
sed -i "s/listen 80;/listen ${PORT:-8080};/" /etc/nginx/conf.d/default.conf
# Replace backend URL if provided
if [ -n "$BACKEND_URL" ]; then
  echo "Overriding Backend URL to: $BACKEND_URL"
  sed -i "s|set \$backend_service.*|set \$backend_service \"$BACKEND_URL\";|" /etc/nginx/conf.d/default.conf
  
  # Extract hostname for SSL SNI and Host header
  BACKEND_HOST=$(echo "$BACKEND_URL" | sed -e 's|^[^/]*//||' -e 's|/.*$||')
  echo "Setting backend hostname to: $BACKEND_HOST"
  sed -i "s|set \$backend_host.*|set \$backend_host \"$BACKEND_HOST\";|" /etc/nginx/conf.d/default.conf
  sed -i "s|proxy_ssl_name.*|proxy_ssl_name $BACKEND_HOST;|" /etc/nginx/conf.d/default.conf
fi
echo "Nginx config (partial):"
head -n 25 /etc/nginx/conf.d/default.conf
exec nginx -g "daemon off;"
