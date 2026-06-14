// Core Elements
const displayHrs = document.getElementById('hrs');
const displayMins = document.getElementById('mins');
const displaySecs = document.getElementById('secs');
const displayMillis = document.getElementById('millis');
const progressCircle = document.getElementById('progress-circle');

// Buttons
const btnStartPause = document.getElementById('btn-start-pause');
const btnLap = document.getElementById('btn-lap');
const btnReset = document.getElementById('btn-reset');
const btnSave = document.getElementById('btn-save');
const btnExport = document.getElementById('btn-export');
const btnTheme = document.getElementById('btn-theme');
const btnMute = document.getElementById('btn-mute');
const btnFullscreen = document.getElementById('btn-fullscreen');
const btnSortLaps = document.getElementById('btn-sort-laps');
const logo = document.getElementById('logo');

// Containers
const lapsContainer = document.getElementById('laps-container');
const sessionsList = document.getElementById('sessions-list');
const achievementsList = document.getElementById('achievements-list');
const searchInput = document.getElementById('search-laps');

// State
let startTime = 0;
let elapsedTime = 0;
let timerInterval = null;
let running = false;
let laps = [];
let sessions = [];
let isMuted = false;
let logoClicks = 0;
let displayClicks = 0;
let logoClickTimer = null;
let displayClickTimer = null;
let konamiCode = ['ArrowUp','ArrowUp','ArrowDown','ArrowDown','ArrowLeft','ArrowRight','ArrowLeft','ArrowRight','b','a'];
let konamiIndex = 0;
let lapSortAsc = false;

// Audio Context (Synthesized Sounds)
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
function playSound(type) {
    if (isMuted || audioCtx.state === 'suspended') return;
    const osc = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    osc.connect(gainNode);
    gainNode.connect(audioCtx.destination);

    if (type === 'start') {
        osc.type = 'sine'; osc.frequency.setValueAtTime(440, audioCtx.currentTime); osc.frequency.exponentialRampToValueAtTime(880, audioCtx.currentTime + 0.1);
        gainNode.gain.setValueAtTime(0.5, audioCtx.currentTime); gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.3);
        osc.start(); osc.stop(audioCtx.currentTime + 0.3);
    } else if (type === 'pause') {
        osc.type = 'triangle'; osc.frequency.setValueAtTime(440, audioCtx.currentTime); osc.frequency.exponentialRampToValueAtTime(220, audioCtx.currentTime + 0.1);
        gainNode.gain.setValueAtTime(0.5, audioCtx.currentTime); gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.3);
        osc.start(); osc.stop(audioCtx.currentTime + 0.3);
    } else if (type === 'lap') {
        osc.type = 'square'; osc.frequency.setValueAtTime(600, audioCtx.currentTime);
        gainNode.gain.setValueAtTime(0.2, audioCtx.currentTime); gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.1);
        osc.start(); osc.stop(audioCtx.currentTime + 0.1);
    } else if (type === 'reset') {
        osc.type = 'sawtooth'; osc.frequency.setValueAtTime(200, audioCtx.currentTime); osc.frequency.exponentialRampToValueAtTime(50, audioCtx.currentTime + 0.2);
        gainNode.gain.setValueAtTime(0.3, audioCtx.currentTime); gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.4);
        osc.start(); osc.stop(audioCtx.currentTime + 0.4);
    }
}

// Achievements Config
const ALL_ACHIEVEMENTS = [
    { id: 'first_start', title: 'First Start', desc: 'Started the stopwatch for the first time.', icon: '🏁' },
    { id: 'speed_runner', title: 'Speed Runner', desc: 'Recorded a lap under 1 second.', icon: '⚡' },
    { id: 'marathon', title: 'Marathon Timer', desc: 'Ran the stopwatch for over 1 hour.', icon: '🔥' },
    { id: 'master', title: 'Stopwatch Master', desc: 'Recorded 50 laps in a single session.', icon: '🏆' },
    { id: 'productivity', title: 'Productivity Champ', desc: 'Saved 5 different sessions.', icon: '🚀' }
];
let unlockedAchievements = JSON.parse(localStorage.getItem('achievements') || '[]');

function init() {
    createParticles();
    loadPreferences();
    loadSessions();
    renderAchievements();
    updateStats();
    
    // Background animation
    requestAnimationFrame(updateTimerDisplay);
}

// Particle System
function createParticles() {
    const bg = document.getElementById('particles-bg');
    for (let i = 0; i < 30; i++) {
        const p = document.createElement('div');
        p.className = 'particle';
        p.style.width = Math.random() * 8 + 2 + 'px';
        p.style.height = p.style.width;
        p.style.left = Math.random() * 100 + 'vw';
        p.style.top = Math.random() * 100 + 'vh';
        p.style.animationDuration = Math.random() * 20 + 10 + 's';
        p.style.animationDelay = Math.random() * 5 + 's';
        bg.appendChild(p);
    }
}

