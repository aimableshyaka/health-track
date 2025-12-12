// mother-dashboard.js - No Firebase, using localStorage

// Global state
let currentUser = null;
let userProfile = null;
let weightChart = null;
let bpChart = null;

// Health tips data based on pregnancy stage
const healthTips = {
    'first-trimester': [
        { category: 'Nutrition', title: 'Folic Acid is Essential', content: 'Take 400-800 mcg of folic acid daily to prevent neural tube defects. Include leafy greens, citrus fruits, and fortified cereals in your diet.' },
        { category: 'Nutrition', title: 'Stay Hydrated', content: 'Drink at least 8-10 glasses of water daily. Dehydration can lead to complications. Avoid excessive caffeine.' },
        { category: 'Health', title: 'Manage Morning Sickness', content: 'Eat small, frequent meals. Ginger tea and crackers can help. If vomiting is severe, consult your healthcare provider.' },
        { category: 'Exercise', title: 'Light Exercise', content: 'Engage in gentle activities like walking or prenatal yoga. Avoid high-intensity workouts and consult your doctor before starting any exercise routine.' },
        { category: 'Health', title: 'Avoid Harmful Substances', content: 'Completely avoid alcohol, smoking, and recreational drugs. Limit caffeine intake to 200mg per day (about one cup of coffee).' }
    ],
    'second-trimester': [
        { category: 'Nutrition', title: 'Increase Iron Intake', content: 'Your iron needs increase significantly. Include lean meats, beans, spinach, and iron-fortified foods. Pair with vitamin C for better absorption.' },
        { category: 'Nutrition', title: 'Calcium for Baby\'s Bones', content: 'Aim for 1000mg of calcium daily. Include dairy products, fortified plant milks, and leafy greens in your meals.' },
        { category: 'Health', title: 'Monitor Weight Gain', content: 'Healthy weight gain is typically 1-2 pounds per week. Track your weight regularly and discuss any concerns with your healthcare provider.' },
        { category: 'Exercise', title: 'Stay Active', content: 'This is often the most comfortable trimester for exercise. Continue with moderate activities like swimming, walking, or prenatal yoga.' },
        { category: 'Health', title: 'Sleep Position', content: 'Sleep on your left side to improve blood flow to the baby. Use pillows for support and avoid sleeping on your back.' }
    ],
    'third-trimester': [
        { category: 'Nutrition', title: 'Small, Frequent Meals', content: 'As your baby grows, your stomach has less room. Eat 5-6 small meals throughout the day instead of 3 large ones.' },
        { category: 'Nutrition', title: 'Omega-3 Fatty Acids', content: 'Include sources of DHA like salmon, walnuts, and chia seeds to support your baby\'s brain development.' },
        { category: 'Health', title: 'Watch for Warning Signs', content: 'Be alert for signs of preeclampsia: severe headaches, vision changes, swelling, or upper abdominal pain. Contact your doctor immediately if these occur.' },
        { category: 'Health', title: 'Prepare for Labor', content: 'Attend childbirth classes, prepare your hospital bag, and discuss your birth plan with your healthcare provider.' },
        { category: 'Exercise', title: 'Gentle Movement', content: 'Continue light exercise but listen to your body. Walking and stretching are excellent. Avoid activities that risk falling or abdominal trauma.' }
    ],
    'postpartum': [
        { category: 'Nutrition', title: 'Postpartum Nutrition', content: 'Continue taking prenatal vitamins if breastfeeding. Focus on nutrient-dense foods to support recovery and milk production.' },
        { category: 'Health', title: 'Postpartum Recovery', content: 'Allow your body time to heal. Get plenty of rest, stay hydrated, and don\'t hesitate to ask for help with daily tasks.' },
        { category: 'Health', title: 'Mental Health', content: 'Postpartum mood changes are common. Reach out for support if you experience persistent sadness, anxiety, or difficulty bonding with your baby.' },
        { category: 'Health', title: 'Breastfeeding Support', content: 'If breastfeeding, ensure proper latch and positioning. Stay hydrated and eat enough calories to support milk production.' },
        { category: 'Exercise', title: 'Gradual Return to Exercise', content: 'Start with gentle activities like walking. Wait for your healthcare provider\'s clearance before resuming more intense workouts.' }
    ]
};

