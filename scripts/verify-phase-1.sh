#!/bin/bash
# Phase 1: Foundation Verification Script
set -e

echo "╔════════════════════════════════════════════════════════════╗"
echo "║         Phase 1: Foundation Verification                    ║"
echo "╚════════════════════════════════════════════════════════════╝"
echo ""

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

PASSED=0
FAILED=0

test_result() {
    if [ $1 -eq 0 ]; then
        echo -e "${GREEN}✓ PASS${NC}: $2"
        ((PASSED++))
    else
        echo -e "${RED}✗ FAIL${NC}: $2"
        ((FAILED++))
    fi
}

echo "Running Phase 1 verification tests..."
echo ""

# Test 1: Electron directory exists with main.ts
echo "Test 1: Electron shell structure..."
if [ -f "electron/main.ts" ] && [ -f "electron/preload.ts" ] && [ -f "electron/package.json" ]; then
    test_result 0 "Electron shell files exist"
else
    test_result 1 "Electron shell files missing"
fi

# Test 2: Penpot submodule exists
echo "Test 2: Penpot submodule..."
if [ -d "penpot" ] && [ -f "penpot/frontend/package.json" ]; then
    test_result 0 "Penpot submodule present"
else
    test_result 1 "Penpot submodule missing or incomplete"
fi

# Test 3: Sidebar directory exists
echo "Test 3: Sidebar shell structure..."
if [ -f "sidebar/src/App.tsx" ] && [ -f "sidebar/package.json" ]; then
    test_result 0 "Sidebar shell files exist"
else
    test_result 1 "Sidebar shell files missing"
fi

# Test 4: Root package.json with scripts
echo "Test 4: Root package.json scripts..."
if [ -f "package.json" ]; then
    if grep -q '"dev"' package.json && grep -q '"build"' package.json; then
        test_result 0 "Root package.json has required scripts"
    else
        test_result 1 "Root package.json missing dev/build scripts"
    fi
else
    test_result 1 "Root package.json missing"
fi

# Test 5: Setup script exists and is executable
echo "Test 5: Setup script..."
if [ -x "scripts/setup.sh" ]; then
    test_result 0 "Setup script exists and executable"
else
    test_result 1 "Setup script missing or not executable"
fi

# Test 6: TypeScript compiles (if electron exists)
echo "Test 6: TypeScript compilation..."
if [ -d "electron" ]; then
    cd electron
    if npm run build 2>/dev/null; then
        test_result 0 "Electron TypeScript compiles"
    else
        test_result 1 "Electron TypeScript compilation failed"
    fi
    cd ..
else
    test_result 1 "Electron directory not found for compile test"
fi

# Test 7: Sidebar compiles
echo "Test 7: Sidebar compilation..."
if [ -d "sidebar" ]; then
    cd sidebar
    if npm run build 2>/dev/null; then
        test_result 0 "Sidebar TypeScript compiles"
    else
        test_result 1 "Sidebar TypeScript compilation failed"
    fi
    cd ..
else
    test_result 1 "Sidebar directory not found for compile test"
fi

# Test 8: Penpot frontend compiles (ClojureScript)
echo "Test 8: Penpot frontend compilation..."
if [ -d "penpot/frontend" ]; then
    cd penpot/frontend
    if npx shadow-cljs compile main 2>/dev/null; then
        test_result 0 "Penpot ClojureScript compiles"
    else
        test_result 1 "Penpot ClojureScript compilation failed"
    fi
    cd ../..
else
    test_result 1 "Penpot frontend not found"
fi

echo ""
echo "════════════════════════════════════════════════════════════"
echo "Results: ${GREEN}$PASSED passed${NC}, ${RED}$FAILED failed${NC}"
echo "════════════════════════════════════════════════════════════"

if [ $FAILED -gt 0 ]; then
    echo ""
    echo -e "${RED}Phase 1 verification FAILED${NC}"
    echo "Fix the failing tests before proceeding to Phase 2"
    exit 1
else
    echo ""
    echo -e "${GREEN}Phase 1 verification PASSED${NC}"
    echo "Ready to proceed to Phase 2: Bridge"
    exit 0
fi
