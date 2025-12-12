// Import shared functionality
import { auth, db } from './firebase-config.js';
import { signOut, onAuthStateChanged } from 'firebase/auth';
import {
    collection,
    doc,
    getDoc,
    query,
    where,
    orderBy,
    getDocs,
    updateDoc,
    Timestamp
} from 'firebase/firestore';

// Global state
let currentUser = null;
let userProfile = null;

// Initialize dashboard
document.addEventListener('DOMContentLoaded', () => {
    initializeAuth();
    setupEventListeners();
});

function initializeAuth() {
    onAuthStateChanged(auth, (user) => {
        if (user) {
            currentUser = user;
            loadUserProfile();
        } else {
            window.location.href = 'index.html';
        }
    });
}

async function loadUserProfile() {
    try {
        showLoading(true);
        const userDoc = await getDoc(doc(db, 'users', currentUser.uid));
        
        if (userDoc.exists()) {
            userProfile = userDoc.data();
            if (userProfile.role !== 'doctor') {
                // Redirect if not a doctor
                window.location.href = 'index.html';
                return;
            }
            displayUserInfo();
            loadDashboardData();
        }
    } catch (error) {
        console.error('Error loading profile:', error);
    } finally {
        showLoading(false);
    }
}

function setupEventListeners() {
    document.getElementById('logout-btn').addEventListener('click', handleLogout);
    
    document.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const section = e.target.closest('.nav-link').dataset.section;
            switchSection(section);
        });
    });
    
    document.getElementById('profile-form').addEventListener('submit', handleProfileUpdate);
}

async function handleLogout() {
    try {
        await signOut(auth);
        window.location.href = 'index.html';
    } catch (error) {
        console.error('Logout error:', error);
    }
}

function displayUserInfo() {
    if (userProfile) {
        document.getElementById('user-name').textContent = (userProfile.name || 'User') + ' (Doctor)';
        document.getElementById('profile-name').value = userProfile.name || '';
        if (document.getElementById('profile-age')) {
            document.getElementById('profile-age').value = userProfile.age || '';
        }
    }
}

function switchSection(section) {
    document.querySelectorAll('.nav-link').forEach(link => {
        link.classList.toggle('active', link.dataset.section === section);
    });
    
    document.querySelectorAll('.content-section').forEach(sec => {
        sec.classList.toggle('active', sec.id === `${section}-section`);
    });
    
    if (section === 'patients') {
        loadPatients();
    } else if (section === 'overview') {
        loadDashboardData();
    } else if (section === 'appointments') {
        loadAppointments();
    }
}

async function loadDashboardData() {
    if (!currentUser) return;
    
    try {
        // Load all patients
        const usersQuery = query(
            collection(db, 'users'),
            where('role', '==', 'mother')
        );
        
        const usersSnapshot = await getDocs(usersQuery);
        const patients = [];
        usersSnapshot.forEach(doc => {
            patients.push({ id: doc.id, ...doc.data() });
        });
        
        // Update stats
        document.getElementById('total-patients').textContent = patients.length;
        document.getElementById('pregnant-patients').textContent = 
            patients.filter(p => p.userType === 'pregnant').length;
        document.getElementById('new-mothers').textContent = 
            patients.filter(p => p.userType === 'new-mother').length;
        
        // Load appointments count
        await loadAppointments(true);
        
    } catch (error) {
        console.error('Error loading dashboard data:', error);
    }
}

async function loadPatients() {
    if (!currentUser) return;
    
    try {
        const usersQuery = query(
            collection(db, 'users'),
            where('role', '==', 'mother')
        );
        
        const usersSnapshot = await getDocs(usersQuery);
        const patients = [];
        
        usersSnapshot.forEach(doc => {
            patients.push({
                id: doc.id,
                ...doc.data()
            });
        });
        
        displayPatients(patients);
    } catch (error) {
        console.error('Error loading patients:', error);
    }
}