// Formatting
function pad(num, size = 2) { return num.toString().padStart(size, '0'); }
function formatTimeObj(ms) {
    const hrs = Math.floor(ms / 3600000);
    const mins = Math.floor((ms % 3600000) / 60000);
    const secs = Math.floor((ms % 60000) / 1000);
    const millis = Math.floor(ms % 1000);
    return { hrs, mins, secs, millis };
}
function formatTimeString(ms) {
    const t = formatTimeObj(ms);
    return `${pad(t.hrs)}:${pad(t.mins)}:${pad(t.secs)}.${pad(t.millis, 3)}`;
}

// Core Timer Logic
function updateTimerDisplay() {
    if (running) {
        const now = Date.now();
        const currentTotal = elapsedTime + (now - startTime);
        renderTime(currentTotal);
        checkMarathonAchievement(currentTotal);
    }
    requestAnimationFrame(updateTimerDisplay);
}

function renderTime(ms) {
    const t = formatTimeObj(ms);
    displayHrs.textContent = pad(t.hrs);
    displayMins.textContent = pad(t.mins);
    displaySecs.textContent = pad(t.secs);
    displayMillis.textContent = '.' + pad(t.millis, 3);
    
    // Progress ring (1 minute cycle)
    const secAndMillis = (ms % 60000) / 60000;
    const offset = 816 - (secAndMillis * 816);
    progressCircle.style.strokeDashoffset = offset;
    
    // Pulse effect
    if (running) {
        progressCircle.style.stroke = `hsl(${ms % 360}, 80%, 60%)`;
    } else {
        progressCircle.style.stroke = 'var(--primary)';
    }
}

function toggleStartPause() {
    if (audioCtx.state === 'suspended') audioCtx.resume();
    if (!running) {
        startTime = Date.now();
        running = true;
        btnStartPause.textContent = 'Pause';
        btnStartPause.className = 'btn btn-primary paused';
        btnLap.disabled = false;
        btnReset.disabled = false;
        playSound('start');
        unlockAchievement('first_start');
    } else {
        elapsedTime += Date.now() - startTime;
        running = false;
        btnStartPause.textContent = 'Resume';
        btnStartPause.className = 'btn btn-primary resume';
        playSound('pause');
    }
}

function resetTimer() {
    running = false;
    startTime = 0;
    elapsedTime = 0;
    laps = [];
    btnStartPause.textContent = 'Start';
    btnStartPause.className = 'btn btn-primary';
    btnLap.disabled = true;
    btnReset.disabled = true;
    renderTime(0);
    progressCircle.style.strokeDashoffset = 816;
    renderLaps();
    playSound('reset');
}

function recordLap() {
    if (!running) return;
    const currentTotal = elapsedTime + (Date.now() - startTime);
    const prevLapTime = laps.length > 0 ? laps[0].totalTime : 0;
    const diff = currentTotal - prevLapTime;
    
    laps.unshift({
        num: laps.length + 1,
        totalTime: currentTotal,
        diff: diff,
        timestamp: new Date().getTime()
    });
    
    if (diff < 1000) unlockAchievement('speed_runner');
    if (laps.length >= 50) unlockAchievement('master');
    
    playSound('lap');
    renderLaps();
    updateStats();
    
    // Random fun message
    const msgs = ["Time flies!", "Milliseconds matter.", "Another lap conquered.", "Precision is power."];
    if (Math.random() > 0.7) showToast(msgs[Math.floor(Math.random() * msgs.length)]);
}

// Laps UI
function renderLaps(filter = '') {
    if (laps.length === 0) {
        lapsContainer.innerHTML = '<div class="empty-state">No laps recorded yet.</div>';
        return;
    }
    
    let displayLaps = [...laps];
    if (filter) {
        displayLaps = displayLaps.filter(l => String(l.num).includes(filter) || formatTimeString(l.totalTime).includes(filter));
    }
    
    if (lapSortAsc) {
        displayLaps.sort((a,b) => a.num - b.num);
    }
    
    let html = '';
    // find fastest/slowest
    let minDiff = Infinity; let maxDiff = 0;
    laps.forEach(l => {
        if(l.diff < minDiff) minDiff = l.diff;
        if(l.diff > maxDiff) maxDiff = l.diff;
    });

    displayLaps.forEach((lap, idx) => {
        let extraClass = '';
        if (laps.length > 1) {
            if (lap.diff === minDiff) extraClass = 'fastest';
            if (lap.diff === maxDiff) extraClass = 'slowest';
        }
        html += `
            <div class="lap-item ${extraClass}">
                <span class="lap-num">#${pad(lap.num)}</span>
                <span class="lap-time">${formatTimeString(lap.totalTime)}</span>
                <span class="lap-diff">+${formatTimeString(lap.diff)}</span>
                <button class="lap-delete" onclick="deleteLap(${lap.num})"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="16" height="16"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg></button>
            </div>
        `;
    });
    lapsContainer.innerHTML = html;
}

