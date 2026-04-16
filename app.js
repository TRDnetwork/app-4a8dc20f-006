import { setupRealtime, teardownRealtime } from './realtime.js';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

// Initialize Supabase
let supabase;
try {
    if (!window.__SUPABASE_URL__ || !window.__SUPABASE_ANON_KEY__) {
        throw new Error('Supabase credentials not injected');
    }
    supabase = createClient(window.__SUPABASE_URL__, window.__SUPABASE_ANON_KEY__);
} catch (error) {
    showErrorBanner('Supabase credentials not injected');
    console.error('Supabase init error:', error);
}

// App state
let currentUser = null;
let tasks = [];
let filters = {
    status: 'all',
    priority: 'all'
};

// DOM elements
let appElement, loadingElement, errorBannerElement;

// Initialize app
async function init() {
    try {
        appElement = document.getElementById('app');
        loadingElement = document.getElementById('loading');
        errorBannerElement = document.getElementById('error-banner');
        
        // Check for session (with try/catch for sandbox resilience)
        try {
            const { data: { session } } = await supabase.auth.getSession();
            currentUser = session?.user || null;
        } catch (authError) {
            console.warn('Auth session check failed (sandbox may block storage):', authError);
            currentUser = null;
        }
        
        // Subscribe to auth changes
        supabase.auth.onAuthStateChange(async (event, session) => {
            if (event === 'SIGNED_IN') {
                currentUser = session.user;
                await fetchUserProfile();
                await fetchTasks();
                setupRealtime(supabase, handleRealtimeUpdate);
                renderApp();
            } else if (event === 'SIGNED_OUT') {
                currentUser = null;
                tasks = [];
                teardownRealtime();
                renderApp();
            }
        });
        
        // Initial render
        renderApp();
        
        // If we have a user, fetch data
        if (currentUser) {
            await fetchUserProfile();
            await fetchTasks();
            setupRealtime(supabase, handleRealtimeUpdate);
            renderApp();
        }
    } catch (error) {
        console.error('Init error:', error);
        showError('Failed to initialize app: ' + error.message);
    } finally {
        // Always hide loading and show app
        loadingElement.style.display = 'none';
        appElement.classList.add('loaded');
    }
}

// Show error banner
function showErrorBanner(message) {
    errorBannerElement.textContent = message;
    errorBannerElement.style.display = 'block';
}

// Hide error banner
function hideErrorBanner() {
    errorBannerElement.style.display = 'none';
}

// Show inline error
function showError(message) {
    const errorDiv = document.createElement('div');
    errorDiv.className = 'app-error';
    errorDiv.textContent = message;
    appElement.prepend(errorDiv);
    setTimeout(() => errorDiv.remove(), 5000);
}

// Fetch user profile
async function fetchUserProfile() {
    if (!currentUser) return;
    
    try {
        const { data, error } = await supabase
            .from('app_dcae_profiles')
            .select('*')
            .eq('user_id', currentUser.id)
            .single();
            
        if (error && error.code !== 'PGRST116') { // PGRST116 = no rows returned
            console.error('Profile fetch error:', error);
        }
    } catch (error) {
        console.error('Profile fetch error:', error);
    }
}

// Fetch tasks from Supabase
async function fetchTasks() {
    if (!currentUser) return;
    
    try {
        const { data, error } = await supabase
            .from('app_dcae_tasks')
            .select('*')
            .eq('user_id', currentUser.id)
            .order('created_at', { ascending: false });
            
        if (error) {
            throw error;
        }
        
        tasks = data || [];
        renderTaskList();
    } catch (error) {
        console.error('Tasks fetch error:', error);
        showError('Failed to load tasks: ' + error.message);
    }
}

// Handle realtime updates
function handleRealtimeUpdate(payload) {
    if (payload.table === 'app_dcae_tasks') {
        const task = payload.new;
        const oldTask = payload.old;
        
        switch (payload.eventType) {
            case 'INSERT':
                if (task.user_id === currentUser?.id) {
                    tasks.unshift(task);
                }
                break;
            case 'UPDATE':
                if (task.user_id === currentUser?.id) {
                    const index = tasks.findIndex(t => t.id === task.id);
                    if (index !== -1) {
                        tasks[index] = task;
                    }
                }
                break;
            case 'DELETE':
                if (oldTask.user_id === currentUser?.id) {
                    tasks = tasks.filter(t => t.id !== oldTask.id);
                }
                break;
        }
        
        renderTaskList();
    }
}

