#!/bin/bash
# Update Progress Script
# Appends a progress entry to claude-progress.txt

TIMESTAMP=$(date "+%Y-%m-%d %H:%M:%S")
PROGRESS_FILE="claude-progress.txt"

if [ -z "$1" ]; then
    echo "Usage: ./scripts/update-progress.sh \"What was done\""
    exit 1
fi

MESSAGE="$1"

# Get current feature
CURRENT_FEATURE=""
if [ -f "feature_list.json" ]; then
    CURRENT_FEATURE=$(cat feature_list.json | jq -r '.phases[].features[] | select(.status == "in_progress") | .name' | head -1)
fi

cat >> "$PROGRESS_FILE" << EOF

---

## $TIMESTAMP

**Feature:** $CURRENT_FEATURE

### What was done
$MESSAGE

EOF

echo "Progress updated: $PROGRESS_FILE"
