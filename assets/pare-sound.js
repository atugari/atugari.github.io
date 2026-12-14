// One audio graph per game. Reuse the game's user-activated AudioContext.
function pareSound(key, effects) {
  const files = ['theme.mp3', ...effects.map(name => name + '.wav')];
  const buffers = new Map();
  const pending = new Set();
  let context, music, bus, loop, enabled = true;
  let volume = 28;
  try {
    const saved = localStorage.getItem(key);
    if (saved !== null && Number(saved) >= 0 && Number(saved) <= 100) volume = Number(saved);
  } catch {}

  function levels() {
    if (!context) return;
    const now = context.currentTime;
    bus.gain.setTargetAtTime(enabled && !document.hidden ? 1 : 0, now, .015);
    music.gain.setTargetAtTime(volume / 100, now, .08);
  }
  document.addEventListener('visibilitychange', levels);

  async function load(file) {
    if (pending.has(file) || buffers.has(file)) return;
    pending.add(file);
    try {
      const response = await fetch(window.pareOfflineAudio?.[file] || './audio/' + file);
      if (!response.ok) throw Error(file);
      const audio = await context.decodeAudioData(await response.arrayBuffer());
      buffers.set(file, audio);
      if (file === 'theme.mp3' && !loop) {
        loop = context.createBufferSource();
        loop.buffer = audio;
        loop.loop = true;
        loop.connect(music);
        loop.start();
      }
    } catch {
      // Existing synthesized sounds remain available offline or on a slow connection.
    } finally { pending.delete(file); }
  }
  function start(ctx) {
    if (!ctx || context) return;
    context = ctx;
    bus = ctx.createGain();
    music = ctx.createGain();
    music.gain.value = 0;
    music.connect(bus).connect(ctx.destination);
    levels();
    files.slice(1).forEach(load);
    if (volume) load(files[0]);
  }
  function play(name, gain = .45, rate = 1) {
    const buffer = buffers.get(name + '.wav');
    if (!enabled || document.hidden || !buffer) return false;
    const src = context.createBufferSource(), level = context.createGain();
    src.buffer = buffer;
    src.playbackRate.value = rate;
    level.gain.value = gain;
    src.connect(level).connect(bus);
    src.start();
    return true;
  }
  function slider(parent) {
    const label = document.createElement('label');
    label.style.cssText = 'display:flex;align-items:center;gap:12px;margin:16px 0;font-size:16px';
    label.innerHTML = 'BGM <input aria-label="BGM音量" type="range" min="0" max="100" style="min-width:0;flex:1"><output></output>';
    const input = label.querySelector('input'), display = label.querySelector('output');
    input.value = volume;
    display.value = volume + '%';
    input.oninput = () => {
      volume = Number(input.value);
      display.value = volume + '%';
      if (context && volume) load(files[0]);
      levels();
      try { localStorage.setItem(key, volume); } catch {}
    };
    parent.before(label);
  }
  return {start, play, files, slider, mute(off) { enabled = !off; levels(); }};
}