// Render the app based on auth state
function renderApp() {
    hideErrorBanner();
    appElement.innerHTML = '';
    
    if (!currentUser) {
        renderAuthGate();
    } else {
        renderAppUI();
    }
}

// Render auth gate
function renderAuthGate() {
    const authHTML = `
        <div class="container">
            <div class="auth-container">
                <h2 class="auth-title">TASKFLOW DARK</h2>
                <p style="text-align: center; color: #8a8a9e; margin-bottom: 1.5rem;">
                    A clean dark-themed task manager
                </p>
                <form id="auth-form" class="auth-form">
                    <div class="form-group">
                        <label class="form-label" for="auth-email">Email</label>
                        <input type="email" id="auth-email" class="form-input" placeholder="you@example.com" required>
                    </div>
                    <div class="form-group">
                        <label class="form-label" for="auth-password">Password</label>
                        <input type="password" id="auth-password" class="form-input" placeholder="••••••••" required minlength="6">
                    </div>
                    <div id="auth-error" class="auth-error" style="display: none;"></div>
                    <div class="auth-buttons">
                        <button type="button" id="sign-up-btn" class="btn btn-primary">Sign Up</button>
                        <button type="button" id="sign-in-btn" class="btn btn-secondary">Sign In</button>
                    </div>
                </form>
            </div>
        </div>
    `;
    
    appElement.innerHTML = authHTML;
    
    // Add event listeners
    document.getElementById('sign-up-btn').addEventListener('click', handleSignUp);
    document.getElementById('sign-in-btn').addEventListener('click', handleSignIn);
    document.getElementById('auth-form').addEventListener('submit', (e) => e.preventDefault());
}

// Handle sign up
async function handleSignUp() {
    const email = document.getElementById('auth-email').value;
    const password = document.getElementById('auth-password').value;
    const errorElement = document.getElementById('auth-error');
    
    errorElement.style.display = 'none';
    
    if (!email || !password) {
        errorElement.textContent = 'Please enter email and password';
        errorElement.style.display = 'block';
        return;
    }
    
    if (password.length < 6) {
        errorElement.textContent = 'Password must be at least 6 characters';
        errorElement.style.display = 'block';
        return;
    }
    
    try {
        const { data, error } = await supabase.auth.signUp({
            email,
            password,
        });
        
        if (error) throw error;
        
        // Create user profile
        if (data.user) {
            const { error: profileError } = await supabase
                .from('app_dcae_profiles')
                .insert({
                    user_id: data.user.id,
                    username: email.split('@')[0],
                    full_name: email.split('@')[0]
                });
                
            if (profileError) {
                console.error('Profile creation error:', profileError);
            }
        }
        
        errorElement.textContent = 'Check your email for confirmation!';
        errorElement.style.display = 'block';
        errorElement.style.backgroundColor = 'rgba(0, 230, 204, 0.1)';
        errorElement.style.borderLeftColor = '#00e6cc';
        errorElement.style.color = '#00e6cc';
    } catch (error) {
        console.error('Sign up error:', error);
        errorElement.textContent = error.message;
        errorElement.style.display = 'block';
    }
}

// Handle sign in
async function handleSignIn() {
    const email = document.getElementById('auth-email').value;
    const password = document.getElementById('auth-password').value;
    const errorElement = document.getElementById('auth-error');
    
    errorElement.style.display = 'none';
    
    if (!email || !password) {
        errorElement.textContent = 'Please enter email and password';
        errorElement.style.display = 'block';
        return;
    }
    
    try {
        const { data, error } = await supabase.auth.signInWithPassword({
            email,
            password,
        });
        
        if (error) throw error;
        
        // Success - auth state change will handle the rest
    } catch (error) {
        console.error('Sign in error:', error);
        errorElement.textContent = error.message;
        errorElement.style.display = 'block';
    }
}

