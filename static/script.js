/**
 * ExamGuard — Frontend JavaScript
 * Handles: sample data, student management, API calls, grid rendering, tooltips, results
 */

// ─────────────────────────────────────────
//  SAMPLE DATA (preloaded on page start)
// ─────────────────────────────────────────
const SAMPLE_STUDENTS = [
  { name: "Arjun Sharma",   dept: "CS",   subject: "Data Structures",     subject_group: "CS-CORE" },
  { name: "Priya Nair",     dept: "CS",   subject: "Algorithms",          subject_group: "CS-CORE" },
  { name: "Ravi Kumar",     dept: "ECE",  subject: "Digital Circuits",    subject_group: "ECE-CORE" },
  { name: "Meena Patel",    dept: "CS",   subject: "Operating Systems",   subject_group: "CS-CORE" },
  { name: "Kiran Das",      dept: "ECE",  subject: "Microprocessors",     subject_group: "ECE-CORE" },
  { name: "Sunita Rao",     dept: "MECH", subject: "Thermodynamics",      subject_group: "MECH-CORE" },
  { name: "Rohit Verma",    dept: "CS",   subject: "Database Systems",    subject_group: "CS-ELEC" },
  { name: "Ananya Singh",   dept: "ECE",  subject: "Signal Processing",   subject_group: "ECE-CORE" },
  { name: "Deepak Gupta",   dept: "MECH", subject: "Fluid Mechanics",     subject_group: "MECH-CORE" },
  { name: "Kavitha Iyer",   dept: "CS",   subject: "Computer Networks",   subject_group: "CS-ELEC" },
  { name: "Suresh Menon",   dept: "ECE",  subject: "VLSI Design",         subject_group: "ECE-ELEC" },
  { name: "Lakshmi Reddy",  dept: "MECH", subject: "Machine Design",      subject_group: "MECH-CORE" },
  { name: "Aditya Tiwari",  dept: "CS",   subject: "AI & ML",             subject_group: "CS-ELEC" },
  { name: "Pooja Bhat",     dept: "ECE",  subject: "Embedded Systems",    subject_group: "ECE-ELEC" },
  { name: "Naveen Pillai",  dept: "MECH", subject: "CAD/CAM",             subject_group: "MECH-ELEC" },
  { name: "Divya Krishnan", dept: "CS",   subject: "Compilers",           subject_group: "CS-CORE" },
  { name: "Manoj Nambiar",  dept: "ECE",  subject: "Communication Sys",   subject_group: "ECE-ELEC" },
  { name: "Sreedevi V",     dept: "MECH", subject: "Heat Transfer",       subject_group: "MECH-ELEC" },
  { name: "Vishal Joshi",   dept: "CS",   subject: "Computer Graphics",   subject_group: "CS-ELEC" },
  { name: "Ramya Suresh",   dept: "ECE",  subject: "Power Electronics",   subject_group: "ECE-ELEC" },
];

// ─────────────────────────────────────────
//  APP STATE
// ─────────────────────────────────────────
let students = [];          // current student list
let lastResult = null;      // last analysis result from server

// ─────────────────────────────────────────
//  INIT — load sample data on page load
// ─────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  students = [...SAMPLE_STUDENTS];
  renderStudentList();
  showToast('Sample data loaded — click Run Analysis!', 'success');
});

// ─────────────────────────────────────────
//  STUDENT LIST MANAGEMENT
// ─────────────────────────────────────────

/**
 * Render the list of student cards in the left panel.
 * Each card shows name, dept/subject, and subject_group badge.
 */
