# CypherChat - Containerized for DAWN Black Box
FROM node:20-slim

# Install PostgreSQL client and other dependencies
RUN apt-get update && apt-get install -y \
    postgresql-client \
    && rm -rf /var/lib/apt/lists/*

# Set working directory
WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies (include dev dependencies for drizzle-kit)
RUN npm ci

# Copy application files
COPY . .

# Build the application
RUN npm run build || true

# Copy and make entrypoint executable
COPY docker-entrypoint.sh /usr/local/bin/
RUN chmod +x /usr/local/bin/docker-entrypoint.sh

# Expose port
EXPOSE 5000

# Set environment variables
ENV NODE_ENV=production
ENV PORT=5000

# Health check - wait 60s for migrations to complete
HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --retries=3 \
  CMD node -e "require('http').get('http://localhost:5000/api/peers', (r) => process.exit(r.statusCode === 200 ? 0 : 1))"

# Use entrypoint script
ENTRYPOINT ["docker-entrypoint.sh"]
