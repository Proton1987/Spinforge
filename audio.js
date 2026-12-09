// --- PROCEDURAL WEB AUDIO ENGINE (NO EXTERNAL FILES) ---
let audioCtx = null;

function initAudio() {
  if (!audioCtx) {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    audioCtx = new AudioContext();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
}

let lastTickAt = 0;

function playTickSound(speedRatio = 1, pitch = 1, vol = 1) {
  if (state.muted) return;
  // กันเสียงซ้อนถี่เกินไปตอนวงล้อหมุนเร็ว / ช่องเยอะ
  const stamp = performance.now();
  if (stamp - lastTickAt < 18) return;
  lastTickAt = stamp;
  try {
    initAudio();
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    if (state.theme === 'neon') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime((650 + speedRatio * 350) * pitch, now);
      osc.frequency.exponentialRampToValueAtTime(180 * pitch, now + 0.045);
      gain.gain.setValueAtTime(0.14 * vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
    } else if (state.theme === 'vinyl') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime((320 + speedRatio * 120) * pitch, now);
      osc.frequency.exponentialRampToValueAtTime(90 * pitch, now + 0.035);
      gain.gain.setValueAtTime(0.18 * vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
    } else {
      // Radar sonar ping
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1250 * pitch, now);
      osc.frequency.exponentialRampToValueAtTime(880 * pitch, now + 0.05);
      gain.gain.setValueAtTime(0.1 * vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    }

    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.055);
  } catch (e) {}
}

function playChaosSound(kind = 'up') {
  if (state.muted) return;
  try {
    initAudio();
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = kind === 'warble' ? 'square' : 'sawtooth';
    if (kind === 'down') {
      osc.frequency.setValueAtTime(780, now);
      osc.frequency.exponentialRampToValueAtTime(140, now + 0.35);
    } else if (kind === 'warble') {
      osc.frequency.setValueAtTime(300, now);
      osc.frequency.linearRampToValueAtTime(700, now + 0.1);
      osc.frequency.linearRampToValueAtTime(260, now + 0.2);
      osc.frequency.linearRampToValueAtTime(640, now + 0.3);
    } else {
      osc.frequency.setValueAtTime(160, now);
      osc.frequency.exponentialRampToValueAtTime(780, now + 0.35);
    }
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.4);
  } catch (e) {}
}

// กลองรัวแบบเร่งจังหวะขึ้นเรื่อยๆ ระหว่างลุ้นก่อนประกาศผล
function playDrumroll(seconds = 1.8) {
  if (state.muted) return;
  try {
    initAudio();
    const t0 = audioCtx.currentTime;
    let t = 0;
    let gap = 0.12;
    while (t < seconds) {
      const when = t0 + t;
      const progress = t / seconds;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(210 + progress * 90, when);
      osc.frequency.exponentialRampToValueAtTime(80, when + 0.06);
      gain.gain.setValueAtTime(0.05 + progress * 0.1, when);
      gain.gain.exponentialRampToValueAtTime(0.001, when + 0.07);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(when);
      osc.stop(when + 0.08);
      t += gap;
      gap = Math.max(0.04, gap * 0.92);
    }
  } catch (e) {}
}

function playBrakeSound() {
  if (state.muted) return;
  try {
    initAudio();
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(70, now + 0.28);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.32);
  } catch (e) {}
}

function playWinFanfare() {
  if (state.muted) return;
  try {
    initAudio();
    const notes = state.theme === 'radar' ? [523.25, 659.25, 1046.5] : [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const now = audioCtx.currentTime + idx * 0.09;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = state.theme === 'vinyl' ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.36);
    });
  } catch (e) {}
}