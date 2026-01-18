#!/bin/bash
# Phase 4: Intelligence Verification Script

# Don't exit on error - we want to run all tests
set +e

echo "╔════════════════════════════════════════════════════════════╗"
echo "║         Phase 4: Intelligence Verification                  ║"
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

echo "Running Phase 4 verification tests..."
echo "Project root: $PROJECT_ROOT"
echo ""

# Test 1: Hybrid mode classifier
echo "Test 1: Hybrid mode classifier..."
if [ -f "$PROJECT_ROOT/sidebar/src/agent/classifier.ts" ]; then
    if grep -q "direct\|suggest\|classify" "$PROJECT_ROOT/sidebar/src/agent/classifier.ts"; then
        test_result 0 "Mode classifier implemented"
    else
        test_result 1 "Mode classifier incomplete"
    fi
else
    test_result 1 "Mode classifier file missing"
fi

# Test 2: Preview component
echo "Test 2: Preview system..."
if [ -f "$PROJECT_ROOT/sidebar/src/components/Preview.tsx" ]; then
    if grep -q "accept\|reject\|preview" "$PROJECT_ROOT/sidebar/src/components/Preview.tsx"; then
        test_result 0 "Preview component implemented"
    else
        test_result 1 "Preview component incomplete"
    fi
else
    test_result 1 "Preview component missing"
fi

# Test 3: Preview ClojureScript support
echo "Test 3: Penpot preview integration..."
if [ -f "$PROJECT_ROOT/penpot/frontend/src/app/ai/preview.cljs" ]; then
    test_result 0 "Penpot preview integration exists"
else
    test_result 1 "Penpot preview integration missing"
fi

# Test 4: Design knowledge files
echo "Test 4: Design knowledge modules..."
KNOWLEDGE_COUNT=0
[ -f "$PROJECT_ROOT/knowledge/core/typography.md" ] && ((KNOWLEDGE_COUNT++))
[ -f "$PROJECT_ROOT/knowledge/core/color.md" ] && ((KNOWLEDGE_COUNT++))
[ -f "$PROJECT_ROOT/knowledge/core/layout.md" ] && ((KNOWLEDGE_COUNT++))
[ -f "$PROJECT_ROOT/knowledge/core/accessibility.md" ] && ((KNOWLEDGE_COUNT++))

if [ $KNOWLEDGE_COUNT -ge 3 ]; then
    test_result 0 "Design knowledge modules present ($KNOWLEDGE_COUNT/4)"
else
    test_result 1 "Design knowledge modules incomplete ($KNOWLEDGE_COUNT/4)"
fi

# Test 5: Prompts with knowledge injection
echo "Test 5: Knowledge injection in prompts..."
if [ -f "$PROJECT_ROOT/sidebar/src/agent/prompts.ts" ]; then
    if grep -q "typography\|color\|layout\|accessibility" "$PROJECT_ROOT/sidebar/src/agent/prompts.ts"; then
        test_result 0 "Design knowledge injected in prompts"
    else
        test_result 1 "Design knowledge not in prompts"
    fi
else
    test_result 1 "Prompts file missing"
fi

# Test 6: Generate mode UI
echo "Test 6: Generate mode..."
if [ -f "$PROJECT_ROOT/sidebar/src/components/Generate.tsx" ]; then
    if grep -q "variant\|generate" "$PROJECT_ROOT/sidebar/src/components/Generate.tsx"; then
        test_result 0 "Generate mode UI implemented"
    else
        test_result 1 "Generate mode UI incomplete"
    fi
else
    test_result 1 "Generate mode component missing"
fi

# Test 7: Critique mode UI
echo "Test 7: Critique mode..."
if [ -f "$PROJECT_ROOT/sidebar/src/components/Critique.tsx" ]; then
    if grep -q "issue\|critique\|suggestion" "$PROJECT_ROOT/sidebar/src/components/Critique.tsx"; then
        test_result 0 "Critique mode UI implemented"
    else
        test_result 1 "Critique mode UI incomplete"
    fi
else
    test_result 1 "Critique mode component missing"
fi

# Test 8: design_generate tool
echo "Test 8: design_generate tool..."
if [ -f "$PROJECT_ROOT/sidebar/src/tools/design-generate.ts" ]; then
    test_result 0 "design_generate tool exists"
else
    test_result 1 "design_generate tool missing"
fi

# Test 9: design_critique tool
echo "Test 9: design_critique tool..."
if [ -f "$PROJECT_ROOT/sidebar/src/tools/design-critique.ts" ]; then
    test_result 0 "design_critique tool exists"
else
    test_result 1 "design_critique tool missing"
fi

# Test 10: Chat uses classifier
echo "Test 10: Chat integrates classifier..."
if grep -q "classifyRequest\|ActionMode" "$PROJECT_ROOT/sidebar/src/components/Chat.tsx"; then
    test_result 0 "Chat integrates classifier"
else
    test_result 1 "Chat does not integrate classifier"
fi

echo ""
echo "════════════════════════════════════════════════════════════"
echo -e "Results: ${GREEN}$PASSED passed${NC}, ${RED}$FAILED failed${NC}"
echo "════════════════════════════════════════════════════════════"

if [ $FAILED -gt 0 ]; then
    echo ""
    echo -e "${RED}Phase 4 verification FAILED${NC}"
    echo "Fix the failing tests before proceeding to Phase 5"
    exit 1
else
    echo ""
    echo -e "${GREEN}Phase 4 verification PASSED${NC}"
    echo "Ready to proceed to Phase 5: Polish"
    exit 0
fi
