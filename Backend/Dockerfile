# Use official Node.js LTS
FROM node:18-alpine

# Set working directory
WORKDIR /app

# Copy and install dependencies
COPY package*.json ./
RUN npm install

# Copy all backend source code
COPY . .

# Expose backend port
EXPOSE 8000

# Start backend
CMD ["npm", "start"]
