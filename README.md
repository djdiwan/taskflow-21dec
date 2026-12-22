# TaskFlow

A simple task management app built with AngularJS 1.x and a `json-server` REST backend.

## Tech Stack

- **Frontend:** AngularJS 1.8.3 (CDN), plain HTML/CSS
- **Backend:** [json-server](https://github.com/typicode/json-server) — mock REST API backed by `db.json`

## Getting Started

**Prerequisites:** Node.js and npm installed.

1. Install dependencies:
   ```bash
   npm install
   ```

2. Start the json-server API (defaults to port 3000):
   ```bash
   npx json-server db.json
   ```

3. Open `index.html` in your browser (or serve it with any static file server).

## Tests

Playwright regression tests for the known `toggleTask` bug (BUG 3) live in `tests/`:

```bash
npx playwright install chromium   # first run only
npm test
```

The test run starts its own json-server on port 3000 (stop any running one first) against a copy of `tests/fixtures/db.json`, so `db.json` is not modified. The tests check the correct behavior and are marked `test.fail()` while the bug is present. Once BUG 3 is fixed they report "Expected to fail, but passed"; remove the markers at that point.

## Features

- Add, edit, and delete tasks
- Mark tasks complete/incomplete via checkbox
- Inline editing with save and cancel
- Live task counter (remaining / total)
- Error banner for failed API calls

## Project Structure

```
taskflow/
├── index.html       # App shell and AngularJS template
├── app.js           # AngularJS module and TaskController
├── style.css        # Styles
├── db.json          # json-server data store
└── package.json
```

## API

json-server exposes a standard REST API on `http://localhost:3000/tasks`:

| Method | Endpoint       | Description        |
|--------|----------------|--------------------|
| GET    | /tasks         | Fetch all tasks    |
| POST   | /tasks         | Create a task      |
| PUT    | /tasks/:id     | Replace a task     |
| PATCH  | /tasks/:id     | Update a task      |
| DELETE | /tasks/:id     | Delete a task      |

A task object looks like:
```json
{ "id": 1, "title": "Buy groceries", "completed": false }
```
