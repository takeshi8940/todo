'use strict';

// ── State ──────────────────────────────────────────────────────────────────
let todos  = load('todos') || [];
let filter = 'all';
let editingId = null;

// ── Persistence ────────────────────────────────────────────────────────────
function load(key)  { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } }
function save()     { localStorage.setItem('todos', JSON.stringify(todos)); }
function nextId()   { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

// ── DOM refs ───────────────────────────────────────────────────────────────
const $ = id => document.getElementById(id);
const inputForm      = $('inputForm');
const todoInput      = $('todoInput');
const todoList       = $('todoList');
const countEl        = $('count');
const emptyState     = $('emptyState');
const clearCompleted = $('clearCompleted');
const themeToggle    = $('themeToggle');
const filterBtns     = document.querySelectorAll('.filter-btn');

// ── Theme ──────────────────────────────────────────────────────────────────
const isDark = () => document.documentElement.dataset.theme === 'dark';

function applyTheme(dark) {
  document.documentElement.dataset.theme = dark ? 'dark' : '';
  themeToggle.textContent = dark ? '☽' : '☀';
  localStorage.setItem('theme', dark ? 'dark' : 'light');
}

applyTheme(localStorage.getItem('theme') === 'dark');
themeToggle.addEventListener('click', () => applyTheme(!isDark()));

// ── Render ─────────────────────────────────────────────────────────────────
function visible() {
  if (filter === 'active')    return todos.filter(t => !t.done);
  if (filter === 'completed') return todos.filter(t =>  t.done);
  return todos;
}

function render() {
  const list = visible();
  const activeCount = todos.filter(t => !t.done).length;

  // Count label
  countEl.textContent = `${activeCount} 件残り`;

  // Clear-completed button visibility
  const hasCompleted = todos.some(t => t.done);
  clearCompleted.style.visibility = hasCompleted ? 'visible' : 'hidden';

  // Empty state
  if (list.length === 0) {
    todoList.innerHTML = '';
    emptyState.classList.add('visible');
    return;
  }
  emptyState.classList.remove('visible');

  // Diff-like update: rebuild only changed items
  todoList.innerHTML = '';
  list.forEach(todo => {
    todoList.appendChild(createItem(todo));
  });
}

function createItem(todo) {
  const li = document.createElement('li');
  li.className = `todo-item${todo.done ? ' done' : ''}`;
  li.dataset.id = todo.id;

  // Checkbox
  const check = document.createElement('input');
  check.type = 'checkbox';
  check.className = 'todo-check';
  check.checked = todo.done;
  check.setAttribute('aria-label', 'タスク完了');
  check.addEventListener('change', () => toggle(todo.id));

  // Label / edit input
  if (editingId === todo.id) {
    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'todo-edit';
    input.value = todo.text;
    input.maxLength = 200;

    const finish = () => {
      const val = input.value.trim();
      if (val) updateText(todo.id, val);
      else     deleteTodo(todo.id);
    };
    input.addEventListener('blur', finish);
    input.addEventListener('keydown', e => {
      if (e.key === 'Enter')  { e.preventDefault(); finish(); }
      if (e.key === 'Escape') { editingId = null; render(); }
    });

    li.appendChild(check);
    li.appendChild(input);

    // Focus after mount
    requestAnimationFrame(() => {
      input.focus();
      input.setSelectionRange(input.value.length, input.value.length);
    });
  } else {
    const label = document.createElement('span');
    label.className = 'todo-label';
    label.textContent = todo.text;
    label.addEventListener('dblclick', () => { editingId = todo.id; render(); });
    label.title = 'ダブルクリックで編集';

    li.appendChild(check);
    li.appendChild(label);
  }

  // Delete button
  const del = document.createElement('button');
  del.className = 'delete-btn';
  del.textContent = '✕';
  del.setAttribute('aria-label', '削除');
  del.addEventListener('click', () => deleteTodo(todo.id));
  li.appendChild(del);

  return li;
}

// ── Mutations ──────────────────────────────────────────────────────────────
function addTodo(text) {
  todos.unshift({ id: nextId(), text, done: false });
  save();
  render();
}

function toggle(id) {
  const t = todos.find(t => t.id === id);
  if (t) { t.done = !t.done; save(); render(); }
}

function deleteTodo(id) {
  const li = todoList.querySelector(`[data-id="${id}"]`);
  if (li) {
    li.style.transition = 'opacity .15s, transform .15s';
    li.style.opacity = '0';
    li.style.transform = 'translateX(12px)';
    setTimeout(() => {
      todos = todos.filter(t => t.id !== id);
      if (editingId === id) editingId = null;
      save();
      render();
    }, 150);
  } else {
    todos = todos.filter(t => t.id !== id);
    save();
    render();
  }
}

function updateText(id, text) {
  const t = todos.find(t => t.id === id);
  if (t) { t.text = text; }
  editingId = null;
  save();
  render();
}

// ── Event Listeners ────────────────────────────────────────────────────────
inputForm.addEventListener('submit', e => {
  e.preventDefault();
  const text = todoInput.value.trim();
  if (!text) { todoInput.focus(); return; }
  addTodo(text);
  todoInput.value = '';
  todoInput.focus();
});

clearCompleted.addEventListener('click', () => {
  todos = todos.filter(t => !t.done);
  save();
  render();
});

filterBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    filter = btn.dataset.filter;
    filterBtns.forEach(b => b.classList.toggle('active', b === btn));
    render();
  });
});

// Click outside editing item to cancel
document.addEventListener('click', e => {
  if (editingId && !e.target.closest('.todo-item')) {
    editingId = null;
    render();
  }
});

// Keyboard shortcut: / to focus input
document.addEventListener('keydown', e => {
  if (e.key === '/' && document.activeElement !== todoInput) {
    e.preventDefault();
    todoInput.focus();
  }
});

// ── Init ───────────────────────────────────────────────────────────────────
render();
