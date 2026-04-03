// ============================================================
// CYBERSHIELD — Application Logic
// State management, navigation, gameplay, stats
// ============================================================

// ─── STATE ───────────────────────────────────────────────────
const STATE = {
  currentUser: null,
  users: {}, // Simulated user DB (in-memory + localStorage)

  currentScenario: null,
  currentMissionIdx: 0,
  sessionCorrect: 0,
  sessionErrors: 0,
  sessionScore: 0,
};

// Load persisted data (in-memory only for iframe compat)
function loadUsers() {
  // In-memory — no sessionStorage in iframe
}

function saveUsers() {
  // In-memory only
}

function getUser(email) { return STATE.users[email] || null; }

function createUser(name, email, password) {
  const passwordHash = simpleHash(password);
  const user = {
    name, email, passwordHash,
    hp: 100,
    totalCorrect: 0,
    totalErrors: 0,
    totalScore: 0,
    scenarioProgress: { office: 0, home: 0, wifi: 0 },
    completedMissions: { office: [], home: [], wifi: [] },
    createdAt: new Date().toISOString()
  };
  STATE.users[email] = user;
  saveUsers();
  return user;
}

function simpleHash(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(31, h) + str.charCodeAt(i) | 0;
  }
  return h.toString(36);
}

// ─── SCREEN NAVIGATION ───────────────────────────────────────
const SCREENS = ['landing','auth','map','mission','result','complete','profile'];

function showScreen(id) {
  SCREENS.forEach(s => {
    const el = document.getElementById('screen-' + s);
    if (!el) return;
    el.classList.remove('active');
    el.style.display = 'none';
  });
  const target = document.getElementById('screen-' + id);
  if (target) {
    // Сбрасываем форму авторизации при каждом открытии экрана auth
    if (id === 'auth') resetAuthForms();
    target.style.display = 'flex';
    // Небольшая задержка для стабильной анимации
    setTimeout(() => { target.classList.add('active'); }, 10);
    window.scrollTo(0, 0);
  }
}

// Сброс форм авторизации — всегда показываем вкладку «Войти»
function resetAuthForms() {
  // Переключить на вкладку «Войти»
  document.querySelectorAll('.auth-tab').forEach((t, i) => {
    t.classList.toggle('active', i === 0);
  });
  document.getElementById('login-form').classList.remove('hidden');
  document.getElementById('register-form').classList.add('hidden');
  // Очистить поля
  ['login-email','login-pass','reg-name','reg-email','reg-pass'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
  // Скрыть ошибки
  ['login-error','reg-error'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.classList.add('hidden');
  });
}

// ─── DARK MODE ───────────────────────────────────────────────
(function(){
  const sys = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', sys);
})();

document.addEventListener('click', e => {
  const btn = e.target.closest('[data-theme-toggle]');
  if (!btn) return;
  const cur = document.documentElement.getAttribute('data-theme');
  const next = cur === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  // theme stored in-memory (no sessionStorage in iframe)
  // update all icons
  document.querySelectorAll('[data-theme-toggle]').forEach(b => {
    b.innerHTML = next === 'dark'
      ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>'
      : '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="5"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/></svg>';
  });
});

// ─── HP HELPERS ───────────────────────────────────────────────
function updateHPBars() {
  const hp = STATE.currentUser ? STATE.currentUser.hp : 100;
  const pct = Math.max(0, Math.min(100, hp)) + '%';

  // Color logic
  let color;
  if (hp > 60) color = 'linear-gradient(90deg, #48bb78, #00d4aa)';
  else if (hp > 30) color = 'linear-gradient(90deg, #f6ad55, #ed8936)';
  else color = 'linear-gradient(90deg, #fc6b6b, #e53e3e)';

  const fills = ['hp-fill', 'hp-fill-mini', 'hp-fill-lg'];
  fills.forEach(id => {
    const el = document.getElementById(id);
    if (el) { el.style.width = pct; el.style.background = color; }
  });
  const vals = ['hp-val', 'hp-num'];
  vals.forEach(id => {
    const el = document.getElementById(id);
    if (el) el.textContent = hp + ' HP';
  });
  const mini = document.getElementById('hp-val-mini');
  if (mini) mini.textContent = hp;
}

