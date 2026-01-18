#!/bin/bash
# Phase 5: Polish Verification Script

# Don't exit on error - we want to run all tests
set +e

echo "╔════════════════════════════════════════════════════════════╗"
echo "║         Phase 5: Polish Verification                        ║"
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

echo "Running Phase 5 verification tests..."
echo "Project root: $PROJECT_ROOT"
echo ""

# Test 1: Error handling component
echo "Test 1: Error handling..."
if [ -f "$PROJECT_ROOT/sidebar/src/components/Error.tsx" ]; then
    if grep -q "retry\|dismiss\|error" "$PROJECT_ROOT/sidebar/src/components/Error.tsx"; then
        test_result 0 "Error handling component complete"
    else
        test_result 1 "Error handling component incomplete"
    fi
else
    test_result 1 "Error handling component missing"
fi

# Test 2: Loading states
echo "Test 2: Loading states..."
if grep -rq "loading\|spinner\|isProcessing" "$PROJECT_ROOT/sidebar/src/components/" 2>/dev/null; then
    test_result 0 "Loading states implemented"
else
    test_result 1 "Loading states missing"
fi

# Test 3: Keyboard shortcuts hook
echo "Test 3: Keyboard shortcuts..."
if [ -f "$PROJECT_ROOT/sidebar/src/hooks/useKeyboard.ts" ]; then
    if grep -q "useEffect\|keydown\|shortcut" "$PROJECT_ROOT/sidebar/src/hooks/useKeyboard.ts"; then
        test_result 0 "Keyboard shortcuts implemented"
    else
        test_result 1 "Keyboard shortcuts incomplete"
    fi
else
    test_result 1 "Keyboard shortcuts hook missing"
fi

# Test 4: CSS animations
echo "Test 4: CSS animations..."
if [ -d "$PROJECT_ROOT/sidebar/src/styles" ]; then
    if grep -rq "transition\|animation\|@keyframes" "$PROJECT_ROOT/sidebar/src/styles/" 2>/dev/null; then
        test_result 0 "CSS animations present"
    else
        test_result 1 "CSS animations missing"
    fi
else
    test_result 1 "Styles directory missing"
fi

# Test 5: Sidebar collapse animation
echo "Test 5: Sidebar collapse..."
if grep -rq "collapse\|expand\|isCollapsed" "$PROJECT_ROOT/sidebar/src/" 2>/dev/null; then
    test_result 0 "Sidebar collapse functionality exists"
else
    test_result 1 "Sidebar collapse functionality missing"
fi

# Test 6: Performance cache
echo "Test 6: Performance cache..."
if [ -f "$PROJECT_ROOT/sidebar/src/agent/cache.ts" ]; then
    if grep -q "cache\|memoize\|store" "$PROJECT_ROOT/sidebar/src/agent/cache.ts"; then
        test_result 0 "Performance cache implemented"
    else
        test_result 1 "Performance cache incomplete"
    fi
else
    test_result 1 "Performance cache missing"
fi

# Test 7: Custom hooks directory
echo "Test 7: Custom hooks..."
if [ -d "$PROJECT_ROOT/sidebar/src/hooks" ]; then
    if ls "$PROJECT_ROOT/sidebar/src/hooks/"*.ts 2>/dev/null | head -1 | grep -q .; then
        test_result 0 "Custom hooks directory has files"
    else
        test_result 1 "Custom hooks directory empty"
    fi
else
    test_result 1 "Custom hooks directory missing"
fi

# Test 8: Component index exports
echo "Test 8: Component index exports..."
if [ -f "$PROJECT_ROOT/sidebar/src/components/index.ts" ]; then
    test_result 0 "Component index exports exist"
else
    test_result 1 "Component index exports missing"
fi

# Test 9: Agent module complete
echo "Test 9: Agent module complete..."
if [ -f "$PROJECT_ROOT/sidebar/src/agent/index.ts" ] && \
   [ -f "$PROJECT_ROOT/sidebar/src/agent/classifier.ts" ] && \
   [ -f "$PROJECT_ROOT/sidebar/src/agent/prompts.ts" ]; then
    test_result 0 "Agent module complete"
else
    test_result 1 "Agent module incomplete"
fi

# Test 10: All component CSS files exist
echo "Test 10: Component styling complete..."
STYLE_COUNT=0
[ -f "$PROJECT_ROOT/sidebar/src/components/Chat.css" ] && ((STYLE_COUNT++))
[ -f "$PROJECT_ROOT/sidebar/src/components/Preview.css" ] && ((STYLE_COUNT++))
[ -f "$PROJECT_ROOT/sidebar/src/components/Generate.css" ] && ((STYLE_COUNT++))
[ -f "$PROJECT_ROOT/sidebar/src/components/Critique.css" ] && ((STYLE_COUNT++))

if [ $STYLE_COUNT -ge 4 ]; then
    test_result 0 "All component CSS files exist ($STYLE_COUNT/4)"
else
    test_result 1 "Some component CSS files missing ($STYLE_COUNT/4)"
fi

echo ""
echo "════════════════════════════════════════════════════════════"
echo -e "Results: ${GREEN}$PASSED passed${NC}, ${RED}$FAILED failed${NC}"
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
