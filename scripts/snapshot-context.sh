#!/bin/bash
# Context Snapshot Script
# Creates a snapshot of current implementation state for context preservation

TIMESTAMP=$(date "+%Y-%m-%d %H:%M:%S")
SNAPSHOT_FILE="context-snapshot.md"

echo "Creating context snapshot..."

cat > "$SNAPSHOT_FILE" << EOF
# Context Snapshot - $TIMESTAMP

> Use this to quickly restore context in a new session

## Current State

### Active Phase
EOF

# Get current phase from feature_list.json
if [ -f "feature_list.json" ]; then
    CURRENT_PHASE=$(cat feature_list.json | jq -r '.phases[] | select(.features[].status == "in_progress") | .name' | head -1)
    if [ -z "$CURRENT_PHASE" ]; then
        CURRENT_PHASE=$(cat feature_list.json | jq -r '.phases[] | select(.status == "pending") | .name' | head -1)
        echo "**Phase:** $CURRENT_PHASE (not started)" >> "$SNAPSHOT_FILE"
    else
        echo "**Phase:** $CURRENT_PHASE (in progress)" >> "$SNAPSHOT_FILE"
    fi
fi

cat >> "$SNAPSHOT_FILE" << EOF

### Current Feature
EOF

# Get current feature
if [ -f "feature_list.json" ]; then
    CURRENT_FEATURE=$(cat feature_list.json | jq -r '.phases[].features[] | select(.status == "in_progress") | "\(.id): \(.name)"' | head -1)
    if [ -z "$CURRENT_FEATURE" ]; then
        CURRENT_FEATURE=$(cat feature_list.json | jq -r '.phases[].features[] | select(.status == "pending") | "\(.id): \(.name)"' | head -1)
        echo "**Next:** $CURRENT_FEATURE" >> "$SNAPSHOT_FILE"
    else
        echo "**Working on:** $CURRENT_FEATURE" >> "$SNAPSHOT_FILE"
    fi
fi

cat >> "$SNAPSHOT_FILE" << EOF

### Feature Status Summary
EOF

# Feature status summary
if [ -f "feature_list.json" ]; then
    PASSING=$(cat feature_list.json | jq '[.phases[].features[] | select(.status == "passing")] | length')
    IN_PROGRESS=$(cat feature_list.json | jq '[.phases[].features[] | select(.status == "in_progress")] | length')
    PENDING=$(cat feature_list.json | jq '[.phases[].features[] | select(.status == "pending")] | length')
    FAILING=$(cat feature_list.json | jq '[.phases[].features[] | select(.status == "failing")] | length')

    echo "- Passing: $PASSING" >> "$SNAPSHOT_FILE"
    echo "- In Progress: $IN_PROGRESS" >> "$SNAPSHOT_FILE"
    echo "- Pending: $PENDING" >> "$SNAPSHOT_FILE"
    echo "- Failing: $FAILING" >> "$SNAPSHOT_FILE"
fi

cat >> "$SNAPSHOT_FILE" << EOF

## Files Changed Recently

\`\`\`
EOF

# Recent git changes
if [ -d ".git" ]; then
    git diff --name-only HEAD~5 2>/dev/null >> "$SNAPSHOT_FILE" || echo "(no recent commits)" >> "$SNAPSHOT_FILE"
else
    echo "(git not initialized)" >> "$SNAPSHOT_FILE"
fi

cat >> "$SNAPSHOT_FILE" << EOF
\`\`\`

## Recent Progress Log

\`\`\`
EOF

# Last 30 lines of progress
if [ -f "claude-progress.txt" ]; then
    tail -30 claude-progress.txt >> "$SNAPSHOT_FILE"
else
    echo "(no progress log)" >> "$SNAPSHOT_FILE"
fi

cat >> "$SNAPSHOT_FILE" << EOF
\`\`\`

## Blockers / Issues

EOF

# Issues if file exists
if [ -f "issues.md" ]; then
    cat issues.md >> "$SNAPSHOT_FILE"
else
    echo "_No documented blockers_" >> "$SNAPSHOT_FILE"
fi

cat >> "$SNAPSHOT_FILE" << EOF

## Quick Commands

\`\`\`bash
# Check current state
cat feature_list.json | jq '.phases[] | {name, features: [.features[] | select(.status != "passing") | {id, status}]}'

# Run current phase verification
./scripts/verify-phase-X.sh  # Replace X with current phase number

# Update feature status
# Edit feature_list.json and change status field

# Start development
npm run dev
\`\`\`

## Resume Instructions

1. Read this file
2. Read CLAUDE.md for full context
3. Check feature_list.json for current feature
4. Continue implementation from where we left off
EOF

echo "Snapshot created: $SNAPSHOT_FILE"
echo ""
cat "$SNAPSHOT_FILE"
