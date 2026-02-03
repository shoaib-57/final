// ==========================================
// 1. MOCK DATABASE (LocalStorage)
// ==========================================
const DB = {
    // Initial Seed Data
    initialEvents: [
        { id: 1, title: "AI Innovation Summit", date: "2024-11-15", loc: "Main Auditorium", cap: 100 },
        { id: 2, title: "Hackathon 2024", date: "2024-11-20", loc: "Tech Park Lab", cap: 50 },
        { id: 3, title: "Music Club Jam", date: "2024-11-22", loc: "Open Grounds", cap: 200 },
    ],
    
    // Core Functions
    getEvents: () => JSON.parse(localStorage.getItem('events')) || DB.initialEvents,
    getRegistrations: () => JSON.parse(localStorage.getItem('registrations')) || [],
    
    saveEvent: (evt) => {
        const events = DB.getEvents();
        events.push(evt);
        localStorage.setItem('events', JSON.stringify(events));
        render(); // Trigger UI update
    },
    
    saveRegistration: (reg) => {
        const regs = DB.getRegistrations();
        regs.push(reg);
        localStorage.setItem('registrations', JSON.stringify(regs));
        render();
    },
    
    updateRegistrationStatus: (id, status) => {
        const regs = DB.getRegistrations();
        const index = regs.findIndex(r => r.id === id);
        if (index !== -1) {
            regs[index].status = status;
            localStorage.setItem('registrations', JSON.stringify(regs));
            render();
        }
    }
};

// Initialize DB on first load
if (!localStorage.getItem('events')) localStorage.setItem('events', JSON.stringify(DB.initialEvents));


// ==========================================
// 2. UI HELPERS (Animations & Modals)
// ==========================================
const ui = {
    openTicket: (evtTitle, studentName, evtId) => {
        document.getElementById('modal-event-title').innerText = evtTitle;
        document.getElementById('modal-student-name').innerText = studentName;
        // Generate Dynamic QR Code
        document.getElementById('modal-qr-code').src = `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=Ticket-${evtId}-${studentName}-Confirmed`;
        document.getElementById('ticket-modal').classList.add('active');
    },
    
    closeModal: () => {
        document.getElementById('ticket-modal').classList.remove('active');
    },
    
    showToast: (msg) => {
        const toast = document.getElementById('toast');
        document.getElementById('toast-message').innerText = msg;
        toast.classList.add('active');
        // Auto hide after 3 seconds
        setTimeout(() => toast.classList.remove('active'), 3000);
    }
};


// ==========================================
// 3. LOGIC CONTROLLERS
// ==========================================
const router = {
    navigate: (viewId) => {
        document.querySelectorAll('.view-section').forEach(el => el.classList.add('hidden'));
        document.getElementById(`view-${viewId}`).classList.remove('hidden');
        render();
    }
};

const student = {
    register: (eventId) => {
        const regs = DB.getRegistrations();
        if(regs.find(r => r.eventId === eventId)) return alert("You already applied!");

        DB.saveRegistration({
            id: Date.now(),
            eventId: eventId,
            studentName: "Student User", 
            status: "pending"
        });
    }
};

const admin = {
    toggleForm: () => {
        document.getElementById('create-event-form').classList.toggle('hidden');
    },
    createEvent: (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        DB.saveEvent({
            id: Date.now(),
            title: fd.get('title'),
            date: fd.get('date'),
            loc: fd.get('loc'),
            cap: fd.get('cap')
        });
        e.target.reset();
        admin.toggleForm();
    },
    approve: (id) => DB.updateRegistrationStatus(id, 'confirmed'),
    reject: (id) => DB.updateRegistrationStatus(id, 'rejected')
};