function renderStudentList() {
  const container = document.getElementById('studentList');
  container.innerHTML = '';

  if (students.length === 0) {
    container.innerHTML = `
      <div class="text-center py-4 text-white/20 font-mono text-xs">
        No students added yet
      </div>`;
    return;
  }

  students.forEach((s, i) => {
    const badgeClass = getGroupBadgeClass(s.subject_group);
    const card = document.createElement('div');
    card.className = 'student-row';
    card.innerHTML = `
      <div class="student-info">
        <div class="student-name">${escapeHtml(s.name)}</div>
        <div class="student-meta">${escapeHtml(s.dept)} · ${escapeHtml(s.subject)}</div>
      </div>
      <span class="group-badge ${badgeClass}" title="Subject Group">${escapeHtml(s.subject_group)}</span>
      <button onclick="removeStudent(${i})" class="btn-icon btn-danger flex-shrink-0" title="Remove">
        <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
          <path d="M1 1l8 8M9 1L1 9" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
        </svg>
      </button>`;
    container.appendChild(card);
  });
}

/** Map subject_group string to CSS badge class */
function getGroupBadgeClass(group) {
  if (!group) return 'group-badge-';
  const first = group.trim().charAt(0).toUpperCase();
  const map = { C: 'A', E: 'B', M: 'C', D: 'D', S: 'E' };
  return 'group-badge-' + (map[first] || 'A');
}

/** Add a new student from the inline form */
function addStudent() {
  const name    = document.getElementById('newName').value.trim();
  const dept    = document.getElementById('newDept').value.trim();
  const subject = document.getElementById('newSubject').value.trim();
  const group   = document.getElementById('newGroup').value.trim();

  if (!name || !dept || !subject || !group) {
    showToast('All fields including Subject Group are required!', 'error');
    return;
  }

  students.push({ name, dept, subject, subject_group: group });
  renderStudentList();

  // Clear form
  ['newName','newDept','newSubject','newGroup'].forEach(id => {
    document.getElementById(id).value = '';
  });

  showToast(`${name} added`, 'success');
}

/** Remove a student by index */
function removeStudent(index) {
  const name = students[index]?.name || 'Student';
  students.splice(index, 1);
  renderStudentList();
  showToast(`${name} removed`, 'success');
}

/** Dynamically add an empty student row (for quick inline editing — not used in this version) */
function addStudentRow() {
  document.getElementById('newName').focus();
  document.getElementById('addForm').scrollIntoView({ behavior: 'smooth' });
}

/** Clear all students */
function clearStudents() {
  if (students.length === 0) return;
  students = [];
  renderStudentList();
  showToast('All students cleared', 'success');
}

// ─────────────────────────────────────────
//  ANALYSIS — call backend, render results
// ─────────────────────────────────────────

async function runAnalysis() {
  const rows      = parseInt(document.getElementById('rows').value);
  const cols      = parseInt(document.getElementById('cols').value);
  const threshold = parseInt(document.getElementById('threshold').value);

  // Validation
  if (isNaN(rows) || isNaN(cols) || rows < 1 || cols < 1) {
    showToast('Invalid grid dimensions', 'error');
    return;
  }
  if (students.length === 0) {
    showToast('Add at least one student first', 'error');
    return;
  }
  if (students.length > rows * cols) {
    showToast(`Only ${rows * cols} seats available for ${students.length} students!`, 'error');
    return;
  }

  // Show loading state
  setAnalyzeLoading(true);

  try {
    const response = await fetch('/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ rows, cols, threshold, students })
    });

    const data = await response.json();

    if (!response.ok) {
      showToast(data.error || 'Analysis failed', 'error');
      return;
    }

    lastResult = data;
    renderGrid(data.grid, rows, cols);
    renderResults(data.risk_pairs, data.stats);

  } catch (err) {
    console.error('Analysis error:', err);
    showToast('Connection error — is the server running?', 'error');
  } finally {
    setAnalyzeLoading(false);
  }
}

/** Toggle the analyze button's loading state */
function setAnalyzeLoading(loading) {
  const btn  = document.getElementById('analyzeBtn');
  const text = document.getElementById('analyzeBtnText');
  const load = document.getElementById('analyzeBtnLoading');

  btn.disabled = loading;
  if (loading) {
    text.classList.add('hidden');
    load.classList.remove('hidden');
    load.classList.add('flex');
  } else {
    text.classList.remove('hidden');
    load.classList.add('hidden');
    load.classList.remove('flex');
  }
}

