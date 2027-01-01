// Atlas Cosmosis Shared SoundFX helper (Item 24)
// Reads host SFX volume (default 45%) and sound toggle without duplicating Web Audio code per game.
(function () {
  if (window.AtlasSFX) return;
  let ctx = null;

  function getPrefs() {
    let sound = true;
    let fxVolume = 45;
    try {
      const hostPrefs = window.parent && window.parent !== window && window.parent.state && window.parent.state.prefs;
      if (hostPrefs) {
        if (typeof hostPrefs.sound === 'boolean') sound = hostPrefs.sound;
        if (typeof hostPrefs.fxVolume === 'number') fxVolume = hostPrefs.fxVolume;
        return { sound, fxVolume };
      }
    } catch (_) {}
    try {
      const raw = localStorage.getItem('atlas-cosmosis-v');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.prefs) {
          if (typeof parsed.prefs.sound === 'boolean') sound = parsed.prefs.sound;
          if (typeof parsed.prefs.fxVolume === 'number') fxVolume = parsed.prefs.fxVolume;
        }
      }
    } catch (_) {}
    return { sound, fxVolume };
  }

  function ensureCtx() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') {
      try { ctx.resume(); } catch (_) {}
    }
    return ctx;
  }

  function tone(freq, dur, type, gainVal, delay) {
    const prefs = getPrefs();
    if (!prefs.sound || !prefs.fxVolume) return;
    const ac = ensureCtx();
    if (!ac) return;
    const volScale = Math.max(0, Math.min(1, prefs.fxVolume / 100));
    const startAt = ac.currentTime + (delay || 0);
    try {
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, startAt);
      const peak = Math.max(0.001, (gainVal == null ? 0.14 : gainVal) * volScale);
      g.gain.setValueAtTime(peak, startAt);
      g.gain.exponentialRampToValueAtTime(0.0008, startAt + (dur || 0.12));
      osc.connect(g);
      g.connect(ac.destination);
      osc.start(startAt);
      osc.stop(startAt + (dur || 0.12) + 0.02);
    } catch (_) {}
  }

  function buzz() { tone(115, 0.22, 'sawtooth', 0.16, 0); }
  function chime() {
    tone(523.25, 0.10, 'sine', 0.12, 0);
    tone(659.25, 0.12, 'sine', 0.12, 0.09);
    tone(783.99, 0.18, 'sine', 0.14, 0.18);
  }
  function alarm() {
    tone(880, 0.16, 'sawtooth', 0.16, 0);
    tone(620, 0.18, 'sawtooth', 0.16, 0.16);
    tone(440, 0.42, 'square', 0.14, 0.34);
  }
  function click() { tone(640, 0.05, 'triangle', 0.09, 0); }
  function warp() {
    tone(320, 0.14, 'sine', 0.12, 0);
    tone(540, 0.16, 'triangle', 0.13, 0.08);
    tone(880, 0.22, 'sine', 0.14, 0.16);
  }
  function explode() {
    tone(140, 0.18, 'sawtooth', 0.18, 0);
    tone(72, 0.26, 'square', 0.16, 0.05);
  }
  function success() { chime(); }
  function fail() { buzz(); }

  function play(kind) {
    switch (kind) {
      case 'buzz': case 'buzzer': return buzz();
      case 'chime': case 'success': case 'achievement': return chime();
      case 'alarm': case 'alert': case 'critical': return alarm();
      case 'warp': case 'boost': return warp();
      case 'explode': case 'hit': case 'crash': return explode();
      case 'fail': case 'wrong': return fail();
      default: return click();
    }
  }

  window.AtlasSFX = Object.freeze({
    tone, buzz, chime, alarm, click, warp, explode, success, fail, play, getPrefs
  });
})();
