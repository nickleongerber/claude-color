#!/bin/bash
set -e

echo "╔════════════════════════════════════════════════════════════╗"
echo "║           Claude Color Development Setup                    ║"
echo "╚════════════════════════════════════════════════════════════╝"
echo ""

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

check_command() {
    if command -v $1 >/dev/null 2>&1; then
        echo -e "${GREEN}✓${NC} $1 found"
        return 0
    else
        echo -e "${RED}✗${NC} $1 not found"
        return 1
    fi
}

# 1. Check prerequisites
echo "Checking prerequisites..."
echo ""

MISSING=0

check_command node || MISSING=1
check_command npm || MISSING=1
check_command java || MISSING=1
check_command clojure || MISSING=1
check_command psql || MISSING=1
check_command claude || MISSING=1
check_command git || MISSING=1

echo ""

if [ $MISSING -eq 1 ]; then
    echo -e "${RED}Missing prerequisites. Please install them first:${NC}"
    echo "  - Node.js 20+: https://nodejs.org/"
    echo "  - Java JDK 21+: https://adoptium.net/"
    echo "  - Clojure CLI: https://clojure.org/guides/install_clojure"
    echo "  - PostgreSQL 15+: https://www.postgresql.org/download/"
    echo "  - Claude Code: curl -fsSL https://claude.ai/install.sh | bash"
    exit 1
fi

echo -e "${GREEN}All prerequisites found!${NC}"
echo ""

# 2. Initialize git if needed
if [ ! -d ".git" ]; then
    echo "Initializing git repository..."
    git init
    echo -e "${GREEN}✓${NC} Git initialized"
else
    echo -e "${GREEN}✓${NC} Git already initialized"
fi
echo ""

# 3. Initialize Penpot submodule
echo "Setting up Penpot submodule..."
if [ ! -f ".gitmodules" ]; then
    git submodule add https://github.com/penpot/penpot.git penpot
    echo -e "${GREEN}✓${NC} Penpot submodule added"
else
    git submodule update --init --recursive
    echo -e "${GREEN}✓${NC} Penpot submodule updated"
fi
echo ""

# 4. Install root dependencies
echo "Installing root dependencies..."
npm install
echo -e "${GREEN}✓${NC} Root dependencies installed"
echo ""

# 5. Install Electron dependencies
if [ -d "electron" ]; then
    echo "Installing Electron dependencies..."
    cd electron && npm install && cd ..
    echo -e "${GREEN}✓${NC} Electron dependencies installed"
    echo ""
fi

# 6. Install sidebar dependencies
if [ -d "sidebar" ]; then
    echo "Installing sidebar dependencies..."
    cd sidebar && npm install && cd ..
    echo -e "${GREEN}✓${NC} Sidebar dependencies installed"
    echo ""
fi

# 7. Install Penpot dependencies
echo "Installing Penpot dependencies..."
if [ -d "penpot/frontend" ]; then
    cd penpot/frontend && npm install && cd ../..
    echo -e "${GREEN}✓${NC} Penpot frontend dependencies installed"
fi
if [ -d "penpot/backend" ]; then
    cd penpot/backend && clojure -P && cd ../..
    echo -e "${GREEN}✓${NC} Penpot backend dependencies installed"
fi
echo ""

# 8. Setup database
echo "Setting up database..."
if psql -lqt | cut -d \| -f 1 | grep -qw penpot_dev; then
    echo -e "${GREEN}✓${NC} Database penpot_dev already exists"
else
    createdb penpot_dev
    echo -e "${GREEN}✓${NC} Database penpot_dev created"
fi
echo ""

# 9. Create .env file if not exists
if [ ! -f ".env" ]; then
    echo "Creating .env file..."
    cat > .env << 'EOF'
# Claude Color Development Environment
# Copy this to .env.local and fill in your values

# Required
ANTHROPIC_API_KEY=your-api-key-here

# Penpot
PENPOT_DATABASE_URI=postgresql://localhost/penpot_dev
PENPOT_BACKEND_PORT=6060
PENPOT_FRONTEND_PORT=3000

# Sidebar
SIDEBAR_PORT=3001

# Environment
NODE_ENV=development
EOF
    echo -e "${YELLOW}⚠${NC}  Created .env file - please add your ANTHROPIC_API_KEY"
else
    echo -e "${GREEN}✓${NC} .env file exists"
fi
echo ""

# 10. Make scripts executable
chmod +x scripts/*.sh 2>/dev/null || true
echo -e "${GREEN}✓${NC} Scripts made executable"
echo ""

echo "╔════════════════════════════════════════════════════════════╗"
echo "║                    Setup Complete!                          ║"
echo "╚════════════════════════════════════════════════════════════╝"
echo ""
echo "Next steps:"
echo "  1. Edit .env and add your ANTHROPIC_API_KEY"
echo "  2. Run: npm run dev"
echo ""
