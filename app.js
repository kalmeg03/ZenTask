// ==========================================
// ZenTask - Premium Task Manager Application
// ==========================================

// State Management
let tasks = [];
let currentFilter = 'all';
let currentSort = 'none';
let searchQuery = '';

// DOM Elements
const taskForm = document.getElementById('task-form');
const taskInput = document.getElementById('task-input');
const taskCategory = document.getElementById('task-category');
const taskPriority = document.getElementById('task-priority');
const taskDue = document.getElementById('task-due');
const taskListElement = document.getElementById('task-list');
const emptyStateElement = document.getElementById('empty-state');

// Stats Elements
const completedCountEl = document.getElementById('completed-count');
const pendingCountEl = document.getElementById('pending-count');
const completionRatioEl = document.getElementById('completion-ratio');
const progressFillEl = document.getElementById('progress-fill');

// Greeting & Date
const greetingTextEl = document.getElementById('greeting-text');
const currentDateEl = document.getElementById('current-date');

// Toolbar Elements
const searchInput = document.getElementById('search-input');
const filterButtons = document.querySelectorAll('.filter-btn');
const sortSelect = document.getElementById('sort-select');

// Celebration Canvas Setup
const canvas = document.getElementById('celebration-canvas');
const ctx = canvas.getContext('2d');
let particles = [];

// Initialize App
document.addEventListener('DOMContentLoaded', () => {
  // Load tasks from LocalStorage
  const savedTasks = localStorage.getItem('zentasks');
  if (savedTasks) {
    try {
      tasks = JSON.parse(savedTasks);
    } catch (e) {
      tasks = [];
    }
  }

  // Set default due date to today + 1 day
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  taskDue.value = tomorrow.toISOString().split('T')[0];

  // Initialize UI features
  updateDateTimeAndGreeting();
  updateStats();
  renderTasks();
  setupCanvasResize();

  // Set up event listeners
  taskForm.addEventListener('submit', handleAddTask);
  searchInput.addEventListener('input', handleSearch);
  sortSelect.addEventListener('change', handleSortChange);
  
  // Tab Filters
  filterButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      filterButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentFilter = btn.getAttribute('data-filter');
      renderTasks();
    });
  });
});

