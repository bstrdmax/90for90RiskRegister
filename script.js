// --- State Management ---
const state = {
    activeTab: 'dashboard',
    risks: [],
    controls: [],
    documents: [],
    activityLog: []
};

// --- Initialization ---
document.addEventListener('DOMContentLoaded', () => {
    loadData();
    updateDashboard();
    renderAllTables();
});

// --- Navigation ---
window.switchTab = function(tabName) {
    state.activeTab = tabName;
    
    // Update Sidebar
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.classList.remove('active');
        if (btn.textContent.toLowerCase().includes(tabName)) {
            btn.classList.add('active');
        }
    });

    // Update Header
    const titles = {
        'dashboard': 'Overview',
        'risks': 'Risk Register',
        'controls': 'Control Matrix',
        'documents': 'Evidence & Documentation'
    };
    document.getElementById('pageTitle').textContent = titles[tabName];
    
    // Toggle "Add New" button visibility
    const addBtn = document.getElementById('mainAddBtn');
    addBtn.style.display = tabName === 'dashboard' ? 'none' : 'inline-flex';

    // Show/Hide Sections
    document.querySelectorAll('.view-section').forEach(sec => sec.classList.add('hidden'));
    document.getElementById(`view-${tabName}`).classList.remove('hidden');

    if (tabName === 'dashboard') updateDashboard();
};

// --- Modal & Form Handling ---
window.openModal = function(editId = null) {
    const modal = document.getElementById('modalOverlay');
    const formFields = document.getElementById('formFields');
    const title = document.getElementById('modalTitle');
    const typeInput = document.getElementById('entryType');
    const idInput = document.getElementById('entryId');
    
    // Determine type based on active tab
    const type = state.activeTab.slice(0, -1); // 'risks' -> 'risk'
    typeInput.value = type;
    idInput.value = editId || '';
    
    title.textContent = editId ? `Edit ${capitalize(type)}` : `Add New ${capitalize(type)}`;

    // Find data if editing
    let data = {};
    if (editId) {
        const list = state[type + 's']; // risks, controls, etc.
        data = list.find(item => item.id == editId) || {};
    }

    // Generate Fields based on type
    formFields.innerHTML = generateFormFields(type, data);
    
    modal.classList.add('active');
};

window.closeModal = function() {
    document.getElementById('modalOverlay').classList.remove('active');
};