// ==========================================
// 4. RENDER ENGINE (The Brains)
// ==========================================
// updatedEventId: Optional param to trigger the Flash Animation
function render(updatedEventId = null) {
    const events = DB.getEvents();
    const regs = DB.getRegistrations();

    // --- RENDER STUDENT GRID ---
    const studentGrid = document.getElementById('student-events-grid');
    if (studentGrid) {
        studentGrid.innerHTML = events.map(evt => {
            const reg = regs.find(r => r.eventId === evt.id);
            const status = reg ? reg.status : null;
            
            // Check if this card needs to FLASH (Real-time effect)
            const flashClass = (evt.id === updatedEventId) ? 'realtime-pulse' : '';

            let actionArea = '';
            if (!status) {
                actionArea = `<button onclick="student.register(${evt.id})" class="w-full bg-indigo-600 text-white py-2.5 rounded-xl font-medium hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-200">Register Now</button>`;
            } else if (status === 'confirmed') {
                actionArea = `
                    <button onclick="ui.openTicket('${evt.title}', 'Student User', ${evt.id})" class="w-full bg-slate-900 text-white py-3 rounded-xl font-bold flex items-center justify-center gap-2 hover:scale-[1.02] transition-transform shadow-xl">
                        <i data-lucide="qr-code" class="w-5 h-5 text-yellow-300"></i> View Ticket
                    </button>`;
            } else {
                const label = status === 'pending' ? 'Pending Approval' : 'Application Denied';
                actionArea = `<button disabled class="w-full bg-slate-100 text-slate-400 py-2.5 rounded-xl font-medium cursor-not-allowed border border-slate-200">${label}</button>`;
            }

            return `
            <div class="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 transition-all duration-300 hover:shadow-md ${flashClass}">
                <div class="flex justify-between items-start mb-5">
                    <div>
                        <h3 class="text-xl font-bold text-slate-900 leading-tight">${evt.title}</h3>
                        <p class="text-slate-500 text-sm mt-1 flex items-center gap-1.5"><i data-lucide="map-pin" class="w-3 h-3"></i> ${evt.loc} &bull; ${evt.date}</p>
                    </div>
                    ${status ? `<span class="status-badge status-${status}">${status}</span>` : ''}
                </div>
                <div class="pt-4 border-t border-slate-50">${actionArea}</div>
            </div>`;
        }).join('');
    }

    // --- RENDER ADMIN LIST ---
    const adminList = document.getElementById('admin-events-list');
    if (adminList) {
        adminList.innerHTML = events.map(evt => {
            const count = regs.filter(r => r.eventId === evt.id).length;
            return `
            <div class="bg-white p-5 rounded-xl border border-slate-100 flex justify-between items-center hover:border-indigo-100 transition-colors shadow-sm">
                <div class="flex items-center gap-4">
                    <div class="bg-indigo-50 p-3 rounded-lg text-indigo-600 font-bold text-lg text-center min-w-[60px]">
                        ${new Date(evt.date).getDate()}<br><span class="text-[10px] uppercase opacity-70">Nov</span>
                    </div>
                    <div>
                        <h3 class="font-bold text-lg text-slate-800">${evt.title}</h3>
                        <p class="text-sm text-slate-500 flex items-center gap-1"><i data-lucide="clock" class="w-3 h-3"></i> 10:00 AM • ${evt.loc}</p>
                    </div>
                </div>
                <div class="text-right">
                    <div class="text-2xl font-bold text-indigo-600">${count}</div>
                    <div class="text-[10px] text-slate-400 uppercase tracking-wider font-bold">Applicants</div>
                </div>
            </div>`;
        }).join('');
    }

    // --- RENDER ADMIN APPROVALS ---
    const approvalList = document.getElementById('admin-approvals-list');
    if (approvalList) {
        const pending = regs.filter(r => r.status === 'pending');
        
        if (pending.length === 0) {
            approvalList.innerHTML = `<div class="text-slate-400 text-sm italic text-center py-6 border-2 border-dashed border-slate-100 rounded-xl bg-slate-50">No pending requests</div>`;
        } else {
            approvalList.innerHTML = pending.map(reg => {
                const evt = events.find(e => e.id === reg.eventId);
                return `
                <div class="bg-slate-50 p-4 rounded-xl border border-slate-100 animate-in">
                    <div class="mb-3">
                        <p class="font-bold text-sm text-slate-800 flex items-center gap-2"><div class="w-6 h-6 rounded-full bg-slate-200 flex items-center justify-center"><i data-lucide="user" class="w-3 h-3"></i></div> ${reg.studentName}</p>
                        <p class="text-xs text-slate-500 truncate pl-8 mt-1">Applying for: <span class="text-indigo-600 font-medium">${evt ? evt.title : 'Unknown'}</span></p>
                    </div>
                    <div class="flex gap-2 pl-8">
                        <button onclick="admin.approve(${reg.id})" class="flex-1 bg-green-500 hover:bg-green-600 text-white text-xs py-2 rounded-lg font-bold transition-colors shadow-sm shadow-green-200">Approve</button>
                        <button onclick="admin.reject(${reg.id})" class="flex-1 bg-white border border-slate-200 hover:bg-red-50 hover:text-red-600 hover:border-red-200 text-slate-600 text-xs py-2 rounded-lg font-bold transition-colors">Deny</button>
                    </div>
                </div>`;
            }).join('');
        }
    }
    
    // Refresh Icons
    if(window.lucide) lucide.createIcons();
}


// ==========================================
// 5. REAL-TIME SYNC LISTENER (The Magic)
// ==========================================
window.addEventListener('storage', (e) => {
    // Only run if registrations changed
    if (e.key === 'registrations') {
        const oldRegs = JSON.parse(e.oldValue || '[]');
        const newRegs = JSON.parse(e.newValue || '[]');
        
        let changedEventId = null;
        
        // Detect if a status changed to 'confirmed'
        newRegs.forEach(reg => {
            const old = oldRegs.find(r => r.id === reg.id);
            if (old && old.status === 'pending' && reg.status === 'confirmed') {
                changedEventId = reg.eventId;
                // Trigger Toast
                ui.showToast("Great news! You've been approved!");
            }
        });

        // Trigger Re-render + Flash Animation
        render(changedEventId);
    }
});

// Start App
render();