// Dynamic Greeting and Date Display
function updateDateTimeAndGreeting() {
  const now = new Date();
  
  // Format Date (e.g. "Sunday, Jul 12")
  const options = { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' };
  currentDateEl.textContent = now.toLocaleDateString('en-US', options);

  // Set Greeting based on time of day
  const hours = now.getHours();
  let greeting = "Welcome back!";
  if (hours < 12) {
    greeting = "Good morning! Ready to conquer the day?";
  } else if (hours < 18) {
    greeting = "Good afternoon! Keep up the momentum.";
  } else {
    greeting = "Good evening! Wrapping up your accomplishments?";
  }
  greetingTextEl.textContent = greeting;
}

// Stats & Dashboard update
function updateStats() {
  const total = tasks.length;
  const completed = tasks.filter(t => t.completed).length;
  const pending = total - completed;
  const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;

  // Animate numbers
  animateValue(completedCountEl, parseInt(completedCountEl.textContent) || 0, completed, 400);
  animateValue(pendingCountEl, parseInt(pendingCountEl.textContent) || 0, pending, 400);
  
  completionRatioEl.textContent = `${percentage}%`;
  progressFillEl.style.width = `${percentage}%`;
}

// Micro-animation utility for values
function animateValue(obj, start, end, duration) {
  if (start === end) return;
  let startTimestamp = null;
  const step = (timestamp) => {
    if (!startTimestamp) startTimestamp = timestamp;
    const progress = Math.min((timestamp - startTimestamp) / duration, 1);
    obj.innerHTML = Math.floor(progress * (end - start) + start);
    if (progress < 1) {
      window.requestAnimationFrame(step);
    } else {
      obj.innerHTML = end;
    }
  };
  window.requestAnimationFrame(step);
}

// Add Task Handler
function handleAddTask(e) {
  e.preventDefault();
  
  const titleText = taskInput.value.trim();
  if (!titleText) return;

  const newTask = {
    id: 'task_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
    title: titleText,
    category: taskCategory.value,
    priority: taskPriority.value,
    dueDate: taskDue.value || null,
    completed: false,
    createdAt: new Date().toISOString()
  };

  tasks.unshift(newTask);
  saveTasks();
  
  // UI update
  taskInput.value = '';
  updateStats();
  renderTasks();

  // Reset to tomorrow
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  taskDue.value = tomorrow.toISOString().split('T')[0];
}

// Search and Filter Handling
function handleSearch(e) {
  searchQuery = e.target.value.toLowerCase();
  renderTasks();
}

function handleSortChange(e) {
  currentSort = e.target.value;
  renderTasks();
}

// Persist tasks in LocalStorage
function saveTasks() {
  localStorage.setItem('zentasks', JSON.stringify(tasks));
}

// Get Priority weight for sorting
const priorityWeights = {
  high: 3,
  medium: 2,
  low: 1
};

// Render Tasks to DOM
function renderTasks() {
  // Clear the container
  taskListElement.innerHTML = '';

  // Apply Filter (Status)
  let filteredTasks = tasks.filter(task => {
    if (currentFilter === 'active') return !task.completed;
    if (currentFilter === 'completed') return task.completed;
    return true;
  });

  // Apply Search query
  if (searchQuery) {
    filteredTasks = filteredTasks.filter(task => 
      task.title.toLowerCase().includes(searchQuery) ||
      task.category.toLowerCase().includes(searchQuery)
    );
  }

  // Apply Sorting
  if (currentSort === 'due') {
    filteredTasks.sort((a, b) => {
      if (!a.dueDate) return 1;
      if (!b.dueDate) return -1;
      return new Date(a.dueDate) - new Date(b.dueDate);
    });
  } else if (currentSort === 'priority') {
    filteredTasks.sort((a, b) => priorityWeights[b.priority] - priorityWeights[a.priority]);
  } else if (currentSort === 'alphabetical') {
    filteredTasks.sort((a, b) => a.title.localeCompare(b.title));
  }

  // Handle Empty State
  if (filteredTasks.length === 0) {
    emptyStateElement.style.display = 'flex';
    taskListElement.style.display = 'none';
    return;
  } else {
    emptyStateElement.style.display = 'none';
    taskListElement.style.display = 'flex';
  }

  // Create list item elements
  filteredTasks.forEach((task, index) => {
    const li = createTaskElement(task, index);
    taskListElement.appendChild(li);
  });
}

// Generate DOM node for a single task
function createTaskElement(task, index) {
  const li = document.createElement('li');
  li.className = `task-item ${task.completed ? 'completed' : ''}`;
  li.setAttribute('data-id', task.id);
  // Stagger entry animation slightly
  li.style.animationDelay = `${index * 0.05}s`;

  // Left Content: custom Checkbox and Details
  const leftDiv = document.createElement('div');
  leftDiv.className = 'task-left';

  // Custom checkbox container
  const checkboxLabel = document.createElement('label');
  checkboxLabel.className = 'checkbox-container';
  
  const checkbox = document.createElement('input');
  checkbox.type = 'checkbox';
  checkbox.checked = task.completed;
  checkbox.addEventListener('change', () => toggleTaskCompletion(task.id, checkbox));

  const checkmark = document.createElement('span');
  checkmark.className = 'checkmark';

  checkboxLabel.appendChild(checkbox);
  checkboxLabel.appendChild(checkmark);
  leftDiv.appendChild(checkboxLabel);

  // Task Text & Meta Data
  const detailsDiv = document.createElement('div');
  detailsDiv.className = 'task-details';

  const titleSpan = document.createElement('span');
  titleSpan.className = 'task-title';
  titleSpan.textContent = task.title;
  detailsDiv.appendChild(titleSpan);

  // Meta Badges wrapper
  const metaDiv = document.createElement('div');
  metaDiv.className = 'task-meta';

  // Category Badge
  if (task.category) {
    const catBadge = document.createElement('span');
    catBadge.className = 'badge badge-category';
    catBadge.innerHTML = `<i class="fa-solid fa-tag"></i> ${task.category}`;
    metaDiv.appendChild(catBadge);
  }

  // Priority Badge
  const prioBadge = document.createElement('span');
  prioBadge.className = `badge badge-priority-${task.priority}`;
  prioBadge.innerHTML = `<i class="fa-solid fa-triangle-exclamation"></i> ${task.priority}`;
  metaDiv.appendChild(prioBadge);

  // Due Date Badge
  if (task.dueDate) {
    const dateBadge = document.createElement('span');
    dateBadge.className = 'badge badge-date';
    
    // Check if overdue
    const today = new Date();
    today.setHours(0,0,0,0);
    const dueDateObj = new Date(task.dueDate + 'T00:00:00');
    
    const formattedDate = dueDateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    dateBadge.innerHTML = `<i class="fa-solid fa-calendar"></i> ${formattedDate}`;

    if (dueDateObj < today && !task.completed) {
      dateBadge.classList.add('overdue');
      dateBadge.innerHTML = `<i class="fa-solid fa-circle-exclamation"></i> Overdue: ${formattedDate}`;
    }
    metaDiv.appendChild(dateBadge);
  }

  detailsDiv.appendChild(metaDiv);
  leftDiv.appendChild(detailsDiv);
  li.appendChild(leftDiv);

  // Right Actions: Edit / Delete
  const rightDiv = document.createElement('div');
  rightDiv.className = 'task-right';

  // Edit Action
  const editBtn = document.createElement('button');
  editBtn.className = 'action-btn btn-edit';
  editBtn.title = 'Edit Task';
  editBtn.innerHTML = '<i class="fa-regular fa-pen-to-square"></i>';
  editBtn.addEventListener('click', () => startEditing(task, titleSpan, editBtn));

  // Delete Action
  const deleteBtn = document.createElement('button');
  deleteBtn.className = 'action-btn btn-delete';
  deleteBtn.title = 'Delete Task';
  deleteBtn.innerHTML = '<i class="fa-regular fa-trash-can"></i>';
  deleteBtn.addEventListener('click', () => handleTaskDeletion(task.id, li));

  rightDiv.appendChild(editBtn);
  rightDiv.appendChild(deleteBtn);
  li.appendChild(rightDiv);

  return li;
}

// Toggle Complete
function toggleTaskCompletion(id, checkboxEl) {
  const task = tasks.find(t => t.id === id);
  if (!task) return;

  task.completed = checkboxEl.checked;
  saveTasks();
  updateStats();

  const taskItem = checkboxEl.closest('.task-item');
  if (task.completed) {
    taskItem.classList.add('completed');
    
    // Trigger celebratory canvas burst!
    const rect = checkboxEl.getBoundingClientRect();
    const burstX = rect.left + rect.width / 2;
    const burstY = rect.top + rect.height / 2;
    triggerCelebration(burstX, burstY);
  } else {
    taskItem.classList.remove('completed');
  }

  // If filtered out, delay reload slightly for animation ease
  if (currentFilter !== 'all') {
    setTimeout(() => {
      renderTasks();
    }, 400);
  } else {
    // If list is ordered or date status changes, reload specific metadata style
    setTimeout(() => {
      renderTasks();
    }, 800);
  }
}

// Delete Task Animation & Execution
function handleTaskDeletion(id, taskElement) {
  taskElement.style.transform = 'translateX(50px) scale(0.9)';
  taskElement.style.opacity = '0';
  
  // Wait for transition before removing
  setTimeout(() => {
    tasks = tasks.filter(t => t.id !== id);
    saveTasks();
    updateStats();
    renderTasks();
  }, 350);
}

// In-place Editing Task Title
function startEditing(task, titleSpan, editBtn) {
  const li = titleSpan.closest('.task-item');
  if (li.classList.contains('editing')) return;

  li.classList.add('editing');
  const originalText = task.title;

  const editInput = document.createElement('input');
  editInput.type = 'text';
  editInput.className = 'edit-input';
  editInput.value = originalText;
  
  // Swap span with input
  titleSpan.replaceWith(editInput);
  editInput.focus();
  editInput.select();

  // Save Edit action
  const saveEdit = () => {
    const newText = editInput.value.trim();
    if (newText && newText !== originalText) {
      task.title = newText;
      saveTasks();
    }
    
    // Restore layout
    li.classList.remove('editing');
    renderTasks();
  };

  // Listeners
  editInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') saveEdit();
    if (e.key === 'Escape') {
      li.classList.remove('editing');
      renderTasks();
    }
  });

  editInput.addEventListener('blur', saveEdit);
}

