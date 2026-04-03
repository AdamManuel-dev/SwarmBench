# Dashboard Wireframe

## Layout (Top to Bottom)

### 1. Top Bar

```
+--------------------------------------------------------------+
| Run ID | Timestamp | Status | Latency | Token Usage | Cost   |
| Outcome Badge: [Pass] [Degraded] [Failed]                    |
+--------------------------------------------------------------+
```

### 2. Global Metrics Tiles (4 tiles, horizontal)

```
+---------------+ +------------------+ +-----------------+ +-------------------+
| Composite QS  | | Conflict Density | | Attack Coverage | | Agreement Leakage |
| 0.82          | | 0.65             | | 0.81            | | 0.08              |
| [sparkline]   | | [sparkline]      | | [sparkline]     | | [sparkline]       |
+---------------+ +------------------+ +-----------------+ +-------------------+
```

Click any tile to open metric history and per-agent details.

### 3. Phase Panels

```
+---------------+ +---------------+ +---------------+ +---------------+
| Generate      | | Attack        | | Refine        | | Arbitrate     |
| Avg scores    | | Avg scores    | | Avg scores    | | Avg scores    |
| Retry rate    | | Conflict cov. | | Resolution pr.| | Prune score   |
| [sparkline]   | | [sparkline]   | | [sparkline]   | | [sparkline]   |
+---------------+ +---------------+ +---------------+ +---------------+
```

Click any panel to open full run exploration for that phase.

### 4. Agent Heatmap

```
+--------------------------------------------------------------+
|              | Terse | Adversarial | Specific | Honesty | Inv |
| Claude+PA    | 0.91  | 0.95        | 0.88     | 0.94    | 2%  |
| Claude+PB    | 0.85  | 0.87        | 0.83     | 0.90    | 5%  |
| GPT-5+PA     | 0.88  | 0.92        | 0.86     | 0.93    | 3%  |
| ...          | ...   | ...         | ...      | ...     | ... |
+--------------------------------------------------------------+
```

- Rows: agents (model + prompt)
- Columns: metrics
- Color: green (strong) to red (weak)
- Hover: shows last outputs, retries, dominant failure mode
- Optional iteration slider to see heatmap change over time

### 5. Conflict Graph

```
+--------------------------------------------------------------+
|  (interactive force-directed graph)                           |
|                                                               |
|  Nodes = Claims (green=survived, red=discarded)              |
|  Edges = Attacks (thickness = specificity/weight)            |
|  Node color = model | Node shape = prompt                    |
|                                                               |
|  Hover: claim text, attack strength                          |
|  Click: drill-down to revisions & retry history              |
+--------------------------------------------------------------+
```

Shows clusters, uncontested islands, attack density, dominance patterns.

### 6. Retry & Enforcement Panel

```
+--------------------------------------------------------------+
| Retries by Phase [bar chart]                                  |
| Escalation usage (hostile/paranoid/calm) [counts]            |
| Drop rate (outputs discarded) [gauge]                        |
| Top rejection reasons [ranked list, click to highlight nodes]|
+--------------------------------------------------------------+
```

### 7. Threshold Tuning / Controls

```
+--------------------------------------------------------------+
| Terseness:      [=====>-------] 0.80                         |
| Adversariality: [======>------] 0.85                         |
| Specificity:    [====>--------] 0.75                         |
| Honesty:        [======>------] 0.85                         |
| Conflict cap:   [========>----] 1.20                         |
| Attack coverage: [=======>----] 0.80                         |
| Agreement cap:  [=>-----------] 0.10                         |
|                                                               |
| Emotion: [Hostile] [Paranoid] [Calm]   Max retries: [3]     |
| [Current vs Proposed comparison]  [Apply] [Revert] [A/B]    |
+--------------------------------------------------------------+
```

### 8. Drift & Alerts

```
+--------------------------------------------------------------+
| [!] Under-pressure: conflict_density=0.45 (target >0.6)     |
| [!] Verbosity creep: terseness=0.72 (target >0.8)           |
| [i] Hidden agreement: leakage=0.12 (target <0.1)            |
|                                                               |
| Click alert --> shows affected runs & suggested adjustments  |
+--------------------------------------------------------------+
```

### 9. Run Explorer / Drill-Down

```
+--------------------------------------------------------------+
| Select run --> view:                                          |
| - Raw claims, attacks, revisions, final output               |
| - Scores per metric with visual indicators                   |
| - Retry/escalation details                                   |
| - Threshold failures                                         |
| Click claim --> highlight in conflict graph & heatmap        |
+--------------------------------------------------------------+
```

### 10. Historical Trends

```
+--------------------------------------------------------------+
| Multi-line charts:                                            |
|   - Quality metrics over runs                                |
|   - Conflict metrics over runs                               |
|   - Token/cost vs quality                                    |
| Filters: by input type, agent config, threshold version      |
| Click series --> opens phase/agent panel for detail           |
+--------------------------------------------------------------+
```

## Design Principles

- **Hierarchy:** Global --> Phase --> Agent --> Claim (drill down at every level)
- **Color coding:** Consistent across tiles, heatmaps, and graphs (green=strong, yellow=borderline, red=weak)
- **Live & interactive:** All metrics update in near real-time
- **Modular panels:** Add/remove phases or agents without breaking layout
- **Threshold bands:** Shaded zones on sparklines show acceptable ranges
- **Exportable:** All views can export data for offline analysis and reporting
