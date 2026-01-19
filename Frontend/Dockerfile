FROM node:18-alpine AS build
WORKDIR /app

# Copy only frontend files using paths from root context
COPY Frontend/package*.json ./Frontend/
WORKDIR /app/Frontend
RUN npm ci

# Copy everything else from Frontend
COPY Frontend/ .
RUN npm run build

FROM nginx:alpine
# Copy from build stage using the correct subfolder paths
COPY --from=build /app/Frontend/dist /usr/share/nginx/html
COPY --from=build /app/Frontend/nginx.conf /etc/nginx/conf.d/default.conf

# Add entrypoint script to handle Railway's $PORT
COPY --from=build /app/Frontend/entrypoint.sh /entrypoint.sh
RUN chmod +x /entrypoint.sh

EXPOSE 8080
ENTRYPOINT ["/entrypoint.sh"]
