# Note: For this Dockerfile to work on Railway, 
# you MUST set the 'Root Directory' to /Frontend in Railway Settings.

FROM node:18-alpine AS build
WORKDIR /app

# Ensure we are copying the correct package files
COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html
COPY --from=build /app/nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
