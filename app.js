/**
 * SPINFORGE ENGINE
 * Pure HTML5 Canvas + Web Audio API Procedural Sound + Real Angular Physics
 */

// --- 1. STATE & CONSTANTS ---
const PALETTES = {
  neon: ['#0ea5e9', '#6366f1', '#ec4899', '#f43f5e', '#f59e0b', '#10b981', '#8b5cf6', '#06b6d4'],
  vinyl: ['#b45309', '#92400e', '#78350f', '#d97706', '#991b1b', '#854d0e', '#3f3f46', '#b91c1c'],
  radar: ['#059669', '#047857', '#065f46', '#10b981', '#15803d', '#166534', '#0d9488', '#3f6212']
};

const PRESETS = {
  lunch: {
    outer: ['ข้าวมันไก่ต้ม+ทอด : 2', 'กะเพราหมูกรอบไข่ดาว : 2', 'ก๋วยเตี๋ยวเรือน้ำตก', 'ราเมงข้อสอบ', 'ส้มตำไก่ย่าง', 'ชาบู / หมูกระทะ', 'ข้าวขาหมู', 'สุกี้แห้งทะเล'],
    inner: ['จ่ายเองตามปกติ', 'เพื่อนข้างๆ เลี้ยง!', 'เพิ่มไข่ดาว/ท็อปปิ้งฟรี', 'หารเท่ากันทั้งโต๊ะ', 'กินร้านที่แพงที่สุดในกลุ่ม']
  },
  party: {
    outer: ['เจมส์', 'มายด์', 'บอส', 'แพรว', 'นัท', 'ต้นกล้า', 'ฟร้องค์', 'เบลล์'],
    inner: ['ดื่มหมดแก้ว!', 'รอดตัวไปรอบนี้', 'เลือกคนดื่มแทน 1 คน', 'เล่าความลับ 1 เรื่อง', 'โทรหาแฟนเก่า / คนคุย', 'ดื่มพร้อมคนทางซ้าย']
  },
  giveaway: {
    outer: ['คุณสมชาย (VIP x5) : 5', 'น้องพลอย (x3) : 3', 'คุณเอกชัย (x2) : 2', 'คุณนิดา : 1', 'คุณกิตติ : 1', 'คุณธนกร : 1', 'คุณศิริพร : 1'],
    inner: ['iPhone Case Limited', 'คูปองส่วนลด 500.-', 'ส่งฟรีตลอดปี', 'กล่องสุ่ม Art Toy', 'บัตรกำนัล Starbucks 200.-']
  },
  team: {
    outer: ['ทีม Alpha', 'ทีม Bravo', 'ทีม Charlie', 'ทีม Delta', 'ทีม Echo', 'ทีม Foxtrot'],
    inner: ['พรีเซนต์กลุ่มแรก!', 'ได้สิทธิ์ถามคำถาม', 'รับโบนัส +5 คะแนน', 'จับฉลากหัวข้อใหม่']
  }
};

// สีการ์ดผลลัพธ์ PNG ตามธีม
const CARD_THEMES = {
  neon:  { bg1: '#090d16', bg2: '#1e293b', accent: '#38bdf8', inner: '#fbbf24', muted: '#94a3b8' },
  vinyl: { bg1: '#140e0a', bg2: '#3b2416', accent: '#f59e0b', inner: '#fde68a', muted: '#d6b899' },
  radar: { bg1: '#03110b', bg2: '#0a2e1f', accent: '#10b981', inner: '#bef264', muted: '#6ee7b7' }
};

// ค่าคงที่ฟิสิกส์ (หน่วย rad/s) — ความเร็วเสื่อมแบบ exponential: v(t) = v0 * e^(-k t)
const TWO_PI = Math.PI * 2;
const V_STOP = 0.048;                       // ความเร็วที่ถือว่า "หยุด"
const V_TYPICAL = 28.8;                     // ความเร็วต้นทั่วไป ใช้คำนวณค่า k ให้ตรงกับเวลาที่แสดงบนสไลเดอร์
const DURATION_SEC = { 1: 3, 2: 5, 3: 9 }; // เร็ว / ปกติ / ลุ้นระทึก
const BRAKE_MIN_SPEED = 8;                  // ต่ำกว่านี้เบรกไม่ได้ (ใกล้หยุดเองอยู่แล้ว)
const BRAKE_TIME = 1.5;                     // เวลาเบรกโดยประมาณ (วินาที)
const MAX_IMPORT_LINES = 500;
const ANNOUNCE_DELAY_MIN = 1500;            // ดีเลย์ลุ้นก่อนประกาศผู้ชนะ (มิลลิวินาที) สุ่มระหว่าง MIN–MAX
const ANNOUNCE_DELAY_MAX = 2300;

// ลูกเล่นโหมด Chaos: แต่ละรอบสุ่มจำนวน ชนิด และจังหวะใหม่ (ซ้ำชนิดเดิมได้ / บางรอบอาจเหมือนรอบก่อนโดยบังเอิญ)
// plan(c) คืนค่า { outer, inner } = { dir, speed(rad/s) } ถ้าไม่ใส่ฝั่งไหน = ปล่อยฝั่งนั้นหมุนต่อตามเดิม
const CHAOS_EVENTS = {
  fakeout: {
    w: 3, text: '⚡ FAKE-OUT! เกือบหยุดแล้วไหลต่อ!', sound: 'down',
    plan: c => ({
      outer: { dir: c.oDir, speed: Math.max(c.oSpeed, (0.19 + Math.random() * 0.12) * 60) },
      inner: { dir: c.iDir, speed: 13.2 }
    })
  },
  overdrive: {
    w: 3, text: '🔥 OVERDRIVE! เร่งสปีดทวีคูณ!', sound: 'up',
    plan: c => ({
      outer: { dir: c.oDir, speed: c.oSpeed + 19.2 },
      inner: { dir: c.iDir, speed: c.iSpeed + 18 }
    })
  },
  reverse: {
    w: 2, text: '🔄 REVERSE! ย้อนทิศทาง!', sound: 'warble', flash: true,
    plan: c => ({
      outer: { dir: -c.oDir, speed: Math.max(c.oSpeed, 8) + Math.random() * 10 },
      inner: { dir: -c.iDir, speed: Math.max(c.iSpeed, 8) + Math.random() * 8 }
    })
  },
  jolt: {
    w: 3, text: '💥 JOLT! โดนกระแทกกลางทาง!', sound: 'up',
    plan: c => ({
      outer: { dir: c.oDir, speed: c.oSpeed + 6 + Math.random() * 10 },
      inner: { dir: c.iDir, speed: c.iSpeed + 5 + Math.random() * 8 }
    })
  },
  whiplash: {
    w: 1.5, text: '🌀 WHIPLASH! ย้อนทิศ + เร่งสุดแรง!', sound: 'warble', flash: true,
    plan: c => ({
      outer: { dir: -c.oDir, speed: c.oSpeed + 16 + Math.random() * 10 },
      inner: { dir: -c.iDir, speed: c.iSpeed + 14 + Math.random() * 8 }
    })
  },
  crawl: {
    // ลดสปีดลงมากจนบางทีหยุดจริง / บางทีไหลต่อ — ลุ้นว่าจะมีลูกเล่นตามมาไหม
    w: 2, text: '🐌 CRAWL! คลานช้าๆ ให้ลุ้น...', sound: 'down', minTurns: 0, noShake: true,
    follow: { id: 'overdrive', p: 0.6, delay: [500, 1100] },
    plan: c => ({
      outer: { dir: c.oDir, speed: 4 + Math.random() * 4 },
      inner: { dir: c.iDir, speed: 3 + Math.random() * 4 }
    })
  },
  twist: {
    // เฉพาะวงล้อซ้อน: วงในย้อนทิศและพุ่งแรง วงนอกหมุนต่อตามเดิม
    w: 2, text: '🧬 INNER TWIST! วงในย้อนทิศ!', sound: 'warble', flash: true, dualOnly: true,
    plan: c => ({ inner: { dir: -c.iDir, speed: Math.max(c.iSpeed, 8) + 10 + Math.random() * 10 } })
  }
};

