FROM node:18-alpine
WORKDIR /app

# Copy only backend files using paths from root context
COPY Backend/package*.json ./Backend/
WORKDIR /app/Backend
RUN npm install

# Copy everything else from Backend
COPY Backend/ .

EXPOSE 8000
CMD ["npm", "start"]
