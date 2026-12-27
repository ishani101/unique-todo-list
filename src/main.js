const STORAGE_KEY = "dayflow_tasks_v1";
const taskForm = document.querySelector("#taskForm");
const taskInput = document.querySelector("#taskInput");
const priorityInput = document.querySelector("#priorityInput");
const taskList = document.querySelector("#taskList");
const emptyState = document.querySelector("#emptyState");
const toast = document.querySelector("#toast");
let tasks = loadTasks();
let currentFilter = "all";
let editingId = null;
let toastTimer;

function loadTasks() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; }
  catch { return []; }
}
function saveTasks() { localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks)); }
function escapeHTML(value) {
  return value.replace(/[&<>"']/g, char => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[char]));
}
function notify(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2200);
}
function filteredTasks() {
  if (currentFilter === "active") return tasks.filter(task => !task.completed);
  if (currentFilter === "completed") return tasks.filter(task => task.completed);
  return tasks;
}
function render() {
  const done = tasks.filter(task => task.completed).length;
  const active = tasks.length - done;
  const percent = tasks.length ? Math.round(done / tasks.length * 100) : 0;
  document.querySelector("#allCount").textContent = tasks.length;
  document.querySelector("#activeCount").textContent = active;
  document.querySelector("#completedCount").textContent = done;
  document.querySelector("#progressPercent").textContent = `${percent}%`;
  document.querySelector("#progressFill").style.width = `${percent}%`;
  document.querySelector("#progressDone").textContent = `${done} of ${tasks.length} tasks done`;
  const visible = filteredTasks();
  document.querySelector("#visibleCount").textContent = visible.length;
  taskList.innerHTML = visible.map(task => `
    <article class="task-card ${task.completed ? "is-complete" : ""}" data-id="${task.id}">
      <button class="check-button ${task.completed ? "checked" : ""}" data-action="toggle" aria-label="${task.completed ? "Mark incomplete" : "Complete task"}">${task.completed ? "✓" : ""}</button>
      <div class="task-copy"><div class="task-title">${escapeHTML(task.text)}</div><div class="task-meta"><span class="priority-dot ${task.priority}"></span>${task.priority} priority <span class="meta-separator">·</span> ${task.created}</div></div>
      <div class="task-actions"><button data-action="edit" aria-label="Edit task" title="Edit">✎</button><button data-action="delete" aria-label="Delete task" title="Delete">×</button></div>
    </article>`).join("");
  emptyState.classList.toggle("visible", visible.length === 0);
  taskList.classList.toggle("hidden", visible.length === 0);
  document.querySelectorAll("[data-filter]").forEach(button => {
    button.classList.toggle("active", button.classList.contains("nav-item") && button.dataset.filter === currentFilter);
    button.classList.toggle("selected", button.classList.contains("filter-tab") && button.dataset.filter === currentFilter);
  });
}
taskForm.addEventListener("submit", event => {
  event.preventDefault();
  const text = taskInput.value.trim();
  if (!text) return;
  if (editingId) {
    const task = tasks.find(item => item.id === editingId);
    if (task) { task.text = text; task.priority = priorityInput.value; }
    editingId = null;
    taskForm.querySelector("button[type=submit]").innerHTML = 'Add task <span>↗</span>';
    notify("Your task has been updated.");
  } else {
    tasks.unshift({ id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()), text, priority: priorityInput.value, completed: false, created: new Intl.DateTimeFormat("en", { month: "short", day: "numeric" }).format(new Date()) });
    notify("A fresh task added. You’ve got this!");
  }
  saveTasks(); taskForm.reset(); priorityInput.value = "medium"; render(); taskInput.focus();
});
taskList.addEventListener("click", event => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  const card = button.closest(".task-card");
  const task = tasks.find(item => item.id === card.dataset.id);
  if (!task) return;
  const action = button.dataset.action;
  if (action === "toggle") {
    task.completed = !task.completed;
    notify(task.completed ? "Nicely done! Task completed." : "Task moved back to your list.");
  } else if (action === "delete") {
    tasks = tasks.filter(item => item.id !== task.id);
    if (editingId === task.id) cancelEdit();
    notify("Task deleted.");
  } else if (action === "edit") {
    editingId = task.id; taskInput.value = task.text; priorityInput.value = task.priority;
    taskForm.querySelector("button[type=submit]").innerHTML = 'Save changes <span>✓</span>';
    taskInput.focus(); taskInput.select(); notify("Edit your task, then save.");
  }
  saveTasks(); render();
});
function cancelEdit() {
  editingId = null; taskForm.reset();
  taskForm.querySelector("button[type=submit]").innerHTML = 'Add task <span>↗</span>';
}
document.querySelectorAll("[data-filter]").forEach(button => button.addEventListener("click", () => {
  currentFilter = button.dataset.filter; render();
}));
document.querySelector("#clearCompleted").addEventListener("click", () => {
  const before = tasks.length;
  tasks = tasks.filter(task => !task.completed);
  if (tasks.length === before) return notify("No completed tasks to clear.");
  saveTasks(); render(); notify("Completed tasks cleared.");
});
document.querySelector("#todayText").textContent = new Intl.DateTimeFormat("en", { weekday: "long", month: "long", day: "numeric" }).format(new Date());
render();