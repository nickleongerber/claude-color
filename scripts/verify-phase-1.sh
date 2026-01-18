#!/bin/bash
# Phase 1: Foundation Verification Script

# Don't exit on error - we want to run all tests
set +e

echo "╔════════════════════════════════════════════════════════════╗"
echo "║         Phase 1: Foundation Verification                    ║"
echo "╚════════════════════════════════════════════════════════════╝"
echo ""

RED='\033[0;31m'
GREEN='\033[0;32m'
NC='\033[0m'

PASSED=0
FAILED=0

# Get project root
PROJECT_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$PROJECT_ROOT"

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
echo "Project root: $PROJECT_ROOT"
echo ""

# Test 1: Electron directory exists with main.ts
echo "Test 1: Electron shell structure..."
if [ -f "$PROJECT_ROOT/electron/src/main.ts" ] && [ -f "$PROJECT_ROOT/electron/src/preload.ts" ] && [ -f "$PROJECT_ROOT/electron/package.json" ]; then
    test_result 0 "Electron shell files exist"
else
    test_result 1 "Electron shell files missing"
fi

# Test 2: Penpot submodule exists
echo "Test 2: Penpot submodule..."
if [ -d "$PROJECT_ROOT/penpot" ] && [ -f "$PROJECT_ROOT/penpot/frontend/package.json" ]; then
    test_result 0 "Penpot submodule present"
else
    test_result 1 "Penpot submodule missing or incomplete"
fi

# Test 3: Sidebar directory exists
echo "Test 3: Sidebar shell structure..."
if [ -f "$PROJECT_ROOT/sidebar/src/App.tsx" ] && [ -f "$PROJECT_ROOT/sidebar/package.json" ]; then
    test_result 0 "Sidebar shell files exist"
else
    test_result 1 "Sidebar shell files missing"
fi

# Test 4: Root package.json with scripts
echo "Test 4: Root package.json scripts..."
if [ -f "$PROJECT_ROOT/package.json" ]; then
    if grep -q '"dev"' "$PROJECT_ROOT/package.json" && grep -q '"build"' "$PROJECT_ROOT/package.json"; then
        test_result 0 "Root package.json has required scripts"
    else
        test_result 1 "Root package.json missing dev/build scripts"
    fi
else
    test_result 1 "Root package.json missing"
fi

# Test 5: Setup script exists and is executable
echo "Test 5: Setup script..."
if [ -x "$PROJECT_ROOT/scripts/setup.sh" ]; then
    test_result 0 "Setup script exists and executable"
else
    test_result 1 "Setup script missing or not executable"
fi

# Test 6: Electron built files exist
echo "Test 6: Electron build..."
if [ -f "$PROJECT_ROOT/electron/dist/main.js" ] && [ -f "$PROJECT_ROOT/electron/dist/preload.js" ]; then
    test_result 0 "Electron TypeScript compiled"
else
    test_result 1 "Electron build files missing (run: cd electron && npm run build)"
fi

# Test 7: Sidebar built files exist
echo "Test 7: Sidebar build..."
if [ -f "$PROJECT_ROOT/sidebar/dist/index.html" ]; then
    test_result 0 "Sidebar built successfully"
else
    test_result 1 "Sidebar build files missing (run: cd sidebar && npm run build)"
fi

# Test 8: Renderer HTML exists
echo "Test 8: Renderer HTML..."
if [ -f "$PROJECT_ROOT/electron/renderer/index.html" ]; then
    test_result 0 "Renderer HTML exists"
else
    test_result 1 "Renderer HTML missing"
fi

echo ""
echo "════════════════════════════════════════════════════════════"
echo -e "Results: ${GREEN}$PASSED passed${NC}, ${RED}$FAILED failed${NC}"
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