// Render app UI
function renderAppUI() {
    const userInitial = currentUser.email ? currentUser.email[0].toUpperCase() : 'U';
    
    const appHTML = `
        <div class="container">
            <div class="app-ui">
                <div class="user-bar">
                    <div class="user-info">
                        <div class="user-avatar">${userInitial}</div>
                        <div class="user-email">${currentUser.email}</div>
                    </div>
                    <button id="sign-out-btn" class="btn btn-danger">Sign Out</button>
                </div>
                
                <header class="app-header">
                    <h1 class="app-title">TASKFLOW DARK</h1>
                    <p class="app-subtitle">A clean dark-themed task manager</p>
                </header>
                
                <div class="task-form">
                    <h3 class="task-form-title">Add New Task</h3>
                    <form id="task-form">
                        <div class="form-row">
                            <div class="form-group">
                                <label class="form-label" for="task-title">Task Title</label>
                                <input type="text" id="task-title" class="form-input" placeholder="What needs to be done?" required>
                            </div>
                            <div class="form-group">
                                <label class="form-label" for="task-priority">Priority</label>
                                <select id="task-priority" class="priority-select" required>
                                    <option value="">Select priority</option>
                                    <option value="high">High</option>
                                    <option value="medium">Medium</option>
                                    <option value="low">Low</option>
                                </select>
                            </div>
                        </div>
                        <div class="form-group">
                            <label class="form-label" for="task-description">Description (Optional)</label>
                            <textarea id="task-description" class="form-input" placeholder="Add details..." rows="2"></textarea>
                        </div>
                        <button type="submit" class="btn btn-primary" style="margin-top: 0.5rem;">Add Task</button>
                    </form>
                </div>
                
                <div class="filter-bar">
                    <div class="filter-group">
                        <span class="filter-label">Status:</span>
                        <div class="filter-buttons">
                            <button class="filter-btn ${filters.status === 'all' ? 'active' : ''}" data-filter="status" data-value="all">All</button>
                            <button class="filter-btn ${filters.status === 'active' ? 'active' : ''}" data-filter="status" data-value="active">Active</button>
                            <button class="filter-btn ${filters.status === 'completed' ? 'active' : ''}" data-filter="status" data-value="completed">Completed</button>
                        </div>
                    </div>
                    <div class="filter-group">
                        <span class="filter-label">Priority:</span>
                        <div class="filter-buttons">
                            <button class="filter-btn ${filters.priority === 'all' ? 'active' : ''}" data-filter="priority" data-value="all">All</button>
                            <button class="filter-btn ${filters.priority === 'high' ? 'active' : ''}" data-filter="priority" data-value="high">High</button>
                            <button class="filter-btn ${filters.priority === 'medium' ? 'active' : ''}" data-filter="priority" data-value="medium">Medium</button>
                            <button class="filter-btn ${filters.priority === 'low' ? 'active' : ''}" data-filter="priority" data-value="low">Low</button>
                        </div>
                    </div>
                </div>
                
                <div id="task-list-container" class="task-list">
                    ${renderTaskListHTML()}
                </div>
            </div>
        </div>
    `;
    
    appElement.innerHTML = appHTML;
    
    // Add event listeners
    document.getElementById('sign-out-btn').addEventListener('click', handleSignOut);
    document.getElementById('task-form').addEventListener('submit', handleAddTask);
    
    // Filter buttons
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const filter = btn.dataset.filter;
            const value = btn.dataset.value;
            
            filters[filter] = value;
            
            // Update active state
            document.querySelectorAll(`[data-filter="${filter}"]`).forEach(b => {
                b.classList.toggle('active', b.dataset.value === value);
            });
            
            renderTaskList();
        });
    });
}

// Render task list HTML
function renderTaskListHTML() {
    const filteredTasks = filterTasks();
    
    if (filteredTasks.length === 0) {
        return `
            <div class="task-list-empty">
                <h3>No tasks found</h3>
                <p>${tasks.length === 0 ? 'Add your first task above!' : 'Try changing your filters'}</p>
            </div>
        `;
    }
    
    return filteredTasks.map(task => `
        <div class="task-card ${task.is_completed ? 'completed' : ''}" data-task-id="${task.id}">
            <div class="task-header">
                <h3 class="task-title">${escapeHtml(task.title)}</h3>
                <span class="task-priority priority-${task.priority}">${task.priority}</span>
            </div>
            ${task.description ? `<p class="task-description">${escapeHtml(task.description)}</p>` : ''}
            <div class="task-footer">
                <div class="task-meta">
                    <span>Created: ${formatDate(task.created_at)}</span>
                </div>
                <div class="task-actions">
                    <button class="task-btn task-btn-complete" data-action="toggle" data-task-id="${task.id}">
                        ${task.is_completed ? 'Mark Active' : 'Mark Complete'}
                    </button>
                    <button class="task-btn task-btn-delete" data-action="delete" data-task-id="${task.id}">
                        Delete
                    </button>
                </div>
            </div>
        </div>
    `).join('');
}

