#!/bin/bash
set -e

echo "🚀 Starting CypherChat for DAWN Black Box..."

# Wait for PostgreSQL to be ready
echo "⏳ Waiting for PostgreSQL..."
until PGPASSWORD=$PGPASSWORD psql -h "db" -U "$PGUSER" -d "$PGDATABASE" -c '\q' 2>/dev/null; do
  echo "PostgreSQL is unavailable - sleeping"
  sleep 2
done

echo "✅ PostgreSQL is ready!"

# Run database migrations
echo "📊 Running database migrations..."
npm run db:push

echo "🎉 Database schema ready!"

# Start the application
echo "🌐 Starting CypherChat server..."
exec npm start
