const STORAGE_KEY = 'todo-list';

let todos = [];
let currentFilter = '전체';
let searchQuery = '';
let editingId = null;

// ── Storage ───────────────────────────────────────

function saveTodos() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
}

function loadTodos() {
  const raw = localStorage.getItem(STORAGE_KEY);
  const data = raw ? JSON.parse(raw) : [];
  todos = data.map(migrateTodo);
}

function migrateTodo(t) {
  return {
    priority: '보통',
    dueDate: '',
    ...t,
  };
}

// ── Date helpers ──────────────────────────────────

function setPageDate() {
  const d = new Date();
  const opts = { year: 'numeric', month: 'long', day: 'numeric', weekday: 'short' };
  document.getElementById('page-date').textContent = d.toLocaleDateString('ko-KR', opts);
}

function formatDueDate(dateStr) {
  if (!dateStr) return '-';
  const d = new Date(dateStr + 'T00:00:00');
  return `${d.getMonth() + 1}/${d.getDate()}`;
}

function isOverdue(todo) {
  if (!todo.dueDate || todo.completed) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return new Date(todo.dueDate + 'T00:00:00') < today;
}

// ── Stats & Progress ──────────────────────────────

function updateStats() {
  const total = todos.length;
  const done = todos.filter(t => t.completed).length;
  const active = total - done;
  const pct = total === 0 ? 0 : Math.round((done / total) * 100);

  document.getElementById('stat-total-count').textContent = total;
  document.getElementById('stat-active-count').textContent = active;
  document.getElementById('stat-done-count').textContent = done;
  document.getElementById('progress-pct').textContent = `${pct}%`;
  document.getElementById('progress-fill').style.width = `${pct}%`;
}

// ── Filtering ─────────────────────────────────────

function getFilteredTodos() {
  return todos.filter(t => {
    const matchFilter =
      currentFilter === '전체' ||
      (currentFilter === '진행 중' && !t.completed) ||
      (currentFilter === '완료' && t.completed);
    const matchSearch = t.text.toLowerCase().includes(searchQuery.toLowerCase());
    return matchFilter && matchSearch;
  });
}

// ── Render ────────────────────────────────────────

function renderTodos() {
  const tbody = document.getElementById('todo-tbody');
  const emptyState = document.getElementById('empty-state');
  const filtered = getFilteredTodos();

  tbody.innerHTML = '';

  if (filtered.length === 0) {
    emptyState.classList.add('visible');
  } else {
    emptyState.classList.remove('visible');
    filtered.forEach(todo => tbody.appendChild(createRow(todo)));
  }

  updateStats();
}

function createRow(todo) {
  const tr = document.createElement('tr');
  if (todo.completed) tr.classList.add('row-done');

  const overdue = isOverdue(todo);

  const safeId       = escapeHtml(todo.id);
  const safeCategory = escapeHtml(todo.category);
  const safePriority = escapeHtml(todo.priority);

  tr.innerHTML = `
    <td class="td-check col-check">
      <input type="checkbox" ${todo.completed ? 'checked' : ''} data-id="${safeId}" />
    </td>
    <td class="col-title">
      <span class="todo-title">${escapeHtml(todo.text)}</span>
    </td>
    <td class="col-cat">
      <span class="badge badge-${safeCategory}">${safeCategory}</span>
    </td>
    <td class="col-pri">
      <span class="badge badge-${safePriority}">${safePriority}</span>
    </td>
    <td class="col-due td-due ${overdue ? 'overdue' : ''}">
      ${formatDueDate(todo.dueDate)}${overdue ? ' !' : ''}
    </td>
    <td class="col-status">
      <span class="status-badge ${todo.completed ? 'status-done' : 'status-active'}">
        ${todo.completed ? '완료' : '진행 중'}
      </span>
    </td>
    <td class="col-action">
      <div class="action-group">
        <button class="btn-row btn-row-edit" data-id="${safeId}">수정</button>
        <button class="btn-row btn-row-delete" data-id="${safeId}">삭제</button>
      </div>
    </td>
  `;

  tr.querySelector('input[type="checkbox"]').addEventListener('change', () => toggleComplete(todo.id));
  tr.querySelector('.btn-row-edit').addEventListener('click', () => openEditModal(todo.id));
  tr.querySelector('.btn-row-delete').addEventListener('click', () => deleteTodo(todo.id));

  return tr;
}