// Canvas Celebration (Confetti system)
function setupCanvasResize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  window.addEventListener('resize', () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  });
}

function triggerCelebration(x, y) {
  const colors = ['#7c3aed', '#4f46e5', '#38ef7d', '#ff007b', '#00d2ff', '#ff9f43'];
  const particleCount = 40;

  for (let i = 0; i < particleCount; i++) {
    particles.push({
      x: x,
      y: y,
      angle: Math.random() * Math.PI * 2,
      speed: 2 + Math.random() * 6,
      radius: 3 + Math.random() * 4,
      color: colors[Math.floor(Math.random() * colors.length)],
      alpha: 1,
      decay: 0.015 + Math.random() * 0.02,
      gravity: 0.15
    });
  }

  // Start ticker if not running
  if (particles.length === particleCount) {
    tickCelebration();
  }
}

function tickCelebration() {
  if (particles.length === 0) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    return;
  }

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  particles.forEach((p, idx) => {
    // Update particle values
    p.x += Math.cos(p.angle) * p.speed;
    p.y += Math.sin(p.angle) * p.speed + p.gravity;
    p.alpha -= p.decay;

    // Draw
    ctx.save();
    ctx.globalAlpha = p.alpha;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Remove dead particles
    if (p.alpha <= 0) {
      particles.splice(idx, 1);
    }
  });

  requestAnimationFrame(tickCelebration);
}
