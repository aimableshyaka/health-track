// app.js - No Firebase, using localStorage instead

// Wait for DOM to be ready
document.addEventListener('DOMContentLoaded', () => {
    console.log('DOM loaded, initializing app...');
    
    // DOM Elements
    const authScreen = document.getElementById('auth-screen');
    const loginForm = document.getElementById('login-form');
    const registerForm = document.getElementById('register-form');
    const loginError = document.getElementById('login-error');
    const registerError = document.getElementById('register-error');
    const registerSuccess = document.getElementById('register-success');
    const tabBtns = document.querySelectorAll('.tab-btn');
    const authForms = document.querySelectorAll('.auth-form');
    const userTypeSelect = document.getElementById('register-user-type');
    const pregnancyStageGroup = document.getElementById('pregnancy-stage-group');
    const loadingOverlay = document.getElementById('loading-overlay');
    
    console.log('Tab buttons found:', tabBtns.length);
    console.log('Login form found:', !!loginForm);
    console.log('Register form found:', !!registerForm);
    
    // Check if user is already logged in
    checkAuthStatus();
    
    // Tab switching functionality
    if (tabBtns.length > 0) {
        tabBtns.forEach(btn => {
            btn.addEventListener('click', function(e) {
                e.preventDefault();
                e.stopPropagation();
                
                const tab = this.getAttribute('data-tab');
                console.log('Tab clicked:', tab);
                
                // Update active tab button
                tabBtns.forEach(b => b.classList.remove('active'));
                this.classList.add('active');
                
                // Show active form
                authForms.forEach(form => {
                    form.classList.remove('active');
                    if (form.id === `${tab}-form`) {
                        form.classList.add('active');
                    }
                });
                
                // Clear any error messages
                if (loginError) loginError.textContent = '';
                if (registerError) registerError.textContent = '';
                if (registerSuccess) registerSuccess.textContent = '';
            });
            
            // Ensure buttons are clickable
            btn.style.cursor = 'pointer';
            btn.style.pointerEvents = 'auto';
        });
    } else {
        console.error('No tab buttons found!');
    }
    
    // Show/hide pregnancy stage field based on user type
    if (userTypeSelect) {
        userTypeSelect.addEventListener('change', () => {
            if (userTypeSelect.value === 'pregnant') {
                if (pregnancyStageGroup) {
                    pregnancyStageGroup.style.display = 'block';
                    const stageSelect = document.getElementById('register-stage');
                    if (stageSelect) stageSelect.setAttribute('required', 'true');
                }
            } else {
                if (pregnancyStageGroup) {
                    pregnancyStageGroup.style.display = 'none';
                    const stageSelect = document.getElementById('register-stage');
                    if (stageSelect) stageSelect.removeAttribute('required');
                }
            }
        });
    }
    
    // Show loading overlay
    function showLoading() {
        if (loadingOverlay) loadingOverlay.style.display = 'flex';
    }
    
    // Hide loading overlay
    function hideLoading() {
        if (loadingOverlay) loadingOverlay.style.display = 'none';
    }
    
    // Show error message
    function showError(element, message) {
        if (element) {
            element.textContent = message;
            element.classList.add('show');
            setTimeout(() => {
                element.textContent = '';
                element.classList.remove('show');
            }, 5000);
        }
    }
    
    // Show success message
    function showSuccess(element, message) {
        if (element) {
            element.textContent = message;
            element.classList.add('show');
            setTimeout(() => {
                element.textContent = '';
                element.classList.remove('show');
            }, 5000);
        }
    }
    
    // Check authentication status
    function checkAuthStatus() {
        const currentUser = localStorage.getItem('currentUser');
        if (currentUser) {
            try {
                const user = JSON.parse(currentUser);
                console.log('User is already logged in:', user.email);
                // Redirect to dashboard
                window.location.href = 'motherDashboard.html';
            } catch (error) {
                console.error('Error parsing user data:', error);
                localStorage.removeItem('currentUser');
            }
        }
    }
    
    // Get all users from localStorage
    function getUsers() {
        const users = localStorage.getItem('users');
        return users ? JSON.parse(users) : [];
    }
    
    // Save users to localStorage
    function saveUsers(users) {
        localStorage.setItem('users', JSON.stringify(users));
    }
    
    // Find user by email
    function findUserByEmail(email) {
        const users = getUsers();
        return users.find(user => user.email === email.toLowerCase());
    }
    
    // Handle Registration
    if (registerForm) {
        registerForm.addEventListener('submit', (e) => {
            e.preventDefault();
            
            const name = document.getElementById('register-name').value.trim();
            const email = document.getElementById('register-email').value.trim().toLowerCase();
            const password = document.getElementById('register-password').value;
            const userType = document.getElementById('register-user-type').value;
            const age = document.getElementById('register-age').value;
            const stage = userType === 'pregnant' ? document.getElementById('register-stage').value : null;
            
            // Validation
            if (!name || name.length < 2) {
                showError(registerError, 'Please enter your full name (at least 2 characters)');
                return;
            }
            
            if (!email || !isValidEmail(email)) {
                showError(registerError, 'Please enter a valid email address');
                return;
            }
            
            if (password.length < 6) {
                showError(registerError, 'Password must be at least 6 characters long');
                return;
            }
            
            if (!userType) {
                showError(registerError, 'Please select whether you are Pregnant or New Mother');
                return;
            }
            
            if (!age || age < 13 || age > 100) {
                showError(registerError, 'Please enter a valid age (13-100)');
                return;
            }
            
            if (userType === 'pregnant' && !stage) {
                showError(registerError, 'Please select your pregnancy stage');
                return;
            }
            
            try {
                showLoading();
                
                // Check if user already exists
                if (findUserByEmail(email)) {
                    showError(registerError, 'Email already registered. Please try logging in instead.');
                    hideLoading();
                    return;
                }
                
                // Create user profile
                const userId = 'user_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
                const userProfile = {
                    id: userId,
                    name: name,
                    email: email,
                    password: password, // In production, this should be hashed
                    role: 'mother',
                    userType: userType,
                    age: parseInt(age),
                    stage: userType === 'pregnant' ? stage : (userType === 'new-mother' ? 'postpartum' : null),
                    createdAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString()
                };
                
                // Save user to localStorage
                const users = getUsers();
                users.push(userProfile);
                saveUsers(users);
                
                // Show success message
                showSuccess(registerSuccess, 'Registration successful! You can now login.');
                if (registerError) registerError.textContent = '';
                
                // Clear form
                registerForm.reset();
                if (pregnancyStageGroup) pregnancyStageGroup.style.display = 'none';
                
                // Switch to login tab after 2 seconds
                setTimeout(() => {
                    tabBtns.forEach(b => {
                        b.classList.remove('active');
                        if (b.getAttribute('data-tab') === 'login') {
                            b.classList.add('active');
                        }
                    });
                    authForms.forEach(form => {
                        form.classList.remove('active');
                        if (form.id === 'login-form') {
                            form.classList.add('active');
                        }
                    });
                    if (registerSuccess) registerSuccess.textContent = '';
                }, 2000);
                
            } catch (error) {
                console.error('Registration error:', error);
                showError(registerError, 'Registration failed. Please try again.');
            } finally {
                hideLoading();
            }
        });
    } else {
        console.error('Register form not found!');
    }
    
    // Handle Login
    if (loginForm) {
        loginForm.addEventListener('submit', (e) => {
            e.preventDefault();
            
            const email = document.getElementById('login-email').value.trim().toLowerCase();
            const password = document.getElementById('login-password').value;
            
            // Basic validation
            if (!email || !password) {
                showError(loginError, 'Please enter both email and password');
                return;
            }
            
            try {
                showLoading();
                
                // Find user
                const user = findUserByEmail(email);
                
                if (!user) {
                    showError(loginError, 'No account found with this email. Please register first.');
                    hideLoading();
                    return;
                }
                
                // Check password (in production, compare hashed passwords)
                if (user.password !== password) {
                    showError(loginError, 'Incorrect password. Please try again.');
                    hideLoading();
                    return;
                }
                
                // Update last login
                user.lastLogin = new Date().toISOString();
                const users = getUsers();
                const userIndex = users.findIndex(u => u.id === user.id);
                if (userIndex !== -1) {
                    users[userIndex] = user;
                    saveUsers(users);
                }
                
                // Save current user to localStorage
                localStorage.setItem('currentUser', JSON.stringify(user));
                
                // Clear form and errors
                if (loginForm) loginForm.reset();
                if (loginError) loginError.textContent = '';
                
                // Redirect to dashboard
                console.log('Login successful, redirecting to dashboard...');
                window.location.href = 'motherDashboard.html';
                
            } catch (error) {
                console.error('Login error:', error);
                showError(loginError, 'Login failed. Please try again.');
            } finally {
                hideLoading();
            }
        });
    } else {
        console.error('Login form not found!');
    }
    
    // Email validation helper
    function isValidEmail(email) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    }
    
    console.log('App initialization complete');
});