function generateFormFields(type, data) {
    if (type === 'risk') {
        return `
            <div class="form-group">
                <label>Risk Description</label>
                <textarea name="description" required rows="3">${data.description || ''}</textarea>
            </div>
            <div class="form-group">
                <label>Impact Level</label>
                <select name="impact">
                    <option value="High" ${data.impact === 'High' ? 'selected' : ''}>High</option>
                    <option value="Medium" ${data.impact === 'Medium' ? 'selected' : ''}>Medium</option>
                    <option value="Low" ${data.impact === 'Low' ? 'selected' : ''}>Low</option>
                </select>
            </div>
            <div class="form-group">
                <label>Likelihood</label>
                <select name="likelihood">
                    <option value="High" ${data.likelihood === 'High' ? 'selected' : ''}>High</option>
                    <option value="Medium" ${data.likelihood === 'Medium' ? 'selected' : ''}>Medium</option>
                    <option value="Low" ${data.likelihood === 'Low' ? 'selected' : ''}>Low</option>
                </select>
            </div>
            <div class="form-group">
                <label>Risk Owner</label>
                <input type="text" name="owner" value="${data.owner || ''}" required placeholder="e.g. IT Director">
            </div>
        `;
    } else if (type === 'control') {
        const riskOptions = state.risks.map(r => `<option value="${r.id}" ${data.riskId == r.id ? 'selected' : ''}>ID: ${r.id} - ${r.description.substring(0,30)}...</option>`).join('');
        return `
            <div class="form-group">
                <label>Control Name</label>
                <input type="text" name="name" value="${data.name || ''}" required placeholder="e.g. Access Review">
            </div>
            <div class="form-group">
                <label>Control Type</label>
                <select name="type">
                    <option value="Preventative" ${data.type === 'Preventative' ? 'selected' : ''}>Preventative</option>
                    <option value="Detective" ${data.type === 'Detective' ? 'selected' : ''}>Detective</option>
                    <option value="Corrective" ${data.type === 'Corrective' ? 'selected' : ''}>Corrective</option>
                </select>
            </div>
            <div class="form-group">
                <label>Frequency</label>
                <input type="text" name="frequency" value="${data.frequency || ''}" placeholder="e.g. Monthly">
            </div>
            <div class="form-group">
                <label>Mitigates Risk (Optional)</label>
                <select name="riskId">
                    <option value="">-- Select Risk --</option>
                    ${riskOptions}
                </select>
            </div>
        `;
    } else if (type === 'document') {
        const controlOptions = state.controls.map(c => `<option value="${c.id}" ${data.controlId == c.id ? 'selected' : ''}>${c.name}</option>`).join('');
        return `
            <div class="form-group">
                <label>Document Name</label>
                <input type="text" name="name" value="${data.name || ''}" required placeholder="e.g. Q3 Access Logs.pdf">
            </div>
            <div class="form-group">
                <label>Evidence For Control (Optional)</label>
                <select name="controlId">
                    <option value="">-- Select Control --</option>
                    ${controlOptions}
                </select>
            </div>
            <div class="form-group">
                <label>Status</label>
                <select name="status">
                    <option value="Draft" ${data.status === 'Draft' ? 'selected' : ''}>Draft</option>
                    <option value="Final" ${data.status === 'Final' ? 'selected' : ''}>Final</option>
                    <option value="Under Review" ${data.status === 'Under Review' ? 'selected' : ''}>Under Review</option>
                </select>
            </div>
        `;
    }
}

document.getElementById('auditForm').addEventListener('submit', function(e) {
    e.preventDefault();
    const type = document.getElementById('entryType').value;
    const id = document.getElementById('entryId').value;
    const formData = new FormData(e.target);
    const data = Object.fromEntries(formData.entries());
    
    const collectionName = type + 's';
    
    if (id) {
        // Edit
        const index = state[collectionName].findIndex(i => i.id == id);
        state[collectionName][index] = { ...state[collectionName][index], ...data };
        logActivity(`Updated ${type}: ${data.name || data.description.substring(0,15)}...`);
    } else {
        // Create
        data.id = Date.now();
        if (type === 'document') data.uploadDate = new Date().toLocaleDateString();
        state[collectionName].push(data);
        logActivity(`Created new ${type}: ${data.name || data.description.substring(0,15)}...`);
    }

    saveData();
    renderAllTables();
    closeModal();
});

// --- Data & Rendering ---
function renderAllTables() {
    renderRiskTable();
    renderControlTable();
    renderDocTable();
}

function renderRiskTable() {
    const tbody = document.getElementById('riskTableBody');
    tbody.innerHTML = state.risks.map(risk => {
        let level = 'Low';
        if (risk.impact === 'High' && risk.likelihood === 'High') level = 'Critical';
        else if (risk.impact === 'High' || risk.likelihood === 'High') level = 'High';
        else if (risk.impact === 'Medium' && risk.likelihood === 'Medium') level = 'Medium';
        
        const badgeClass = level === 'Critical' || level === 'High' ? 'badge-high' : (level === 'Medium' ? 'badge-medium' : 'badge-low');

        return `
            <tr>
                <td>#${risk.id}</td>
                <td>${risk.description}</td>
                <td>${risk.impact}</td>
                <td>${risk.likelihood}</td>
                <td><span class="badge ${badgeClass}">${level}</span></td>
                <td>${risk.owner}</td>
                <td>
                    <button class="btn-icon" onclick="openModal(${risk.id})"><i class="fa-solid fa-pen"></i></button>
                    <button class="btn-icon delete" onclick="deleteItem('risk', ${risk.id})"><i class="fa-solid fa-trash"></i></button>
                </td>
            </tr>
        `;
    }).join('') || '<tr><td colspan="7" style="text-align:center;color:#94a3b8;">No risks recorded</td></tr>';
}

