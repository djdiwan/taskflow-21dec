// Unit tests for TaskController in app.js covering intentional BUG 1, BUG 2, and BUG 3.
//
// Each bug has two sets of tests:
//   1. "current behavior" tests (passing) — document and verify the intentional bug as implemented.
//   2. "desired behavior" tests (it.failing) — assert the expected fixed behavior without breaking
//      the suite. Once a bug is fixed in app.js, Jest will report its it.failing test as
//      "Failing test passed"; convert it to a normal `it` and remove/update the bug-documenting test.

require('angular');
require('angular-mocks');
require('../app');

const API = 'http://localhost:3000/tasks';

const INITIAL_TASKS = [
  { id: 1, title: 'Buy groceries', completed: false },
  { id: 2, title: 'Write unit tests', completed: false },
];

describe('TaskController', () => {
  let $scope;
  let $httpBackend;

  function initController(initialTasks = INITIAL_TASKS) {
    const $injector = angular.injector(['ng', 'ngMock', 'taskApp']);
    const $rootScope = $injector.get('$rootScope');
    const $controller = $injector.get('$controller');
    $httpBackend = $injector.get('$httpBackend');
    $scope = $rootScope.$new();

    // Controller calls $scope.loadTasks() on initialization.
    $httpBackend.expectGET(API).respond(200, initialTasks.map((t) => ({ ...t })));
    $controller('TaskController', { $scope });
    $httpBackend.flush();
  }

  function verifyNoPendingHttp() {
    $httpBackend.verifyNoOutstandingExpectation();
    $httpBackend.verifyNoOutstandingRequest();
  }

  beforeEach(() => {
    initController();
  });

  // =========================================================================
  // BUG 1 — addTask accepts empty or whitespace-only titles
  // Ref: app.js lines 47-49, 59-78
  // =========================================================================
  describe('BUG 1: addTask validation for blank/whitespace titles', () => {
    it('current behavior: POSTs when newTask is an empty string', () => {
      const created = { id: 3, title: '', completed: false };
      $scope.newTask = '';

      $httpBackend.expectPOST(API, { title: '', completed: false }).respond(201, created);
      $httpBackend.expectGET(API).respond(200, [...INITIAL_TASKS, created]);

      $scope.addTask();
      $httpBackend.flush();

      expect($scope.tasks).toHaveLength(3);
      expect($scope.tasks[2].title).toBe('');
      verifyNoPendingHttp();
    });

    it('current behavior: POSTs when newTask is whitespace-only', () => {
      const created = { id: 3, title: '   ', completed: false };
      $scope.newTask = '   ';

      $httpBackend.expectPOST(API, { title: '   ', completed: false }).respond(201, created);
      $httpBackend.expectGET(API).respond(200, [...INITIAL_TASKS, created]);

      $scope.addTask();
      $httpBackend.flush();

      expect($scope.tasks).toHaveLength(3);
      expect($scope.tasks[2].title).toBe('   ');
      verifyNoPendingHttp();
    });

    // BUG 1 desired behavior: addTask should reject empty strings without issuing a POST.
    it.failing('desired behavior (BUG 1): does not POST when newTask is empty', () => {
      $scope.newTask = '';

      $scope.addTask();

      // No HTTP request should be queued at all.
      verifyNoPendingHttp();
    });

    // BUG 1 desired behavior: addTask should trim/reject whitespace-only titles without issuing a POST.
    it.failing('desired behavior (BUG 1): does not POST when newTask is whitespace-only', () => {
      $scope.newTask = '   ';

      $scope.addTask();

      // No HTTP request should be queued at all.
      verifyNoPendingHttp();
    });
  });

  // =========================================================================
  // BUG 2 — addTask re-fetches all tasks via loadTasks() instead of pushing response.data
  // Ref: app.js lines 51-57, 67-74
  // =========================================================================
  describe('BUG 2: addTask re-fetches full list instead of pushing response.data', () => {
    it('current behavior: issues a GET /tasks (loadTasks) after a successful POST', () => {
      const created = { id: 3, title: 'Ship release', completed: false };
      $scope.newTask = 'Ship release';

      $httpBackend.expectPOST(API, { title: 'Ship release', completed: false }).respond(201, created);
      // BUG 2: addTask triggers a full GET reload instead of pushing response.data.
      $httpBackend.expectGET(API).respond(200, [...INITIAL_TASKS, created]);

      $scope.addTask();
      $httpBackend.flush();

      expect($scope.newTask).toBe('');
      expect($scope.tasks).toHaveLength(3);
      expect($scope.tasks[2]).toEqual(created);
      verifyNoPendingHttp();
    });

    // BUG 2 desired behavior: push response.data onto $scope.tasks with no extra GET /tasks call.
    it.failing('desired behavior (BUG 2): pushes response.data onto $scope.tasks without calling loadTasks()', () => {
      const created = { id: 3, title: 'Ship release', completed: false };
      $scope.newTask = 'Ship release';

      $httpBackend.expectPOST(API, { title: 'Ship release', completed: false }).respond(201, created);

      $scope.addTask();
      // Fails while BUG 2 is present because addTask issues an unexpected GET /tasks.
      $httpBackend.flush();

      expect($scope.newTask).toBe('');
      expect($scope.tasks).toHaveLength(3);
      expect($scope.tasks[2]).toEqual(created);
      verifyNoPendingHttp();
    });
  });

  // =========================================================================
  // BUG 3 — toggleTask sends PUT + calls loadTasks(), discards edits, no rollback on failure
  // Ref: app.js lines 99-121
  // =========================================================================
  describe('BUG 3: toggleTask PUT + loadTasks() reload and missing rollback', () => {
    it('current behavior: sends PUT followed by GET /tasks re-fetch (discarding unsaved edits on other rows)', () => {
      // Start an inline edit on row 2 before toggling row 1.
      const otherTask = $scope.tasks[1];
      $scope.startEdit(otherTask);
      otherTask.title = 'Unsaved inline edit';

      // Simulate ng-model mutating task.completed before toggleTask runs.
      const toggled = $scope.tasks[0];
      toggled.completed = true;

      const serverTasks = [
        { id: 1, title: 'Buy groceries', completed: true },
        { id: 2, title: 'Write unit tests', completed: false },
      ];

      $httpBackend.expectPUT(`${API}/1`, toggled).respond(200, serverTasks[0]);
      // BUG 3: toggleTask calls loadTasks(), replacing $scope.tasks and wiping row 2's edit state.
      $httpBackend.expectGET(API).respond(200, serverTasks);

      $scope.toggleTask(toggled);
      $httpBackend.flush();

      expect($scope.tasks[1].editing).toBeUndefined();
      expect($scope.tasks[1].title).toBe('Write unit tests');
      verifyNoPendingHttp();
    });

    it('current behavior: failed PUT leaves task.completed mutated (no rollback)', () => {
      const task = $scope.tasks[0];
      // Simulate ng-model flipping completed from false -> true before toggleTask runs.
      task.completed = true;

      $httpBackend.expectPUT(`${API}/1`, task).respond(500, 'Server error');

      $scope.toggleTask(task);
      $httpBackend.flush();

      expect($scope.error).toBe('Failed to update task.');
      // BUG 3: task.completed remains true instead of rolling back to false.
      expect(task.completed).toBe(true);
      verifyNoPendingHttp();
    });

    // BUG 3 desired behavior: PATCH only { completed: ... }, update locally, and skip loadTasks().
    it.failing('desired behavior (BUG 3): sends PATCH with { completed } and updates locally without calling loadTasks()', () => {
      const otherTask = $scope.tasks[1];
      $scope.startEdit(otherTask);
      otherTask.title = 'Unsaved inline edit';

      const task = $scope.tasks[0];
      const nextCompleted = !task.completed;

      $httpBackend
        .expectPATCH(`${API}/1`, { completed: nextCompleted })
        .respond(200, { ...task, completed: nextCompleted });

      $scope.toggleTask(task);
      $httpBackend.flush();

      expect(task.completed).toBe(nextCompleted);
      // Unsaved inline edit on the other row must remain intact (no GET /tasks reload).
      expect($scope.tasks[1].editing).toBe(true);
      expect($scope.tasks[1].title).toBe('Unsaved inline edit');
      verifyNoPendingHttp();
    });

    // BUG 3 desired behavior: roll back task.completed when the update request fails.
    it.failing('desired behavior (BUG 3): rolls back task.completed on update failure', () => {
      const task = $scope.tasks[0];
      // Simulate ng-model flipping completed from false -> true before toggleTask runs.
      task.completed = true;

      $httpBackend.expect('PATCH', `${API}/1`).respond(500, 'Server error');

      $scope.toggleTask(task);
      $httpBackend.flush();

      expect($scope.error).toBe('Failed to update task.');
      expect(task.completed).toBe(false);
      verifyNoPendingHttp();
    });
  });
});