// ─────────────────────────────────────────
//  GRID RENDERING
// ─────────────────────────────────────────

/**
 * Render the seating grid from the backend's grid payload.
 * Each cell is a seat card with colour coded by risk status.
 */
function renderGrid(grid, rows, cols) {
  const container = document.getElementById('gridContainer');
  const empty     = document.getElementById('gridEmpty');

  container.innerHTML = '';
  container.className = '';
  container.style.display = 'inline-grid';
  container.style.gridTemplateColumns = `repeat(${cols}, minmax(80px, 110px))`;
  container.style.gap = '6px';
  container.style.padding = '4px';

  empty.classList.add('hidden');
  container.classList.remove('hidden');

  // Stagger animation delay per seat
  let delay = 0;
  for (const row of grid) {
    for (const seat of row) {
      const card = createSeatCard(seat, delay);
      container.appendChild(card);
      delay += 18;  // ms
    }
  }
}

/** Create a single seat card DOM element */
function createSeatCard(seat, delayMs) {
  const card = document.createElement('div');
  card.className = `seat-card seat-${seat.occupied ? seat.status : 'empty'}`;
  card.style.animationDelay = `${delayMs}ms`;

  const rowLabel = seat.row + 1;
  const colLabel = seat.col + 1;

  if (seat.occupied) {
    const tagClass = `tag-${seat.status}`;
    card.innerHTML = `
      <span class="seat-number">${rowLabel}×${colLabel}</span>
      <div class="seat-name">${escapeHtml(seat.name)}</div>
      <div class="seat-dept">${escapeHtml(seat.dept)}</div>
      <span class="seat-group-tag ${tagClass}">${escapeHtml(seat.subject_group)}</span>`;

    // Tooltip on hover
    card.addEventListener('mouseenter', (e) => showTooltip(e, seat));
    card.addEventListener('mousemove',  (e) => moveTooltip(e));
    card.addEventListener('mouseleave', hideTooltip);
  } else {
    card.innerHTML = `
      <span class="seat-number">${rowLabel}×${colLabel}</span>
      <div style="font-size:18px;opacity:0.15">○</div>
      <div style="font-size:9px;color:rgba(255,255,255,0.15);font-family:'Space Mono',monospace;margin-top:2px">EMPTY</div>`;
  }

  return card;
}

// ─────────────────────────────────────────
//  RESULTS RENDERING
// ─────────────────────────────────────────

/**
 * Render stats + risk pair list in the right panel.
 */
