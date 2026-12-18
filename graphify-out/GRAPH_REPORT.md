# Graph Report - webGL  (2026-12-18)

## Corpus Check
- 58 files · ~328,453 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 5 file(s) not represented in the graph (top: (none) 4, .lock 1)

## Summary
- 483 nodes · 707 edges · 28 communities (25 shown, 3 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 31 edges (avg confidence: 0.88)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- App.tsx
- spatial.py
- package.json
- common.ps1
- Tasks: [FEATURE NAME]
- markdown_sections.py
- steps
- compilerOptions
- extension
- steps
- Feature Specification: [FEATURE NAME]
- Assess Bug
- Core Principles
- Fix Bug
- Test Bug Fix
- Bug Triage Workflow Extension
- Core Principles
- Implementation Plan: [FEATURE]
- Sentinel NYC — 3D Spatiotemporal Urban Safety Intelligence
- WebGL GIS Playground — Project Harness Rules
- extensions.yml
- Feature Specification: 001 — Multi-Engine WebGL GIS Playground
- [CHECKLIST TYPE] Checklist: [FEATURE NAME]
- sentinel-nyc-backend
- Feature Specification: 002 — Real NYC GIS Data (NYPD Crime, Buildings, Live Aircraft)
- Feature Specification: 003 — SENTINEL NYC Crime & Urban Safety Intelligence

## God Nodes (most connected - your core abstractions)
1. `compilerOptions` - 16 edges
2. `Tasks: [FEATURE NAME]` - 13 edges
3. `compute_walk_safety_score()` - 11 edges
4. `App()` - 10 edges
5. `GeoJSONFeature` - 10 edges
6. `Assess Bug` - 10 edges
7. `steps` - 10 edges
8. `Fix Bug` - 9 edges
9. `Test Bug Fix` - 9 edges
10. `Bug Triage Workflow Extension` - 9 edges

## Surprising Connections (you probably didn't know these)
- `filter_buildings_by_bbox()` --uses--> `GeoJSONFeature`  [INFERRED]
  backend/app/spatial.py → backend/app/schemas.py
- `filter_crimes()` --uses--> `GeoJSONFeature`  [INFERRED]
  backend/app/spatial.py → backend/app/schemas.py
- `get_all_buildings()` --uses--> `GeoJSONFeature`  [INFERRED]
  backend/app/spatial.py → backend/app/schemas.py
- `get_all_crimes()` --uses--> `GeoJSONFeature`  [INFERRED]
  backend/app/spatial.py → backend/app/schemas.py
- `_get_building_index()` --uses--> `GeoJSONFeature`  [INFERRED]
  backend/app/spatial.py → backend/app/schemas.py

## Import Cycles
- None detected.

## Communities (28 total, 3 thin omitted)

### Community 0 - "App.tsx"
Cohesion: 0.08
Nodes (52): lucide-react@^0.469.0, analyzeWalkSafety(), buildBufferPolygon(), cachedCrimes, computeWalkSafetyClientSide(), DataSourceMode, fetchJson(), getDataSourceMode() (+44 more)

### Community 1 - "spatial.py"
Cohesion: 0.08
Nodes (24): health(), list_buildings(), list_crimes(), _parse_bbox(), safety_overview(), walk_safety_score(), CameraPreset, GeoJSONFeature (+16 more)

### Community 2 - "package.json"
Cohesion: 0.07
Nodes (34): dependencies, @deck.gl/aggregation-layers@^9.1.0, @deck.gl/core@^9.1.0, @deck.gl/layers@^9.1.0, @deck.gl/mapbox@^9.1.0, maplibre-gl@^5.1.0, react@^19.0.0, react-dom@^19.0.0 (+26 more)

### Community 3 - "common.ps1"
Cohesion: 0.16
Nodes (20): ConvertTo-AsciiJson(), Find-SpecifyRoot(), Format-SpecKitCommand(), Get-CurrentBranch(), Get-FeaturePathsEnv(), Get-InvokeSeparator(), Get-NormalizedPriority(), Get-Python3Command() (+12 more)

### Community 4 - "Tasks: [FEATURE NAME]"
Cohesion: 0.07
Nodes (26): Dependencies & Execution Order, Format: `[ID] [P?] [Story] Description`, Implementation for User Story 1, Implementation for User Story 2, Implementation for User Story 3, Implementation Strategy, Incremental Delivery, MVP First (User Story 1 Only) (+18 more)

### Community 5 - "markdown_sections.py"
Cohesion: 0.10
Nodes (15): _architectural_height_color(), _clean_str(), _fetch_json(), main(), normalize_buildings(), normalize_nypd(), _parse_hour(), _anchor() (+7 more)

### Community 6 - "steps"
Cohesion: 0.05
Nodes (37): args, inputs, integration, spec, speckit_review_plan_verdict, speckit_review_spec_verdict, default, prompt (+29 more)

### Community 7 - "compilerOptions"
Cohesion: 0.11
Nodes (17): compilerOptions, allowImportingTsExtensions, isolatedModules, jsx, lib, module, moduleDetection, moduleResolution (+9 more)

### Community 8 - "extension"
Cohesion: 0.11
Nodes (17): description, file, name, extension, author, description, id, license (+9 more)

### Community 9 - "steps"
Cohesion: 0.09
Nodes (23): runs-on, steps, environment, needs, runs-on, steps, VITE_BASE_PATH, name (+15 more)

### Community 10 - "Feature Specification: [FEATURE NAME]"
Cohesion: 0.15
Nodes (12): Assumptions, Edge Cases, Feature Specification: [FEATURE NAME], Functional Requirements, Key Entities *(include if feature involves data)*, Measurable Outcomes, Requirements *(mandatory)*, Success Criteria *(mandatory)* (+4 more)

### Community 11 - "Assess Bug"
Cohesion: 0.17
Nodes (11): Assess Bug, Completion Report, Execution, Guardrails, Mandatory Post-Execution Hooks, Pre-Execution Checks, Prerequisites, Safety When Fetching URLs (+3 more)

### Community 12 - "Core Principles"
Cohesion: 0.18
Nodes (10): Core Principles, Governance, [PRINCIPLE_1_NAME], [PRINCIPLE_2_NAME], [PRINCIPLE_3_NAME], [PRINCIPLE_4_NAME], [PRINCIPLE_5_NAME], [PROJECT_NAME] Constitution (+2 more)

### Community 13 - "Fix Bug"
Cohesion: 0.20
Nodes (9): Completion Report, Execution, Fix Bug, Guardrails, Mandatory Post-Execution Hooks, Pre-Execution Checks, Prerequisites, Slug Resolution (+1 more)

### Community 14 - "Test Bug Fix"
Cohesion: 0.20
Nodes (9): Completion Report, Execution, Guardrails, Mandatory Post-Execution Hooks, Pre-Execution Checks, Prerequisites, Slug Resolution, Test Bug Fix (+1 more)

### Community 15 - "Bug Triage Workflow Extension"
Cohesion: 0.20
Nodes (9): Bug Triage Workflow Extension, Commands, Disabling, Guardrails, Hooks, Installation, Overview, Slug Conventions (+1 more)

### Community 16 - "Core Principles"
Cohesion: 0.22
Nodes (8): Core Principles, Governance, I. Multi-Engine Geospatial Parity, II. Clean Layer & Engine Isolation, III. Graph-First Understanding & Spec-Driven Delivery, IV. Deterministic Verification & Visual QA, V. Clean Commits & No Secrets, WebGL GIS Playground Constitution

### Community 17 - "Implementation Plan: [FEATURE]"
Cohesion: 0.22
Nodes (8): Complexity Tracking, Constitution Check, Documentation (this feature), Implementation Plan: [FEATURE], Project Structure, Source Code (repository root), Summary, Technical Context

### Community 19 - "Sentinel NYC — 3D Spatiotemporal Urban Safety Intelligence"
Cohesion: 0.09
Nodes (21): concurrency, cancel-in-progress, group, name, on, push, workflow_dispatch, permissions (+13 more)

### Community 20 - "WebGL GIS Playground — Project Harness Rules"
Cohesion: 0.33
Nodes (5): Deterministic Guardrails & Automated Testing, Key Subsystems (Trigger Spec Kit SDD for Multi-File Changes), Repo-Specific Pitfalls, Sentinel NYC — Project Harness Rules, Visual Verification

### Community 21 - "extensions.yml"
Cohesion: 0.40
Nodes (4): hooks, installed, settings, auto_execute_hooks

### Community 22 - "Feature Specification: 001 — Multi-Engine WebGL GIS Playground"
Cohesion: 0.40
Nodes (4): Feature Specification: 001 — Multi-Engine WebGL GIS Playground, Functional Requirements, Goal, Verification Criteria

### Community 23 - "[CHECKLIST TYPE] Checklist: [FEATURE NAME]"
Cohesion: 0.40
Nodes (4): [Category 1], [Category 2], [CHECKLIST TYPE] Checklist: [FEATURE NAME], Notes

### Community 27 - "Feature Specification: 002 — Real NYC GIS Data (NYPD Crime, Buildings, Live Aircraft)"
Cohesion: 0.40
Nodes (4): Feature Specification: 002 — Real NYC GIS Data (NYPD Crime, Buildings, Live Aircraft), Functional Requirements, Goal, Verification Criteria

### Community 28 - "Feature Specification: 003 — SENTINEL NYC Crime & Urban Safety Intelligence"
Cohesion: 0.40
Nodes (4): Feature Specification: 003 — SENTINEL NYC Crime & Urban Safety Intelligence, Functional Requirements, Goal, Verification Criteria

## Knowledge Gaps
- **1 isolated node(s):** `sentinel-nyc-backend`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 257 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **3 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `lucide-react` connect `App.tsx` to `package.json`?**
  _High betweenness centrality (0.006) - this node is a cross-community bridge._
- **Are the 6 inferred relationships involving `GeoJSONFeature` (e.g. with `filter_buildings_by_bbox()` and `filter_crimes()`) actually correct?**
  _`GeoJSONFeature` has 6 INFERRED edges - model-reasoned connections that need verification._
- **What connects `sentinel-nyc-backend` to the rest of the system?**
  _1 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `App.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.07787698412698413 - nodes in this community are weakly interconnected._
- **Why does `react` connect `package.json` to `App.tsx`?**
  _High betweenness centrality (0.005) - this node is a cross-community bridge._
- **Should `spatial.py` be split into smaller, more focused modules?**
  _Cohesion score 0.08345428156748912 - nodes in this community are weakly interconnected._
- **Why does `jobs` connect `steps` to `Sentinel NYC — 3D Spatiotemporal Urban Safety Intelligence`?**
  _High betweenness centrality (0.005) - this node is a cross-community bridge._