window.deleteLap = function(num) {
    laps = laps.filter(l => l.num !== num);
    renderLaps(searchInput.value);
    updateStats();
}

btnSortLaps.addEventListener('click', () => {
    lapSortAsc = !lapSortAsc;
    renderLaps(searchInput.value);
});
searchInput.addEventListener('input', (e) => {
    renderLaps(e.target.value);
});

// Event Listeners
btnStartPause.addEventListener('click', toggleStartPause);
btnLap.addEventListener('click', recordLap);
btnReset.addEventListener('click', resetTimer);

// Keyboard Shortcuts
document.addEventListener('keydown', (e) => {
    // Ignore if typing in input
    if (e.target.tagName === 'INPUT') return;
    
    switch(e.key.toLowerCase()) {
        case ' ':
            e.preventDefault();
            toggleStartPause();
            break;
        case 'l':
            recordLap();
            break;
        case 'r':
            resetTimer();
            break;
        case 'f':
            toggleFullscreen();
            break;
        case 'd':
            toggleTheme();
            break;
        case 'm':
            toggleMute();
            break;
    }
    
    // Konami Code
    if (e.key === konamiCode[konamiIndex]) {
        konamiIndex++;
        if (konamiIndex === konamiCode.length) {
            document.body.classList.toggle('rainbow-mode');
            document.getElementById('galaxy-overlay').style.opacity = document.body.classList.contains('rainbow-mode') ? '1' : '0';
            showToast('Galaxy Mode Unlocked! 🌌');
            konamiIndex = 0;
        }
    } else {
        konamiIndex = 0;
    }
});

// Easter Eggs
logo.addEventListener('click', () => {
    logoClicks++;
    clearTimeout(logoClickTimer);
    if(logoClicks >= 5) {
        document.body.classList.toggle('rainbow-mode');
        showToast('Rainbow Mode Activated! 🌈');
        logoClicks = 0;
    }
    logoClickTimer = setTimeout(() => logoClicks = 0, 1000);
});

const displayEl = document.getElementById('display');
displayEl.addEventListener('click', () => {
    displayClicks++;
    clearTimeout(displayClickTimer);
    if(displayClicks >= 3) {
        const matrix = document.getElementById('matrix-overlay');
        matrix.style.opacity = matrix.style.opacity === '1' ? '0' : '1';
        matrix.innerHTML = 'Matrix Mode. Wake up Neo...';
        showToast('Matrix Mode Toggled! 💻');
        displayClicks = 0;
    }
    displayClickTimer = setTimeout(() => displayClicks = 0, 1000);
});

// Fullscreen
function toggleFullscreen() {
    if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch(err => {
            console.log(`Error attempting to enable fullscreen: ${err.message}`);
        });
    } else {
        document.exitFullscreen();
    }
}
btnFullscreen.addEventListener('click', toggleFullscreen);

// Theme Toggle
function toggleTheme() {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
}
btnTheme.addEventListener('click', toggleTheme);

// Mute Toggle
function toggleMute() {
    isMuted = !isMuted;
    btnMute.style.opacity = isMuted ? '0.5' : '1';
    localStorage.setItem('muted', isMuted);
    if(isMuted) showToast('Sound Muted 🔇');
    else showToast('Sound Enabled 🔊');
}
btnMute.addEventListener('click', toggleMute);

function loadPreferences() {
    const savedTheme = localStorage.getItem('theme') || 'dark';
    document.documentElement.setAttribute('data-theme', savedTheme);
    
    isMuted = localStorage.getItem('muted') === 'true';
    btnMute.style.opacity = isMuted ? '0.5' : '1';
}

// Session Management & LocalStorage
btnSave.addEventListener('click', () => {
    const currentTotal = running ? elapsedTime + (Date.now() - startTime) : elapsedTime;
    if (currentTotal === 0 && laps.length === 0) {
        showToast('Nothing to save!');
        return;
    }
    
    const sessionName = prompt('Enter a name for this session:', `Session ${sessions.length + 1}`);
    if (!sessionName) return;
    
    const sessionData = {
        id: Date.now(),
        name: sessionName,
        date: new Date().toLocaleDateString(),
        totalTime: currentTotal,
        laps: [...laps]
    };
    
    sessions.push(sessionData);
    localStorage.setItem('sessions', JSON.stringify(sessions));
    
    if(sessions.length >= 5) unlockAchievement('productivity');
    
    loadSessions();
    updateStats();
    showToast('Session Saved! 💾');
});

