# Penpot Command System Reference

> Documentation of Penpot's internal command/event system for Claude Color AI integration.

## Overview

Penpot uses **Potok** (`ptk`) for state management and event handling. Commands are implemented as events that implement `ptk/WatchEvent` and use reactive streams (`beicon`/`rx`) to handle async operations.

## Architecture

```
User Action / AI Request
         │
         ▼
┌─────────────────────────────────────────┐
│         PTK Event (ptk/reify)           │
│   Implements: ptk/WatchEvent            │
│   Returns: rx/Observable of events      │
└─────────────────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────────┐
│      Changes Builder (pcb/)             │
│   Collects atomic changes               │
│   Handles undo grouping                 │
└─────────────────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────────┐
│      dch/commit-changes                 │
│   Applies changes to state              │
│   Syncs with backend                    │
└─────────────────────────────────────────┘
```

## Core Namespaces

| Namespace | Alias | Purpose |
|-----------|-------|---------|
| `app.main.data.workspace.shapes` | dws | Shape CRUD operations |
| `app.main.data.workspace.selection` | dwsel | Selection management |
| `app.main.data.workspace.transforms` | dwt | Move, resize, rotate |
| `app.main.data.workspace.colors` | dwc | Fill, stroke styling |
| `app.main.data.workspace.texts` | dwtext | Text editing |
| `app.main.data.workspace.groups` | dwg | Group/ungroup |
| `app.main.data.workspace.edition` | dwe | Edit mode management |
| `app.main.data.workspace.undo` | dwu | Undo/redo transactions |
| `app.main.data.changes` | dch | Change commitment |
| `app.common.files.changes-builder` | pcb | Changes accumulator |

## Shape Operations

### Create Shape

```clojure
;; Namespace: app.main.data.workspace.shapes

(defn add-shape
  ([shape] ...)
  ([shape {:keys [no-select? no-update-layout?]}] ...))

;; Usage:
(ptk/emit! (dws/add-shape
  (cts/setup-shape
    {:type :rect
     :x 100
     :y 100
     :width 200
     :height 100
     :frame-id frame-id
     :parent-id parent-id})))
```

### Update Shapes

```clojure
(defn update-shapes
  ([ids update-fn] ...)
  ([ids update-fn options] ...))

;; Options:
;; :reg-objects? - Register objects for layout update
;; :save-undo? - Include in undo stack
;; :stack-undo? - Stack with previous undo
;; :attrs - Specific attributes to track
;; :undo-group - Group for undo

;; Usage - Change fill color:
(ptk/emit! (dws/update-shapes
  [shape-id]
  (fn [shape]
    (assoc-in shape [:fills 0 :fill-color] "#ff0000"))))
```

### Delete Shapes

```clojure
(defn delete-shapes
  ([ids] ...)
  ([page-id ids] ...)
  ([page-id ids options] ...))

;; Usage:
(ptk/emit! (dws/delete-shapes #{shape-id-1 shape-id-2}))
```

### Create and Add Shape (Helper)

```clojure
(defn create-and-add-shape
  [type frame-x frame-y {:keys [width height] :as attrs}])

;; Usage - Create rectangle at mouse position:
(ptk/emit! (dws/create-and-add-shape
  :rect
  mouse-x mouse-y
  {:width 100 :height 50}))
```

## Selection Operations

### Select Shapes

```clojure
;; Namespace: app.main.data.workspace.selection

(defn select-shapes [ids])
(defn select-shape [id toggle?])
(defn deselect-shape [id])
(defn deselect-all [])

;; Usage:
(ptk/emit! (dwsel/select-shapes (d/ordered-set shape-id)))
(ptk/emit! (dwsel/deselect-all))
```

### Get Selected Shapes

```clojure
;; From state:
(get-in state [:workspace-local :selected])  ;; Returns set of UUIDs
```

## Transform Operations

### Move Shapes

```clojure
;; Namespace: app.main.data.workspace.transforms

(defn move-shapes-to-frame [frame-id shapes position])

;; For simple position updates, use update-shapes:
(ptk/emit! (dws/update-shapes
  [shape-id]
  (fn [shape]
    (-> shape
        (assoc :x new-x)
        (assoc :y new-y)))))
```

### Resize Shapes

```clojure
(defn start-resize [handler initial ids shape])

;; For simple size updates:
(ptk/emit! (dws/update-shapes
  [shape-id]
  (fn [shape]
    (-> shape
        (assoc :width new-width)
        (assoc :height new-height)))))
```

## Styling Operations

### Fill Colors

```clojure
;; Namespace: app.main.data.workspace.colors

;; Update fill using update-shapes:
(ptk/emit! (dws/update-shapes
  [shape-id]
  (fn [shape]
    (assoc-in shape [:fills 0]
      {:fill-color "#3b82f6"
       :fill-opacity 1}))))
```

### Stroke Colors

```clojure
(ptk/emit! (dws/update-shapes
  [shape-id]
  (fn [shape]
    (assoc-in shape [:strokes 0]
      {:stroke-color "#000000"
       :stroke-width 2
       :stroke-opacity 1
       :stroke-style :solid}))))
```

### Shadows

