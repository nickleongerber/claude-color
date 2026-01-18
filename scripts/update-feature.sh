#!/bin/bash
# Update Feature Status Script
# Updates a feature status in feature_list.json

if [ -z "$1" ] || [ -z "$2" ]; then
    echo "Usage: ./scripts/update-feature.sh <feature-id> <status>"
    echo "  status: pending | in_progress | passing | failing"
    echo ""
    echo "Examples:"
    echo "  ./scripts/update-feature.sh p1-electron-shell in_progress"
    echo "  ./scripts/update-feature.sh p1-electron-shell passing"
    exit 1
fi

FEATURE_ID="$1"
NEW_STATUS="$2"

# Validate status
if [[ ! "$NEW_STATUS" =~ ^(pending|in_progress|passing|failing)$ ]]; then
    echo "Error: Invalid status '$NEW_STATUS'"
    echo "Valid statuses: pending, in_progress, passing, failing"
    exit 1
fi

# Check if jq is available
if ! command -v jq &> /dev/null; then
    echo "Error: jq is required but not installed"
    exit 1
fi

# Update the feature status
if [ -f "feature_list.json" ]; then
    # Create backup
    cp feature_list.json feature_list.json.bak

    # Update status using jq
    jq --arg id "$FEATURE_ID" --arg status "$NEW_STATUS" '
        .phases[].features |= map(
            if .id == $id then .status = $status else . end
        )
    ' feature_list.json > feature_list.json.tmp && mv feature_list.json.tmp feature_list.json

    echo "Updated $FEATURE_ID to $NEW_STATUS"

    # Show current status
    echo ""
    echo "Current feature statuses:"
    jq -r '.phases[] | "\n\(.name):", (.features[] | "  \(.id): \(.status)")' feature_list.json
else
    echo "Error: feature_list.json not found"
    exit 1
fi
