# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
# Start the json-server REST API (required before opening the app)
npx json-server db.json        # serves on http://localhost:3000

# Open the frontend (no build step — open directly or use any static server)
open index.html
npx serve .                    # alternative: static file server
```

There is no build, lint, or test tooling configured.

## Architecture

This is a flat, single-file AngularJS 1.x CRUD app. The entire frontend is one module and one controller with no services, routing, or components.

**Data flow:**
- `db.json` is the source of truth, managed by json-server at `http://localhost:3000/tasks`
- `app.js` defines `taskApp` module with a single `TaskController` that owns all state directly on `$scope`
- `index.html` is both the shell and the template — AngularJS directives (`ng-repeat`, `ng-model`, `ng-click`, etc.) are written inline
- There is no module bundler; AngularJS 1.8.3 is loaded from Google CDN before `app.js`

**Controller responsibilities (all in `app.js`):**
- `loadTasks` — GET /tasks, called on init and after most mutations
- `addTask` / `deleteTask` / `toggleTask` — POST/DELETE/PUT wrappers that call `loadTasks()` to refresh
- `startEdit` / `cancelEdit` / `saveTask` — inline edit state using `task.editing` and `task._backup` flags stored directly on task objects

**Known intentional bugs** (documented in `app.js` comments — do not silently fix unless asked):
- BUG 1: `addTask` accepts blank/whitespace titles
- BUG 2: `addTask` calls `loadTasks()` instead of pushing `response.data`, causing a flicker
- BUG 3: `toggleTask` calls `loadTasks()` after PUT, discarding unsaved edits on other rows and not rolling back on failure