// ─── AUTH ─────────────────────────────────────────────────────
document.getElementById('btn-start').addEventListener('click', () => {
  // Если уже залогинен — сразу на карту
  if (STATE.currentUser) { updateMapUI(); showScreen('map'); return; }
  showScreen('auth');
});
document.getElementById('btn-profile').addEventListener('click', () => {
  if (STATE.currentUser) { showProfileScreen(); showScreen('profile'); }
  else showScreen('auth');
});
document.getElementById('btn-back-auth').addEventListener('click', () => showScreen('landing'));

// Tab switching
document.querySelectorAll('.auth-tab').forEach(tab => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.auth-tab').forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    const t = tab.dataset.tab;
    document.getElementById('login-form').classList.toggle('hidden', t !== 'login');
    document.getElementById('register-form').classList.toggle('hidden', t !== 'register');
  });
});
document.getElementById('switch-to-register').addEventListener('click', e => {
  e.preventDefault();
  document.querySelectorAll('.auth-tab')[1].click();
});
document.getElementById('switch-to-login').addEventListener('click', e => {
  e.preventDefault();
  document.querySelectorAll('.auth-tab')[0].click();
});

// Login
document.getElementById('login-form').addEventListener('submit', e => {
  e.preventDefault();
  const email = document.getElementById('login-email').value.trim().toLowerCase();
  const pass = document.getElementById('login-pass').value;
  const errEl = document.getElementById('login-error');
  const user = getUser(email);
  if (!user || user.passwordHash !== simpleHash(pass)) {
    errEl.classList.remove('hidden');
    return;
  }
  errEl.classList.add('hidden');
  STATE.currentUser = user;
  afterLogin();
});

// Register
document.getElementById('register-form').addEventListener('submit', e => {
  e.preventDefault();
  const name = document.getElementById('reg-name').value.trim();
  const email = document.getElementById('reg-email').value.trim().toLowerCase();
  const pass = document.getElementById('reg-pass').value;
  const errEl = document.getElementById('reg-error');
  if (!name || name.length < 2) { errEl.textContent = 'Введите имя (минимум 2 символа)'; errEl.classList.remove('hidden'); return; }
  if (!email.includes('@')) { errEl.textContent = 'Введите корректный email'; errEl.classList.remove('hidden'); return; }
  if (pass.length < 6) { errEl.textContent = 'Пароль минимум 6 символов'; errEl.classList.remove('hidden'); return; }
  if (getUser(email)) { errEl.textContent = 'Пользователь с таким email уже существует'; errEl.classList.remove('hidden'); return; }
  errEl.classList.add('hidden');
  STATE.currentUser = createUser(name, email, pass);
  afterLogin();
});