let state = {
  theme: 'neon',
  layerMode: 'single', // 'single' | 'dual'
  gameMode: 'normal',  // 'normal' | 'royale' | 'chaos'
  autoEliminate: false,
  manualBrake: true,
  durationLevel: 2,    // 1: fast, 2: normal, 3: suspense
  muted: false,
  activeTab: 'outer',
  outerText: 'ต้นหอม : 2\nข้าวปุ้น\nพี่บิ๊ก : 3\nน้องมายด์\nเจมส์\nแพรวา : 2\nนัทตี้\nบอสใหญ่',
  innerText: 'รางวัลใหญ่ 1,000.- : 1\nรอดตัวไป!\nโดนทำโทษ 1 อย่าง\nหมุนฟรีอีกครั้ง\nรับขนมฟรี 1 ชิ้น : 2',
  eliminatedOuter: [], // ตัดออกถาวร (จนกว่าจะกดกู้คืน)
  benchedOuter: [],    // พักชั่วคราว (หลบเฉพาะการหมุนรอบถัดไปรอบเดียว)
  cardTitle: '',
  presetKey: '',       // ชุดข้อมูลสำเร็จรูปที่เลือกอยู่ (ว่าง = แก้เองแล้ว)
  spinCounter: 0,
  history: []
};

let outerSlices = [];
let innerSlices = [];
let playerMode = false; // true = เปิดจากลิงก์ผู้เล่น: เห็นแค่วงล้อ หมุน/เบรกได้อย่างเดียว

let physics = {
  isSpinning: false,
  outerAngle: 0,
  outerVel: 0,   // rad/s (มีเครื่องหมาย)
  innerAngle: 0,
  innerVel: 0,
  outerSeg: null,
  innerSeg: null,
  k: 1,
  flapperAngle: 0,
  flapperVel: 0,
  flapAcc: 0,
  lastOuterIndex: -1,
  lastInnerIndex: -1,
  chaosEvents: [],   // คิวลูกเล่น Chaos ของรอบนี้ [{t, id}]
  alertTimer: null,
  brakeUsed: false,
  spinStartTime: 0,
  lastFrameTime: 0,
  frameScale: 1,
  glow: 0,
  holdGlow: false,
  royaleDone: false,
  announcing: false, // กำลังลุ้นก่อนประกาศผล
  lastResult: null
};

// --- 2. INITIALIZATION & STORAGE ---
window.onload = function () {
  const share = readShareHash();
  playerMode = !!share && !share.error && share.mode === 'p';
  loadState(playerMode);
  setupPresetSelect();
  if (share) applyShare(share);
  applyThemeUI();
  updateModeButtonsUI();
  switchTab(state.activeTab || 'outer');
  updateDurationLabel();
  parseAllEntries();
  renderHistoryList();
  updateHubUI();

  setupCanvasResize();
  requestAnimationFrame(animationLoop);

  window.addEventListener('keydown', (e) => {
    if (isTypingTarget(document.activeElement)) return;

    if (e.code === 'Space') {
      e.preventDefault();
      if (e.repeat) return;
      if (isModalOpen()) {
        closeWinnerModal(true);
      } else if (physics.isSpinning) {
        brakeSpin();
      } else {
        triggerSpin();
      }
    } else if (e.code === 'Escape' && isModalOpen()) {
      closeWinnerModal(false);
    } else if (e.code === 'KeyF' && !playerMode && !e.ctrlKey && !e.metaKey && !e.altKey) {
      toggleStageMode();
    }
  });

  // กัน Space ไป "คลิก" ปุ่มที่โฟกัสค้างอยู่ตอนปล่อยปุ่ม (ไม่งั้นจะหมุนแล้วเบรกทันที)
  window.addEventListener('keyup', (e) => {
    if (e.code === 'Space' && !isTypingTarget(document.activeElement)) e.preventDefault();
  });

  document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement && document.body.classList.contains('stage-mode')) {
      document.body.classList.remove('stage-mode');
    }
  });
};

// ให้เลือกชุดเดิมซ้ำได้: ตอนเปิดรายการจะล้างตัวที่เลือกไว้ชั่วคราว แล้วคืนค่าเมื่อปิด
function setupPresetSelect() {
  const sel = document.getElementById('presetSelect');
  sel.addEventListener('focus', () => { sel.selectedIndex = -1; });
  // คืนค่าเดิมเฉพาะตอนปิดรายการโดยไม่ได้เลือกอะไรเลย (ถ้าเลือก "ชุดข้อมูลสำเร็จรูป..." ก็คงค่านั้นไว้)
  sel.addEventListener('blur', () => { if (sel.selectedIndex === -1) sel.value = state.presetKey || ''; });
}

function isModalOpen() {
  return !document.getElementById('winnerModal').classList.contains('hidden');
}

function isTypingTarget(el) {
  if (!el) return false;
  const tag = el.tagName;
  if (tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable) return true;
  if (tag === 'INPUT') {
    const t = (el.type || 'text').toLowerCase();
    return !['checkbox', 'range', 'button', 'radio', 'file'].includes(t);
  }
  return false;
}

function loadState(skipStorage = false) {
  try {
    const saved = skipStorage ? null : localStorage.getItem('spinforge_state_v2');
    if (saved) {
      const parsed = JSON.parse(saved);
      state = { ...state, ...parsed };
    }
  } catch (e) {
    console.warn('Could not load saved state:', e);
  }
  // กันข้อมูลเก่า/เสียทำให้แอปพัง
  ['eliminatedOuter', 'benchedOuter', 'history'].forEach(k => {
    if (!Array.isArray(state[k])) state[k] = [];
  });
  if (!PALETTES[state.theme]) state.theme = 'neon';
  if (!['single', 'dual'].includes(state.layerMode)) state.layerMode = 'single';
  if (!['normal', 'royale', 'chaos'].includes(state.gameMode)) state.gameMode = 'normal';
  if (![1, 2, 3].includes(state.durationLevel)) state.durationLevel = 2;
  if (typeof state.outerText !== 'string') state.outerText = '';
  if (typeof state.innerText !== 'string') state.innerText = '';
  if (typeof state.cardTitle !== 'string') state.cardTitle = '';

  document.getElementById('outerTextarea').value = state.outerText;
  document.getElementById('innerTextarea').value = state.innerText;
  document.getElementById('autoEliminateCheck').checked = state.autoEliminate;
  document.getElementById('manualBrakeCheck').checked = state.manualBrake !== false;
  document.getElementById('durationSlider').value = state.durationLevel;
  document.getElementById('cardTitleInput').value = state.cardTitle;
  if (!PRESETS[state.presetKey]) state.presetKey = '';
  document.getElementById('presetSelect').value = state.presetKey;
  updateSoundUI();
}

function saveState() {
  state.autoEliminate = document.getElementById('autoEliminateCheck').checked;
  state.manualBrake = document.getElementById('manualBrakeCheck').checked;
  state.durationLevel = parseInt(document.getElementById('durationSlider').value, 10);
  if (playerMode) return; // โหมดผู้เล่นไม่เขียนทับข้อมูลในเครื่องของคนที่เปิดลิงก์
  try {
    localStorage.setItem('spinforge_state_v2', JSON.stringify(state));
  } catch (e) {
    console.warn('Storage save failed:', e);
  }
}

// --- 3. DATA PARSING & WEIGHTS ---
function parseLines(rawText, excludedList = []) {
  const lines = rawText.split('\n').map(l => l.trim()).filter(l => l.length > 0);
  const items = [];
  let totalWeight = 0;

  // นับแบบ multiset: ชื่อซ้ำกัน 2 บรรทัด ตัดออกทีละบรรทัด ไม่หายพร้อมกันทั้งคู่
  const skip = new Map();
  excludedList.forEach(r => skip.set(r, (skip.get(r) || 0) + 1));

  lines.forEach((line, idx) => {
    if (skip.get(line) > 0) {
      skip.set(line, skip.get(line) - 1);
      return;
    }

    let label = line;
    let weight = 1;

    const match = line.match(/^(.*?)\s*[:：]\s*(\d+(?:\.\d+)?)$/);
    if (match && match[1].trim().length > 0) {
      label = match[1].trim();
      weight = Math.max(0.1, Math.min(100, parseFloat(match[2])));
    }

    totalWeight += weight;
    items.push({
      raw: line,
      label,
      weight,
      index: idx
    });
  });

  let currentAngle = 0;
  const palette = PALETTES[state.theme] || PALETTES.neon;
  items.forEach((item, i) => {
    item.probability = totalWeight > 0 ? (item.weight / totalWeight) : 0;
    item.arcAngle = item.probability * Math.PI * 2;
    item.startAngle = currentAngle;
    item.endAngle = currentAngle + item.arcAngle;
    item.color = palette[i % palette.length];
    currentAngle = item.endAngle;
  });

  return items;
}

function labelFromRaw(raw) {
  const match = raw.match(/^(.*?)\s*[:：]\s*(\d+(?:\.\d+)?)$/);
  return match && match[1].trim().length > 0 ? match[1].trim() : raw;
}

