#!/bin/bash
# Phase 3: Agent Verification Script

# Don't exit on error - we want to run all tests
set +e

echo "╔════════════════════════════════════════════════════════════╗"
echo "║         Phase 3: Agent Verification                         ║"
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

echo "Running Phase 3 verification tests..."
echo "Project root: $PROJECT_ROOT"
echo ""

# Test 1: Agent host file exists with SDK import
echo "Test 1: Agent host setup..."
if [ -f "$PROJECT_ROOT/electron/src/agent-host.ts" ]; then
    if grep -q "claude-agent-sdk\|@anthropic-ai" "$PROJECT_ROOT/electron/src/agent-host.ts"; then
        test_result 0 "Agent host with SDK integration exists"
    else
        test_result 1 "Agent host missing SDK import"
    fi
else
    test_result 1 "Agent host file missing"
fi

# Test 2: canvas_read tool in agent-host
echo "Test 2: canvas_read tool..."
if grep -q "canvas_read" "$PROJECT_ROOT/electron/src/agent-host.ts" && \
   grep -q "getSelectedShapes\|getShapeTree" "$PROJECT_ROOT/electron/src/agent-host.ts"; then
    test_result 0 "canvas_read tool implemented"
else
    test_result 1 "canvas_read tool missing or incomplete"
fi

# Test 3: canvas_modify tool in agent-host
echo "Test 3: canvas_modify tool..."
if grep -q "canvas_modify" "$PROJECT_ROOT/electron/src/agent-host.ts" && \
   grep -q "updateShape\|createRect\|deleteShape" "$PROJECT_ROOT/electron/src/agent-host.ts"; then
    test_result 0 "canvas_modify tool implemented"
else
    test_result 1 "canvas_modify tool missing or incomplete"
fi

# Test 4: canvas_style tool in agent-host
echo "Test 4: canvas_style tool..."
if grep -q "canvas_style" "$PROJECT_ROOT/electron/src/agent-host.ts" && \
   grep -q "setFill\|setStroke\|setShadow" "$PROJECT_ROOT/electron/src/agent-host.ts"; then
    test_result 0 "canvas_style tool implemented"
else
    test_result 1 "canvas_style tool missing or incomplete"
fi

# Test 5: Chat UI component
echo "Test 5: Chat UI..."
if [ -f "$PROJECT_ROOT/sidebar/src/components/Chat.tsx" ]; then
    if grep -q "useState\|useEffect" "$PROJECT_ROOT/sidebar/src/components/Chat.tsx" && \
       grep -q "Message" "$PROJECT_ROOT/sidebar/src/components/Chat.tsx"; then
        test_result 0 "Chat UI component implemented"
    else
        test_result 1 "Chat UI component incomplete"
    fi
else
    test_result 1 "Chat UI component missing"
fi

# Test 6: Streaming message display
echo "Test 6: Message streaming..."
if [ -f "$PROJECT_ROOT/sidebar/src/components/Chat.tsx" ]; then
    if grep -q "streamingContent\|onStreamChunk" "$PROJECT_ROOT/sidebar/src/components/Chat.tsx"; then
        test_result 0 "Streaming message support present"
    else
        test_result 1 "Streaming message support missing"
    fi
else
    test_result 1 "Cannot check streaming - Chat.tsx missing"
fi

# Test 7: Agent SDK in package.json
echo "Test 7: SDK dependency..."
if [ -f "$PROJECT_ROOT/electron/package.json" ]; then
    if grep -q "claude-agent-sdk\|@anthropic-ai" "$PROJECT_ROOT/electron/package.json"; then
        test_result 0 "Agent SDK in dependencies"
    else
        test_result 1 "Agent SDK not in dependencies"
    fi
else
    test_result 1 "Electron package.json missing"
fi

# Test 8: Main process agent handlers
echo "Test 8: Agent IPC handlers..."
if [ -f "$PROJECT_ROOT/electron/src/main.ts" ]; then
    if grep -q "agent:sendMessage" "$PROJECT_ROOT/electron/src/main.ts" && \
       grep -q "runAgentQuery" "$PROJECT_ROOT/electron/src/main.ts"; then
        test_result 0 "Agent IPC handlers configured"
    else
        test_result 1 "Agent IPC handlers not configured"
    fi
else
    test_result 1 "Main process file missing"
fi

# Test 9: Chat CSS exists
echo "Test 9: Chat styling..."
if [ -f "$PROJECT_ROOT/sidebar/src/components/Chat.css" ]; then
    if grep -q "message\|chat" "$PROJECT_ROOT/sidebar/src/components/Chat.css"; then
        test_result 0 "Chat CSS exists"
    else
        test_result 1 "Chat CSS incomplete"
    fi
else
    test_result 1 "Chat CSS missing"
fi

# Test 10: Agent initialization in main
echo "Test 10: Agent initialization..."
if grep -q "initializeAgentHost" "$PROJECT_ROOT/electron/src/main.ts" && \
   grep -q "setCanvasCommandExecutor" "$PROJECT_ROOT/electron/src/main.ts"; then
    test_result 0 "Agent initialization in main process"
else
    test_result 1 "Agent initialization missing"
fi

# Test 11: System prompt defined
echo "Test 11: Design system prompt..."
if grep -q "DESIGN_SYSTEM_PROMPT" "$PROJECT_ROOT/electron/src/agent-host.ts" && \
   grep -q "Typography\|Color\|Spacing" "$PROJECT_ROOT/electron/src/agent-host.ts"; then
    test_result 0 "Design system prompt defined"
else
    test_result 1 "Design system prompt missing"
fi

# Test 12: App integrates Chat
echo "Test 12: App integrates Chat..."
if grep -q "import.*Chat" "$PROJECT_ROOT/sidebar/src/App.tsx" && \
   grep -q "<Chat" "$PROJECT_ROOT/sidebar/src/App.tsx"; then
    test_result 0 "App integrates Chat component"
else
    test_result 1 "App does not integrate Chat"
fi

echo ""
echo "════════════════════════════════════════════════════════════"
echo -e "Results: ${GREEN}$PASSED passed${NC}, ${RED}$FAILED failed${NC}"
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
