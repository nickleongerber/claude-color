#!/bin/bash
# Development Runner Script
# Starts all Claude Color development services

set -e

echo "╔════════════════════════════════════════════════════════════╗"
echo "║           Claude Color Development Environment              ║"
echo "╚════════════════════════════════════════════════════════════╝"
echo ""

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

# Change to project root
cd "$(dirname "$0")/.."

# Check if dependencies are installed
if [ ! -d "node_modules" ]; then
    echo -e "${YELLOW}Installing root dependencies...${NC}"
    npm install
fi

if [ ! -d "sidebar/node_modules" ]; then
    echo -e "${YELLOW}Installing sidebar dependencies...${NC}"
    cd sidebar && npm install && cd ..
fi

if [ ! -d "electron/node_modules" ]; then
    echo -e "${YELLOW}Installing electron dependencies...${NC}"
    cd electron && npm install && cd ..
fi

echo ""
echo -e "${GREEN}Starting development servers...${NC}"
echo ""
echo "Services:"
echo "  - Penpot Frontend: http://localhost:3000 (if running)"
echo "  - Sidebar:         http://localhost:3001"
echo "  - Electron:        Desktop app"
echo ""
echo "Press Ctrl+C to stop all services"
echo ""

# Start the development environment
npm run dev
