document.addEventListener('DOMContentLoaded', function() {
    // Check if we're on the tasks page
    if (document.getElementById('task-create-form')) {
        loadTasks();
        setupEventListeners();
    }
});

function setupEventListeners() {
    // Form submission for creating a new task
    document.getElementById('task-create-form').addEventListener('submit', function(e) {
        e.preventDefault();
        createTask();
    });
}

function getCSRFToken() {
    const cookieValue = document.cookie
        .split('; ')
        .find(row => row.startsWith('csrftoken='))
        ?.split('=')[1];
    return cookieValue;
}

async function loadTasks() {
    try {
        const response = await fetch('/api/tasks/');
        if (response.ok) {
            const tasks = await response.json();
            renderTasks(tasks);
        } else {
            console.error('Failed to load tasks');
        }
    } catch (error) {
        console.error('Error loading tasks:', error);
    }
}

function renderTasks(tasks) {
    const container = document.getElementById('tasks-container');
    container.innerHTML = '';
    
    if (tasks.length === 0) {
        container.innerHTML = '<p>No tasks yet. Create your first task!</p>';
        return;
    }
    
    tasks.forEach(task => {
        const taskElement = createTaskElement(task);
        container.appendChild(taskElement);
    });
}

function createTaskElement(task) {
    const taskDiv = document.createElement('div');
    taskDiv.className = 'task-item';
    
    const dueDate = task.due_date ? new Date(task.due_date) : null;
    const formattedDate = dueDate ? dueDate.toLocaleString() : 'No due date';
    
    taskDiv.innerHTML = `
        <div class="task-info">
            <div class="task-title">${escapeHtml(task.title)}</div>
            ${task.description ? `<div class="task-description">${escapeHtml(task.description)}</div>` : ''}
            <div class="task-meta">
                Due: ${formattedDate} | 
                Status: <span class="task-status status-${task.status.toLowerCase()}">${task.status}</span>
            </div>
        </div>
        <div class="task-actions">
            <button class="btn-edit" onclick="toggleTaskStatus(${task.id}, '${task.status}')">
                ${task.status === 'Pending' ? 'Complete' : 'Reopen'}
            </button>
            <button class="btn-delete" onclick="deleteTask(${task.id})">Delete</button>
        </div>
    `;
    
    return taskDiv;
}

async function createTask() {
    const form = document.getElementById('task-create-form');
    const formData = new FormData(form);
    
    const taskData = {
        title: formData.get('title'),
        description: formData.get('description'),
        due_date: formData.get('due_date') || null,
        status: 'Pending'
    };
    
    try {
        const response = await fetch('/api/tasks/', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-CSRFToken': getCSRFToken()
            },
            body: JSON.stringify(taskData)
        });
        
        if (response.ok) {
            form.reset();
            loadTasks(); // Reload the tasks list
        } else {
            console.error('Failed to create task');
        }
    } catch (error) {
        console.error('Error creating task:', error);
    }
}

async function toggleTaskStatus(taskId, currentStatus) {
    const newStatus = currentStatus === 'Pending' ? 'Completed' : 'Pending';
    
    try {
        const response = await fetch(`/api/tasks/${taskId}/`, {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json',
                'X-CSRFToken': getCSRFToken()
            },
            body: JSON.stringify({ status: newStatus })
        });
        
        if (response.ok) {
            loadTasks(); // Reload the tasks list
        } else {
            console.error('Failed to update task');
        }
    } catch (error) {
        console.error('Error updating task:', error);
    }
}

async function deleteTask(taskId) {
    if (!confirm('Are you sure you want to delete this task?')) {
        return;
    }
    
    try {
        const response = await fetch(`/api/tasks/${taskId}/`, {
            method: 'DELETE',
            headers: {
                'X-CSRFToken': getCSRFToken()
            }
        });
        
        if (response.ok) {
            loadTasks(); // Reload the tasks list
        } else {
            console.error('Failed to delete task');
        }
    } catch (error) {
        console.error('Error deleting task:', error);
    }
}

function escapeHtml(unsafe) {
    return unsafe
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}