# Real-Time Chat Window Design

## Purpose

A live debate viewer that lets analysts observe, inspect, and compare agents arguing in real time while maintaining quantitative scoring visibility.

## Layout

```
+--------------------------------------------------------------+
| HEADER                                                        |
| Scenario name | Iteration progress | Active agents | Filters |
+--------------------+-----------------------------------------+
| LEFT PANEL         | RIGHT PANEL                             |
| Agent List         | Real-Time Chat Feed                     |
| - Model+Prompt     | - Live stream of claims/attacks         |
| - Status icons     | - Color-coded bubbles by agent          |
| - Color by model   | - Threaded attack chains                |
| - Search/filter    | - Expandable metric overlays            |
+--------------------+-----------------------------------------+
| BOTTOM PANEL                                                  |
| Controls: Pause/Play | Replay | Retry failed | Metric toggle |
| Mini metrics: Composite score | Conflict density | Resolution |
+--------------------------------------------------------------+
```

## Chat Feed Features

### Message Bubbles

Each claim, attack, or revision renders as a bubble:

- **Color:** Agent's model (e.g., Claude = blue, GPT = purple)
- **Border/icon:** Prompt variant indicator
- **Badge:** Type -- "attack", "revision", or "original claim"
- **Timestamp:** Iteration step number
- **Expandable:** Click/hover to see per-claim metrics (specificity, terseness, adversariality), who attacked it, how it was revised

### Threading

Claims thread attacks underneath:

```
Claim A (Agent X, Claude, Prompt A)
  +-- Attack 1 (Agent Y, GPT-5, Prompt B)
      +-- Revision (Agent X, Claude, Prompt A)
```

Color-coded connectors show attack paths.

### Live Updates

- Feed scrolls automatically as new claims/attacks arrive
- Toggle to pause scroll for detailed inspection without losing incoming data

## Interaction Features

### 1. Agent Filtering / Highlighting
- Highlight all messages from a single model or prompt
- Dim messages from others for focused inspection

### 2. Iteration Navigation
- Slider to jump between iterations
- Replay past iterations step-by-step

### 3. Metrics Overlay
- Optional badge overlay on each bubble:
  - Terseness score (0-1)
  - Specificity score
  - Honesty / agreement leakage flag
- Hover for tooltip with detailed metrics

### 4. Conflict Heatmap Mode
- Toggle overlay showing "hot spots" where attacks cluster
- Visual spikes indicate high-conflict areas in real time

### 5. Claim Drill-Down
- Click any bubble to open detailed inspector:
  - Full claim text + model + prompt
  - Attacks received and sent
  - Revisions + reasoning notes
  - Composite score for this claim

## Visual Cues

| Element | Visual Treatment |
|---------|-----------------|
| Model identity | Color-coded (Claude = blue, GPT = purple, etc.) |
| Prompt variant | Icon or border style |
| Attack | Red connector lines (dashed = weak, solid = strong) |
| Revision | Yellow highlight on modified claims |
| Agreement leakage | Orange bubble outline |
| Failed retry | Gray bubble |

## Mini Metrics Panel (Live)

Always visible at bottom:

- Composite score per agent (live update)
- Conflict density (attacks / claims ratio)
- Resolution pressure (% claims revised)
- Iteration progress: current step / total
- Optional: sparkline mini-trends

## Usage Flow

1. Select scenario and agents (models + prompts)
2. Start iteration loop -- chat feed streams claims & attacks
3. Watch real-time interactions -- threads grow as claims are attacked/revised
4. Use filters/highlights to focus on specific models or prompts
5. Toggle metrics overlay to visualize claim strength
6. Review mini dashboard for global scores & conflict metrics
7. Pause, replay, or export snapshots for detailed analysis
