#!/bin/bash
# Phase 2: Bridge Verification Script

# Don't exit on error - we want to run all tests
set +e

echo "╔════════════════════════════════════════════════════════════╗"
echo "║         Phase 2: Bridge Verification                        ║"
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

echo "Running Phase 2 verification tests..."
echo "Project root: $PROJECT_ROOT"
echo ""

# Test 1: Penpot commands documentation exists
echo "Test 1: Penpot commands documentation..."
if [ -f "$PROJECT_ROOT/docs/penpot-commands.md" ]; then
    if grep -q "Shape Operations" "$PROJECT_ROOT/docs/penpot-commands.md" && \
       grep -q "Selection Operations" "$PROJECT_ROOT/docs/penpot-commands.md"; then
        test_result 0 "Penpot commands documented"
    else
        test_result 1 "Penpot commands doc incomplete"
    fi
else
    test_result 1 "Penpot commands documentation missing"
fi

# Test 2: AI Adapter ClojureScript file exists
echo "Test 2: AI Adapter (ClojureScript)..."
if [ -f "$PROJECT_ROOT/penpot/frontend/src/app/ai/adapter.cljs" ]; then
    if grep -q "defn.*get-selection" "$PROJECT_ROOT/penpot/frontend/src/app/ai/adapter.cljs" && \
       grep -q "defn.*create-rect" "$PROJECT_ROOT/penpot/frontend/src/app/ai/adapter.cljs" && \
       grep -q "defn.*update-shape" "$PROJECT_ROOT/penpot/frontend/src/app/ai/adapter.cljs"; then
        test_result 0 "AI Adapter ClojureScript created"
    else
        test_result 1 "AI Adapter missing key functions"
    fi
else
    test_result 1 "AI Adapter ClojureScript missing"
fi

# Test 3: AI Adapter added to shadow-cljs.edn
echo "Test 3: AI Adapter build configuration..."
if [ -f "$PROJECT_ROOT/penpot/frontend/shadow-cljs.edn" ]; then
    if grep -q "app.ai.adapter" "$PROJECT_ROOT/penpot/frontend/shadow-cljs.edn"; then
        test_result 0 "AI Adapter in shadow-cljs.edn"
    else
        test_result 1 "AI Adapter not in shadow-cljs.edn"
    fi
else
    test_result 1 "shadow-cljs.edn missing"
fi

# Test 4: Bridge TypeScript client exists
echo "Test 4: Bridge TypeScript client..."
if [ -f "$PROJECT_ROOT/sidebar/src/bridge/client.ts" ]; then
    if grep -q "export.*getSelection" "$PROJECT_ROOT/sidebar/src/bridge/client.ts" && \
       grep -q "export.*createRect" "$PROJECT_ROOT/sidebar/src/bridge/client.ts" && \
       grep -q "executeCommand" "$PROJECT_ROOT/sidebar/src/bridge/client.ts"; then
        test_result 0 "Bridge TypeScript client created"
    else
        test_result 1 "Bridge client missing key functions"
    fi
else
    test_result 1 "Bridge TypeScript client missing"
fi

# Test 5: Bridge types file exists
echo "Test 5: Bridge types..."
if [ -f "$PROJECT_ROOT/sidebar/src/bridge/types.ts" ]; then
    if grep -q "interface Shape" "$PROJECT_ROOT/sidebar/src/bridge/types.ts"; then
        test_result 0 "Bridge types defined"
    else
        test_result 1 "Bridge types incomplete"
    fi
else
    test_result 1 "Bridge types missing"
fi

# Test 6: Bridge React hook exists
echo "Test 6: Bridge React hook..."
if [ -f "$PROJECT_ROOT/sidebar/src/bridge/useBridge.ts" ]; then
    if grep -q "export.*useBridge" "$PROJECT_ROOT/sidebar/src/bridge/useBridge.ts"; then
        test_result 0 "Bridge React hook created"
    else
        test_result 1 "Bridge hook export missing"
    fi
else
    test_result 1 "Bridge React hook missing"
fi

# Test 7: Bridge index exports
echo "Test 7: Bridge module exports..."
if [ -f "$PROJECT_ROOT/sidebar/src/bridge/index.ts" ]; then
    test_result 0 "Bridge index exports exist"
else
    test_result 1 "Bridge index exports missing"
fi

# Test 8: Composite action support in adapter
echo "Test 8: Composite actions (ClojureScript)..."
if grep -q "start-transaction" "$PROJECT_ROOT/penpot/frontend/src/app/ai/adapter.cljs" && \
   grep -q "commit-transaction" "$PROJECT_ROOT/penpot/frontend/src/app/ai/adapter.cljs" && \
   grep -q "execute-batch" "$PROJECT_ROOT/penpot/frontend/src/app/ai/adapter.cljs"; then
    test_result 0 "Composite actions in adapter"
else
    test_result 1 "Composite actions missing in adapter"
fi

# Test 9: Composite action support in bridge client
echo "Test 9: Composite actions (TypeScript)..."
if grep -q "startTransaction" "$PROJECT_ROOT/sidebar/src/bridge/client.ts" && \
   grep -q "executeBatch" "$PROJECT_ROOT/sidebar/src/bridge/client.ts" && \
   grep -q "withTransaction" "$PROJECT_ROOT/sidebar/src/bridge/client.ts"; then
    test_result 0 "Composite actions in bridge client"
else
    test_result 1 "Composite actions missing in bridge"
fi

# Test 10: Preload has executeCommand
echo "Test 10: Electron preload bridge..."
if [ -f "$PROJECT_ROOT/electron/src/preload.ts" ]; then
    if grep -q "executeCommand" "$PROJECT_ROOT/electron/src/preload.ts"; then
        test_result 0 "Preload has executeCommand"
    else
        test_result 1 "Preload missing executeCommand"
    fi
else
    test_result 1 "Electron preload missing"
fi

# Test 11: Main process handles executeCommand
echo "Test 11: Main process bridge handler..."
if [ -f "$PROJECT_ROOT/electron/src/main.ts" ]; then
    if grep -q "bridge:executeCommand" "$PROJECT_ROOT/electron/src/main.ts"; then
        test_result 0 "Main process handles executeCommand"
    else
        test_result 1 "Main process missing executeCommand handler"
    fi
else
    test_result 1 "Electron main.ts missing"
fi

# Test 12: Renderer has bridge messaging
echo "Test 12: Renderer bridge messaging..."
if [ -f "$PROJECT_ROOT/electron/renderer/index.html" ]; then
    if grep -q "claude-color-command" "$PROJECT_ROOT/electron/renderer/index.html" && \
       grep -q "claude-color-response" "$PROJECT_ROOT/electron/renderer/index.html"; then
        test_result 0 "Renderer bridge messaging"
    else
        test_result 1 "Renderer missing bridge messaging"
    fi
else
    test_result 1 "Renderer HTML missing"
fi

echo ""
echo "════════════════════════════════════════════════════════════"
echo -e "Results: ${GREEN}$PASSED passed${NC}, ${RED}$FAILED failed${NC}"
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