function displayPatients(patients) {
    const container = document.getElementById('patients-list-container');
    
    if (!container) return;
    
    if (patients.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-users"></i>
                <p>No patients found. Patients will appear here once they register.</p>
            </div>
        `;
        return;
    }
    
    container.innerHTML = patients.map(patient => {
        const stage = patient.stage ? formatStage(patient.stage) : 'N/A';
        const userType = patient.userType === 'pregnant' ? 'Pregnant' : 'New Mother';
        
        return `
            <div class="patient-card" style="background: var(--card-bg); padding: 20px; border-radius: 12px; box-shadow: var(--shadow); margin-bottom: 15px;">
                <div class="patient-header" style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 15px;">
                    <h3 style="margin: 0; color: var(--text-primary);">${patient.name || 'Unknown'}</h3>
                    <span class="patient-badge" style="background: var(--primary-color); color: white; padding: 5px 12px; border-radius: 20px; font-size: 12px; font-weight: 600;">${userType}</span>
                </div>
                <div class="patient-details" style="display: flex; flex-direction: column; gap: 10px; margin-bottom: 15px;">
                    <div class="patient-detail" style="display: flex; align-items: center; gap: 8px; color: var(--text-secondary);">
                        <i class="fas fa-envelope" style="color: var(--primary-color);"></i>
                        <span>${patient.email || 'N/A'}</span>
                    </div>
                    ${patient.age ? `
                        <div class="patient-detail" style="display: flex; align-items: center; gap: 8px; color: var(--text-secondary);">
                            <i class="fas fa-birthday-cake" style="color: var(--primary-color);"></i>
                            <span>Age: ${patient.age}</span>
                        </div>
                    ` : ''}
                    ${patient.stage ? `
                        <div class="patient-detail" style="display: flex; align-items: center; gap: 8px; color: var(--text-secondary);">
                            <i class="fas fa-calendar-alt" style="color: var(--primary-color);"></i>
                            <span>Stage: ${stage}</span>
                        </div>
                    ` : ''}
                </div>
                <button class="btn btn-primary" onclick="viewPatientDetails('${patient.id}')" style="width: 100%;">
                    View Patient Details
                </button>
            </div>
        `;
    }).join('');
}

function formatStage(stage) {
    const stages = {
        'first-trimester': 'First Trimester',
        'second-trimester': 'Second Trimester',
        'third-trimester': 'Third Trimester',
        'postpartum': 'Postpartum'
    };
    return stages[stage] || stage;
}

window.viewPatientDetails = function(patientId) {
    // TODO: Implement patient details view
    alert('Patient details view will be implemented soon. Patient ID: ' + patientId);
};

async function loadAppointments(updateCountOnly = false) {
    if (!currentUser) return;
    
    try {
        // Load all appointments from all patients
        const usersQuery = query(
            collection(db, 'users'),
            where('role', '==', 'mother')
        );
        
        const usersSnapshot = await getDocs(usersQuery);
        const allAppointments = [];
        
        for (const userDoc of usersSnapshot.docs) {
            const appointmentsQuery = query(
                collection(db, 'users', userDoc.id, 'appointments'),
                orderBy('date', 'asc')
            );
            
            const appointmentsSnapshot = await getDocs(appointmentsQuery);
            appointmentsSnapshot.forEach(aptDoc => {
                const data = aptDoc.data();
                allAppointments.push({
                    id: aptDoc.id,
                    patientId: userDoc.id,
                    patientName: userDoc.data().name,
                    ...data,
                    date: data.date?.toDate ? data.date.toDate() : new Date(data.date)
                });
            });
        }
        
        const now = new Date();
        const upcoming = allAppointments.filter(apt => apt.date >= now);
        
        if (updateCountOnly) {
            document.getElementById('upcoming-appointments-count').textContent = upcoming.length;
            return;
        }
        
        displayAppointments(allAppointments);
    } catch (error) {
        console.error('Error loading appointments:', error);
    }
}

function displayAppointments(appointments) {
    const container = document.getElementById('appointments-list-container');
    
    if (!container) return;
    
    if (appointments.length === 0) {
        container.innerHTML = '<div class="empty-state"><i class="fas fa-calendar-times"></i><p>No appointments scheduled.</p></div>';
        return;
    }
    
    const now = new Date();
    container.innerHTML = appointments.map(apt => {
        const isUpcoming = apt.date >= now;
        return `
            <div class="appointment-item ${isUpcoming ? 'upcoming' : ''}" style="padding: 20px; border: 2px solid var(--border-color); border-radius: 8px; margin-bottom: 15px;">
                <div class="appointment-header" style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px;">
                    <div class="appointment-title" style="font-size: 18px; font-weight: 600; color: var(--text-primary);">${apt.title}</div>
                    <div class="appointment-date" style="color: var(--text-secondary); font-size: 14px;">
                        ${apt.date.toLocaleDateString()} at ${apt.date.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                    </div>
                </div>
                <div style="color: var(--text-secondary); margin-bottom: 10px;">
                    <strong>Patient:</strong> ${apt.patientName || 'Unknown'}
                </div>
                ${apt.location ? `<div style="color: var(--text-secondary); margin-bottom: 10px;"><i class="fas fa-map-marker-alt"></i> ${apt.location}</div>` : ''}
                ${apt.notes ? `<p style="color: var(--text-secondary); margin-top: 10px;">${apt.notes}</p>` : ''}
            </div>
        `;
    }).join('');
}

async function handleProfileUpdate(e) {
    e.preventDefault();
    if (!currentUser) return;
    
    const updates = {
        name: document.getElementById('profile-name').value,
        updatedAt: Timestamp.now()
    };
    
    const ageInput = document.getElementById('profile-age');
    if (ageInput && ageInput.value) {
        updates.age = parseInt(ageInput.value);
    }
    
    try {
        showLoading(true);
        await updateDoc(doc(db, 'users', currentUser.uid), updates);
        userProfile = { ...userProfile, ...updates };
        displayUserInfo();
        showSuccess('Profile updated successfully!', document.getElementById('profile-form-success'));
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

function showSuccess(message, element) {
    if (element) {
        element.textContent = message;
        element.classList.add('show');
        setTimeout(() => element.classList.remove('show'), 5000);
    }
}

