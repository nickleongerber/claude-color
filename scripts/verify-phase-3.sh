#!/bin/bash
# Phase 3: Agent Verification Script
set -e

echo "╔════════════════════════════════════════════════════════════╗"
echo "║         Phase 3: Agent Verification                         ║"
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

echo "Running Phase 3 verification tests..."
echo ""

# Test 1: Agent host file exists
echo "Test 1: Agent host setup..."
if [ -f "electron/agent-host.ts" ]; then
    if grep -q "claude-agent-sdk\|@anthropic-ai" "electron/agent-host.ts"; then
        test_result 0 "Agent host with SDK integration exists"
    else
        test_result 1 "Agent host missing SDK import"
    fi
else
    test_result 1 "Agent host file missing"
fi

# Test 2: canvas_read tool
echo "Test 2: canvas_read tool..."
if [ -f "sidebar/src/tools/canvas-read.ts" ]; then
    if grep -q "getSelection\|getShapeTree" "sidebar/src/tools/canvas-read.ts"; then
        test_result 0 "canvas_read tool implemented"
    else
        test_result 1 "canvas_read tool incomplete"
    fi
else
    test_result 1 "canvas_read tool file missing"
fi

# Test 3: canvas_modify tool
echo "Test 3: canvas_modify tool..."
if [ -f "sidebar/src/tools/canvas-modify.ts" ]; then
    if grep -q "modifyShape\|applyChange" "sidebar/src/tools/canvas-modify.ts"; then
        test_result 0 "canvas_modify tool implemented"
    else
        test_result 1 "canvas_modify tool incomplete"
    fi
else
    test_result 1 "canvas_modify tool file missing"
fi

# Test 4: Chat UI component
echo "Test 4: Chat UI..."
if [ -f "sidebar/src/components/Chat.tsx" ]; then
    if grep -q "useState\|useEffect" "sidebar/src/components/Chat.tsx" && \
       grep -q "message" "sidebar/src/components/Chat.tsx"; then
        test_result 0 "Chat UI component implemented"
    else
        test_result 1 "Chat UI component incomplete"
    fi
else
    test_result 1 "Chat UI component missing"
fi

# Test 5: Streaming message display
echo "Test 5: Message streaming..."
if [ -f "sidebar/src/components/Chat.tsx" ]; then
    if grep -q "stream\|async\|await" "sidebar/src/components/Chat.tsx"; then
        test_result 0 "Streaming message support present"
    else
        test_result 1 "Streaming message support missing"
    fi
else
    test_result 1 "Cannot check streaming - Chat.tsx missing"
fi

# Test 6: Agent SDK in package.json
echo "Test 6: SDK dependency..."
if [ -f "electron/package.json" ]; then
    if grep -q "claude-agent-sdk\|@anthropic-ai" "electron/package.json"; then
        test_result 0 "Agent SDK in dependencies"
    else
        test_result 1 "Agent SDK not in dependencies"
    fi
else
    test_result 1 "Electron package.json missing"
fi

# Test 7: Tool tests exist and pass
echo "Test 7: Tool unit tests..."
if [ -f "sidebar/src/tools/__tests__/canvas-read.test.ts" ]; then
    cd sidebar
    if npm test -- --testPathPattern="tools" 2>/dev/null; then
        test_result 0 "Tool unit tests pass"
    else
        test_result 1 "Tool unit tests fail"
    fi
    cd ..
else
    test_result 1 "Tool unit tests missing"
fi

# Test 8: IPC for agent communication
echo "Test 8: Agent IPC channels..."
if [ -f "electron/main.ts" ]; then
    if grep -q "agent\|ipcMain" "electron/main.ts"; then
        test_result 0 "Agent IPC channels configured"
    else
        test_result 1 "Agent IPC channels not configured"
    fi
else
    test_result 1 "Main process file missing"
fi

echo ""
echo "════════════════════════════════════════════════════════════"
echo "Results: ${GREEN}$PASSED passed${NC}, ${RED}$FAILED failed${NC}"
echo "════════════════════════════════════════════════════════════"

if [ $FAILED -gt 0 ]; then
    echo ""
    echo -e "${RED}Phase 3 verification FAILED${NC}"
    echo "Fix the failing tests before proceeding to Phase 4"
    exit 1
else
    echo ""
    echo -e "${GREEN}Phase 3 verification PASSED${NC}"
    echo "Ready to proceed to Phase 4: Intelligence"
    exit 0
fi
