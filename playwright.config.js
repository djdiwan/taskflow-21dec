// @ts-check
const { defineConfig, devices } = require('@playwright/test');

// app.js hard-codes the API at http://localhost:3000, so json-server serves
// both the API and the static frontend on that port, backed by a throwaway
// copy of tests/fixtures/db.json (the real db.json is never touched).
module.exports = defineConfig({
  testDir: './tests',
  workers: 1,
  use: {
    baseURL: 'http://localhost:3000',
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command:
      'node -e "require(\'fs\').copyFileSync(\'tests/fixtures/db.json\',\'tests/.db.test.json\')"' +
      ' && json-server tests/.db.test.json --static . --port 3000',
    url: 'http://localhost:3000/tasks',
    reuseExistingServer: false,
  },
});