function parseAllEntries() {
  outerSlices = parseLines(state.outerText, state.eliminatedOuter.concat(state.benchedOuter));
  innerSlices = parseLines(state.innerText, []);

  document.getElementById('outerCountBadge').textContent = outerSlices.length;
  document.getElementById('innerCountBadge').textContent = innerSlices.length;

  const restoreBtn = document.getElementById('restoreBtn');
  if (state.eliminatedOuter.length > 0) {
    restoreBtn.classList.remove('hidden');
    restoreBtn.textContent = `♻️ กู้คืน (${state.eliminatedOuter.length})`;
  } else {
    restoreBtn.classList.add('hidden');
  }

  const benchBtn = document.getElementById('benchBtn');
  if (state.benchedOuter.length > 0) {
    benchBtn.classList.remove('hidden');
    benchBtn.textContent = `⏸️ พักรอบนี้: ${state.benchedOuter.map(labelFromRaw).join(', ')} (กดปล่อยกลับ)`;
  } else {
    benchBtn.classList.add('hidden');
  }

  // โหมดผู้เล่นซ่อนแถบสถานะ ยกเว้น Battle Royale ที่ต้องเห็นจำนวนผู้รอดชีวิต
  document.getElementById('statusBanner').classList.toggle('hidden', playerMode && state.gameMode !== 'royale');
  const survivorEl = document.getElementById('survivorCounter');
  if (state.gameMode === 'royale') {
    survivorEl.classList.remove('hidden');
    survivorEl.textContent = `ผู้รอดชีวิต: ${outerSlices.length} คน`;
  } else {
    survivorEl.classList.add('hidden');
  }

  renderVisualList('outer');
  renderVisualList('inner');
  updateLivePointerText();
}

function handleTextareaInput(target, userEdit = false) {
  // ผู้ใช้พิมพ์/นำเข้าเอง → ไม่ใช่ชุดสำเร็จรูปล้วนๆ แล้ว คืนค่า dropdown
  if (userEdit && state.presetKey) {
    state.presetKey = '';
    document.getElementById('presetSelect').value = '';
  }
  if (userEdit) showCustomHint(false);
  if (target === 'outer') {
    state.outerText = document.getElementById('outerTextarea').value;
  } else {
    state.innerText = document.getElementById('innerTextarea').value;
  }
  saveState();
  parseAllEntries();
}

function renderVisualList(target) {
  const container = document.getElementById(`visualList-${target}`);
  const slices = target === 'outer' ? outerSlices : innerSlices;
  container.innerHTML = '';

  if (slices.length === 0) {
    container.innerHTML = '<div class="text-center py-6 text-xs opacity-50">ไม่มีรายการที่ใช้งานอยู่</div>';
    return;
  }

  slices.forEach(slice => {
    const pct = (slice.probability * 100).toFixed(1);
    const row = document.createElement('div');
    row.className = 'glass-card px-3 py-2 rounded-xl flex items-center justify-between gap-2 text-xs';
    row.innerHTML = `
      <div class="flex items-center gap-2 min-w-0">
        <span class="w-3 h-3 rounded-full shrink-0" style="background:${slice.color}"></span>
        <span class="font-medium truncate">${escapeHtml(slice.label)}</span>
      </div>
      <div class="flex items-center gap-2 shrink-0 font-mono-code">
        <span class="opacity-60">x${slice.weight}</span>
        <span class="px-1.5 py-0.5 rounded bg-white/10 font-bold" style="color: var(--accent);">${pct}%</span>
      </div>
    `;
    container.appendChild(row);
  });
}

let editorMode = { outer: 'bulk', inner: 'bulk' };
function toggleBulkEditor(target) {
  const bulkEl = document.getElementById(`bulkEditor-${target}`);
  const listEl = document.getElementById(`visualList-${target}`);
  const btnEl = document.getElementById(`toggleEditorBtn-${target}`);

  if (editorMode[target] === 'bulk') {
    editorMode[target] = 'list';
    bulkEl.classList.add('hidden');
    listEl.classList.remove('hidden');
    btnEl.textContent = 'โหมดพิมพ์ข้อความ';
    renderVisualList(target);
  } else {
    editorMode[target] = 'bulk';
    bulkEl.classList.remove('hidden');
    listEl.classList.add('hidden');
    btnEl.textContent = 'โหมดรายการ & %';
  }
}

// --- 4. LIST UTILITIES & PRESETS ---
function shuffleEntries(target) {
  const el = document.getElementById(target === 'outer' ? 'outerTextarea' : 'innerTextarea');
  const lines = el.value.split('\n').map(l => l.trim()).filter(Boolean);
  for (let i = lines.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [lines[i], lines[j]] = [lines[j], lines[i]];
  }
  el.value = lines.join('\n');
  handleTextareaInput(target);
  showToast('สลับตำแหน่งช่องเรียบร้อยแล้ว');
}

function sortEntries(target) {
  const el = document.getElementById(target === 'outer' ? 'outerTextarea' : 'innerTextarea');
  const lines = el.value.split('\n').map(l => l.trim()).filter(Boolean);
  lines.sort((a, b) => a.localeCompare(b, 'th'));
  el.value = lines.join('\n');
  handleTextareaInput(target);
  showToast('เรียงลำดับ ก-ฮ เรียบร้อยแล้ว');
}

const CUSTOM_EXAMPLE = {
  outer: ['ข้าวมันไก่', 'ก๋วยเตี๋ยวเรือ', 'ส้มตำ : 3', 'ชาบู : 2', 'ข้าวผัดกะเพรา'],
  inner: ['รางวัลใหญ่ : 1', 'ลองใหม่อีกครั้ง : 2', 'ของรางวัลเล็ก']
};

function showCustomHint(show) {
  document.getElementById('customHint').classList.toggle('hidden', !show);
}

function closeCustomHint() {
  showCustomHint(false);
}

function fillCustomExample() {
  const hasData = state.outerText.trim() || state.innerText.trim();
  if (hasData && !confirm('แทนที่รายการปัจจุบันด้วยตัวอย่าง?')) return;
  state.eliminatedOuter = [];
  state.benchedOuter = [];
  state.outerText = CUSTOM_EXAMPLE.outer.join('\n');
  state.innerText = CUSTOM_EXAMPLE.inner.join('\n');
  document.getElementById('outerTextarea').value = state.outerText;
  document.getElementById('innerTextarea').value = state.innerText;
  saveState();
  parseAllEntries();
  showToast('ใส่ตัวอย่างให้แล้ว แก้ไขเป็นของคุณได้เลย');
}

function clearCustomLists() {
  const hasData = state.outerText.trim() || state.innerText.trim();
  if (hasData && !confirm('ล้างรายการทั้งวงล้อหลักและวงล้อชั้นในเพื่อเริ่มพิมพ์เอง?')) return;
  state.eliminatedOuter = [];
  state.benchedOuter = [];
  state.outerText = '';
  state.innerText = '';
  document.getElementById('outerTextarea').value = '';
  document.getElementById('innerTextarea').value = '';
  saveState();
  parseAllEntries();
  document.getElementById('outerTextarea').focus();
}

function applyPreset(key) {
  if (!key) {
    // เลือก "ใส่ข้อมูลเอง": คงข้อมูลเดิมไว้ แล้วแสดงคำแนะนำพร้อมตัวอย่าง
    state.presetKey = '';
    document.getElementById('presetSelect').blur();
    saveState();
    showCustomHint(true);
    return;
  }
  if (!PRESETS[key]) return;
  showCustomHint(false);
  state.eliminatedOuter = [];
  state.benchedOuter = [];
  state.outerText = PRESETS[key].outer.join('\n');
  state.innerText = PRESETS[key].inner.join('\n');
  document.getElementById('outerTextarea').value = state.outerText;
  document.getElementById('innerTextarea').value = state.innerText;
  state.presetKey = key;
  const sel = document.getElementById('presetSelect');
  sel.value = key; // แสดงชุดที่เลือกไว้ใน dropdown
  sel.blur(); // ไม่ให้ select ดักปุ่ม Spacebar
  saveState();
  parseAllEntries();
  showToast('โหลดชุดข้อมูลสำเร็จรูปแล้ว!');
}

function restoreAllEliminated() {
  state.eliminatedOuter = [];
  state.benchedOuter = [];
  saveState();
  parseAllEntries();
  showToast('กู้คืนรายชื่อทั้งหมดกลับเข้าวงล้อแล้ว');
}

function releaseBenched() {
  if (state.benchedOuter.length === 0) return;
  state.benchedOuter = [];
  saveState();
  parseAllEntries();
  showToast('ปล่อยชื่อที่พักไว้กลับเข้าวงล้อแล้ว');
}

