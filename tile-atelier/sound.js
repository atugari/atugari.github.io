/* Original single-note patterns. Preview is started only by explicit interaction. */
(function (root) {
  let ctx = null,
    timer = 0,
    now = 0,
    note = 0,
    muted = false;
  const start = () => {
    const AC = root.AudioContext || root.webkitAudioContext;
    if (!AC) return null;
    ctx ??= new AC();
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    return ctx;
  };
  function beep(freq, len, vol = 0.045, wave = "square") {
    if (!ctx || muted || !freq) return;
    const o = ctx.createOscillator(),
      g = ctx.createGain(),
      t = ctx.currentTime;
    o.type = wave;
    o.frequency.value = freq;
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.018);
    g.gain.exponentialRampToValueAtTime(0.001, t + len);
    o.connect(g).connect(ctx.destination);
    o.start();
    o.stop(t + len + 0.02);
  }
  function stop() {
    clearInterval(timer);
    timer = 0;
    now = 0;
  }
  function theme(n) {
    if (n === now && timer) return;
    stop();
    if (!n || muted || !ctx) return;
    now = n;
    note = 0;
    const tick = () => {
      const m = TileAdventure.melodies[n];
      if (m && !document.hidden)
        beep(m[note++ % m.length], n >= 3 ? 0.12 : 0.19, 0.035);
    };
    tick();
    timer = setInterval(tick, n >= 3 ? 166 : 265);
  }
  function custom(o) {
    if (!ctx || muted) return;
    const osc = ctx.createOscillator(),
      gain = ctx.createGain(),
      now = ctx.currentTime;
    const duty = [0.125, 0.25, 0.5, 0.75][o.wave],
      re = new Float32Array(17),
      im = new Float32Array(17);
    for (let i = 1; i < 17; i++) {
      re[i] = (2 * Math.sin(2 * Math.PI * i * duty)) / (Math.PI * i);
      im[i] = (2 * (1 - Math.cos(2 * Math.PI * i * duty))) / (Math.PI * i);
    }
    osc.setPeriodicWave(ctx.createPeriodicWave(re, im));
    osc.frequency.value = o.hz;
    gain.gain.setValueAtTime(0.045, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + o.ms / 1000);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(now + o.ms / 1000 + 0.01);
  }
  root.TileSound = {
    custom,
    start,
    stop,
    theme,
    effect(n, style) {
      beep(
        n === 2 ? 660 : 350,
        0.12,
        0.075,
        style === 2 ? "triangle" : "square",
      );
    },
    mute(v) {
      muted = v;
      if (v) stop();
    },
  };
})(globalThis);