function escapeHtml(str) {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// ── CRUD ──────────────────────────────────────────

function toggleComplete(id) {
  const todo = todos.find(t => t.id === id);
  if (todo) {
    todo.completed = !todo.completed;
    saveTodos();
    renderTodos();
  }
}

function deleteTodo(id) {
  todos = todos.filter(t => t.id !== id);
  saveTodos();
  renderTodos();
}

// ── Modal ─────────────────────────────────────────

function openAddModal() {
  editingId = null;
  document.getElementById('modal-title').textContent = '할 일 추가';
  document.getElementById('m-text').value = '';
  document.getElementById('m-category').value = '업무';
  document.getElementById('m-priority').value = '보통';
  document.getElementById('m-due').value = '';
  document.getElementById('m-text').classList.remove('error');
  openModal();
}

function openEditModal(id) {
  const todo = todos.find(t => t.id === id);
  if (!todo) return;

  editingId = id;
  document.getElementById('modal-title').textContent = '할 일 수정';
  document.getElementById('m-text').value = todo.text;
  document.getElementById('m-category').value = todo.category;
  document.getElementById('m-priority').value = todo.priority;
  document.getElementById('m-due').value = todo.dueDate || '';
  document.getElementById('m-text').classList.remove('error');
  openModal();
}

function openModal() {
  document.getElementById('modal-overlay').classList.add('open');
  setTimeout(() => document.getElementById('m-text').focus(), 50);
}

function closeModal() {
  document.getElementById('modal-overlay').classList.remove('open');
  editingId = null;
}

function saveModal() {
  const text = document.getElementById('m-text').value.trim();
  if (!text) {
    document.getElementById('m-text').classList.add('error');
    document.getElementById('m-text').focus();
    return;
  }

  const category = document.getElementById('m-category').value;
  const priority = document.getElementById('m-priority').value;
  const dueDate = document.getElementById('m-due').value;

  if (editingId) {
    const todo = todos.find(t => t.id === editingId);
    if (todo) {
      todo.text = text;
      todo.category = category;
      todo.priority = priority;
      todo.dueDate = dueDate;
    }
  } else {
    todos.push({
      id: String(Date.now()),
      text,
      category,
      priority,
      dueDate,
      completed: false,
      createdAt: new Date().toISOString(),
    });
  }

  saveTodos();
  renderTodos();
  closeModal();
}

// ── Event binding ─────────────────────────────────

document.getElementById('open-modal-btn').addEventListener('click', openAddModal);
document.getElementById('modal-close').addEventListener('click', closeModal);
document.getElementById('modal-cancel').addEventListener('click', closeModal);
document.getElementById('modal-save').addEventListener('click', saveModal);

document.getElementById('modal-overlay').addEventListener('click', e => {
  if (e.target === document.getElementById('modal-overlay')) closeModal();
});

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeModal();
  if (e.key === 'Enter' && document.getElementById('modal-overlay').classList.contains('open')) {
    saveModal();
  }
});

document.getElementById('m-text').addEventListener('input', () => {
  document.getElementById('m-text').classList.remove('error');
});

document.querySelectorAll('.filter-tab').forEach(btn => {
  btn.addEventListener('click', () => {
    currentFilter = btn.dataset.filter;
    document.querySelectorAll('.filter-tab').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    renderTodos();
  });
});

document.getElementById('search-input').addEventListener('input', e => {
  searchQuery = e.target.value;
  renderTodos();
});

// ── Init ──────────────────────────────────────────

setPageDate();
loadTodos();
renderTodos();