// Initialize dashboard
document.addEventListener('DOMContentLoaded', () => {
    checkAuth();
    setupEventListeners();
    setDefaultDate();
});

function setDefaultDate() {
    const dateInput = document.getElementById('health-date');
    const appointmentDateInput = document.getElementById('appointment-date');
    const today = new Date().toISOString().split('T')[0];
    if (dateInput) dateInput.value = today;
    if (appointmentDateInput) appointmentDateInput.value = today;
}

function checkAuth() {
    const userStr = localStorage.getItem('currentUser');
    if (!userStr) {
        window.location.href = 'index.html';
        return;
    }
    
    try {
        currentUser = JSON.parse(userStr);
        userProfile = currentUser;
        displayUserInfo();
        loadDashboardData();
    } catch (error) {
        console.error('Error loading user:', error);
        window.location.href = 'index.html';
    }
}

function setupEventListeners() {
    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', handleLogout);
    }
    
    document.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const section = e.target.closest('.nav-link').dataset.section;
            switchSection(section);
        });
    });
    
    const healthForm = document.getElementById('health-form');
    if (healthForm) {
        healthForm.addEventListener('submit', handleHealthSubmit);
    }
    
    const appointmentForm = document.getElementById('appointment-form');
    if (appointmentForm) {
        appointmentForm.addEventListener('submit', handleAppointmentSubmit);
    }
    
    const profileForm = document.getElementById('profile-form');
    if (profileForm) {
        profileForm.addEventListener('submit', handleProfileUpdate);
    }
}

function handleLogout() {
    localStorage.removeItem('currentUser');
    window.location.href = 'index.html';
}

function displayUserInfo() {
    if (userProfile) {
        const userNameEl = document.getElementById('user-name');
        if (userNameEl) userNameEl.textContent = userProfile.name || 'User';
        
        const profileNameInput = document.getElementById('profile-name');
        if (profileNameInput) profileNameInput.value = userProfile.name || '';
        
        const profileAgeInput = document.getElementById('profile-age');
        if (profileAgeInput) profileAgeInput.value = userProfile.age || '';
        
        const profileStageSelect = document.getElementById('profile-stage');
        if (profileStageSelect) profileStageSelect.value = userProfile.stage || 'first-trimester';
        
        const currentStageEl = document.getElementById('current-stage');
        if (currentStageEl) currentStageEl.textContent = formatStage(userProfile.stage);
    }
}

function formatStage(stage) {
    const stages = {
        'first-trimester': 'First Trimester',
        'second-trimester': 'Second Trimester',
        'third-trimester': 'Third Trimester',
        'postpartum': 'Postpartum'
    };
    return stages[stage] || stage || '--';
}

function switchSection(section) {
    document.querySelectorAll('.nav-link').forEach(link => {
        link.classList.toggle('active', link.dataset.section === section);
    });
    
    document.querySelectorAll('.content-section').forEach(sec => {
        sec.classList.toggle('active', sec.id === `${section}-section`);
    });
    
    if (section === 'progress') {
        loadProgressCharts();
    } else if (section === 'appointments') {
        loadAppointments();
    } else if (section === 'tips') {
        loadHealthTips();
    } else if (section === 'overview') {
        loadDashboardData();
    }
}

// localStorage helper functions
function getUserData() {
    if (!currentUser) return null;
    const userData = localStorage.getItem(`userData_${currentUser.id}`);
    return userData ? JSON.parse(userData) : { healthRecords: [], appointments: [] };
}

function saveUserData(userData) {
    if (!currentUser) return;
    localStorage.setItem(`userData_${currentUser.id}`, JSON.stringify(userData));
}

function updateUserProfile(updates) {
    if (!currentUser) return;
    const users = JSON.parse(localStorage.getItem('users') || '[]');
    const userIndex = users.findIndex(u => u.id === currentUser.id);
    if (userIndex !== -1) {
        users[userIndex] = { ...users[userIndex], ...updates };
        localStorage.setItem('users', JSON.stringify(users));
        currentUser = users[userIndex];
        userProfile = currentUser;
        localStorage.setItem('currentUser', JSON.stringify(currentUser));
    }
}