// --- 4.1 IMPORT / EXPORT / SHARE ---
let importTarget = 'outer';

function openImport(target) {
  importTarget = target;
  document.getElementById('importFile').click();
}

function handleImportFile(input) {
  const file = input.files && input.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    let text = String(reader.result).replace(/^\uFEFF/, '');
    let lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);

    if (/\.csv$/i.test(file.name)) {
      let rows = lines.map(parseCsvLine);
      // ข้ามหัวตาราง name,weight
      if (rows.length && /^(name|ชื่อ)$/i.test(rows[0][0] || '') && /^(weight|น้ำหนัก)?$/i.test(rows[0][1] || '')) rows.shift();
      lines = rows
        .filter(r => (r[0] || '').trim())
        .map(r => {
          const name = r[0].trim();
          const w = (r[1] || '').trim();
          return /^\d+(?:\.\d+)?$/.test(w) ? `${name} : ${w}` : name;
        });
    }

    let truncated = false;
    if (lines.length > MAX_IMPORT_LINES) {
      lines = lines.slice(0, MAX_IMPORT_LINES);
      truncated = true;
    }
    if (lines.length === 0) {
      showToast('ไม่พบรายชื่อในไฟล์', true);
      return;
    }

    const el = document.getElementById(importTarget === 'outer' ? 'outerTextarea' : 'innerTextarea');
    const existing = el.value.trim();
    el.value = existing ? existing + '\n' + lines.join('\n') : lines.join('\n');
    handleTextareaInput(importTarget, true);
    showToast(`นำเข้า ${lines.length} รายการแล้ว` + (truncated ? ` (จำกัดสูงสุด ${MAX_IMPORT_LINES} บรรทัด)` : ''));
  };
  reader.onerror = () => showToast('อ่านไฟล์ไม่สำเร็จ', true);
  reader.readAsText(file, 'UTF-8');
  input.value = '';
}

function parseCsvLine(line) {
  const out = [];
  let cur = '';
  let q = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (q) {
      if (ch === '"') {
        if (line[i + 1] === '"') { cur += '"'; i++; } else { q = false; }
      } else {
        cur += ch;
      }
    } else if (ch === '"') {
      q = true;
    } else if (ch === ',' || ch === '\t') {
      out.push(cur);
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur);
  return out;
}

