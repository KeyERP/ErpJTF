#!/bin/sh
# Replace $PORT in Nginx config and start Nginx
sed -i "s/listen 80;/listen ${PORT:-80};/" /etc/nginx/conf.d/default.conf
exec nginx -g "daemon off;"
