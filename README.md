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

```bash
npm run test:unit   # Jest + angular-mocks unit tests (test/app.spec.js) covering BUG 1, BUG 2, and BUG 3
npm run test:e2e    # Playwright E2E regression tests (tests/) for BUG 3
npm test            # Run both unit and E2E suites
```

- **Unit tests (`test/app.spec.js`):** Instantiate `TaskController` with `$httpBackend` (no server required). Current buggy behavior is verified with passing tests; desired fixed behavior is documented with `it.failing` tests referencing BUG 1/2/3.
- **E2E tests (`tests/`):** Run `npx playwright install chromium` on first run. Starts its own json-server on port 3000 (stop any running one first) against a copy of `tests/fixtures/db.json`, so `db.json` is not modified. Tests assert the desired behavior and are marked `test.fail()` while BUG 3 is present. Once a bug is fixed, Jest/Playwright will report its expected-to-fail test as passing — remove the `it.failing` / `test.fail()` marker at that point.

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