```clojure
(ptk/emit! (dws/update-shapes
  [shape-id]
  (fn [shape]
    (assoc-in shape [:shadow 0]
      {:id (uuid/next)
       :style :drop-shadow
       :color {:color "#000000" :opacity 0.25}
       :offset-x 0
       :offset-y 4
       :blur 8
       :spread 0}))))
```

## Grouping Operations

### Group Shapes

```clojure
;; Namespace: app.main.data.workspace.groups

(defn group-shapes [ids group-name])
(defn ungroup-shapes [ids])

;; Usage:
(ptk/emit! (dwg/group-shapes selected-ids "My Group"))
```

## Text Operations

### Create Text Shape

```clojure
(ptk/emit! (dws/add-shape
  (cts/setup-shape
    {:type :text
     :x 100
     :y 100
     :width 200
     :height 50
     :content {:type "root"
               :children [{:type "paragraph-set"
                           :children [{:type "paragraph"
                                       :children [{:text "Hello"}]}]}]}})))
```

### Update Text Content

```clojure
(ptk/emit! (dws/update-shapes
  [text-shape-id]
  (fn [shape]
    (assoc shape :content new-content))))
```

## Undo/Redo

### Transaction Wrapping

```clojure
;; Namespace: app.main.data.workspace.undo

(defn start-undo-transaction [undo-id])
(defn commit-undo-transaction [undo-id])

;; Usage - Multiple operations as single undo:
(let [undo-id (js/Symbol)]
  (rx/of
    (dwu/start-undo-transaction undo-id)
    (dws/add-shape shape1)
    (dws/add-shape shape2)
    (dws/add-shape shape3)
    (dwu/commit-undo-transaction undo-id)))
```

## Shape Types

| Type | ClojureScript Keyword | Description |
|------|----------------------|-------------|
| Rectangle | `:rect` | Basic rectangle |
| Ellipse | `:circle` | Circle/ellipse |
| Frame | `:frame` | Container/artboard |
| Text | `:text` | Text element |
| Path | `:path` | Vector path |
| Image | `:image` | Bitmap image |
| SVG Raw | `:svg-raw` | Raw SVG |
| Group | `:group` | Shape group |
| Bool | `:bool` | Boolean operation result |

## Shape Properties

### Common Properties

```clojure
{:id          uuid        ;; Unique identifier
 :type        keyword     ;; Shape type
 :name        string      ;; Display name
 :x           number      ;; X position
 :y           number      ;; Y position
 :width       number      ;; Width
 :height      number      ;; Height
 :rotation    number      ;; Rotation in degrees
 :frame-id    uuid        ;; Parent frame ID
 :parent-id   uuid        ;; Direct parent ID
 :fills       vector      ;; Fill styles
 :strokes     vector      ;; Stroke styles
 :shadow      vector      ;; Shadow effects
 :blur        map         ;; Blur effect
 :opacity     number      ;; 0-1 opacity
 :hidden      boolean     ;; Visibility
 :blocked     boolean     ;; Locked state
 :proportion  boolean     ;; Lock aspect ratio
 :constraints-h keyword   ;; Horizontal constraint
 :constraints-v keyword   ;; Vertical constraint
}
```

## State Structure

```clojure
;; Relevant state paths:
[:current-page-id]                    ;; Current page UUID
[:current-file-id]                    ;; Current file UUID
[:workspace-local :selected]          ;; Selected shape IDs (set)
[:workspace-local :edition]           ;; Shape ID being edited
[:workspace-data :pages-index page-id :objects]  ;; All shapes on page
```

## Getting Objects

```clojure
;; Helper namespace: app.main.data.helpers (dsh)

(defn lookup-page-objects [state page-id])
(defn lookup-selected [state])
(defn get-page [file-data page-id])
```

## Creating AI Adapter Functions

For exposing to JavaScript/TypeScript:

```clojure
(ns app.ai.adapter
  (:require
   [app.main.data.workspace.shapes :as dws]
   [app.main.data.workspace.selection :as dwsel]
   [app.main.data.helpers :as dsh]
   [app.main.store :as st]
   [app.common.types.shape :as cts]))

;; Get current selection
(defn ^:export get-selection []
  (clj->js (get-in @st/state [:workspace-local :selected])))

;; Get shape by ID
(defn ^:export get-shape [id]
  (let [page-id (get @st/state :current-page-id)
        objects (dsh/lookup-page-objects @st/state page-id)]
    (clj->js (get objects (uuid id)))))

;; Create rectangle
(defn ^:export create-rect [x y width height]
  (let [page-id (get @st/state :current-page-id)
        objects (dsh/lookup-page-objects @st/state page-id)
        frame-id (get-in @st/state [:workspace-local :hover-top-frame-id])]
    (st/emit!
      (dws/add-shape
        (cts/setup-shape
          {:type :rect
           :x x
           :y y
           :width width
           :height height
           :frame-id frame-id
           :parent-id frame-id})))))

;; Update shape property
(defn ^:export update-shape-prop [id prop value]
  (st/emit!
    (dws/update-shapes
      [(uuid id)]
      (fn [shape]
        (assoc shape (keyword prop) value)))))
```

---

*Document created for Claude Color AI integration - Phase 2*
