// ============================================================
// TaskFlow — AngularJS 1.x Application
// Single module + single controller (legacy flat architecture)
// ============================================================

// Define the AngularJS module. No sub-modules, no services —
// everything lives directly on $scope (classic AngularJS 1.x style).
angular.module('taskApp', [])

  // Dependency-injection array notation avoids minification breakage.
  .controller('TaskController', ['$scope', '$http', function($scope, $http) {

    // Base URL for json-server REST API
    var API = 'http://localhost:3000/tasks';

    // ---- Application State (all on $scope, no service layer) ----
    $scope.tasks   = [];
    $scope.newTask = '';
    $scope.loading = false;
    $scope.error   = null;

    // ============================================================
    // LOAD — GET /tasks
    // Fetches the full task list on every call (no caching).
    // Called at startup and after most mutations — inefficient but
    // typical of legacy code that "always refreshes from server".
    // ============================================================
    $scope.loadTasks = function() {
      $scope.loading = true;
      $scope.error   = null;

      $http.get(API)
        .then(function(response) {
          $scope.tasks = response.data;
        })
        .catch(function() {
          $scope.error = 'Failed to load tasks. Is json-server running?';
        })
        .finally(function() {
          $scope.loading = false;
        });
    };

    // ============================================================
    // ADD — POST /tasks
    //
    // BUG 1 (intentional): newTask is never trimmed or validated.
    //   A user can submit an empty string or spaces as a task title.
    //   Fix: add `if (!$scope.newTask.trim()) return;` before POST.
    //
    // BUG 2 (intentional): after a successful POST we call
    //   loadTasks() to refresh the list instead of pushing the
    //   returned task object onto $scope.tasks directly.
    //   On a slow connection this causes the new task to appear,
    //   disappear briefly, then reappear — a duplicate-flash bug.
    //   Fix: push response.data onto $scope.tasks instead of
    //   re-fetching the whole list.
    // ============================================================
    $scope.addTask = function() {

      // BUG 1 — no validation here; blank titles are accepted
      var payload = {
        title:     $scope.newTask,
        completed: false
      };

      $http.post(API, payload)
        .then(function(/* response */) {
          $scope.newTask = '';

          // BUG 2 — should be: $scope.tasks.push(response.data);
          // Instead we reload the full list, causing the flicker.
          $scope.loadTasks();
        })
        .catch(function() {
          $scope.error = 'Failed to add task.';
        });
    };

    // ============================================================
    // DELETE — DELETE /tasks/:id
    // Removes the task from the server then reloads the list.
    // Using loadTasks() here is redundant (we could splice the
    // local array), but consistent with the rest of the controller.
    // ============================================================
    $scope.deleteTask = function(id) {
      $http.delete(API + '/' + id)
        .then(function() {
          $scope.loadTasks();
        })
        .catch(function() {
          $scope.error = 'Failed to delete task.';
        });
    };

    // ============================================================
    // TOGGLE — PUT /tasks/:id
    //
    // BUG 3 (intentional): The checkbox is bound to task.completed
    //   via ng-model, so clicking it mutates the object BEFORE this
    //   function runs. We then call loadTasks() immediately after
    //   the PUT, which re-fetches from the server and overwrites
    //   the locally-mutated value — causing a visible flicker and
    //   also discarding any inline edit that may be in progress on
    //   another row.
    //   Additionally, if the PUT request fails we never roll back
    //   the local checkbox state.
    //   Fix: use $http.patch with only {completed: !task.completed},
    //   update the local object on success, and skip loadTasks().
    // ============================================================
    $scope.toggleTask = function(task) {
      // task.completed is already flipped by ng-model at this point
      $http.put(API + '/' + task.id, task)
        .then(function() {
          // BUG 3 — unnecessary full reload; overwrites unsaved edits
          $scope.loadTasks();
        })
        .catch(function() {
          $scope.error = 'Failed to update task.';
        });
    };

    // ============================================================
    // EDIT (inline) — stash original title so Cancel can restore it
    // ============================================================
    $scope.startEdit = function(task) {
      task.editing = true;
      task._backup = task.title;   // store original for cancel
    };

    $scope.cancelEdit = function(task) {
      task.title   = task._backup; // restore original
      task.editing = false;
    };

    // ============================================================
    // SAVE — PATCH /tasks/:id
    // Only sends the updated title field (minimal PATCH).
    // ============================================================
    $scope.saveTask = function(task) {
      $http.patch(API + '/' + task.id, { title: task.title })
        .then(function() {
          task.editing = false;
          // Reload to stay in sync (again, inefficient pattern)
          $scope.loadTasks();
        })
        .catch(function() {
          $scope.error = 'Failed to save task.';
        });
    };

    // ============================================================
    // Helper — count remaining (incomplete) tasks
    // Computed inline on the controller instead of a filter/service.
    // ============================================================
    $scope.remainingCount = function() {
      var count = 0;
      for (var i = 0; i < $scope.tasks.length; i++) {
        if (!$scope.tasks[i].completed) count++;
      }
      return count;
      // More idiomatic: $scope.tasks.filter(t => !t.completed).length
      // but the loop above mirrors the kind of verbose legacy code
      // that was common before ES5 array methods were widely used.
    };

    // ---- Initial data load ----
    $scope.loadTasks();

  }]);
