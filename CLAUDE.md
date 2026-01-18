# Claude Color - Implementation Guide

> AUTONOMOUS IMPLEMENTATION MODE - This file provides all context needed for long-running implementation sessions.

## Project Overview

**Claude Color** is an AI-powered design tool that forks Penpot and adds a Claude Agent SDK-powered sidebar. Target: professional designers who want an intelligent assistant.

## Critical Rules

### 1. Always Read State First

```bash
# At session start, ALWAYS run:
cat feature_list.json | jq '.phases[] | select(.status == "in_progress" or .status == "pending") | .features[] | select(.status == "in_progress")'
cat claude-progress.txt | tail -50
```

### 2. One Feature At A Time

- Find the current `in_progress` feature in `feature_list.json`
- If none, find the first `pending` feature
- Mark it `in_progress` before starting work
- Mark it `passing` only after ALL tests pass
- Mark it `failing` if tests fail, then fix before continuing

### 3. Test Before Moving On

Every feature has tests defined. Run them. If they fail:
1. Fix the issue
2. Re-run tests
3. Only mark `passing` when tests actually pass

### 4. Update Progress Constantly

After each feature completion:
```bash
# Update feature_list.json status
# Append to claude-progress.txt with timestamp and what was done
```

### 5. Context Preservation

When context gets long, create a snapshot:
```bash
# Write current state to context-snapshot.md
# Include: current phase, current feature, blockers, recent changes
```

---

## Architecture Summary

```
┌─────────────────────────────────────────────────────────┐
│                    Electron Shell                        │
├─────────────────────────┬───────────────────────────────┤
│   Penpot Frontend       │      AI Sidebar               │
│   (ClojureScript)       │      (TypeScript/React)       │
│   - Design canvas       │      - Claude Agent SDK       │
│   - Shape manipulation  │      - Chat/Generate/Critique │
├─────────────────────────┴───────────────────────────────┤
│              Penpot Backend (Clojure) + PostgreSQL      │
└─────────────────────────────────────────────────────────┘
```

## Tech Stack

| Component | Technology |
|-----------|------------|
| Desktop shell | Electron |
| Design engine | Penpot (forked) |
| Penpot frontend | ClojureScript + React |
| Penpot backend | Clojure on JVM |
| AI sidebar | TypeScript + React |
| AI brain | Claude Agent SDK |
| Database | PostgreSQL |

---

## Implementation Phases

### Phase 1: Foundation
Get Penpot running inside Electron with an empty sidebar.

**Features:**
1. `p1-electron-shell` - Electron boilerplate
2. `p1-penpot-submodule` - Fork Penpot as submodule
3. `p1-penpot-in-electron` - Penpot rendering in Electron
4. `p1-sidebar-shell` - Empty React sidebar
5. `p1-dev-scripts` - npm scripts and setup.sh

**Gate:** `npm run dev` starts app, Penpot canvas works, sidebar visible

### Phase 2: Bridge
Sidebar can read from and write to Penpot canvas.

**Features:**
1. `p2-penpot-commands-study` - Document Penpot's command system
2. `p2-ai-adapter-cljs` - AI adapter in ClojureScript
3. `p2-bridge-client-ts` - TypeScript bridge client
4. `p2-composite-actions` - Bundle commands, single undo

**Gate:** `bridge.getSelection()` returns data, `bridge.modify()` changes canvas

### Phase 3: Agent
Claude Agent SDK connected and responding.

**Features:**
1. `p3-agent-sdk-setup` - SDK integration
2. `p3-canvas-read-tool` - canvas_read tool
3. `p3-canvas-modify-tool` - canvas_modify tool
4. `p3-chat-ui` - Chat mode UI

**Gate:** "Make this text 16px" works end-to-end

### Phase 4: Intelligence
Full AI capabilities with design knowledge.

**Features:**
1. `p4-hybrid-mode` - Direct/suggest classification
2. `p4-preview-system` - Preview overlays
3. `p4-design-knowledge` - Core design knowledge
4. `p4-generate-mode` - Generate mode
5. `p4-critique-mode` - Critique mode

**Gate:** Can generate a button, critique finds real issues

### Phase 5: Polish
Production-ready UX.

**Features:**
1. `p5-ui-polish` - Animations, loading states
2. `p5-error-handling` - User-friendly errors
3. `p5-performance` - Optimization
4. `p5-keyboard-shortcuts` - Keyboard nav

**Gate:** Designer can complete a real task without issues

---

## File Structure Reference

```
claude-color/
├── electron/
│   ├── main.ts              # Electron main process
│   ├── preload.ts           # IPC bridge
│   └── agent-host.ts        # Agent SDK runner
├── penpot/                   # Forked Penpot (submodule)
│   ├── frontend/src/app/ai/ # Our AI adapter (NEW)
│   ├── backend/
│   └── common/
├── sidebar/
│   ├── src/
│   │   ├── components/      # React UI
│   │   ├── agent/           # Agent SDK integration
│   │   ├── tools/           # Custom Claude tools
│   │   └── bridge/          # Penpot communication
│   └── package.json
├── knowledge/core/           # Design knowledge
├── scripts/
│   ├── setup.sh
│   ├── verify-phase-1.sh
│   ├── verify-phase-2.sh
│   ├── verify-phase-3.sh
│   ├── verify-phase-4.sh
│   └── verify-phase-5.sh
├── feature_list.json
├── claude-progress.txt
└── CLAUDE.md (this file)
```