function renderControlTable() {
    const tbody = document.getElementById('controlTableBody');
    tbody.innerHTML = state.controls.map(ctrl => {
        const linkedRisk = state.risks.find(r => r.id == ctrl.riskId);
        const riskText = linkedRisk ? `#${linkedRisk.id}` : '<span style="color:#cbd5e1;">None</span>';
        
        const typeClass = ctrl.type === 'Preventative' ? 'badge-preventative' : 'badge-detective';

        return `
            <tr>
                <td>#${ctrl.id}</td>
                <td><strong>${ctrl.name}</strong></td>
                <td><span class="badge ${typeClass}">${ctrl.type}</span></td>
                <td>${riskText}</td>
                <td>${ctrl.frequency}</td>
                <td>
                    <button class="btn-icon" onclick="openModal(${ctrl.id})"><i class="fa-solid fa-pen"></i></button>
                    <button class="btn-icon delete" onclick="deleteItem('control', ${ctrl.id})"><i class="fa-solid fa-trash"></i></button>
                </td>
            </tr>
        `;
    }).join('') || '<tr><td colspan="6" style="text-align:center;color:#94a3b8;">No controls defined</td></tr>';
}

function renderDocTable() {
    const tbody = document.getElementById('documentTableBody');
    tbody.innerHTML = state.documents.map(doc => {
        const linkedCtrl = state.controls.find(c => c.id == doc.controlId);
        const ctrlText = linkedCtrl ? linkedCtrl.name : '<span style="color:#cbd5e1;">General</span>';

        return `
            <tr>
                <td><i class="fa-regular fa-file-pdf" style="color:#ef4444; margin-right:5px;"></i> ${doc.name}</td>
                <td>Evidence</td>
                <td>${ctrlText}</td>
                <td>${doc.uploadDate}</td>
                <td>${doc.status}</td>
                <td>
                    <button class="btn-icon" onclick="openModal(${doc.id})"><i class="fa-solid fa-pen"></i></button>
                    <button class="btn-icon delete" onclick="deleteItem('document', ${doc.id})"><i class="fa-solid fa-trash"></i></button>
                </td>
            </tr>
        `;
    }).join('') || '<tr><td colspan="6" style="text-align:center;color:#94a3b8;">No documents uploaded</td></tr>';
}

window.deleteItem = function(type, id) {
    if(confirm('Are you sure you want to delete this item?')) {
        state[type + 's'] = state[type + 's'].filter(i => i.id != id);
        saveData();
        renderAllTables();
    }
};

function updateDashboard() {
    document.getElementById('totalRisks').textContent = state.risks.length;
    document.getElementById('totalControls').textContent = state.controls.length;
    document.getElementById('totalDocs').textContent = state.documents.length;

    const list = document.getElementById('activityLog');
    list.innerHTML = state.activityLog.slice(0, 5).map(act => `
        <li>
            <i class="fa-solid fa-circle-check" style="color:var(--primary-color);"></i>
            <span>${act.msg}</span>
            <span class="activity-time">${act.time}</span>
        </li>
    `).join('') || '<li class="empty-msg">No recent activity</li>';
}

function logActivity(msg) {
    state.activityLog.unshift({ msg, time: new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) });
    if(state.activityLog.length > 20) state.activityLog.pop();
}

function saveData() {
    localStorage.setItem('auditData', JSON.stringify(state));
}

function loadData() {
    const data = JSON.parse(localStorage.getItem('auditData'));
    if (data) {
        state.risks = data.risks || [];
        state.controls = data.controls || [];
        state.documents = data.documents || [];
        state.activityLog = data.activityLog || [];
    }
}

function capitalize(str) {
    return str.charAt(0).toUpperCase() + str.slice(1);
}
