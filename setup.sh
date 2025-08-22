#!/bin/bash

echo "🚀 Setting up AD-DIS-KYC project..."

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js 18+ first."
    exit 1
fi

# Check Node.js version
NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
    echo "❌ Node.js version 18+ is required. Current version: $(node -v)"
    exit 1
fi

echo "✅ Node.js version: $(node -v)"

# Install dependencies
echo "📦 Installing dependencies..."
npm install

# Check if .env file exists
if [ ! -f .env ]; then
    echo "📝 Creating .env file..."
    cat > .env << EOF
# Database
DATABASE_URL="postgresql://username:password@localhost:5432/ad_dis_kyc"

# Stack Auth Configuration
STACK_PROJECT_ID="your-stack-project-id"
STACK_SECRET_SERVER_KEY="your-stack-secret-key"
STACK_PUBLISHABLE_CLIENT_KEY="your-stack-publishable-key"

# Application
PORT=3000
NODE_ENV=development
VERIFICATION_CALLBACK_URL="https://your-domain.com/verify"

# JWT
JWT_SECRET="your-jwt-secret-key"
EOF
    echo "⚠️  Please update the .env file with your actual configuration values"
else
    echo "✅ .env file already exists"
fi

# Generate Prisma client
echo "🔧 Generating Prisma client..."
npm run prisma:generate

# Check if database is accessible
echo "🔍 Checking database connection..."
if npm run prisma:migrate -- --dry-run &> /dev/null; then
    echo "✅ Database connection successful"
    
    # Run migrations
    echo "🗄️  Running database migrations..."
    npm run prisma:migrate
    
    # Seed database
    echo "🌱 Seeding database..."
    npm run prisma:seed
else
    echo "⚠️  Database connection failed. Please check your DATABASE_URL in .env"
    echo "💡 You can run migrations later with: npm run prisma:migrate"
fi

# Type checking
echo "🔍 Running TypeScript type check..."
npm run type-check

if [ $? -eq 0 ]; then
    echo "✅ TypeScript compilation successful"
else
    echo "⚠️  TypeScript compilation failed. Please check for type errors."
fi

echo ""
echo "🎉 Setup completed!"
echo ""
echo "📋 Next steps:"
echo "1. Update your .env file with actual configuration values"
echo "2. Start the development server: npm run dev"
echo "3. Access API documentation: http://localhost:3000/api-docs"
echo "4. Check health endpoint: http://localhost:3000/health"
echo ""
echo "🚀 Happy coding!" 