function afterLogin() {
  // Очищаем поля форм после успешного входа
  ['login-email','login-pass','reg-name','reg-email','reg-pass'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
  updateMapUI();
  updateHPBars();
  showScreen('map');
}

// ─── MAP ──────────────────────────────────────────────────────
function updateMapUI() {
  const u = STATE.currentUser;
  if (!u) return;

  // HP mini
  updateHPBars();

  // League
  const league = getLeague(u.totalScore);
  const lbh = document.getElementById('league-badge-header');
  const lnh = document.getElementById('league-name-header');
  if (lnh) lnh.textContent = league.name;

  // Scenario progress bars
  ['office','home','wifi'].forEach(s => {
    const total = SCENARIOS[s].missions.length;
    const done = u.completedMissions[s].length;
    const pct = Math.round((done / total) * 100);
    const bar = document.getElementById(s + '-bar');
    const prog = document.getElementById(s + '-progress');
    if (bar) bar.style.width = pct + '%';
    if (prog) prog.textContent = done + ' / ' + total;
  });
}

// Scenario card clicks
document.querySelectorAll('.scenario-card').forEach(card => {
  card.addEventListener('click', () => {
    if (!STATE.currentUser) { showScreen('auth'); return; }
    const sc = card.dataset.scenario;
    startScenario(sc);
  });
});

// Back to map
document.getElementById('btn-back-mission').addEventListener('click', () => {
  updateMapUI();
  showScreen('map');
});
document.getElementById('btn-back-to-map').addEventListener('click', () => {
  updateMapUI();
  showScreen('map');
});
document.getElementById('btn-view-profile').addEventListener('click', () => {
  showProfileScreen();
  showScreen('profile');
});
document.getElementById('btn-profile-nav').addEventListener('click', () => {
  if (!STATE.currentUser) { showScreen('auth'); return; }
  showProfileScreen();
  showScreen('profile');
});

// ─── SCENARIO / MISSION ───────────────────────────────────────
function startScenario(scenarioId) {
  STATE.currentScenario = scenarioId;
  STATE.currentMissionIdx = 0;
  STATE.sessionCorrect = 0;
  STATE.sessionErrors = 0;
  STATE.sessionScore = 0;

  // Find first uncompleted mission
  const u = STATE.currentUser;
  const completed = u.completedMissions[scenarioId];
  const missions = SCENARIOS[scenarioId].missions;
  let startIdx = 0;
  // If all done, replay from beginning
  if (completed.length >= missions.length) {
    u.completedMissions[scenarioId] = [];
    saveUsers();
  }
  // Find first not completed
  for (let i = 0; i < missions.length; i++) {
    if (!u.completedMissions[scenarioId].includes(missions[i].id)) {
      startIdx = i;
      break;
    }
  }
  STATE.currentMissionIdx = startIdx;

  loadMission();
  showScreen('mission');
}

function loadMission() {
  const sc = SCENARIOS[STATE.currentScenario];
  const mission = sc.missions[STATE.currentMissionIdx];
  if (!mission) { showCompleteScreen(); return; }

  const total = sc.missions.length;
  const idx = STATE.currentMissionIdx;

  // Header
  document.getElementById('mission-env-label').textContent = sc.env + ' ' + sc.name;
  document.getElementById('mission-step-label').textContent = (idx + 1) + ' / ' + total;
  updateHPBars();

  // Narrative
  document.getElementById('narrative-avatar').textContent = mission.narrative.avatar;
  document.getElementById('narrative-who').textContent = mission.narrative.who;
  document.getElementById('narrative-msg').textContent = mission.narrative.msg;

  // Simulation
  const simEl = document.getElementById('attack-simulation');
  simEl.innerHTML = renderSimulation(mission.simulation);

  // Question
  document.getElementById('question-text').textContent = mission.question;
  const grid = document.getElementById('choices-grid');
  grid.innerHTML = '';
  mission.choices.forEach((ch, i) => {
    const btn = document.createElement('button');
    btn.className = 'choice-btn animate-in';
    btn.style.animationDelay = (i * 80) + 'ms';
    btn.innerHTML = `<span class="choice-label">${ch.label}</span><span>${ch.text}</span>`;
    btn.addEventListener('click', () => handleChoice(i, btn));
    grid.appendChild(btn);
  });
}

function renderSimulation(sim) {
  const d = sim.data;
  switch (sim.type) {
    case 'email':
      return `<div class="email-mock">
        <div class="email-header-row">
          <div class="email-field"><span class="email-field-label">От:</span><span class="email-field-val ${d.fromClass || ''}">${escHtml(d.from)}</span></div>
          <div class="email-field"><span class="email-field-label">Кому:</span><span class="email-field-val">${escHtml(d.to)}</span></div>
          <div class="email-field"><span class="email-field-label">Тема:</span><span class="email-field-val">${escHtml(d.subject)}</span></div>
        </div>
        <div class="email-subject">${escHtml(d.subject)}</div>
        <div class="email-body">${escHtml(d.body).replace(/\n/g,'<br>')}</div>
        ${d.link ? `<a class="email-link" href="#" onclick="return false">${escHtml(d.link.text)}</a>` : ''}
      </div>`;

    case 'chat':
      return `<div class="chat-mock">
        <div class="chat-app-bar">
          <span class="chat-app-name">${escHtml(d.appName)}</span>
          <span class="chat-status">${escHtml(d.status)}</span>
        </div>
        <div class="chat-messages">
          ${d.messages.map(m => `
            <div class="chat-msg ${m.type}">
              ${m.type === 'incoming' ? `<div class="chat-sender">${escHtml(m.sender)}</div>` : ''}
              <div class="chat-bubble">${escHtml(m.text)}</div>
            </div>
          `).join('')}
        </div>
      </div>`;

    case 'web':
      const lockIcon = d.secure
        ? `<svg width="14" height="14" viewBox="0 0 24 24" fill="#48bb78" stroke="none"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4" stroke="#48bb78" stroke-width="2" fill="none"/></svg>`
        : `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#f6ad55" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/><line x1="12" y1="15" x2="12" y2="17"/></svg>`;
      return `<div class="web-mock">
        <div class="web-nav">
          ${lockIcon}
          <div class="web-url">${escHtml(d.url)}</div>
        </div>
        <div class="web-body">
          <div class="web-brand">${escHtml(d.brand)}</div>
          <div class="web-form">
            ${d.formFields.map(f => `<input class="web-form-field" placeholder="${escHtml(f)}" readonly />`).join('')}
            <div class="web-submit">${escHtml(d.submitText)}</div>
          </div>
        </div>
      </div>`;

    case 'wifi':
      return `<div class="wifi-mock">
        <div class="wifi-scan-title">${escHtml(d.title)}</div>
        <div class="wifi-list">
          ${d.networks.map(n => `
            <div class="wifi-item${n.suspicious ? ' suspicious' : ''}">
              <div class="wifi-bars">${wifiBars(n.bars)}</div>
              <div class="wifi-info">
                <div class="wifi-name">${escHtml(n.name)}${n.suspicious ? ' ⚠' : ''}</div>
                <div class="wifi-meta">${escHtml(n.meta)}</div>
              </div>
              <div class="wifi-lock">${n.lock}</div>
            </div>
          `).join('')}
        </div>
      </div>`;

    case 'sms':
      return `<div class="sms-mock">
        <div class="sms-header">
          <span style="font-size:1.5rem">📱</span>
          <span class="sms-sender">${escHtml(d.sender)}</span>
        </div>
        <div class="sms-bubble">
          ${escHtml(d.text)}<br>
          <a class="sms-link" href="#" onclick="return false">${escHtml(d.link)}</a>
        </div>
      </div>`;

    case 'password':
      return `<div class="pass-mock">
        <div class="pass-title">${escHtml(d.title)}</div>
        <div class="pass-attempts">
          ${d.attempts.map(a => `<div class="pass-attempt ${a.status}">
            ${a.status === 'fail' ? '✕' : '⏳'} ${escHtml(a.text)}
          </div>`).join('')}
        </div>
      </div>`;

    default: return '<div class="email-mock"><p>Симуляция загружается...</p></div>';
  }
}

function wifiBars(n) {
  return `<svg width="24" height="18" viewBox="0 0 24 18" fill="none">
    <rect x="0" y="12" width="4" height="6" rx="1" fill="${n>=1?'var(--color-primary)':'var(--color-border)'}"/>
    <rect x="6" y="8" width="4" height="10" rx="1" fill="${n>=2?'var(--color-primary)':'var(--color-border)'}"/>
    <rect x="12" y="4" width="4" height="14" rx="1" fill="${n>=3?'var(--color-primary)':'var(--color-border)'}"/>
    <rect x="18" y="0" width="4" height="18" rx="1" fill="${n>=4?'var(--color-primary)':'var(--color-border)'}"/>
  </svg>`;
}

function escHtml(s) {
  if (!s) return '';
  return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

// ─── CHOICE HANDLING ──────────────────────────────────────────
function handleChoice(idx, btnEl) {
  const sc = SCENARIOS[STATE.currentScenario];
  const mission = sc.missions[STATE.currentMissionIdx];

  // Disable all buttons
  document.querySelectorAll('.choice-btn').forEach(b => b.disabled = true);

  const isCorrect = mission.correctIdx === idx || (Array.isArray(mission.correctIdx) && mission.correctIdx.includes(idx));

  // Highlight
  document.querySelectorAll('.choice-btn').forEach((b, i) => {
    const c = mission.correctIdx === i || (Array.isArray(mission.correctIdx) && mission.correctIdx.includes(i));
    if (c) b.classList.add('correct');
    if (!c && i === idx) b.classList.add('wrong');
  });

  // Update user stats
  const u = STATE.currentUser;
  const hpDelta = isCorrect ? mission.hpChange.correct : mission.hpChange.wrong;
  const scoreDelta = isCorrect ? mission.score.correct : mission.score.wrong;

  u.hp = Math.max(0, Math.min(100, u.hp + hpDelta));
  u.totalScore += scoreDelta;
  if (isCorrect) {
    u.totalCorrect++;
    STATE.sessionCorrect++;
    STATE.sessionScore += scoreDelta;
  } else {
    u.totalErrors++;
    STATE.sessionErrors++;
  }

  // Mark mission complete
  if (!u.completedMissions[STATE.currentScenario].includes(mission.id)) {
    u.completedMissions[STATE.currentScenario].push(mission.id);
  }
  u.scenarioProgress[STATE.currentScenario] = u.completedMissions[STATE.currentScenario].length;
  saveUsers();

  // Show result after short delay
  setTimeout(() => showResult(isCorrect, mission, hpDelta), 600);
}

// ─── RESULT SCREEN ────────────────────────────────────────────
function showResult(isCorrect, mission, hpDelta) {
  const card = document.getElementById('result-card');
  const icon = document.getElementById('result-icon');
  card.className = 'result-card ' + (isCorrect ? 'correct-card' : 'wrong-card');
  icon.className = 'result-icon ' + (isCorrect ? '' : 'wrong-icon');
  icon.textContent = isCorrect ? '✓' : '✕';

  document.getElementById('result-title').textContent = isCorrect ? 'Верно!' : 'Неверно';
  document.getElementById('result-msg').textContent = isCorrect
    ? 'Отличное решение! Вы правильно идентифицировали угрозу.'
    : 'Это была ошибка. Изучите, почему это опасно:';

  document.getElementById('result-explain').innerHTML = mission.explanation;

  const hpEl = document.getElementById('result-hp-change');
  if (hpDelta > 0) {
    hpEl.innerHTML = `<span class="hp-plus">+${hpDelta} HP</span>`;
  } else {
    hpEl.innerHTML = `<span class="hp-minus">${hpDelta} HP</span>`;
  }

  showScreen('result');
}

document.getElementById('btn-next-step').addEventListener('click', () => {
  STATE.currentMissionIdx++;
  const sc = SCENARIOS[STATE.currentScenario];
  if (STATE.currentMissionIdx >= sc.missions.length) {
    showCompleteScreen();
  } else {
    loadMission();
    showScreen('mission');
  }
});

// ─── COMPLETE SCREEN ──────────────────────────────────────────
function showCompleteScreen() {
  const u = STATE.currentUser;
  const prevLeague = getLeague(u.totalScore - STATE.sessionScore);
  const newLeague = getLeague(u.totalScore);

  document.getElementById('cs-correct').textContent = STATE.sessionCorrect;
  document.getElementById('cs-errors').textContent = STATE.sessionErrors;
  document.getElementById('cs-score').textContent = '+' + STATE.sessionScore;

  const icon = document.getElementById('complete-icon');
  const title = document.getElementById('complete-title');

  if (STATE.sessionErrors === 0) {
    icon.textContent = '🏆';
    title.textContent = 'Идеальный результат!';
  } else if (STATE.sessionCorrect > STATE.sessionErrors) {
    icon.textContent = '🛡️';
    title.textContent = 'Сценарий пройден!';
  } else {
    icon.textContent = '📚';
    title.textContent = 'Есть над чем поработать';
  }

  // League up?
  const banner = document.getElementById('league-up-banner');
  if (newLeague.id !== prevLeague.id) {
    banner.style.display = 'flex';
    document.getElementById('new-league-name').textContent = newLeague.icon + ' ' + newLeague.name;
  } else {
    banner.style.display = 'none';
  }

  showScreen('complete');
}

// ─── PROFILE SCREEN ───────────────────────────────────────────
function showProfileScreen() {
  const u = STATE.currentUser;
  if (!u) return;

  document.getElementById('profile-name').textContent = u.name;
  document.getElementById('profile-email').textContent = u.email;
  document.getElementById('profile-avatar').textContent = u.name[0].toUpperCase();

  const league = getLeague(u.totalScore);
  document.getElementById('profile-league-name').textContent = league.icon + ' ' + league.name;

  updateHPBars();

  // Stats
  document.getElementById('stat-total-correct').textContent = u.totalCorrect;
  document.getElementById('stat-total-errors').textContent = u.totalErrors;
  document.getElementById('stat-total-score').textContent = u.totalScore;

  const totalScenarios = ['office','home','wifi'].filter(s =>
    u.completedMissions[s].length >= SCENARIOS[s].missions.length
  ).length;
  document.getElementById('stat-scenarios').textContent = totalScenarios + ' / 3';

  // Accuracy
  const total = u.totalCorrect + u.totalErrors;
  const accuracy = total > 0 ? Math.round((u.totalCorrect / total) * 100) : null;
  const accFill = document.getElementById('accuracy-fill');
  const accNum = document.getElementById('accuracy-num');
  if (accuracy !== null) {
    accFill.style.width = accuracy + '%';
    accNum.textContent = accuracy + '%';
  } else {
    accFill.style.width = '0%';
    accNum.textContent = '—';
  }

  // Scenario progress
  ['office','home','wifi'].forEach(s => {
    const done = u.completedMissions[s].length;
    const total = SCENARIOS[s].missions.length;
    const pct = Math.round((done / total) * 100);
    const fill = document.getElementById('spl-' + s);
    const pctEl = document.getElementById('spl-' + s + '-pct');
    if (fill) fill.style.width = pct + '%';
    if (pctEl) pctEl.textContent = pct + '%';
  });

  // Leagues
  LEAGUES.forEach(l => {
    const el = document.getElementById(l.id);
    if (el) el.classList.toggle('active', l.id === league.id);
  });

  // Certificate
  const scenariosCompleted = ['office','home','wifi'].filter(s =>
    u.completedMissions[s].length >= SCENARIOS[s].missions.length
  ).length;
  const allDone = scenariosCompleted === 3;
  const highAccuracy = accuracy !== null && accuracy >= 70;
  const certUnlocked = allDone && highAccuracy;

  document.getElementById('cert-locked').classList.toggle('hidden', certUnlocked);
  document.getElementById('cert-unlocked').classList.toggle('hidden', !certUnlocked);

  if (certUnlocked) {
    document.getElementById('cert-name').textContent = u.name;
    document.getElementById('cert-date').textContent = 'Выдан: ' + new Date().toLocaleDateString('ru-RU', { year:'numeric', month:'long', day:'numeric'});
  }
}

// Logout
document.getElementById('btn-logout').addEventListener('click', () => {
  STATE.currentUser = null;
  // Полный сброс игрового состояния
  STATE.currentScenario = null;
  STATE.currentMissionIdx = 0;
  STATE.sessionCorrect = 0;
  STATE.sessionErrors = 0;
  STATE.sessionScore = 0;
  showScreen('landing');
});

// Back from profile
document.getElementById('btn-back-profile').addEventListener('click', () => {
  if (STATE.currentUser) { updateMapUI(); showScreen('map'); }
  else showScreen('landing');
});

// ─── CERTIFICATE DOWNLOAD (simulated) ─────────────────────────
document.getElementById('btn-download-cert').addEventListener('click', () => {
  const u = STATE.currentUser;
  if (!u) return;
  const certText = `СЕРТИФИКАТ
==========================================
Образовательный симулятор CyberShield
==========================================

Настоящим удостоверяется, что

${u.name}

успешно прошёл курс
"Образовательный симулятор защиты личных данных"

Дата: ${new Date().toLocaleDateString('ru-RU')}
Результат: ${u.totalScore} очков | ${Math.round((u.totalCorrect / (u.totalCorrect + u.totalErrors)) * 100)}% точность
Лига: ${getLeague(u.totalScore).name}

Сертификат выдан платформой CyberShield
Хакатон Банка Центр-Инвест, 2024
==========================================`;
  const blob = new Blob([certText], { type: 'text/plain; charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = 'CyberShield_Certificate.txt';
  a.click(); URL.revokeObjectURL(url);
});

// ─── INIT ─────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  loadUsers();
  // Создать демо-аккаунт для быстрого входа на презентации
  if (!getUser('demo@cybershield.ru')) {
    createUser('Демо Пользователь', 'demo@cybershield.ru', 'demo123');
  }
  showScreen('landing');
});

// Terminal animation (landing)
const terminalLines = document.querySelectorAll('#terminal-body .t-line');
terminalLines.forEach((line, i) => {
  line.style.opacity = '0';
  line.style.transform = 'translateY(8px)';
  setTimeout(() => {
    line.style.transition = 'all 0.4s ease';
    line.style.opacity = '1';
    line.style.transform = 'translateY(0)';
  }, 800 + i * 400);
});
