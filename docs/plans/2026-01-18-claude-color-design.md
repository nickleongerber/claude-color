# Claude Color - Design Document

> AI-Powered Design Tool built on Penpot + Claude Agent SDK

**Created:** 2026-01-18
**Status:** Approved for Implementation

---

## Table of Contents

1. [Vision & Goals](#vision--goals)
2. [Architecture Overview](#architecture-overview)
3. [AI Sidebar Interface](#ai-sidebar-interface)
4. [Hybrid Interaction Model](#hybrid-interaction-model)
5. [Smart Canvas Integration](#smart-canvas-integration)
6. [Claude Agent SDK Integration](#claude-agent-sdk-integration)
7. [Modular Design Knowledge System](#modular-design-knowledge-system)
8. [Electron Shell & Project Structure](#electron-shell--project-structure)
9. [Local Development Setup](#local-development-setup)
10. [Implementation Phases](#implementation-phases)
11. [Ralph Loop Configuration](#ralph-loop-configuration)
12. [Future Enhancements](#future-enhancements)

---

## Vision & Goals

**Claude Color** is a desktop design application that forks Penpot and adds a deeply integrated AI sidebar powered by the Claude Agent SDK.

### Target Users

Professional designers who want an intelligent assistant that enhances their workflow while maintaining full creative control.

### Core Capabilities

| Capability | Description |
|------------|-------------|
| **Generate** | Create designs from descriptions ("Create a login page") |
| **Edit** | Modify existing work ("Make this button bigger", "Align these") |
| **Assist** | Suggestions, accessibility checks, design system enforcement |
| **Critique** | Analyze compositions for issues and improvements |

### Key Decisions

| Decision | Choice | Rationale |
|----------|--------|-----------|
| Approach | Fork Penpot | Complete design tool foundation with deep integration |
| Tech stack | Embrace Clojure/ClojureScript | Stay aligned with upstream, cleaner integration |
| Deployment | Desktop (Electron) first | Controlled environment for AI, web/self-hosted later |
| AI interaction | Hybrid (direct + suggestions) | Speed for small edits, control for major changes |
| Design knowledge | General principles, modular | Works out of box, extensible for future |
| Undo model | Session only | Leverage Penpot's existing undo system |

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────────┐
│                    Electron Shell                        │
├─────────────────────────┬───────────────────────────────┤
│                         │                               │
│   Penpot Frontend       │      AI Sidebar               │
│   (ClojureScript)       │      (TypeScript/React)       │
│                         │                               │
│   ┌─────────────────┐   │   ┌─────────────────────┐    │
│   │  Design Canvas  │◄──┼──►│  Claude Agent SDK   │    │
│   │  Shape Tree     │   │   │  - Design tools     │    │
│   │  Component Lib  │   │   │  - Canvas bridge    │    │
│   └─────────────────┘   │   └─────────────────────┘    │
│           │             │             │                 │
├───────────┴─────────────┴─────────────┴─────────────────┤
│                  Penpot Backend (Clojure)               │
│                  PostgreSQL Database                     │
└─────────────────────────────────────────────────────────┘
```

### Component Responsibilities

| Component | Technology | Purpose |
|-----------|------------|---------|
| Electron Main | TypeScript | Window management, Agent SDK host, file system |
| Penpot Frontend | ClojureScript | Design canvas, shape manipulation, UI |
| AI Sidebar | TypeScript/React | Chat interface, AI interaction, previews |
| Penpot Backend | Clojure | Data persistence, file management |
| PostgreSQL | SQL | Project and asset storage |

---

## AI Sidebar Interface

The sidebar is the primary interaction point between designers and Claude. It's collapsible and has multiple modes.

### Layout

```
┌─────────────────────────────┐
│  Claude Color AI       [─]  │  ← Collapse button
├─────────────────────────────┤
│ ┌─────┬───────┬─────────┐  │
│ │ Chat│Generate│Critique │  │  ← Mode tabs
│ └─────┴───────┴─────────┘  │
├─────────────────────────────┤
│                             │
│  [Context: Selected frame]  │  ← Shows what AI sees
│                             │
│  ┌───────────────────────┐  │
│  │ AI response or        │  │
│  │ preview cards here    │  │
│  │                       │  │
│  │ [Accept] [Modify] [✗] │  │  ← Action buttons
│  └───────────────────────┘  │
│                             │
├─────────────────────────────┤
│  ┌───────────────────────┐  │
│  │ What would you like?  │  │  ← Input field
│  └───────────────────────┘  │
│  [⎙ Screen] [◐ Selection]   │  ← Context selectors
└─────────────────────────────┘
```

### Modes

| Mode | Purpose |
|------|---------|
| **Chat** | Freeform conversation, questions, edits |
| **Generate** | Create new designs, show variants |
| **Critique** | Analyze selection for issues |

### Context Awareness

The AI always knows what's selected. Designers can scope context to:
- Whole screen
- Selected elements
- Entire project

---

## Hybrid Interaction Model

Two interaction styles based on change scope.

### Decision Logic

```
User Request
     │
     ▼
┌─────────────────────────────────────┐
│  Classify Change Scope              │
│  - Affects < 3 elements? → Direct   │
│  - Reversible in 1 undo? → Direct   │
│  - Structural change?    → Suggest  │
│  - Creates new content?  → Suggest  │
└─────────────────────────────────────┘
     │
     ├─── Direct Mode ───────────────────┐
     │    • Instant application          │
     │    • Micro-animation feedback     │
     │    • Single undo step             │
     │                                   │
     └─── Suggestion Mode ───────────────┤
          • Preview overlay on canvas    │
          • Side-by-side variants        │
          • Accept / Modify / Reject     │
```

### Examples

| Request | Mode | Reason |
|---------|------|--------|
| "Make this text 16px" | Direct | Single property, one element |
| "Align these buttons" | Direct | Reversible, few elements |
| "Create a signup form" | Suggest | New content generation |
| "Redesign this card layout" | Suggest | Structural, multiple elements |
| "Change all blues to purple" | Suggest | Wide impact, needs review |

---

## Smart Canvas Integration

We adapt Penpot's existing command system rather than building a parallel layer.

### Penpot's Internal Commands

```
┌─────────────────────────────────────────────────────────┐
│  Penpot Core Commands (already exist)                   │
│                                                         │
│  • dwc/add-shape         • dwt/update-position         │
│  • dwc/delete-shapes     • dws/change-stroke           │
│  • dwc/duplicate         • dwf/change-fill             │
│  • dwg/group-shapes      • dwl/add-component           │
└─────────────────────────────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────┐
│  AI Adapter Layer (new, minimal)                        │
│                                                         │
│  • Exposes Penpot commands as typed TypeScript API     │
│  • Bundles common sequences into composite actions      │
│  • Adds preview/commit semantics on top                 │
│  • NO reimplementation - just calls Penpot functions   │
└─────────────────────────────────────────────────────────┘
```

### Exposing Commands to AI

```clojure
;; Penpot already has this
(defn create-frame [opts]
  (-> (cts/setup-shape {:type :frame ...})))

;; We add a thin AI-callable wrapper
(defn ^:export ai-create-frame [js-opts]
  (create-frame (js->clj js-opts :keywordize-keys true)))
```

### Composite Actions

| AI Action | Penpot Commands Used |
|-----------|---------------------|
| "Create button" | `add-frame` → `add-rect` → `add-text` → `group-shapes` |
| "Make card layout" | `add-frame` → `setup-grid` → `add-children` |
| "Apply text style" | `update-text-attrs` (reuses their typography system) |

### Undo Integration

AI composite actions wrapped as single undo step:

```clojure
(defn ai-create-button [opts]
  (ptk/reify ::ai-create-button
    ptk/WatchEvent
    (watch [_ state _]
      (rx/of
        (dwc/add-frame ...)
        (dwc/add-rect ...)
        (dwc/add-text ...)
        (dwg/group-shapes ...)))))
```

One Ctrl+Z undoes the entire AI action.

---

## Claude Agent SDK Integration

### Agent Architecture

```
┌─────────────────────────────────────────────────────────┐
│                   Claude Agent SDK                       │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  ┌─────────────────────────────────────────────────┐   │
│  │              Main Design Agent                   │   │
│  │  System prompt: Design expertise, Penpot API    │   │
│  │  Tools: CanvasRead, CanvasModify, DesignGen     │   │
│  └─────────────────────────────────────────────────┘   │
│                         │                               │
│          ┌──────────────┼──────────────┐               │
│          ▼              ▼              ▼               │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐      │
│  │ Generator   │ │ Editor      │ │ Critic      │      │
│  │ Subagent    │ │ Subagent    │ │ Subagent    │      │
│  │             │ │             │ │             │      │
│  │ Creates new │ │ Modifies    │ │ Analyzes &  │      │
│  │ designs     │ │ existing    │ │ suggests    │      │
│  └─────────────┘ └─────────────┘ └─────────────┘      │
│                                                         │
└─────────────────────────────────────────────────────────┘
```

### Custom Tools

| Tool | Purpose |
|------|---------|
| `canvas_read` | Get current selection, shape tree, styles |
| `canvas_modify` | Apply operations (calls Penpot commands) |
| `canvas_preview` | Show changes without committing |
| `design_generate` | Create new shapes/layouts |
| `design_critique` | Analyze for issues |

### Example Flow

```
User: "Add a shadow to this card"
           │
           ▼
Agent receives: selection context + request
           │
           ▼
Agent calls: canvas_modify({
  target: "selected",
  action: "add-shadow",
  params: { blur: 8, offset: [0, 4], color: "rgba(0,0,0,0.1)" }
})
           │
           ▼
Tool executes: Penpot's dwf/add-shadow command
           │
           ▼
Canvas updates instantly (Direct Mode)
```

---

## Modular Design Knowledge System

### Architecture

```
┌─────────────────────────────────────────────────────────┐
│                  Design Knowledge Engine                 │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  ┌─────────────────────────────────────────────────┐   │
│  │            Core Module (Always Active)           │   │
│  │                                                  │   │
│  │  • Typography rules (hierarchy, pairing, scale) │   │
│  │  • Color theory (contrast, harmony, a11y)       │   │
│  │  • Layout principles (grid, spacing, alignment) │   │
│  │  • Visual balance & composition                 │   │
│  └─────────────────────────────────────────────────┘   │
│                         │                               │
│                         ▼                               │
│  ┌─────────────────────────────────────────────────┐   │
│  │          Module Interface (Future Slots)         │   │
│  ├─────────────┬─────────────┬─────────────────────┤   │
│  │ User Style  │ Design      │ Brand               │   │
│  │ Learner     │ System      │ Guidelines          │   │
│  │ (planned)   │ (planned)   │ (planned)           │   │
│  └─────────────┴─────────────┴─────────────────────┘   │
│                                                         │
└─────────────────────────────────────────────────────────┘
```

### Module Interface (Future)

```typescript
interface DesignKnowledgeModule {
  name: string;
  priority: number;  // Higher = override core principles

  evaluate(context: DesignContext): Recommendation[];
  validate(change: DesignChange): ValidationResult;
}
```

### Core Module Contents

| Domain | Built-in Knowledge |
|--------|-------------------|
| **Typography** | 1.2-1.5 line height, max 75 chars/line, proper hierarchy ratios |
| **Color** | WCAG contrast (4.5:1 text, 3:1 UI), complementary/analogous palettes |
| **Spacing** | 4px/8px base grid, consistent padding scales |
| **Layout** | Rule of thirds, F-pattern, Z-pattern, visual weight balance |
| **Accessibility** | Focus states, touch targets (44px min), semantic structure |

---

## Electron Shell & Project Structure

### Electron Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    Electron Main Process                │
│                                                         │
│  • Window management                                    │
│  • Claude Agent SDK host (runs locally)                │
│  • File system access                                   │
│  • Auto-updates                                         │
└───────────────────────┬─────────────────────────────────┘
                        │ IPC
┌───────────────────────┴─────────────────────────────────┐
│                  Electron Renderer Process              │
│  ┌────────────────────────┬─────────────────────────┐  │
│  │                        │                         │  │
│  │   Penpot Frontend      │    AI Sidebar           │  │
│  │   (iframe/webview)     │    (React)              │  │
│  │                        │                         │  │
│  │   ClojureScript        │    TypeScript           │  │
│  │   served locally       │    bundled              │  │
│  │                        │                         │  │
│  └────────────────────────┴─────────────────────────┘  │
└─────────────────────────────────────────────────────────┘
```

### Project Structure

```
claude-color/
├── electron/
│   ├── main.ts              # Electron main process
│   ├── preload.ts           # IPC bridge
│   └── agent-host.ts        # Agent SDK runner
│
├── penpot/                   # Forked Penpot (git submodule)
│   ├── frontend/            # ClojureScript app
│   │   └── src/app/
│   │       └── ai/          # Our AI adapter layer (new)
│   ├── backend/             # Clojure server
│   └── common/              # Shared code
│
├── sidebar/                  # AI Sidebar (new)
│   ├── src/
│   │   ├── components/      # React UI
│   │   ├── agent/           # Agent SDK integration
│   │   ├── tools/           # Custom Claude tools
│   │   └── bridge/          # Penpot communication
│   └── package.json
│
├── knowledge/                # Design knowledge modules (new)
│   └── core/
│       ├── typography.md
│       ├── color.md
│       └── layout.md
│
├── docs/
│   └── plans/               # Design documents
│
├── scripts/
│   ├── setup.sh             # One-command dev setup
│   └── dev.sh               # Development runner
│
├── package.json              # Root orchestration
└── README.md
```

---

## Local Development Setup

### Prerequisites

- **Node.js** 20+ (for Electron, sidebar)
- **Java JDK** 21+ (for Penpot backend)
- **Clojure CLI** 1.11+ (for Penpot)
- **PostgreSQL** 15+ (for Penpot data)
- **Docker** (optional, for containerized Penpot backend)
- **Claude Code CLI** (for Agent SDK)

### One-Command Setup

```bash
# Clone the repo
git clone https://github.com/yourorg/claude-color.git
cd claude-color

# Run setup script
./scripts/setup.sh
```

### setup.sh Script

```bash
#!/bin/bash
set -e

echo "=== Claude Color Development Setup ==="

# 1. Check prerequisites
echo "Checking prerequisites..."
command -v node >/dev/null 2>&1 || { echo "Node.js required"; exit 1; }
command -v java >/dev/null 2>&1 || { echo "Java JDK required"; exit 1; }
command -v clojure >/dev/null 2>&1 || { echo "Clojure CLI required"; exit 1; }
command -v psql >/dev/null 2>&1 || { echo "PostgreSQL required"; exit 1; }
command -v claude >/dev/null 2>&1 || { echo "Claude Code CLI required"; exit 1; }

# 2. Initialize Penpot submodule
echo "Initializing Penpot submodule..."
git submodule update --init --recursive

# 3. Install Node dependencies
echo "Installing Node dependencies..."
npm install
cd sidebar && npm install && cd ..
cd electron && npm install && cd ..

# 4. Setup PostgreSQL database
echo "Setting up database..."
createdb penpot_dev 2>/dev/null || echo "Database already exists"

# 5. Install Penpot dependencies
echo "Installing Penpot dependencies..."
cd penpot/frontend && npm install && cd ../..
cd penpot/backend && clojure -P && cd ../..

# 6. Build Penpot frontend (initial)
echo "Building Penpot frontend..."
cd penpot/frontend && npx shadow-cljs compile main && cd ../..

# 7. Create .env file
echo "Creating .env file..."
cat > .env << EOF
# Claude Color Development Environment
PENPOT_DATABASE_URI=postgresql://localhost/penpot_dev
PENPOT_BACKEND_PORT=6060
PENPOT_FRONTEND_PORT=3000
SIDEBAR_PORT=3001
ANTHROPIC_API_KEY=your-api-key-here
EOF

echo ""
echo "=== Setup Complete ==="
echo ""
echo "Next steps:"
echo "1. Edit .env and add your ANTHROPIC_API_KEY"
echo "2. Run: npm run dev"
echo ""
```

### Development Commands

```bash
# Start everything (Penpot + Sidebar + Electron)
npm run dev

# Start individual components
npm run dev:penpot      # Penpot frontend + backend
npm run dev:sidebar     # AI sidebar only
npm run dev:electron    # Electron shell only

# Build for production
npm run build

# Package for distribution
npm run package         # Creates .dmg / .exe / .AppImage

# Run tests
npm run test            # All tests
npm run test:sidebar    # Sidebar tests only
npm run test:e2e        # End-to-end tests

# Linting
npm run lint
npm run lint:fix
```

### Root package.json Scripts

```json
{
  "name": "claude-color",
  "version": "0.1.0",
  "scripts": {
    "dev": "concurrently \"npm run dev:penpot\" \"npm run dev:sidebar\" \"npm run dev:electron\"",
    "dev:penpot": "cd penpot && ./scripts/dev.sh",
    "dev:sidebar": "cd sidebar && npm run dev",
    "dev:electron": "wait-on http://localhost:3000 http://localhost:3001 && cd electron && npm run dev",
    "build": "npm run build:penpot && npm run build:sidebar && npm run build:electron",
    "build:penpot": "cd penpot/frontend && npx shadow-cljs release main",
    "build:sidebar": "cd sidebar && npm run build",
    "build:electron": "cd electron && npm run build",
    "package": "cd electron && npm run package",
    "test": "npm run test:sidebar && npm run test:e2e",
    "test:sidebar": "cd sidebar && npm test",
    "test:e2e": "playwright test",
    "lint": "eslint sidebar electron && cd penpot/frontend && clj-kondo --lint src"
  },
  "devDependencies": {
    "concurrently": "^8.0.0",
    "wait-on": "^7.0.0",
    "@playwright/test": "^1.40.0",
    "eslint": "^8.50.0"
  }
}
```

### Environment Variables

| Variable | Purpose | Default |
|----------|---------|---------|
| `ANTHROPIC_API_KEY` | Claude API authentication | Required |
| `PENPOT_DATABASE_URI` | PostgreSQL connection | `postgresql://localhost/penpot_dev` |
| `PENPOT_BACKEND_PORT` | Backend server port | `6060` |
| `PENPOT_FRONTEND_PORT` | Frontend dev server | `3000` |
| `SIDEBAR_PORT` | Sidebar dev server | `3001` |
| `NODE_ENV` | Environment mode | `development` |

---

## Implementation Phases

### Phase 1: Foundation (Get it running)

**Goal:** Penpot running inside Electron with empty sidebar

**Tasks:**
- [ ] Fork Penpot repository
- [ ] Set up Electron shell boilerplate
- [ ] Configure Penpot as git submodule
- [ ] Get Penpot frontend compiling and running
- [ ] Create basic sidebar React app (empty)
- [ ] Wire sidebar into Electron renderer
- [ ] Set up development scripts
- [ ] Verify: Can open, edit, save designs

**Tests:**
- Electron app launches without errors
- Penpot canvas renders correctly
- Basic design operations work (create shape, move, delete)
- Sidebar panel renders (even if empty)

---

### Phase 2: Bridge (Make them talk)

**Goal:** Sidebar can read from and write to Penpot canvas

**Tasks:**
- [ ] Study Penpot's command system (dwc, dwt, dws modules)
- [ ] Create AI adapter namespace in ClojureScript
- [ ] Expose read functions: get-selection, get-shape-tree, get-styles
- [ ] Expose write functions: apply-change, create-shape, modify-shape
- [ ] Build TypeScript bridge client in sidebar
- [ ] Implement IPC channel between sidebar and Penpot
- [ ] Add composite action support (bundle multiple commands)
- [ ] Verify undo works for composite actions

**Tests:**
- `bridge.getSelection()` returns correct shape data
- `bridge.modifyShape()` updates canvas
- Composite actions undo as single step
- Bridge handles errors gracefully

---

### Phase 3: Agent (Add the brain)

**Goal:** Claude Agent SDK connected and responding to basic commands

**Tasks:**
- [ ] Install Claude Agent SDK in electron main
- [ ] Create agent-host.ts for running agent
- [ ] Define `canvas_read` tool
- [ ] Define `canvas_modify` tool
- [ ] Wire tools to bridge client
- [ ] Build basic chat UI in sidebar
- [ ] Implement message streaming display
- [ ] Add context injection (current selection)

**Tests:**
- Agent initializes without errors
- "What's selected?" returns correct info
- "Make this text 16px" changes font size
- Streaming responses display progressively

---

### Phase 4: Intelligence (Make it smart)

**Goal:** Full AI capabilities with design knowledge

**Tasks:**
- [ ] Implement direct/suggest mode classification
- [ ] Build preview overlay system for suggestions
- [ ] Create variant display UI
- [ ] Inject core design knowledge into system prompt
- [ ] Build Generate mode UI and flow
- [ ] Build Critique mode UI and flow
- [ ] Add `design_generate` tool
- [ ] Add `design_critique` tool

**Tests:**
- Simple edits apply directly
- Complex changes show preview first
- "Create a button" generates valid design
- Critique identifies accessibility issues
- Design knowledge influences suggestions

---

### Phase 5: Polish (Make it good)

**Goal:** Production-ready user experience

**Tasks:**
- [ ] UI/UX refinement (animations, loading states)
- [ ] Error handling with user-friendly messages
- [ ] Performance optimization (lazy loading, caching)
- [ ] Keyboard shortcuts
- [ ] Collapsible sidebar with smooth animation
- [ ] Context selector UI
- [ ] Testing across various design scenarios
- [ ] Documentation for users

**Tests:**
- No UI jank or lag
- Errors display helpful messages
- Works with large/complex designs
- Keyboard navigation works
- Designer can complete real tasks

---

## Ralph Loop Configuration

For automated implementation with guardrails, testing, and verification.

### feature_list.json

```json
{
  "project": "claude-color",
  "phases": [
    {
      "id": "phase-1",
      "name": "Foundation",
      "status": "pending",
      "features": [
        {
          "id": "p1-electron-shell",
          "name": "Electron shell boilerplate",
          "status": "pending",
          "tests": ["electron launches", "window renders"],
          "files": ["electron/main.ts", "electron/preload.ts"]
        },
        {
          "id": "p1-penpot-submodule",
          "name": "Penpot git submodule setup",
          "status": "pending",
          "tests": ["submodule clones", "penpot builds"],
          "files": [".gitmodules", "penpot/"]
        },
        {
          "id": "p1-penpot-in-electron",
          "name": "Penpot running in Electron",
          "status": "pending",
          "tests": ["canvas renders", "shapes editable"],
          "files": ["electron/main.ts"]
        },
        {
          "id": "p1-sidebar-shell",
          "name": "Empty sidebar React app",
          "status": "pending",
          "tests": ["sidebar renders", "collapsible works"],
          "files": ["sidebar/src/App.tsx", "sidebar/src/index.tsx"]
        },
        {
          "id": "p1-dev-scripts",
          "name": "Development scripts",
          "status": "pending",
          "tests": ["npm run dev works", "hot reload works"],
          "files": ["package.json", "scripts/setup.sh", "scripts/dev.sh"]
        }
      ]
    },
    {
      "id": "phase-2",
      "name": "Bridge",
      "status": "pending",
      "features": [
        {
          "id": "p2-penpot-commands-study",
          "name": "Document Penpot command system",
          "status": "pending",
          "tests": ["documentation complete"],
          "files": ["docs/penpot-commands.md"]
        },
        {
          "id": "p2-ai-adapter-cljs",
          "name": "AI adapter layer in ClojureScript",
          "status": "pending",
          "tests": ["exports accessible from JS"],
          "files": ["penpot/frontend/src/app/ai/adapter.cljs"]
        },
        {
          "id": "p2-bridge-client-ts",
          "name": "TypeScript bridge client",
          "status": "pending",
          "tests": ["bridge.getSelection works", "bridge.modify works"],
          "files": ["sidebar/src/bridge/client.ts", "sidebar/src/bridge/types.ts"]
        },
        {
          "id": "p2-composite-actions",
          "name": "Composite action support",
          "status": "pending",
          "tests": ["multi-command bundles", "single undo step"],
          "files": ["penpot/frontend/src/app/ai/actions.cljs"]
        }
      ]
    },
    {
      "id": "phase-3",
      "name": "Agent",
      "status": "pending",
      "features": [
        {
          "id": "p3-agent-sdk-setup",
          "name": "Claude Agent SDK integration",
          "status": "pending",
          "tests": ["agent initializes", "query returns response"],
          "files": ["electron/agent-host.ts"]
        },
        {
          "id": "p3-canvas-read-tool",
          "name": "canvas_read tool",
          "status": "pending",
          "tests": ["returns selection", "returns shape tree"],
          "files": ["sidebar/src/tools/canvas-read.ts"]
        },
        {
          "id": "p3-canvas-modify-tool",
          "name": "canvas_modify tool",
          "status": "pending",
          "tests": ["applies changes", "handles errors"],
          "files": ["sidebar/src/tools/canvas-modify.ts"]
        },
        {
          "id": "p3-chat-ui",
          "name": "Chat mode UI",
          "status": "pending",
          "tests": ["messages display", "streaming works"],
          "files": ["sidebar/src/components/Chat.tsx"]
        }
      ]
    },
    {
      "id": "phase-4",
      "name": "Intelligence",
      "status": "pending",
      "features": [
        {
          "id": "p4-hybrid-mode",
          "name": "Direct/suggest mode classification",
          "status": "pending",
          "tests": ["simple edits direct", "complex shows preview"],
          "files": ["sidebar/src/agent/classifier.ts"]
        },
        {
          "id": "p4-preview-system",
          "name": "Preview overlay system",
          "status": "pending",
          "tests": ["preview renders", "accept applies", "reject clears"],
          "files": ["sidebar/src/components/Preview.tsx", "penpot/frontend/src/app/ai/preview.cljs"]
        },
        {
          "id": "p4-design-knowledge",
          "name": "Core design knowledge injection",
          "status": "pending",
          "tests": ["knowledge in prompts", "influences output"],
          "files": ["knowledge/core/*.md", "sidebar/src/agent/prompts.ts"]
        },
        {
          "id": "p4-generate-mode",
          "name": "Generate mode",
          "status": "pending",
          "tests": ["creates shapes", "shows variants"],
          "files": ["sidebar/src/components/Generate.tsx", "sidebar/src/tools/design-generate.ts"]
        },
        {
          "id": "p4-critique-mode",
          "name": "Critique mode",
          "status": "pending",
          "tests": ["analyzes design", "lists issues"],
          "files": ["sidebar/src/components/Critique.tsx", "sidebar/src/tools/design-critique.ts"]
        }
      ]
    },
    {
      "id": "phase-5",
      "name": "Polish",
      "status": "pending",
      "features": [
        {
          "id": "p5-ui-polish",
          "name": "UI/UX refinement",
          "status": "pending",
          "tests": ["animations smooth", "no jank"],
          "files": ["sidebar/src/styles/*.css"]
        },
        {
          "id": "p5-error-handling",
          "name": "Error handling",
          "status": "pending",
          "tests": ["errors display friendly", "recovery works"],
          "files": ["sidebar/src/components/Error.tsx"]
        },
        {
          "id": "p5-performance",
          "name": "Performance optimization",
          "status": "pending",
          "tests": ["large designs work", "no memory leaks"],
          "files": ["sidebar/src/agent/cache.ts"]
        },
        {
          "id": "p5-keyboard-shortcuts",
          "name": "Keyboard shortcuts",
          "status": "pending",
          "tests": ["shortcuts work", "no conflicts"],
          "files": ["sidebar/src/hooks/useKeyboard.ts"]
        }
      ]
    }
  ]
}
```

### Ralph Loop Guardrails

When running Ralph Loop for implementation:

```bash
# Start Ralph Loop with guardrails
/ralph-loop
```

#### Pre-Implementation Checks

Before each feature:
1. Read the feature specification from this document
2. Check dependencies (previous features must be "passing")
3. Identify files to create/modify
4. Review existing code patterns

#### Implementation Rules

1. **One feature at a time** - Complete and verify before moving on
2. **Test-first when possible** - Write test, then implement
3. **No sloppy fixes** - Understand root cause before fixing
4. **Reuse Penpot code** - Adapt their patterns, don't reinvent
5. **Type everything** - Full TypeScript/ClojureScript type safety

#### Post-Implementation Verification

After each feature:
1. Run relevant tests: `npm run test`
2. Manual verification of the feature
3. Check for regressions in other features
4. Update feature status in `feature_list.json`

#### Test Commands by Phase

```bash
# Phase 1: Foundation
npm run dev                    # Should start without errors
# Manual: Open app, create shape, save

# Phase 2: Bridge
npm run test:bridge            # Bridge unit tests
# Manual: Console test bridge.getSelection()

# Phase 3: Agent
npm run test:agent             # Agent integration tests
# Manual: Chat "what's selected?"

# Phase 4: Intelligence
npm run test:intelligence      # Mode classification tests
# Manual: Try generate, critique modes

# Phase 5: Polish
npm run test:e2e               # Full E2E test suite
# Manual: Complete a real design task
```

---

## Future Enhancements

Parking lot for v2 and beyond:

### Settings UI for Design Rules

```
┌─────────────────────────────────────────────────────────┐
│  Settings → Design Intelligence                         │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  ☑ Core Principles (always on)                         │
│    ├── ☑ Typography Rules                              │
│    ├── ☑ Color & Contrast                              │
│    ├── ☑ Layout & Spacing                              │
│    └── ☑ Accessibility                                 │
│                                                         │
│  ☐ Brand Package: Acme Corp (not installed)            │
│  ☐ Style Learner (experimental)                        │
│                                                         │
│  [+ Import Skill Package]                              │
│                                                         │
└─────────────────────────────────────────────────────────┘
```

### Additional Deployment Targets

- Web app (SaaS) with cloud sync
- Self-hosted option for teams
- Plugin marketplace for skill packages

### Advanced AI Features

- User style learning module
- Design system enforcement module
- Brand guidelines import
- Multi-user collaboration with AI
- Version control for AI-generated designs

---

## References

- [Claude Agent SDK Documentation](https://platform.claude.com/docs/en/agent-sdk/overview)
- [Penpot GitHub Repository](https://github.com/penpot/penpot)
- [Penpot Technical Guide](https://help.penpot.app/technical-guide/)
- [Penpot Plugin API](https://penpot-plugins-api-doc.pages.dev/)
- [Electron Documentation](https://www.electronjs.org/docs)

---

*Document generated during brainstorming session on 2026-01-18*