function csvEscape(v) {
  return /[",\n\r]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function exportEntries(target, fmt) {
  const el = document.getElementById(target === 'outer' ? 'outerTextarea' : 'innerTextarea');
  const lines = el.value.split('\n').map(l => l.trim()).filter(Boolean);
  if (lines.length === 0) {
    showToast('ยังไม่มีรายการให้ส่งออก', true);
    return;
  }
  const base = `spinforge-${target === 'outer' ? 'main' : 'inner'}`;
  if (fmt === 'csv') {
    const rows = ['name,weight'].concat(lines.map(l => {
      const m = l.match(/^(.*?)\s*[:：]\s*(\d+(?:\.\d+)?)$/);
      return m && m[1].trim() ? `${csvEscape(m[1].trim())},${m[2]}` : `${csvEscape(l)},1`;
    }));
    // BOM เพื่อให้ Excel อ่านภาษาไทยถูก
    downloadBlob(new Blob(['\uFEFF' + rows.join('\r\n')], { type: 'text/csv;charset=utf-8' }), `${base}.csv`);
  } else {
    downloadBlob(new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' }), `${base}.txt`);
  }
  showToast(`ส่งออก ${lines.length} รายการแล้ว`);
}

async function copyText(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch (e) { /* fallback ด้านล่าง */ }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch (e) {
    return false;
  }
}

async function copyEntries(target) {
  const el = document.getElementById(target === 'outer' ? 'outerTextarea' : 'innerTextarea');
  const text = el.value.trim();
  if (!text) {
    showToast('ยังไม่มีรายการให้คัดลอก', true);
    return;
  }
  const ok = await copyText(text);
  showToast(ok ? 'คัดลอกรายการแล้ว' : 'คัดลอกไม่สำเร็จ', !ok);
}

function toBase64Url(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  bytes.forEach(b => { bin += String.fromCharCode(b); });
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(s) {
  s = s.replace(/-/g, '+').replace(/_/g, '/');
  while (s.length % 4) s += '=';
  const bin = atob(s);
  const bytes = Uint8Array.from(bin, c => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

// mode = 'play'  → ลิงก์ผู้เล่น (เห็นแค่วงล้อ กดหมุน/เบรกได้อย่างเดียว)
// mode = 'full'  → ลิงก์สิทธิ์เต็ม (แก้ไขได้ทุกอย่างเหมือนเจ้าของ)
async function copyShareLink(mode = 'play') {
  const payload = JSON.stringify({
    o: state.outerText, i: state.innerText, t: state.theme,
    m: mode === 'full' ? 'f' : 'p',
    g: state.gameMode, l: state.layerMode, d: state.durationLevel,
    b: state.manualBrake ? 1 : 0, a: state.autoEliminate ? 1 : 0
  });
  const link = location.href.split('#')[0] + '#d=' + toBase64Url(payload);
  const ok = await copyText(link);
  if (!ok) {
    showToast('คัดลอกลิงก์ไม่สำเร็จ', true);
  } else if (link.length > 8000) {
    showToast('คัดลอกลิงก์แล้ว (ลิงก์ยาวมาก บางแอปอาจตัดทิ้ง แนะนำส่งออกเป็นไฟล์แทน)');
  } else if (mode === 'full') {
    showToast('คัดลอกลิงก์สิทธิ์เต็มแล้ว — คนที่เปิดแก้ไขได้ทุกอย่าง');
  } else {
    showToast('คัดลอกลิงก์ผู้เล่นแล้ว — คนที่เปิดจะเห็นแค่วงล้อ กดหมุน/เบรกได้อย่างเดียว');
  }
}

function readShareHash() {
  const m = location.hash.match(/^#d=([A-Za-z0-9_-]+)$/);
  if (!m) return null;
  try {
    const data = JSON.parse(fromBase64Url(m[1]));
    if (!data || typeof data.o !== 'string' || typeof data.i !== 'string') throw new Error('bad payload');
    return { data, mode: data.m === 'p' ? 'p' : 'f' }; // ลิงก์เก่าที่ไม่มี m = สิทธิ์เต็ม
  } catch (e) {
    return { error: true };
  }
}

function applyShare(share) {
  if (share.error) {
    showToast('ลิงก์แชร์ไม่ถูกต้อง', true);
    return;
  }
  const d = share.data;
  state.outerText = d.o.slice(0, 20000);
  state.innerText = d.i.slice(0, 20000);
  if (PALETTES[d.t]) state.theme = d.t;
  if (['normal', 'royale', 'chaos'].includes(d.g)) state.gameMode = d.g;
  if (['single', 'dual'].includes(d.l)) state.layerMode = d.l;
  if ([1, 2, 3].includes(d.d)) state.durationLevel = d.d;
  if (d.b === 0 || d.b === 1) state.manualBrake = d.b === 1;
  if (d.a === 0 || d.a === 1) state.autoEliminate = d.a === 1;
  state.eliminatedOuter = [];
  state.benchedOuter = [];
  state.presetKey = '';

  document.getElementById('outerTextarea').value = state.outerText;
  document.getElementById('innerTextarea').value = state.innerText;
  document.getElementById('autoEliminateCheck').checked = state.autoEliminate;
  document.getElementById('manualBrakeCheck').checked = state.manualBrake;
  document.getElementById('durationSlider').value = state.durationLevel;
  document.getElementById('presetSelect').value = '';

  if (share.mode === 'p') {
    // ผู้เล่น: ล็อกให้เหลือแค่หมุน/เบรก (คงลิงก์ไว้ในแถบที่อยู่ เพื่อให้รีโหลดแล้วยังเป็นโหมดผู้เล่น)
    state.activeTab = 'outer';
    state.history = [];
    state.spinCounter = 0;
    state.cardTitle = '';
    document.body.classList.add('player-mode');
  } else {
    saveState();
    history.replaceState(null, '', location.href.split('#')[0]);
    showToast('โหลดรายชื่อและการตั้งค่าจากลิงก์แชร์เรียบร้อยแล้ว');
  }
}

// --- 5. UI THEME, TABS & MODES ---
function setTheme(themeName) {
  state.theme = themeName;
  saveState();
  applyThemeUI();
  parseAllEntries();
}

function applyThemeUI() {
  document.body.setAttribute('data-theme', state.theme);
  ['neon', 'vinyl', 'radar'].forEach(t => {
    const btn = document.getElementById(`theme-${t}`);
    if (t === state.theme) {
      btn.style.background = 'var(--accent)';
      btn.style.color = '#050811';
      btn.classList.add('font-bold');
    } else {
      btn.style.background = 'transparent';
      btn.style.color = 'var(--text-main)';
      btn.classList.remove('font-bold');
    }
  });
}

function setWheelLayerMode(mode) {
  if (physics.isSpinning || physics.announcing) return;
  state.layerMode = mode;
  saveState();
  updateModeButtonsUI();
  updateLivePointerText();
  if (mode === 'dual') {
    showToast('เปิดโหมดวงล้อซ้อน 2 ชั้น! วงนอกและวงในจะหมุนสวนทางกัน');
  } else {
    showToast('ปิดโหมดวงล้อซ้อนแล้ว');
  }
}

function setGameMode(mode) {
  if (physics.isSpinning || physics.announcing) return;
  state.gameMode = mode;
  saveState();
  updateModeButtonsUI();
  parseAllEntries();
}

function updateModeButtonsUI() {
  ['single', 'dual'].forEach(m => {
    const btn = document.getElementById(`layer-${m}`);
    if (state.layerMode === m) {
      btn.style.background = 'var(--accent)';
      btn.style.color = '#050811';
    } else {
      btn.style.background = 'transparent';
      btn.style.color = 'var(--text-main)';
    }
  });

  ['normal', 'royale', 'chaos'].forEach(m => {
    const btn = document.getElementById(`mode-${m}`);
    if (state.gameMode === m) {
      btn.style.background = 'var(--accent)';
      btn.style.color = '#050811';
      btn.style.borderColor = 'var(--accent)';
    } else {
      btn.style.background = 'rgba(255,255,255,0.04)';
      btn.style.color = 'var(--text-main)';
      btn.style.borderColor = 'var(--border-color)';
    }
  });

  const dualBtn = document.getElementById('dualBannerBtn');
  const dualText = document.getElementById('dualBannerText');
  if (state.layerMode === 'dual') {
    dualText.innerHTML = '<b>โหมดวงล้อซ้อน 2 ชั้น เปิดอยู่</b> — วงล้อชั้นในหมุนสวนทางกับวงล้อหลัก';
    dualBtn.textContent = 'ปิดโหมดซ้อน';
    dualBtn.setAttribute('onclick', "setWheelLayerMode('single')");
    dualBtn.className = 'px-2.5 py-1 rounded-lg bg-rose-500 text-white font-bold shrink-0';
  } else {
    dualText.innerHTML = 'วงล้อชั้นในจะหมุนสวนทางกับวงล้อหลักเมื่อเปิด <b>โหมดวงล้อซ้อน 2 ชั้น</b>';
    dualBtn.textContent = 'เปิดโหมดซ้อน';
    dualBtn.setAttribute('onclick', "setWheelLayerMode('dual')");
    dualBtn.className = 'px-2.5 py-1 rounded-lg bg-amber-500 text-slate-950 font-bold shrink-0';
  }

  const badge = document.getElementById('statusBadge');
  const text = document.getElementById('statusText');
  if (state.gameMode === 'normal') {
    badge.textContent = 'NORMAL';
    text.textContent = state.layerMode === 'dual'
      ? 'โหมดวงล้อซ้อน: สุ่มจับคู่ผู้เล่นกับรางวัลพร้อมกัน'
      : 'พร้อมหมุน! กดปุ่มตรงกลางวงล้อ หรือกด Spacebar (กดซ้ำระหว่างหมุนเพื่อเบรก)';
  } else if (state.gameMode === 'royale') {
    badge.textContent = 'BATTLE ROYALE';
    text.textContent = 'คัดผู้แพ้ออกทีละรอบ จนกว่าจะเหลือผู้รอดชีวิตคนสุดท้าย!';
  } else if (state.gameMode === 'chaos') {
    badge.textContent = 'CHAOS MODE';
    text.textContent = 'ระวัง! ป่วนไม่ซ้ำกันทุกรอบ: ย้อนทิศ เร่ง กระแทก แกล้งหยุดแล้วไหลต่อ!';
  }
}

function switchTab(tabName) {
  state.activeTab = tabName;
  ['outer', 'inner', 'history'].forEach(t => {
    const btn = document.getElementById(`tab-${t}`);
    const panel = document.getElementById(`panel-${t}`);
    if (t === tabName) {
      btn.style.background = 'var(--accent)';
      btn.style.color = '#050811';
      panel.classList.remove('hidden');
      panel.classList.add('flex');
    } else {
      btn.style.background = 'transparent';
      btn.style.color = 'var(--text-main)';
      panel.classList.add('hidden');
      panel.classList.remove('flex');
    }
  });
}

function toggleMute() {
  state.muted = !state.muted;
  saveState();
  updateSoundUI();
}

function updateSoundUI() {
  const icon = state.muted ? '🔇' : '🔊';
  document.getElementById('soundIcon').textContent = icon;
  document.getElementById('stageSoundIcon').textContent = icon;
  document.getElementById('soundLabel').textContent = state.muted ? 'เสียง: ปิด' : 'เสียง: เปิด';
}

function updateDurationLabel() {
  const val = parseInt(document.getElementById('durationSlider').value, 10);
  const labels = { 1: 'เร็ว (3 วิ)', 2: 'ปกติ (5 วิ)', 3: 'ลุ้นระทึก (9 วิ)' };
  document.getElementById('durationLabel').textContent = labels[val];
  saveState();
}

function handleManualBrakeChange() {
  saveState();
  updateHubUI();
}

// ปุ่มกลางวงล้อ: หมุน / เบรก
function onHubClick() {
  if (physics.isSpinning) brakeSpin();
  else triggerSpin();
}

function updateHubUI() {
  const hint = document.getElementById('playerHint');
  if (hint) hint.textContent = state.manualBrake ? 'แตะปุ่มกลางวงล้อ (หรือกด Space) เพื่อหมุน • แตะอีกครั้งระหว่างหมุนเพื่อเบรก' : 'แตะปุ่มกลางวงล้อ (หรือกด Space) เพื่อหมุน';
  const title = document.getElementById('hubTitle');
  const sub = document.getElementById('hubSub');
  if (physics.isSpinning) {
    title.textContent = state.manualBrake ? 'BRAKE' : '...';
    sub.textContent = state.manualBrake ? 'เบรก' : 'กำลังหมุน';
  } else if (physics.announcing) {
    title.textContent = '...';
    sub.textContent = 'ลุ้น!';
  } else {
    title.textContent = 'SPIN';
    sub.textContent = 'หมุนเลย';
  }
}

// --- 5.1 STAGE / PRESENTER MODE ---
function toggleStageMode(force) {
  if (playerMode) return;
  const on = typeof force === 'boolean' ? force : !document.body.classList.contains('stage-mode');
  document.body.classList.toggle('stage-mode', on);
  if (on) {
    try {
      const p = document.documentElement.requestFullscreen && document.documentElement.requestFullscreen();
      if (p && p.catch) p.catch(() => {});
    } catch (e) { /* ใช้โหมดเวทีแบบไม่เต็มจอแทน */ }
    showToast('โหมดเวที: กด F หรือ Esc เพื่อออก');
  } else if (document.fullscreenElement) {
    document.exitFullscreen().catch(() => {});
  }
}

// --- 6. PHYSICS ENGINE & SPIN LOGIC ---
function randUnit() {
  const a = new Uint32Array(1);
  window.crypto.getRandomValues(a);
  return a[0] / 4294967296;
}

function normAngle(a) {
  return ((a % TWO_PI) + TWO_PI) % TWO_PI;
}

function getSliceAtPointer(slices, wheelAngle) {
  if (!slices || slices.length === 0) return null;
  const pointerAngle = (Math.PI * 1.5 - (wheelAngle % (Math.PI * 2)) + Math.PI * 4) % (Math.PI * 2);
  for (let i = 0; i < slices.length; i++) {
    if (pointerAngle >= slices[i].startAngle && pointerAngle < slices[i].endAngle) {
      return slices[i];
    }
  }
  return slices[0];
}

/**
 * วางแผนการหมุนแบบ "ยุติธรรม":
 * สุ่มตำแหน่งหยุดปลายทางให้กระจายสม่ำเสมอรอบวง (ขนาดช่อง = น้ำหนัก = โอกาสถูกเลือกพอดี)
 * แล้วคำนวณความเร็วต้นให้วงล้อไหลไปหยุดตรงนั้นพอดี ไม่ขึ้นกับ FPS ของจอ
 */
function makeSegment(angle, dir, speedApprox, k, t0, minTurns = 1) {
  const delta = randUnit() * TWO_PI;
  const d0 = (speedApprox - V_STOP) / k;
  const turns = Math.max(minTurns, Math.round((d0 - delta) / TWO_PI));
  const dist = delta + turns * TWO_PI;
  const v0 = dist * k + V_STOP;
  return { a0: angle, dir, v0, k, t0, tStop: Math.log(v0 / V_STOP) / k, aEnd: angle + dir * dist, done: false };
}

// เบรกมือ: ความเร็วต่อเนื่องจากเดิม แต่เปลี่ยนอัตราหน่วงให้ไปหยุดที่ตำแหน่งใหม่ที่สุ่มแบบสม่ำเสมอ
// (กดเบรกจังหวะไหนก็เล็งผลไม่ได้ จึงยังยุติธรรม)
function makeBrakeSegment(angle, dir, speed, t0) {
  const delta = randUnit() * TWO_PI;
  const kb = Math.log(speed / V_STOP) / BRAKE_TIME;
  const d0 = (speed - V_STOP) / kb;
  let dist = delta + TWO_PI * Math.max(0, Math.round((d0 - delta) / TWO_PI));
  const minDist = Math.max(0.8, speed * 0.12);
  while (dist < minDist) dist += TWO_PI;
  const k = (speed - V_STOP) / dist;
  return { a0: angle, dir, v0: speed, k, t0, tStop: Math.log(speed / V_STOP) / k, aEnd: angle + dir * dist, done: false };
}

function evalSegment(seg, nowMs) {
  const t = Math.max(0, (nowMs - seg.t0) / 1000);
  if (t >= seg.tStop) {
    seg.done = true;
    return { angle: seg.aEnd, vel: 0 };
  }
  const decay = Math.exp(-seg.k * t);
  return {
    angle: seg.a0 + seg.dir * seg.v0 * (1 - decay) / seg.k,
    vel: seg.dir * seg.v0 * decay
  };
}

function triggerSpin() {
  if (physics.isSpinning || physics.announcing) return;
  if (outerSlices.length < 2) {
    showToast('กรุณาใส่รายการอย่างน้อย 2 ช่องก่อนหมุนครับ', true);
    return;
  }
  if (state.layerMode === 'dual' && innerSlices.length < 2) {
    showToast('โหมดวงล้อซ้อนต้องมีรายการใน "วงล้อชั้นใน" อย่างน้อย 2 ช่องครับ', true);
    switchTab('inner');
    return;
  }

  initAudio();
  const now = performance.now();
  physics.isSpinning = true;
  physics.spinStartTime = now;
  physics.chaosEvents = [];
  physics.brakeUsed = false;
  physics.holdGlow = false;
  physics.royaleDone = false;
  document.getElementById('chaosAlert').classList.add('hidden');

  const dur = parseInt(document.getElementById('durationSlider').value, 10);
  // k ถูกคำนวณให้เวลาหมุนจริงตรงกับที่ระบุบนสไลเดอร์ (3 / 5 / 9 วินาที)
  physics.k = Math.log(V_TYPICAL / V_STOP) / (DURATION_SEC[dur] || 5);

  physics.outerSeg = makeSegment(physics.outerAngle, 1, (0.36 + randUnit() * 0.24) * 60, physics.k, now);
  physics.outerVel = physics.outerSeg.v0;
  if (state.layerMode === 'dual') {
    physics.innerSeg = makeSegment(physics.innerAngle, -1, (0.32 + randUnit() * 0.25) * 60, physics.k, now);
    physics.innerVel = -physics.innerSeg.v0;
  } else {
    physics.innerSeg = null;
    physics.innerVel = 0;
  }

  physics.chaosEvents = state.gameMode === 'chaos' ? planChaosEvents(now, dur) : [];
  updateHubUI();
}

function brakeSpin() {
  if (!physics.isSpinning || !state.manualBrake) return;
  if (physics.brakeUsed) return;

  const now = performance.now();
  let braked = false;

  const o = evalSegment(physics.outerSeg, now);
  const oSpeed = Math.abs(o.vel);
  if (!physics.outerSeg.done && oSpeed >= BRAKE_MIN_SPEED) {
    physics.outerSeg = makeBrakeSegment(normAngle(o.angle), 1, oSpeed, now);
    braked = true;
  }

  if (state.layerMode === 'dual' && physics.innerSeg && !physics.innerSeg.done) {
    const i = evalSegment(physics.innerSeg, now);
    const iSpeed = Math.abs(i.vel);
    if (!physics.innerSeg.done && iSpeed >= BRAKE_MIN_SPEED) {
      physics.innerSeg = makeBrakeSegment(normAngle(i.angle), -1, iSpeed, now);
      braked = true;
    }
  }

  if (!braked) {
    showToast('วงล้อช้าเกินกว่าจะเบรกแล้ว กำลังจะหยุดเอง');
    return;
  }

  physics.brakeUsed = true;
  physics.chaosEvents = []; // ยกเลิกลูกเล่น Chaos ที่ยังไม่เกิด
  document.getElementById('chaosAlert').classList.add('hidden');
  playBrakeSound();
  showToast('🛑 เบรก!');
}

function planChaosEvents(now, dur) {
  if (Math.random() < 0.08) return []; // บางรอบหมุนเรียบๆ ไม่มีป่วนเลย
  const scale = (DURATION_SEC[dur] || 5) / 5;
  const ids = Object.keys(CHAOS_EVENTS).filter(id => !CHAOS_EVENTS[id].dualOnly || state.layerMode === 'dual');
  const total = ids.reduce((sum, id) => sum + CHAOS_EVENTS[id].w, 0);
  const pick = () => {
    let r = Math.random() * total;
    for (const id of ids) {
      r -= CHAOS_EVENTS[id].w;
      if (r <= 0) return id;
    }
    return ids[0];
  };
  const count = 2 + Math.floor(Math.random() * 6); // 2–7 ครั้งต่อรอบ (ชนิดซ้ำกันได้)
  const list = [];
  let t = (0.35 + Math.random() * 0.7) * scale;
  for (let n = 0; n < count && t <= 6 * scale; n++) {
    list.push({ t: now + t * 1000, id: pick() });
    t += (0.45 + Math.random() * 1.1) * scale;
  }
  return list;
}

function fireChaosEvent(ev, now) {
  const def = CHAOS_EVENTS[ev.id];
  if (!def) return;
  const dual = state.layerMode === 'dual' && physics.innerSeg;
  const o = evalSegment(physics.outerSeg, now);
  const i = dual ? evalSegment(physics.innerSeg, now) : { angle: physics.innerAngle, vel: 0 };
  const c = {
    oDir: physics.outerSeg.dir, oSpeed: Math.abs(o.vel),
    iDir: dual ? physics.innerSeg.dir : -1, iSpeed: Math.abs(i.vel)
  };
  const plan = def.plan(c);
  const minTurns = def.minTurns === undefined ? 1 : def.minTurns;

  if (plan.outer) {
    physics.outerSeg = makeSegment(normAngle(o.angle), plan.outer.dir, plan.outer.speed, physics.k, now, minTurns);
    if (plan.outer.dir !== c.oDir) physics.flapperVel = 0.5 * c.oDir; // เข็มสะบัดตามทิศใหม่
  }
  if (dual && plan.inner) {
    physics.innerSeg = makeSegment(normAngle(i.angle), plan.inner.dir, plan.inner.speed, physics.k, now, minTurns);
  }

  // ลูกเล่นต่อเนื่อง (เช่น CRAWL อาจตามด้วย OVERDRIVE)
  if (def.follow && Math.random() < def.follow.p) {
    const [a, b] = def.follow.delay;
    physics.chaosEvents.push({ t: now + a + Math.random() * (b - a), id: def.follow.id });
    physics.chaosEvents.sort((x, y) => x.t - y.t);
  }

  const alertEl = document.getElementById('chaosAlert');
  alertEl.textContent = def.text;
  alertEl.classList.remove('hidden');
  clearTimeout(physics.alertTimer);
  physics.alertTimer = setTimeout(() => alertEl.classList.add('hidden'), 1800);

  playChaosSound(def.sound);
  if (!def.noShake) {
    const container = document.getElementById('appContainer');
    container.classList.remove('shake-active');
    void container.offsetWidth;
    container.classList.add('shake-active');
  }
  if (def.flash) {
    const wrap = document.getElementById('canvasWrapper');
    wrap.classList.remove('flash-active');
    void wrap.offsetWidth;
    wrap.classList.add('flash-active');
  }
}

function updatePhysics(now) {
  const dt = physics.lastFrameTime
    ? Math.min(0.1, Math.max(0.001, (now - physics.lastFrameTime) / 1000))
    : 1 / 60;
  physics.lastFrameTime = now;
  physics.frameScale = dt * 60;

  // Spring physics for the physical needle flapper (ก้าวละ 1/60 วินาที ไม่ขึ้นกับ FPS)
  physics.flapAcc = Math.min(4, physics.flapAcc + physics.frameScale);
  while (physics.flapAcc >= 1) {
    physics.flapAcc -= 1;
    const force = -0.28 * physics.flapperAngle;
    physics.flapperVel = (physics.flapperVel + force) * 0.78;
    physics.flapperAngle += physics.flapperVel;
  }

  // Near-stop glow: ยิ่งช้ายิ่งเรืองแสง / ค้างไว้ตอนโชว์ผู้ชนะ แล้วค่อยๆ จางหาย
  const speed = Math.abs(physics.outerVel);
  const glowTarget = physics.isSpinning ? Math.max(0, Math.min(1, 1 - speed / 10)) : (physics.holdGlow ? 1 : 0);
  physics.glow += (glowTarget - physics.glow) * Math.min(1, 0.12 * physics.frameScale);

  if (!physics.isSpinning) return;

  // Chaos Mode: ยิงลูกเล่นตามคิวที่สุ่มไว้ของรอบนี้
  if (physics.chaosEvents.length) {
    const seg = physics.outerSeg;
    if (now >= seg.t0 + seg.tStop * 1000) {
      physics.chaosEvents = []; // วงล้อกำลังจะหยุดแล้ว ลูกเล่นที่เหลือเป็นอันยกเลิก
    } else if (now >= physics.chaosEvents[0].t) {
      fireChaosEvent(physics.chaosEvents.shift(), now);
    }
  }

  const o = evalSegment(physics.outerSeg, now);
  physics.outerAngle = normAngle(o.angle);
  physics.outerVel = o.vel;

  let innerDone = true;
  if (state.layerMode === 'dual' && physics.innerSeg) {
    const i = evalSegment(physics.innerSeg, now);
    physics.innerAngle = normAngle(i.angle);
    physics.innerVel = i.vel;
    innerDone = physics.innerSeg.done;
  }

  const currentOuter = getSliceAtPointer(outerSlices, physics.outerAngle);
  if (currentOuter && currentOuter.index !== physics.lastOuterIndex) {
    physics.lastOuterIndex = currentOuter.index;
    const speedRatio = Math.min(1, Math.abs(physics.outerVel) / 27);
    physics.flapperVel = -(Math.sign(physics.outerVel) || 1) * (0.25 + speedRatio * 0.35);
    playTickSound(speedRatio);
    updateLivePointerText();
  }

  if (state.layerMode === 'dual') {
    const currentInner = getSliceAtPointer(innerSlices, physics.innerAngle);
    if (currentInner && currentInner.index !== physics.lastInnerIndex) {
      physics.lastInnerIndex = currentInner.index;
      playTickSound(Math.min(1, Math.abs(physics.innerVel) / 27), 1.45, 0.55);
      updateLivePointerText();
    }
  }

  if (physics.outerSeg.done && innerDone) {
    physics.isSpinning = false;
    physics.outerVel = 0;
    physics.innerVel = 0;
    physics.chaosEvents = [];
    clearTimeout(physics.alertTimer);
    document.getElementById('chaosAlert').classList.add('hidden');
    updateHubUI();
    onSpinComplete();
  }
}

function updateLivePointerText() {
  const outerHit = getSliceAtPointer(outerSlices, physics.outerAngle);
  const el = document.getElementById('livePointerText');
  if (!outerHit) {
    el.textContent = '—';
    return;
  }
  if (state.layerMode === 'dual') {
    const innerHit = getSliceAtPointer(innerSlices, physics.innerAngle);
    el.textContent = `${outerHit.label}  ⚡  ${innerHit ? innerHit.label : '—'}`;
  } else {
    el.textContent = outerHit.label;
  }
}

function setModalButtons(opts) {
  document.getElementById('modalRemoveBtn').classList.toggle('hidden', !opts.canRemove);
  document.getElementById('modalBenchBtn').classList.toggle('hidden', !opts.canBench);
  document.getElementById('modalNextBtn').textContent = opts.nextLabel || '🔄 หมุนรอบต่อไป';
}

// วงล้อหยุดแล้ว: หน่วงลุ้นสักครู่ (ช่องผู้ชนะเรืองแสง + กลองรัว) แล้วค่อยประกาศผล
function onSpinComplete() {
  const winnerOuter = getSliceAtPointer(outerSlices, physics.outerAngle);
  const winnerInner = state.layerMode === 'dual' ? getSliceAtPointer(innerSlices, physics.innerAngle) : null;
  if (!winnerOuter) return;

  const delay = ANNOUNCE_DELAY_MIN + Math.random() * (ANNOUNCE_DELAY_MAX - ANNOUNCE_DELAY_MIN);
  physics.announcing = true;
  physics.holdGlow = true;
  updateHubUI();
  playDrumroll(delay / 1000);

  const alertEl = document.getElementById('chaosAlert');
  alertEl.textContent = '🥁 กำลังประกาศผล...';
  alertEl.classList.remove('hidden');

  setTimeout(() => {
    physics.announcing = false;
    alertEl.classList.add('hidden');
    updateHubUI();
    revealResult(winnerOuter, winnerInner);
  }, delay);
}

function revealResult(winnerOuter, winnerInner) {
  // ชื่อที่ "พักรอบเดียว" ได้ผ่านรอบนี้แล้ว ให้กลับเข้าวงล้อ
  const hadBench = state.benchedOuter.length > 0;
  if (hadBench) state.benchedOuter = [];

  physics.lastResult = {
    outer: winnerOuter,
    inner: winnerInner,
    mode: state.gameMode,
    theme: state.theme,
    handled: false,
    cardLabel: winnerOuter.label,
    cardSub: '',
    cardOdds: `${(winnerOuter.probability * 100).toFixed(1)}%`,
    timestamp: new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
  };

  state.spinCounter = (state.spinCounter || 0) + 1;
  state.history.unshift({
    n: state.spinCounter,
    outerLabel: winnerOuter.label,
    innerLabel: winnerInner ? winnerInner.label : null,
    probability: (winnerOuter.probability * 100).toFixed(1) + '%',
    mode: state.gameMode,
    time: physics.lastResult.timestamp
  });
  if (state.history.length > 50) state.history.pop();
  saveState();
  renderHistoryList();

  playWinFanfare();
  spawnConfetti();
  physics.holdGlow = true;

  const subtitleEl = document.getElementById('modalSubtitle');

  if (state.gameMode === 'royale') {
    state.eliminatedOuter.push(winnerOuter.raw);
    physics.lastResult.handled = true;
    saveState();
    parseAllEntries();

    if (outerSlices.length === 1) {
      physics.royaleDone = true;
      subtitleEl.textContent = '👑 แชมป์ผู้รอดชีวิตคนสุดท้าย (CHAMPION)!';
      document.getElementById('modalWinnerName').textContent = outerSlices[0].label;
      document.getElementById('modalOdds').textContent = 'ผู้ชนะ Battle Royale';
      physics.lastResult.cardLabel = outerSlices[0].label;
      physics.lastResult.cardSub = '👑 แชมป์ผู้รอดชีวิตคนสุดท้าย';
      physics.lastResult.cardOdds = 'CHAMPION';
      setModalButtons({ canRemove: false, canBench: false, nextLabel: '🏁 เริ่มเกมใหม่ (กู้คืนทุกคน)' });
    } else {
      subtitleEl.textContent = `💀 ถูกคัดออก! (เหลือรอด ${outerSlices.length} คน)`;
      document.getElementById('modalWinnerName').textContent = winnerOuter.label;
      document.getElementById('modalOdds').textContent = `${(winnerOuter.probability * 100).toFixed(1)}%`;
      physics.lastResult.cardSub = '💀 ถูกคัดออก';
      setModalButtons({ canRemove: false, canBench: false });
    }
  } else {
    subtitleEl.textContent = state.layerMode === 'dual' ? '🎉 ผลการจับคู่วงล้อซ้อน' : '🎉 ผู้ชนะในรอบนี้';
    document.getElementById('modalWinnerName').textContent = winnerOuter.label;
    document.getElementById('modalOdds').textContent = `${(winnerOuter.probability * 100).toFixed(1)}%`;

    if (state.autoEliminate) {
      state.eliminatedOuter.push(winnerOuter.raw);
      physics.lastResult.handled = true;
      saveState();
      parseAllEntries();
      setModalButtons({ canRemove: false, canBench: false });
    } else {
      setModalButtons({ canRemove: true, canBench: true });
    }
  }

  if (hadBench) {
    saveState();
    parseAllEntries();
  }

  const dualBox = document.getElementById('modalDualResultBox');
  if (winnerInner) {
    dualBox.classList.remove('hidden');
    document.getElementById('modalInnerName').textContent = winnerInner.label;
  } else {
    dualBox.classList.add('hidden');
  }

  document.getElementById('winnerModal').classList.remove('hidden');
}

// ตัดออกถาวร (จนกว่าจะกดกู้คืน)
function removeCurrentWinnerAndClose() {
  const r = physics.lastResult;
  if (r && r.outer && !r.handled) {
    r.handled = true;
    state.eliminatedOuter.push(r.outer.raw);
    saveState();
    parseAllEntries();
    showToast(`ตัด "${r.outer.label}" ออกจากวงล้อแล้ว (กู้คืนได้จากปุ่ม ♻️)`);
  }
  document.getElementById('winnerModal').classList.add('hidden');
  physics.holdGlow = false;
}

// พักชั่วคราว: หลบเฉพาะการหมุนรอบถัดไปรอบเดียว แล้วกลับเข้าวงล้ออัตโนมัติ
function benchCurrentWinnerAndClose() {
  const r = physics.lastResult;
  if (r && r.outer && !r.handled) {
    if (outerSlices.length - 1 < 2) {
      showToast('เหลือช่องน้อยเกินไป พักไม่ได้ (ต้องเหลืออย่างน้อย 2 ช่อง)', true);
      return;
    }
    r.handled = true;
    state.benchedOuter = [r.outer.raw];
    saveState();
    parseAllEntries();
    showToast(`พัก "${r.outer.label}" ไว้รอบเดียว จะกลับเข้าวงล้อหลังหมุนรอบหน้า`);
  }
  document.getElementById('winnerModal').classList.add('hidden');
  physics.holdGlow = false;
}

function closeWinnerModal(spinAgain) {
  document.getElementById('winnerModal').classList.add('hidden');
  physics.holdGlow = false;

  if (physics.royaleDone) {
    // จบเกม Battle Royale แล้ว: ปุ่ม "หมุนรอบต่อไป" กลายเป็นเริ่มเกมใหม่
    if (spinAgain) {
      physics.royaleDone = false;
      restoreAllEliminated();
    }
    return;
  }
  if (spinAgain) {
    setTimeout(() => triggerSpin(), 150);
  }
}

function handleCardTitleInput() {
  state.cardTitle = document.getElementById('cardTitleInput').value;
  saveState();
}

function animationLoop(now) {
  updatePhysics(now);
  drawStage(canvas.clientWidth, canvas.clientHeight);
  requestAnimationFrame(animationLoop);
}

// --- 7. HISTORY & RESULT CARD EXPORT ---
function renderHistoryList() {
  const list = document.getElementById('historyList');
  document.getElementById('historyCountBadge').textContent = state.history.length;

  if (state.history.length === 0) {
    list.innerHTML = '<div class="text-center py-8 text-xs opacity-50">ยังไม่มีประวัติการหมุน</div>';
    return;
  }

  list.innerHTML = state.history.map((item, idx) => `
    <div class="glass-card p-3 rounded-2xl text-xs flex flex-col gap-1">
      <div class="flex items-center justify-between">
        <span class="font-bold text-sm" style="color: var(--accent);">
          #${item.n || (state.history.length - idx)} ${escapeHtml(item.outerLabel)}
          ${item.innerLabel ? `<span class="text-amber-300"> ⚡ ${escapeHtml(item.innerLabel)}</span>` : ''}
        </span>
        <span class="opacity-60 font-mono-code text-[10px]">${escapeHtml(String(item.time))}</span>
      </div>
      <div class="flex items-center justify-between text-[11px] opacity-70 font-mono-code">
        <span>โอกาสชนะ: ${escapeHtml(String(item.probability))}</span>
        <span>โหมด: ${escapeHtml(String(item.mode).toUpperCase())}</span>
      </div>
    </div>
  `).join('');
}

function clearHistory() {
  state.history = [];
  saveState();
  renderHistoryList();
  showToast('ล้างประวัติการหมุนแล้ว');
}

function fitText(c, text, maxWidth, startPx, minPx, weight = 'bold') {
  let px = startPx;
  c.font = `${weight} ${px}px Anuphan, sans-serif`;
  while (px > minPx && c.measureText(text).width > maxWidth) {
    px -= 2;
    c.font = `${weight} ${px}px Anuphan, sans-serif`;
  }
  if (c.measureText(text).width > maxWidth) {
    let t = text;
    while (t.length > 1 && c.measureText(t + '…').width > maxWidth) t = t.slice(0, -1);
    return t + '…';
  }
  return text;
}

function downloadResultCard() {
  if (!physics.lastResult) return;
  const res = physics.lastResult;
  const th = CARD_THEMES[res.theme] || CARD_THEMES.neon;
  const palette = PALETTES[res.theme] || PALETTES.neon;
  const title = (state.cardTitle || '').trim();
  const off = title ? 0 : -20; // ไม่มีชื่อกิจกรรม → เลื่อนเนื้อหาขึ้นเล็กน้อย

  const cardCanvas = document.createElement('canvas');
  cardCanvas.width = 800;
  cardCanvas.height = 450;
  const c = cardCanvas.getContext('2d');

  const grad = c.createLinearGradient(0, 0, 800, 450);
  grad.addColorStop(0, th.bg1);
  grad.addColorStop(1, th.bg2);
  c.fillStyle = grad;
  c.fillRect(0, 0, 800, 450);

  // แถบสีพาเลตต์ของธีมด้านบน
  const segW = 764 / palette.length;
  palette.forEach((col, i) => {
    c.fillStyle = col;
    c.fillRect(18 + i * segW, 18, segW, 8);
  });

  c.strokeStyle = th.accent;
  c.lineWidth = 6;
  c.strokeRect(18, 18, 764, 414);

  c.textAlign = 'left';
  c.fillStyle = th.accent;
  c.font = 'bold 22px Anuphan, sans-serif';
  c.fillText('⚡ SPINFORGE — ผลการสุ่มอย่างเป็นทางการ', 48, 68);

  if (title) {
    c.fillStyle = '#e2e8f0';
    const t = fitText(c, title, 704, 26, 16);
    c.fillText(t, 48, 108);
  }

  c.fillStyle = '#ffffff';
  const winnerText = fitText(c, res.cardLabel, 704, 54, 28);
  c.fillText(winnerText, 48, 190 + off + (title ? 15 : 0));

  let y = 190 + off + (title ? 15 : 0);
  if (res.cardSub) {
    y += 46;
    c.fillStyle = th.muted;
    c.font = 'bold 22px Anuphan, sans-serif';
    c.fillText(res.cardSub, 48, y);
  }

  if (res.inner) {
    y += 52;
    c.fillStyle = th.inner;
    const innerText = fitText(c, `⚡ จับคู่ได้: ${res.inner.label}`, 704, 30, 18);
    c.fillText(innerText, 48, y);
  }

  c.fillStyle = 'rgba(0, 0, 0, 0.45)';
  c.fillRect(48, 330, 704, 70);

  c.fillStyle = th.muted;
  c.font = '18px JetBrains Mono, monospace';
  c.fillText(`TIME: ${res.timestamp}  |  ODDS: ${res.cardOdds}  |  MODE: ${res.mode.toUpperCase()}`, 68, 372);

  const link = document.createElement('a');
  link.download = `SPINFORGE-Result-${Date.now()}.png`;
  link.href = cardCanvas.toDataURL('image/png');
  link.click();
  showToast('ดาวน์โหลดการ์ดรูปผลลัพธ์เรียบร้อยแล้ว!');
}

// --- 8. HELPERS ---
function showToast(msg, isError = false) {
  const container = document.getElementById('toastContainer');
  const toast = document.createElement('div');
  toast.className = `px-4 py-2.5 rounded-xl text-xs font-semibold shadow-xl border backdrop-blur-md transition-all duration-300 ${
    isError ? 'bg-rose-950/90 border-rose-500 text-rose-200' : 'bg-slate-900/90 border-sky-400/50 text-white'
  }`;
  toast.textContent = msg;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(8px)';
    setTimeout(() => toast.remove(), 300);
  }, 2800);
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, m => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[m]));
}