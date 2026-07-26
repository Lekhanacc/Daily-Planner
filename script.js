(() => {
  'use strict';
 
  const STORAGE_KEY = 'dailyPlanner';
  const MAX_HISTORY_DAYS = 7; // previous days kept, in addition to today
 
  /* ---------------------------------------------------------
     DOM REFERENCES
  --------------------------------------------------------- */
  const el = {
    dateDay: document.getElementById('dateDay'),
    dateFull: document.getElementById('dateFull'),
    progressCount: document.getElementById('progressCount'),
    progressFill: document.getElementById('progressFill'),
    addTaskForm: document.getElementById('addTaskForm'),
    taskInput: document.getElementById('taskInput'),
    filters: document.querySelectorAll('.filter-btn'),
    taskList: document.getElementById('taskList'),
    emptyState: document.getElementById('emptyState'),
    historyList: document.getElementById('historyList'),
  };
 
  let planner = null;
  let currentFilter = 'all'; // all | active | completed
 
  /* ---------------------------------------------------------
     DATE HELPERS
  --------------------------------------------------------- */
 
  /** Returns today's date as YYYY-MM-DD using local time. */
  function todayKey() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }
 
  const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
 
  /** Formats a YYYY-MM-DD key into { weekday, full } for display. */
  function formatDateKey(key) {
    const [y, m, d] = key.split('-').map(Number);
    const dateObj = new Date(y, m - 1, d);
    return {
      weekday: WEEKDAYS[dateObj.getDay()],
      full: `${d} ${MONTHS[m - 1]} ${y}`,
    };
  }
 
  /* ---------------------------------------------------------
     PERSISTENCE
  --------------------------------------------------------- */
 
  function loadPlanner() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) {
      console.warn('Could not read saved planner, starting fresh.', e);
    }
    return null;
  }
 
  function savePlanner() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(planner));
    } catch (e) {
      console.warn('Could not save planner.', e);
    }
  }
 
  function generateId() {
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  }
 
  /* ---------------------------------------------------------
     PLANNER INITIALIZATION + DAY ROLLOVER
     - Completed tasks stay in their original day forever.
     - Incomplete tasks are copied into the new "today".
     - History keeps only the latest MAX_HISTORY_DAYS days.
  --------------------------------------------------------- */
 
  function initPlanner() {
    const today = todayKey();
    const saved = loadPlanner();
 
    if (!saved || !saved.currentDate || !Array.isArray(saved.days) || saved.days.length === 0) {
      // First-ever run: create a fresh today.
      planner = {
        currentDate: today,
        days: [{ date: today, tasks: [] }],
      };
      savePlanner();
      return;
    }
 
    planner = saved;
 
    if (planner.currentDate !== today) {
      rolloverToNewDay(today);
    }
  }
 
  function rolloverToNewDay(today) {
    const previousDay = planner.days[planner.days.length - 1];
 
    // Incomplete tasks are copied (fresh ids) into the new day.
    const carriedTasks = previousDay.tasks
      .filter((t) => !t.completed)
      .map((t) => ({ id: generateId(), text: t.text, completed: false }));
 
    // previousDay itself is left completely untouched — it becomes history.
    planner.days.push({ date: today, tasks: carriedTasks });
    planner.currentDate = today;
 
    // Keep only the latest MAX_HISTORY_DAYS previous days + today.
    const maxTotal = MAX_HISTORY_DAYS + 1;
    if (planner.days.length > maxTotal) {
      planner.days = planner.days.slice(planner.days.length - maxTotal);
    }
 
    savePlanner();
  }
 
  function getToday() {
    return planner.days[planner.days.length - 1];
  }
 
  /* ---------------------------------------------------------
     RENDER: HEADER
  --------------------------------------------------------- */
 
  function renderHeader() {
    const { weekday, full } = formatDateKey(planner.currentDate);
    el.dateDay.textContent = weekday;
    el.dateFull.textContent = full;
  }
 
  /* ---------------------------------------------------------
     RENDER: PROGRESS
  --------------------------------------------------------- */
 
  function renderProgress() {
    const tasks = getToday().tasks;
    const completed = tasks.filter((t) => t.completed).length;
    const total = tasks.length;
    const pct = total === 0 ? 0 : Math.round((completed / total) * 100);
 
    el.progressFill.style.width = `${pct}%`;
    el.progressCount.textContent = `${completed} of ${total} completed`;
  }
 
  /* ---------------------------------------------------------
     RENDER: TASK LIST
  --------------------------------------------------------- */
 
  function getFilteredTasks() {
    const tasks = getToday().tasks;
    if (currentFilter === 'active') return tasks.filter((t) => !t.completed);
    if (currentFilter === 'completed') return tasks.filter((t) => t.completed);
    return tasks;
  }
 
  function renderTaskList() {
    const tasks = getFilteredTasks();
    el.taskList.innerHTML = '';
 
    const hasAnyTasks = getToday().tasks.length > 0;
    el.emptyState.classList.toggle('hidden-state', hasAnyTasks);
 
    tasks.forEach((task) => {
      el.taskList.appendChild(buildTaskElement(task));
    });
  }
 
  function buildTaskElement(task) {
    const li = document.createElement('li');
    li.className = 'task-item' + (task.completed ? ' completed' : '');
    li.dataset.id = task.id;
 
    // Checkbox
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.className = 'task-checkbox';
    checkbox.checked = task.completed;
    checkbox.setAttribute('aria-label', 'Mark task complete');
    checkbox.addEventListener('change', () => toggleComplete(task.id));
 
    // Task text
    const span = document.createElement('span');
    span.className = 'task-text';
    span.textContent = task.text;
 
    // Actions
    const actions = document.createElement('div');
    actions.className = 'task-actions';
 
    const editBtn = document.createElement('button');
    editBtn.className = 'icon-btn edit-btn';
    editBtn.type = 'button';
    editBtn.title = 'Edit';
    editBtn.innerHTML = '&#9998;';
    editBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      startEditing(li, task);
    });
 
    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'icon-btn delete-btn';
    deleteBtn.type = 'button';
    deleteBtn.title = 'Delete';
    deleteBtn.innerHTML = '&#10005;';
    deleteBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      deleteTask(task.id);
    });
 
    actions.appendChild(editBtn);
    actions.appendChild(deleteBtn);
 
    li.appendChild(checkbox);
    li.appendChild(span);
    li.appendChild(actions);
 
    // Mobile: tap the task to reveal action buttons.
    li.addEventListener('click', (e) => {
      if (e.target === checkbox) return;
      const alreadyTapped = li.classList.contains('tapped');
      document.querySelectorAll('.task-item.tapped').forEach((item) => {
        if (item !== li) item.classList.remove('tapped');
      });
      li.classList.toggle('tapped', !alreadyTapped);
    });
 
    return li;
  }
 
  function startEditing(li, task) {
    const span = li.querySelector('.task-text');
    if (!span) return;
 
    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'task-edit-input';
    input.value = task.text;
    input.maxLength = 140;
 
    li.replaceChild(input, span);
    input.focus();
    input.setSelectionRange(input.value.length, input.value.length);
 
    const commit = () => {
      const value = input.value.trim();
      if (value) {
        task.text = value;
        savePlanner();
      }
      renderAll();
    };
 
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') commit();
      if (e.key === 'Escape') renderAll();
    });
    input.addEventListener('blur', commit);
  }
 
  /* ---------------------------------------------------------
     TASK ACTIONS
  --------------------------------------------------------- */
 
  function addTask(text) {
    const trimmed = text.trim();
    if (!trimmed) return;
    getToday().tasks.push({ id: generateId(), text: trimmed, completed: false });
    savePlanner();
    renderAll();
  }
 
  function toggleComplete(id) {
    const task = getToday().tasks.find((t) => t.id === id);
    if (!task) return;
    task.completed = !task.completed;
    savePlanner();
    renderAll();
  }
 
  function deleteTask(id) {
    const today = getToday();
    today.tasks = today.tasks.filter((t) => t.id !== id);
    savePlanner();
    renderAll();
  }
 
  /* ---------------------------------------------------------
     RENDER: HISTORY (previous days, read-only, latest 7)
  --------------------------------------------------------- */
 
  function renderHistory() {
    const historyDays = planner.days.slice(0, -1).slice(-MAX_HISTORY_DAYS);
    el.historyList.innerHTML = '';
 
    if (historyDays.length === 0) {
      const msg = document.createElement('p');
      msg.className = 'history-empty';
      msg.textContent = 'No previous days yet.';
      el.historyList.appendChild(msg);
      return;
    }
 
    // Most recent previous day first.
    [...historyDays].reverse().forEach((day) => {
      el.historyList.appendChild(buildHistoryDayElement(day));
    });
  }
 
  function buildHistoryDayElement(day) {
    const { weekday, full } = formatDateKey(day.date);
    const completedCount = day.tasks.filter((t) => t.completed).length;
    const total = day.tasks.length;
 
    const wrapper = document.createElement('div');
    wrapper.className = 'history-day';
 
    const header = document.createElement('div');
    header.className = 'history-day-header';
    header.innerHTML = `
      <span class="history-date">${weekday}, ${full}</span>
      <span style="display:flex;align-items:center;">
        <span class="history-ratio">${completedCount} of ${total}</span>
        <span class="history-chevron">&#9662;</span>
      </span>
    `;
    header.addEventListener('click', () => wrapper.classList.toggle('open'));
 
    const tasksWrap = document.createElement('div');
    tasksWrap.className = 'history-tasks';
 
    if (total === 0) {
      const none = document.createElement('p');
      none.className = 'history-empty';
      none.textContent = 'Nothing was planned this day.';
      tasksWrap.appendChild(none);
    } else {
      day.tasks.forEach((t) => {
        const row = document.createElement('div');
        row.className = 'history-task' + (t.completed ? ' done' : '');
        row.innerHTML = `<span class="dot"></span><span>${escapeHtml(t.text)}</span>`;
        tasksWrap.appendChild(row);
      });
    }
 
    wrapper.appendChild(header);
    wrapper.appendChild(tasksWrap);
    return wrapper;
  }
 
  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }
 
  /* ---------------------------------------------------------
     FILTERS
  --------------------------------------------------------- */
 
  function setFilter(filter) {
    currentFilter = filter;
    el.filters.forEach((btn) => {
      const isActive = btn.dataset.filter === filter;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-selected', String(isActive));
    });
    renderTaskList();
  }
 
  /* ---------------------------------------------------------
     MASTER RENDER
  --------------------------------------------------------- */
 
  function renderAll() {
    renderHeader();
    renderProgress();
    renderTaskList();
    renderHistory();
  }
 
  /* ---------------------------------------------------------
     EVENT LISTENERS
  --------------------------------------------------------- */
 
  el.addTaskForm.addEventListener('submit', (e) => {
    e.preventDefault();
    addTask(el.taskInput.value);
    el.taskInput.value = '';
    el.taskInput.focus();
  });
 
  el.filters.forEach((btn) => {
    btn.addEventListener('click', () => setFilter(btn.dataset.filter));
  });
 
  // Tapping outside any task collapses revealed mobile actions.
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.task-item')) {
      document.querySelectorAll('.task-item.tapped').forEach((item) => item.classList.remove('tapped'));
    }
  });
 
  /* ---------------------------------------------------------
     INIT
  --------------------------------------------------------- */
 
  initPlanner();
  renderAll();
})();
 