async function loadDashboardData() {
    if (!currentUser) return;
    
    try {
        const userData = getUserData();
        const records = userData.healthRecords || [];
        
        // Sort by date (newest first)
        records.sort((a, b) => new Date(b.date) - new Date(a.date));
        
        // Update stats
        if (records.length > 0) {
            const latest = records[0];
            const weightEl = document.getElementById('latest-weight');
            if (weightEl) weightEl.textContent = latest.weight ? `${latest.weight} kg` : '--';
            
            const bpEl = document.getElementById('latest-bp');
            if (bpEl) {
                if (latest.bpSystolic && latest.bpDiastolic) {
                    bpEl.textContent = `${latest.bpSystolic}/${latest.bpDiastolic}`;
                } else {
                    bpEl.textContent = '--';
                }
            }
        }
        
        await loadAppointments(true);
        displayRecentRecords(records.slice(0, 5));
        
    } catch (error) {
        console.error('Error loading dashboard data:', error);
    }
}

function displayRecentRecords(records) {
    const container = document.getElementById('recent-records');
    if (!container) return;
    
    if (records.length === 0) {
        container.innerHTML = '<div class="empty-state"><i class="fas fa-clipboard-list"></i><p>No health records yet. Add your first record!</p></div>';
        return;
    }
    
    container.innerHTML = records.map(record => {
        const date = new Date(record.date);
        return `
            <div class="record-item">
                <div>
                    <strong>${date.toLocaleDateString()}</strong>
                    ${record.weight ? `<span style="margin-left: 15px;">Weight: ${record.weight} kg</span>` : ''}
                    ${record.bpSystolic ? `<span style="margin-left: 15px;">BP: ${record.bpSystolic}/${record.bpDiastolic}</span>` : ''}
                </div>
            </div>
        `;
    }).join('');
}

function handleHealthSubmit(e) {
    e.preventDefault();
    if (!currentUser) return;
    
    const formData = {
        date: document.getElementById('health-date').value,
        weight: document.getElementById('health-weight').value ? parseFloat(document.getElementById('health-weight').value) : null,
        bpSystolic: document.getElementById('health-bp-systolic').value ? parseInt(document.getElementById('health-bp-systolic').value) : null,
        bpDiastolic: document.getElementById('health-bp-diastolic').value ? parseInt(document.getElementById('health-bp-diastolic').value) : null,
        supplements: document.getElementById('health-supplements').value || '',
        notes: document.getElementById('health-notes').value || '',
        createdAt: new Date().toISOString()
    };
    
    if (!formData.weight && !formData.bpSystolic && !formData.supplements && !formData.notes) {
        showError('Please fill in at least one field.', document.getElementById('health-form-error'));
        return;
    }
    
    try {
        showLoading(true);
        const userData = getUserData();
        userData.healthRecords = userData.healthRecords || [];
        userData.healthRecords.push(formData);
        saveUserData(userData);
        
        document.getElementById('health-form').reset();
        setDefaultDate();
        showSuccess('Health record saved successfully!', document.getElementById('health-form-success'));
        
        if (document.getElementById('overview-section').classList.contains('active')) {
            loadDashboardData();
        }
    } catch (error) {
        console.error('Error saving health record:', error);
        showError('Failed to save health record. Please try again.', document.getElementById('health-form-error'));
    } finally {
        showLoading(false);
    }
}