// Render task list
function renderTaskList() {
    const container = document.getElementById('task-list-container');
    if (container) {
        container.innerHTML = renderTaskListHTML();
        
        // Add event listeners to task buttons
        container.querySelectorAll('[data-action="toggle"]').forEach(btn => {
            btn.addEventListener('click', () => handleToggleTask(btn.dataset.taskId));
        });
        
        container.querySelectorAll('[data-action="delete"]').forEach(btn => {
            btn.addEventListener('click', () => handleDeleteTask(btn.dataset.taskId));
        });
    }
}

// Filter tasks based on current filters
function filterTasks() {
    return tasks.filter(task => {
        // Status filter
        if (filters.status === 'active' && task.is_completed) return false;
        if (filters.status === 'completed' && !task.is_completed) return false;
        
        // Priority filter
        if (filters.priority !== 'all' && task.priority !== filters.priority) return false;
        
        return true;
    });
}

// Handle add task
async function handleAddTask(e) {
    e.preventDefault();
    
    const titleInput = document.getElementById('task-title');
    const prioritySelect = document.getElementById('task-priority');
    const descriptionInput = document.getElementById('task-description');
    
    const title = titleInput.value.trim();
    const priority = prioritySelect.value;
    const description = descriptionInput.value.trim();
    
    if (!title || !priority) {
        showError('Please fill in all required fields');
        return;
    }
    
    try {
        // Get current user ID
        let userId;
        try {
            const { data: { user } } = await supabase.auth.getUser();
            userId = user?.id;
        } catch (error) {
            console.warn('Get user failed:', error);
            showError('Cannot get user information. Please sign in again.');
            return;
        }
        
        if (!userId) {
            showError('You must be signed in to add tasks');
            return;
        }
        
        const { data, error } = await supabase
            .from('app_dcae_tasks')
            .insert({
                user_id: userId,
                title,
                priority,
                description: description || null,
                is_completed: false
            })
            .select()
            .single();
            
        if (error) throw error;
        
        // Reset form
        titleInput.value = '';
        prioritySelect.value = '';
        descriptionInput.value = '';
        
        // Task will be added via realtime update
    } catch (error) {
        console.error('Add task error:', error);
        showError('Failed to add task: ' + error.message);
    }
}

// Handle toggle task completion
async function handleToggleTask(taskId) {
    try {
        const task = tasks.find(t => t.id === taskId);
        if (!task) return;
        
        const { error } = await supabase
            .from('app_dcae_tasks')
            .update({ 
                is_completed: !task.is_completed,
                updated_at: new Date().toISOString()
            })
            .eq('id', taskId)
            .eq('user_id', currentUser.id);
            
        if (error) throw error;
        
        // Task will be updated via realtime update
    } catch (error) {
        console.error('Toggle task error:', error);
        showError('Failed to update task: ' + error.message);
    }
}

// Handle delete task
async function handleDeleteTask(taskId) {
    if (!confirm('Are you sure you want to delete this task?')) return;
    
    try {
        const { error } = await supabase
            .from('app_dcae_tasks')
            .delete()
            .eq('id', taskId)
            .eq('user_id', currentUser.id);
            
        if (error) throw error;
        
        // Task will be removed via realtime update
    } catch (error) {
        console.error('Delete task error:', error);
        showError('Failed to delete task: ' + error.message);
    }
}

// Handle sign out
async function handleSignOut() {
    try {
        const { error } = await supabase.auth.signOut();
        if (error) throw error;
    } catch (error) {
        console.error('Sign out error:', error);
        showError('Failed to sign out: ' + error.message);
    }
}

// Utility functions
function escapeHtml(text) {
    const div =