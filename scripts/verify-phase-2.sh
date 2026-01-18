#!/bin/bash
# Phase 2: Bridge Verification Script
set -e

echo "╔════════════════════════════════════════════════════════════╗"
echo "║         Phase 2: Bridge Verification                        ║"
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

echo "Running Phase 2 verification tests..."
echo ""

# Test 1: Penpot commands documentation
echo "Test 1: Penpot commands documentation..."
if [ -f "docs/penpot-commands.md" ]; then
    test_result 0 "Penpot commands documented"
else
    test_result 1 "docs/penpot-commands.md missing"
fi

# Test 2: AI adapter ClojureScript exists
echo "Test 2: AI adapter layer..."
if [ -f "penpot/frontend/src/app/ai/adapter.cljs" ]; then
    # Check for ^:export annotations
    if grep -q "\^:export" "penpot/frontend/src/app/ai/adapter.cljs"; then
        test_result 0 "AI adapter with exports exists"
    else
        test_result 1 "AI adapter missing ^:export annotations"
    fi
else
    test_result 1 "AI adapter ClojureScript file missing"
fi

# Test 3: Bridge client TypeScript
echo "Test 3: Bridge client..."
if [ -f "sidebar/src/bridge/client.ts" ] && [ -f "sidebar/src/bridge/types.ts" ]; then
    test_result 0 "Bridge client files exist"
else
    test_result 1 "Bridge client files missing"
fi

# Test 4: Bridge types are complete
echo "Test 4: Bridge type definitions..."
if [ -f "sidebar/src/bridge/types.ts" ]; then
    if grep -q "getSelection" "sidebar/src/bridge/types.ts" && \
       grep -q "modifyShape" "sidebar/src/bridge/types.ts"; then
        test_result 0 "Bridge types define required methods"
    else
        test_result 1 "Bridge types incomplete"
    fi
else
    test_result 1 "Bridge types file missing"
fi

# Test 5: Composite actions support
echo "Test 5: Composite actions..."
if [ -f "penpot/frontend/src/app/ai/actions.cljs" ]; then
    if grep -q "ptk/reify" "penpot/frontend/src/app/ai/actions.cljs"; then
        test_result 0 "Composite actions use ptk/reify for undo"
    else
        test_result 1 "Composite actions missing proper undo support"
    fi
else
    test_result 1 "Composite actions file missing"
fi

# Test 6: Bridge unit tests exist and pass
echo "Test 6: Bridge unit tests..."
if [ -f "sidebar/src/bridge/__tests__/client.test.ts" ]; then
    cd sidebar
    if npm test -- --testPathPattern="bridge" 2>/dev/null; then
        test_result 0 "Bridge unit tests pass"
    else
        test_result 1 "Bridge unit tests fail"
    fi
    cd ..
else
    test_result 1 "Bridge unit tests missing"
fi

# Test 7: IPC channels defined
echo "Test 7: IPC channel definitions..."
if [ -f "electron/preload.ts" ]; then
    if grep -q "bridge" "electron/preload.ts"; then
        test_result 0 "IPC bridge channels defined"
    else
        test_result 1 "IPC bridge channels not defined in preload"
    fi
else
    test_result 1 "Preload file missing"
fi

echo ""
echo "════════════════════════════════════════════════════════════"
echo "Results: ${GREEN}$PASSED passed${NC}, ${RED}$FAILED failed${NC}"
echo "════════════════════════════════════════════════════════════"

if [ $FAILED -gt 0 ]; then
    echo ""
    echo -e "${RED}Phase 2 verification FAILED${NC}"
    echo "Fix the failing tests before proceeding to Phase 3"
    exit 1
else
    echo ""
    echo -e "${GREEN}Phase 2 verification PASSED${NC}"
    echo "Ready to proceed to Phase 3: Agent"
    exit 0
fi