function renderResults(pairs, stats) {
  // Stats
  const statsPanel = document.getElementById('statsPanel');
  statsPanel.classList.remove('hidden');
  document.getElementById('stat-students').textContent  = stats.total_students;
  document.getElementById('stat-high-risk').textContent = stats.high_risk_pairs;
  document.getElementById('stat-pairs').textContent     = stats.total_pairs_checked;
  document.getElementById('stat-groups').textContent    = stats.groups_analyzed;

  // Risk pairs list
  const list   = document.getElementById('riskList');
  const empty2 = document.getElementById('resultsEmpty');

  list.innerHTML = '';

  if (pairs.length === 0) {
    empty2.classList.remove('hidden');
    list.classList.add('hidden');
    empty2.innerHTML = `<p class="text-emerald-400/60 font-mono text-xs text-center py-4">✓ No same-group pairs detected!</p>`;
    return;
  }

  empty2.classList.add('hidden');
  list.classList.remove('hidden');

  // Section label
  const label = document.createElement('div');
  label.className = 'text-white/40 font-mono text-xs uppercase tracking-widest mb-2';
  label.textContent = `${pairs.length} pair${pairs.length !== 1 ? 's' : ''} found`;
  list.appendChild(label);

  pairs.forEach((pair, i) => {
    const card = document.createElement('div');
    card.className = `risk-card ${pair.risk.toLowerCase()}`;
    card.style.animationDelay = `${i * 40}ms`;

    const distColor = pair.risk === 'HIGH'
      ? 'color: #fb7185'
      : 'color: #fbbf24';

    card.innerHTML = `
      <div class="flex items-center justify-between mb-1.5">
        <span class="risk-badge badge-${pair.risk.toLowerCase()}">${pair.risk} RISK</span>
        <span class="font-mono text-xs" style="${distColor}">dist: ${pair.distance}</span>
      </div>
      <div style="font-size:11px;font-weight:600;color:rgba(255,255,255,0.85);">
        ${escapeHtml(pair.student_a)}
        <span style="color:rgba(255,255,255,0.3);font-weight:400"> vs </span>
        ${escapeHtml(pair.student_b)}
      </div>
      <div style="font-family:'Space Mono',monospace;font-size:9px;color:rgba(255,255,255,0.35);margin-top:3px;">
        Group: <span style="color:rgba(255,255,255,0.55);">${escapeHtml(pair.group)}</span>
        &nbsp;·&nbsp; ${escapeHtml(pair.seat_a)} → ${escapeHtml(pair.seat_b)}
      </div>`;
    list.appendChild(card);
  });
}

// ─────────────────────────────────────────
//  TOOLTIP
// ─────────────────────────────────────────

const tooltip = document.getElementById('tooltip');

function showTooltip(e, seat) {
  const statusColors = { safe: '#34d399', warning: '#fbbf24', high: '#fb7185' };
  const color = statusColors[seat.status] || '#fff';

  tooltip.innerHTML = `
    <div style="font-weight:600;font-size:13px;margin-bottom:4px;">${escapeHtml(seat.name)}</div>
    <div style="font-size:11px;color:rgba(255,255,255,0.55);">
      Dept: <span style="color:rgba(255,255,255,0.8);">${escapeHtml(seat.dept)}</span><br/>
      Subject: <span style="color:rgba(255,255,255,0.8);">${escapeHtml(seat.subject)}</span><br/>
      Group: <span style="color:rgba(255,255,255,0.8);">${escapeHtml(seat.subject_group)}</span><br/>
      Seat: <span style="color:rgba(255,255,255,0.8);">(${seat.row+1}, ${seat.col+1})</span>
    </div>
    <div style="margin-top:5px;font-family:'Space Mono',monospace;font-size:9px;color:${color};text-transform:uppercase;letter-spacing:0.1em;">
      ● ${seat.status} status
    </div>`;

  tooltip.classList.remove('hidden');
  moveTooltip(e);
}

function moveTooltip(e) {
  const pad = 14;
  const tw  = tooltip.offsetWidth  || 180;
  const th  = tooltip.offsetHeight || 100;

  let x = e.clientX + pad;
  let y = e.clientY + pad;

  if (x + tw > window.innerWidth  - 12) x = e.clientX - tw - pad;
  if (y + th > window.innerHeight - 12) y = e.clientY - th - pad;

  tooltip.style.left = x + 'px';
  tooltip.style.top  = y + 'px';
}

function hideTooltip() {
  tooltip.classList.add('hidden');
}

// ─────────────────────────────────────────
//  TOAST NOTIFICATIONS
// ─────────────────────────────────────────

let toastTimer = null;

function showToast(message, type = 'info') {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.className = `toast ${type}`;

  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.add('hidden'), 3000);
}

// ─────────────────────────────────────────
//  UTILITIES
// ─────────────────────────────────────────

/** HTML-escape a string to prevent XSS */
function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

/** Enter key on input fields triggers addStudent */
['newName','newDept','newSubject','newGroup'].forEach(id => {
  document.getElementById(id)?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') addStudent();
  });
});