function loadSessions() {
    const saved = localStorage.getItem('sessions');
    if (saved) sessions = JSON.parse(saved);
    
    if (sessions.length === 0) {
        sessionsList.innerHTML = '<div class="empty-state">No saved sessions.</div>';
        return;
    }
    
    let html = '';
    sessions.forEach(s => {
        html += `
            <div class="session-item" onclick="loadSessionData(${s.id})">
                <div class="session-name">${s.name}</div>
                <div class="session-date">${s.date}</div>
                <div class="session-stats">${formatTimeString(s.totalTime)} • ${s.laps.length} Laps</div>
                <button class="session-delete" onclick="event.stopPropagation(); deleteSession(${s.id})"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="16" height="16"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg></button>
            </div>
        `;
    });
    sessionsList.innerHTML = html;
}

window.deleteSession = function(id) {
    if(confirm('Delete this session?')) {
        sessions = sessions.filter(s => s.id !== id);
        localStorage.setItem('sessions', JSON.stringify(sessions));
        loadSessions();
        updateStats();
    }
}

window.loadSessionData = function(id) {
    if(running) toggleStartPause();
    const s = sessions.find(x => x.id === id);
    if(s) {
        elapsedTime = s.totalTime;
        laps = [...s.laps];
        renderTime(elapsedTime);
        renderLaps();
        showToast(`Loaded ${s.name}`);
        btnLap.disabled = false;
        btnReset.disabled = false;
    }
}

// Export CSV
btnExport.addEventListener('click', () => {
    if (laps.length === 0) {
        showToast('No laps to export!');
        return;
    }
    let csv = 'Lap Number,Total Time,Difference\n';
    [...laps].sort((a,b) => a.num - b.num).forEach(l => {
        csv += `${l.num},${formatTimeString(l.totalTime)},${formatTimeString(l.diff)}\n`;
    });
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `stopwatch_export_${Date.now()}.csv`;
    a.click();
    showToast('Exported CSV!');
});

// Statistics
function updateStats() {
    document.getElementById('stat-sessions').textContent = sessions.length;
    
    let totalLapsAllTime = laps.length;
    let longestSession = elapsedTime;
    
    sessions.forEach(s => {
        totalLapsAllTime += s.laps.length;
        if(s.totalTime > longestSession) longestSession = s.totalTime;
    });
    
    document.getElementById('stat-laps').textContent = totalLapsAllTime;
    document.getElementById('stat-longest').textContent = formatTimeString(longestSession).slice(0,-4);
    
    let fastestLap = Infinity;
    laps.forEach(l => { if(l.diff < fastestLap) fastestLap = l.diff; });
    sessions.forEach(s => { s.laps.forEach(l => { if(l.diff < fastestLap) fastestLap = l.diff; }) });
    
    document.getElementById('stat-fastest').textContent = fastestLap === Infinity ? '--:--:--' : formatTimeString(fastestLap).slice(0,-4);
}

// Achievements
function renderAchievements() {
    let html = '';
    ALL_ACHIEVEMENTS.forEach(ach => {
        const isUnlocked = unlockedAchievements.includes(ach.id);
        html += `
            <div class="achievement ${isUnlocked ? 'unlocked' : ''}">
                <div class="ach-icon">${ach.icon}</div>
                <div class="ach-info">
                    <h4>${ach.title}</h4>
                    <p>${ach.desc}</p>
                </div>
            </div>
        `;
    });
    achievementsList.innerHTML = html;
}

function unlockAchievement(id) {
    if (!unlockedAchievements.includes(id)) {
        unlockedAchievements.push(id);
        localStorage.setItem('achievements', JSON.stringify(unlockedAchievements));
        const ach = ALL_ACHIEVEMENTS.find(x => x.id === id);
        if (ach) showToast(`Achievement Unlocked: ${ach.title} ${ach.icon}`);
        renderAchievements();
    }
}

function checkMarathonAchievement(time) {
    if (time > 3600000) { // 1 hour
        unlockAchievement('marathon');
    }
}

// Toast System
function showToast(msg) {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="var(--primary)" stroke-width="2" width="20" height="20"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg> <span>${msg}</span>`;
    container.appendChild(toast);
    setTimeout(() => {
        if (toast.parentNode) toast.parentNode.removeChild(toast);
    }, 3000);
}

// Start
init();