function loadProgressCharts() {
    if (!currentUser) return;
    
    try {
        const userData = getUserData();
        const records = (userData.healthRecords || []).sort((a, b) => new Date(a.date) - new Date(b.date));
        
        // Weight chart
        const weightCtx = document.getElementById('weight-chart');
        if (!weightCtx) return;
        
        if (weightChart) weightChart.destroy();
        
        const weightData = records.filter(r => r.weight !== null && r.weight !== undefined);
        if (weightData.length > 0) {
            weightChart = new Chart(weightCtx.getContext('2d'), {
                type: 'line',
                data: {
                    labels: weightData.map(r => new Date(r.date).toLocaleDateString()),
                    datasets: [{
                        label: 'Weight (kg)',
                        data: weightData.map(r => r.weight),
                        borderColor: '#e91e63',
                        backgroundColor: 'rgba(233, 30, 99, 0.1)',
                        tension: 0.4,
                        fill: true
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: true,
                    plugins: { title: { display: true, text: 'Weight Progress Over Time' } },
                    scales: { y: { beginAtZero: false } }
                }
            });
        } else {
            weightCtx.parentElement.innerHTML = 
                '<div class="empty-state"><i class="fas fa-chart-line"></i><p>No weight data available yet. Add health records to see your progress!</p></div>';
        }
        
        // Blood pressure chart
        const bpCtx = document.getElementById('bp-chart');
        if (!bpCtx) return;
        
        if (bpChart) bpChart.destroy();
        
        const bpData = records.filter(r => r.bpSystolic !== null && r.bpDiastolic !== null);
        if (bpData.length > 0) {
            bpChart = new Chart(bpCtx.getContext('2d'), {
                type: 'line',
                data: {
                    labels: bpData.map(r => new Date(r.date).toLocaleDateString()),
                    datasets: [
                        { label: 'Systolic', data: bpData.map(r => r.bpSystolic), borderColor: '#f44336', backgroundColor: 'rgba(244, 67, 54, 0.1)', tension: 0.4 },
                        { label: 'Diastolic', data: bpData.map(r => r.bpDiastolic), borderColor: '#2196f3', backgroundColor: 'rgba(33, 150, 243, 0.1)', tension: 0.4 }
                    ]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: true,
                    plugins: { title: { display: true, text: 'Blood Pressure Trends' } },
                    scales: { y: { beginAtZero: false } }
                }
            });
        } else {
            bpCtx.parentElement.innerHTML = 
                '<div class="empty-state"><i class="fas fa-heartbeat"></i><p>No blood pressure data available yet. Add health records to see your progress!</p></div>';
        }
    } catch (error) {
        console.error('Error loading charts:', error);
    }
}

function handleAppointmentSubmit(e) {
    e.preventDefault();
    if (!currentUser) return;
    
    const appointmentDate = new Date(document.getElementById('appointment-date').value);
    const appointmentTime = document.getElementById('appointment-time').value;
    const [hours, minutes] = appointmentTime.split(':');
    appointmentDate.setHours(parseInt(hours), parseInt(minutes));
    
    const formData = {
        id: 'apt_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9),
        title: document.getElementById('appointment-title').value,
        date: appointmentDate.toISOString(),
        location: document.getElementById('appointment-location').value || '',
        notes: document.getElementById('appointment-notes').value || '',
        createdAt: new Date().toISOString()
    };
    
    try {
        showLoading(true);
        const userData = getUserData();
        userData.appointments = userData.appointments || [];
        userData.appointments.push(formData);
        saveUserData(userData);
        
        document.getElementById('appointment-form').reset();
        setDefaultDate();
        loadAppointments();
    } catch (error) {
        console.error('Error saving appointment:', error);
    } finally {
        showLoading(false);
    }
}

function loadAppointments(updateCountOnly = false) {
    if (!currentUser) return;
    
    try {
        const userData = getUserData();
        const appointments = (userData.appointments || []).map(apt => ({
            ...apt,
            date: new Date(apt.date)
        })).sort((a, b) => a.date - b.date);
        
        const now = new Date();
        const upcoming = appointments.filter(apt => apt.date >= now);
        
        const countEl = document.getElementById('upcoming-appointments-count');
        if (countEl) countEl.textContent = upcoming.length;
        
        if (updateCountOnly) {
            checkUpcomingAppointments(upcoming);
            return;
        }
        
        displayAppointments(appointments);
        checkUpcomingAppointments(upcoming);
    } catch (error) {
        console.error('Error loading appointments:', error);
    }
}

function checkUpcomingAppointments(appointments) {
    const now = new Date();
    const notificationsContainer = document.getElementById('notifications-container');
    if (!notificationsContainer) return;
    
    notificationsContainer.innerHTML = '';
    
    appointments.forEach(apt => {
        const aptDate = new Date(apt.date);
        const hoursUntil = (aptDate - now) / (1000 * 60 * 60);
        
        if (hoursUntil <= 24 && hoursUntil > 0) {
            const notification = document.createElement('div');
            notification.className = 'notification';
            notification.innerHTML = `
                <i class="fas fa-bell"></i>
                <div>
                    <strong>Upcoming Appointment:</strong> ${apt.title} 
                    on ${aptDate.toLocaleDateString()} at ${aptDate.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                </div>
            `;
            notificationsContainer.appendChild(notification);
        }
    });
}

function displayAppointments(appointments) {
    const container = document.getElementById('appointments-list-container');
    if (!container) return;
    
    if (appointments.length === 0) {
        container.innerHTML = '<div class="empty-state"><i class="fas fa-calendar-times"></i><p>No appointments scheduled. Schedule your first appointment!</p></div>';
        return;
    }
    
    const now = new Date();
    container.innerHTML = appointments.map(apt => {
        const aptDate = new Date(apt.date);
        const isUpcoming = aptDate >= now;
        return `
            <div class="appointment-item ${isUpcoming ? 'upcoming' : ''}">
                <div class="appointment-header">
                    <div class="appointment-title">${apt.title}</div>
                    <div class="appointment-date">
                        ${aptDate.toLocaleDateString()} at ${aptDate.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                    </div>
                </div>
                ${apt.location ? `<div class="appointment-details"><div class="appointment-detail"><i class="fas fa-map-marker-alt"></i><span>${apt.location}</span></div></div>` : ''}
                ${apt.notes ? `<p style="margin-top: 10px; color: var(--text-secondary);">${apt.notes}</p>` : ''}
                ${isUpcoming ? `<button class="delete-btn" onclick="deleteAppointment('${apt.id}')"><i class="fas fa-trash"></i> Cancel</button>` : ''}
            </div>
        `;
    }).join('');
}

window.deleteAppointment = function(appointmentId) {
    if (!currentUser || !confirm('Are you sure you want to cancel this appointment?')) return;
    
    try {
        showLoading(true);
        const userData = getUserData();
        userData.appointments = (userData.appointments || []).filter(apt => apt.id !== appointmentId);
        saveUserData(userData);
        loadAppointments();
    } catch (error) {
        console.error('Error deleting appointment:', error);
    } finally {
        showLoading(false);
    }
};

function loadHealthTips() {
    if (!userProfile || !userProfile.stage) return;
    
    const tips = healthTips[userProfile.stage] || [];
    const container = document.getElementById('tips-container');
    if (!container) return;
    
    if (tips.length === 0) {
        container.innerHTML = '<div class="empty-state"><i class="fas fa-lightbulb"></i><p>No tips available for your current stage.</p></div>';
        return;
    }
    
    container.innerHTML = tips.map(tip => `
        <div class="tip-card">
            <div class="tip-category">${tip.category}</div>
            <div class="tip-title">${tip.title}</div>
            <div class="tip-content">${tip.content}</div>
        </div>
    `).join('');
}

function handleProfileUpdate(e) {
    e.preventDefault();
    if (!currentUser) return;
    
    const updates = {
        name: document.getElementById('profile-name').value,
        updatedAt: new Date().toISOString()
    };
    
    const ageInput = document.getElementById('profile-age');
    if (ageInput && ageInput.value) {
        updates.age = parseInt(ageInput.value);
    }
    
    const stageSelect = document.getElementById('profile-stage');
    if (stageSelect && stageSelect.value) {
        updates.stage = stageSelect.value;
    }
    
    try {
        showLoading(true);
        updateUserProfile(updates);
        displayUserInfo();
        showSuccess('Profile updated successfully!', document.getElementById('profile-form-success'));
        if (document.getElementById('tips-section').classList.contains('active')) {
            loadHealthTips();
        }
    } catch (error) {
        console.error('Error updating profile:', error);
    } finally {
        showLoading(false);
    }
}

// Utility functions
function showLoading(show) {
    const overlay = document.getElementById('loading-overlay');
    if (overlay) overlay.classList.toggle('show', show);
}

function showError(message, element = null) {
    if (element) {
        element.textContent = message;
        element.classList.add('show');
    } else {
        console.error(message);
    }
}

function showSuccess(message, element) {
    if (element) {
        element.textContent = message;
        element.classList.add('show');
        setTimeout(() => element.classList.remove('show'), 5000);
    }
}