---

## Penpot Command System Reference

When implementing the bridge, use these Penpot namespaces:

```clojure
;; Shape operations
app.main.data.workspace.changes    ; dwc - add, delete, duplicate
app.main.data.workspace.transforms ; dwt - move, resize, rotate
app.main.data.workspace.selection  ; dws - select, deselect
app.main.data.workspace.groups     ; dwg - group, ungroup

;; Style operations
app.main.data.workspace.fills      ; dwf - fill colors
app.main.data.workspace.strokes    ; stroke styles
app.main.data.workspace.texts      ; text formatting

;; State management
potok.core                         ; ptk - event system
beicon.v2.core                     ; rx - reactive streams
```

### Exposing to JavaScript

```clojure
(ns app.ai.adapter
  (:require [app.main.data.workspace.changes :as dwc]))

;; ^:export makes it callable from JS
(defn ^:export get-selection []
  (clj->js (get-in @app.main.store/state [:workspace-local :selected])))

(defn ^:export apply-change [js-change]
  (let [change (js->clj js-change :keywordize-keys true)]
    (app.main.store/emit! (dwc/update-shapes ...))))
```

---

## Agent SDK Integration Reference

```typescript
// electron/agent-host.ts
import { query, ClaudeAgentOptions } from 'claude-agent-sdk';

export async function runAgent(prompt: string, context: CanvasContext) {
  const options: ClaudeAgentOptions = {
    allowedTools: ['canvas_read', 'canvas_modify', 'canvas_preview'],
    systemPrompt: DESIGN_SYSTEM_PROMPT,
    // Custom tools defined in sidebar/src/tools/
  };

  for await (const message of query({ prompt, options })) {
    // Stream to sidebar UI
    ipcMain.emit('agent-message', message);
  }
}
```

---

## Testing Commands

```bash
# Phase 1 verification
npm run verify:phase-1
# - Electron launches
# - Penpot canvas renders
# - Sidebar panel visible
# - Create shape works

# Phase 2 verification
npm run verify:phase-2
# - bridge.getSelection() returns data
# - bridge.modify() changes canvas
# - Undo works for modifications

# Phase 3 verification
npm run verify:phase-3
# - Agent initializes
# - canvas_read tool works
# - canvas_modify tool works
# - Chat UI displays messages

# Phase 4 verification
npm run verify:phase-4
# - Simple edits apply directly
# - Complex changes show preview
# - Generate creates valid shapes
# - Critique identifies issues

# Phase 5 verification
npm run verify:phase-5
# - E2E test suite passes
# - Performance acceptable
# - No error states unhandled
```

---

## Troubleshooting

### Penpot won't build
```bash
cd penpot/frontend
rm -rf node_modules .shadow-cljs
npm install
npx shadow-cljs compile main
```

### Electron won't start
```bash
cd electron
rm -rf node_modules
npm install
# Check .env has correct ports
```

### Bridge not connecting
- Check Penpot frontend is running on correct port
- Check ^:export annotations on ClojureScript functions
- Check IPC channels are registered in preload.ts

### Agent not responding
- Verify ANTHROPIC_API_KEY is set
- Check agent-host.ts is running in main process
- Check tool definitions match expected schema

---

## Self-Correction Rules

### If tests fail:
1. Read the error message carefully
2. Identify root cause (don't guess)
3. Fix the specific issue
4. Re-run the specific test
5. Only proceed when passing

### If stuck for more than 3 attempts:
1. Write detailed notes to `claude-progress.txt`
2. Mark feature as `failing` with notes
3. Create issue in `issues.md`
4. Move to next non-dependent feature if possible
5. Return to failing feature later with fresh context

### If context is getting long:
1. Write snapshot to `context-snapshot.md`
2. Update `claude-progress.txt` with detailed state
3. Continue with fresh context, reading snapshot first

---

## Quality Standards

### Code Quality
- Full TypeScript types (no `any` unless absolutely necessary)
- ClojureScript type hints where applicable
- Meaningful variable/function names
- No commented-out code
- No console.log in production code (use proper logging)

### Design Quality (for UI work)
- Consistent spacing (8px grid)
- Proper contrast ratios
- Loading states for async operations
- Error states with recovery options
- Keyboard accessible

### Git Commits
- One feature = one commit (or logical chunks)
- Clear commit messages: `feat(phase-1): add electron shell boilerplate`
- Don't commit broken code

---

## Remember

1. **Read state first** - Always know where you are
2. **Test everything** - No untested code moves forward
3. **Update progress** - Future you needs to know what happened
4. **One thing at a time** - Complete features, don't context-switch
5. **When stuck, document** - Notes are more valuable than spinning

---

*This file is the source of truth for autonomous implementation.*
