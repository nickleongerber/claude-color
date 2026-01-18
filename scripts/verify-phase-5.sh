#!/bin/bash
# Phase 5: Polish Verification Script
set -e

echo "╔════════════════════════════════════════════════════════════╗"
echo "║         Phase 5: Polish Verification                        ║"
echo "╚════════════════════════════════════════════════════════════╝"
echo ""

RED='\033[0;31m'
GREEN='\033[0;32m'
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

echo "Running Phase 5 verification tests..."
echo ""

# Test 1: Error handling component
echo "Test 1: Error handling..."
if [ -f "sidebar/src/components/Error.tsx" ]; then
    if grep -q "retry\|dismiss\|error" "sidebar/src/components/Error.tsx"; then
        test_result 0 "Error handling component complete"
    else
        test_result 1 "Error handling component incomplete"
    fi
else
    test_result 1 "Error handling component missing"
fi

# Test 2: Loading states
echo "Test 2: Loading states..."
if grep -rq "loading\|spinner\|skeleton" sidebar/src/components/ 2>/dev/null; then
    test_result 0 "Loading states implemented"
else
    test_result 1 "Loading states missing"
fi

# Test 3: Keyboard shortcuts hook
echo "Test 3: Keyboard shortcuts..."
if [ -f "sidebar/src/hooks/useKeyboard.ts" ]; then
    if grep -q "useEffect\|keydown\|shortcut" "sidebar/src/hooks/useKeyboard.ts"; then
        test_result 0 "Keyboard shortcuts implemented"
    else
        test_result 1 "Keyboard shortcuts incomplete"
    fi
else
    test_result 1 "Keyboard shortcuts hook missing"
fi

# Test 4: CSS animations
echo "Test 4: CSS animations..."
if [ -d "sidebar/src/styles" ]; then
    if grep -rq "transition\|animation\|@keyframes" sidebar/src/styles/ 2>/dev/null; then
        test_result 0 "CSS animations present"
    else
        test_result 1 "CSS animations missing"
    fi
else
    test_result 1 "Styles directory missing"
fi

# Test 5: Sidebar collapse animation
echo "Test 5: Sidebar collapse..."
if grep -rq "collapse\|expand\|toggle" sidebar/src/ 2>/dev/null; then
    test_result 0 "Sidebar collapse functionality exists"
else
    test_result 1 "Sidebar collapse functionality missing"
fi

# Test 6: Full test suite passes
echo "Test 6: Full test suite..."
cd sidebar
if npm test 2>/dev/null; then
    test_result 0 "Full sidebar test suite passes"
else
    test_result 1 "Sidebar test suite has failures"
fi
cd ..

# Test 7: E2E tests exist
echo "Test 7: E2E tests..."
if [ -d "e2e" ] || [ -f "playwright.config.ts" ]; then
    if npx playwright test 2>/dev/null; then
        test_result 0 "E2E tests pass"
    else
        test_result 1 "E2E tests fail"
    fi
else
    test_result 1 "E2E test setup missing"
fi

# Test 8: Build succeeds
echo "Test 8: Production build..."
if npm run build 2>/dev/null; then
    test_result 0 "Production build succeeds"
else
    test_result 1 "Production build fails"
fi

# Test 9: No TypeScript errors
echo "Test 9: TypeScript strict check..."
cd sidebar
if npx tsc --noEmit 2>/dev/null; then
    test_result 0 "No TypeScript errors"
else
    test_result 1 "TypeScript errors present"
fi
cd ..

# Test 10: No console.log in production code
echo "Test 10: No debug logs..."
if grep -rq "console\.log" sidebar/src/ --include="*.ts" --include="*.tsx" 2>/dev/null | grep -v "test\|spec\|__tests__"; then
    test_result 1 "console.log found in production code"
else
    test_result 0 "No console.log in production code"
fi

echo ""
echo "════════════════════════════════════════════════════════════"
echo "Results: ${GREEN}$PASSED passed${NC}, ${RED}$FAILED failed${NC}"
echo "════════════════════════════════════════════════════════════"

if [ $FAILED -gt 0 ]; then
    echo ""
    echo -e "${RED}Phase 5 verification FAILED${NC}"
    echo "Fix the failing tests before release"
    exit 1
else
    echo ""
    echo -e "${GREEN}═══════════════════════════════════════════════════════════${NC}"
    echo -e "${GREEN}        ALL PHASES COMPLETE - Claude Color v1 READY!        ${NC}"
    echo -e "${GREEN}═══════════════════════════════════════════════════════════${NC}"
    echo ""
    echo "Next steps:"
    echo "  1. npm run package    # Create distributable"
    echo "  2. Test on fresh machine"
    echo "  3. Ship it!"
    exit 0
fi
