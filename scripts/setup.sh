#!/bin/bash
set -e

echo "🚀 AgentFlow Setup"
echo "==================="

# Check for Node.js
if ! command -v node &> /dev/null; then
  echo "❌ Node.js is required. Install from https://nodejs.org"
  exit 1
fi

# Check for PostgreSQL
if ! command -v psql &> /dev/null; then
  echo "❌ PostgreSQL is required."
  echo "   macOS:   brew install postgresql@16 && brew services start postgresql@16"
  echo "   Ubuntu:  sudo apt install postgresql && sudo systemctl start postgresql"
  echo "   Windows: Download from https://www.postgresql.org/download/windows/"
  echo ""
  echo "   Or use Docker:"
  echo "   docker run -d --name agentflow-db -e POSTGRES_PASSWORD=postgres -p 5432:5432 postgres:16"
  exit 1
fi

# Create database if it doesn't exist
echo "📦 Creating database..."
psql -U postgres -tc "SELECT 1 FROM pg_database WHERE datname = 'agentflow'" | grep -q 1 || \
  psql -U postgres -c "CREATE DATABASE agentflow"

# Create .env if missing
if [ ! -f .env ]; then
  echo "📝 Creating .env file..."
  AUTH_SECRET=$(openssl rand -base64 32)
  ENCRYPTION_KEY=$(node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")
  cat > .env << EOF
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/agentflow?schema=public"
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="${AUTH_SECRET}"
AUTH_SECRET="${AUTH_SECRET}"
ENCRYPTION_KEY="${ENCRYPTION_KEY}"
EOF
  echo "   ✅ .env created with generated secrets"
else
  echo "   ⏭️  .env already exists"
fi

# Install dependencies
echo "📦 Installing dependencies..."
npm install

# Run migrations
echo "🗄️  Running database migrations..."
npx prisma migrate dev --name init

# Seed database
echo "🌱 Seeding database..."
npm run prisma:seed

echo ""
echo "✨ Setup complete!"
echo ""
echo "   Start the dev server:  npm run dev"
echo "   Open the app:          http://localhost:3000"
echo ""
echo "   Demo credentials:"
echo "   Email:    demo@agentflow.dev"
echo "   Password: Demo@12345!"
