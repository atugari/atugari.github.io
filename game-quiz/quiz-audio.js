(() => {
  "use strict";

  const storageKey = "pare-quiz-audio-v1";
  const tracks = { home: "menu", battle: "battle", result: "result" };
  const musicLevel = { home: .25, battle: .20, result: .22 };
  const effectLevel = {
    tap: .13, start: .48, ready: .24, correct: .40, wrong: .40,
    warn: .16, "warn-final": .22, timeout: .40, handoff: .25,
    mixed: .40, win: .46, end: .33,
  };
  const prefs = { music: true, effects: true };
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    for (const key of Object.keys(prefs)) {
      if (typeof saved?.[key] === "boolean") prefs[key] = saved[key];
    }
  } catch {}

  const buffers = new Map();
  const activeEffects = new Set();
  let context, music, effects, loop, resume;
  let scene = "home";
  let musicRequest = 0;
  let effectEpoch = 0;
  let paused = false;
  let duckUntil = 0;

  function load(name) {
    if (name === "timeout") name = "wrong";
    if (!buffers.has(name)) {
      const buffer = fetch("./audio/" + name + ".mp3?v=4")
        .then(response => {
          if (!response.ok) throw new Error("Audio unavailable");
          return response.arrayBuffer();
        })
        .then(bytes => context.decodeAudioData(bytes))
        .catch(() => {
          buffers.delete(name);
          return null;
        });
      buffers.set(name, buffer);
    }
    return buffers.get(name);
  }

  function stopMusic() {
    musicRequest += 1;
    if (loop) {
      loop.stop();
      loop = null;
    }
  }

  async function startMusic() {
    const request = ++musicRequest;
    if (!context || !prefs.music || paused || document.hidden) return;
    const buffer = await load(tracks[scene]);
    if (!buffer || request !== musicRequest || context.state !== "running") return;

    loop = context.createBufferSource();
    loop.buffer = buffer;
    loop.loop = true;
    loop.connect(music);
    loop.onended = event => event.target.disconnect();
    const now = context.currentTime;
    music.gain.cancelScheduledValues(now);
    music.gain.setValueAtTime(0, now);
    const level = musicLevel[scene];
    const rampEnd = now + .32;
    music.gain.linearRampToValueAtTime(duckUntil > now ? level * .42 : level, rampEnd);
    if (duckUntil > now) music.gain.setTargetAtTime(level, Math.max(rampEnd, duckUntil), .15);
    loop.start();
  }

  function setScene(nextScene) {
    if (scene === nextScene) return;
    scene = nextScene;
    stopMusic();
    void startMusic();
  }

  function unlock() {
    if (!prefs.music && !prefs.effects) return Promise.resolve(false);
    if (!context) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return Promise.resolve(false);
      try {
        context = new AudioContext();
        music = context.createGain();
        effects = context.createGain();
        music.connect(context.destination);
        effects.connect(context.destination);
      } catch {
        context = null;
        return Promise.resolve(false);
      }
    }

    if (resume) return resume;
    const started = context.state === "running" ? Promise.resolve() : context.resume();
    resume = started.then(() => {
      if (prefs.music && !loop) void startMusic();
      if (prefs.effects) {
        for (const cue of Object.keys(effectLevel)) void load(cue);
      }
      return true;
    }).catch(() => false).finally(() => { resume = null; });
    return resume;
  }

  async function play(cue) {
    if (!context || !prefs.effects || paused || document.hidden || !effectLevel[cue]) return;
    const requested = performance.now();
    const epoch = effectEpoch;
    const buffer = await load(cue);
    if (resume) await resume;
    if (!buffer || epoch !== effectEpoch || document.hidden || context.state !== "running" ||
        performance.now() - requested > 900) return;

    const source = context.createBufferSource();
    const volume = context.createGain();
    source.buffer = buffer;
    volume.gain.value = effectLevel[cue];
    source.connect(volume).connect(effects);
    activeEffects.add(source);
    source.onended = () => {
      activeEffects.delete(source);
      source.disconnect();
      volume.disconnect();
    };
    if (!["tap", "ready", "warn", "warn-final"].includes(cue)) {
      const now = context.currentTime;
      duckUntil = Math.max(duckUntil, now + buffer.duration);
      if (loop) {
        music.gain.cancelScheduledValues(now);
        music.gain.setTargetAtTime(musicLevel[scene] * .42, now, .035);
        music.gain.setTargetAtTime(musicLevel[scene], duckUntil, .15);
      }
    }
    source.start();
  }

  function stopEffects() {
    effectEpoch += 1;
    duckUntil = 0;
    if (loop) {
      const now = context.currentTime;
      music.gain.cancelScheduledValues(now);
      music.gain.setTargetAtTime(musicLevel[scene], now, .035);
    }
    for (const source of activeEffects) source.stop();
    activeEffects.clear();
  }

  function pause() {
    paused = true;
    stopMusic();
    stopEffects();
  }

  function restore() {
    paused = false;
    if (context) void unlock();
  }

  for (const [key, id] of [["music", "bgm-toggle"], ["effects", "se-toggle"]]) {
    const button = document.getElementById(id);
    const paint = () => {
      button.setAttribute("aria-pressed", String(prefs[key]));
      button.querySelector("span").textContent = prefs[key] ? "入り" : "切り";
    };
    paint();
    button.addEventListener("click", () => {
      prefs[key] = !prefs[key];
      try { localStorage.setItem(storageKey, JSON.stringify(prefs)); } catch {}
      paint();
      if (!prefs.music) stopMusic();
      if (!prefs.effects) stopEffects();
      if (key === "effects" && prefs.effects) void unlock().then(() => play("tap"));
      else if (prefs.music) void unlock();
    });
  }

  for (const event of ["pointerdown", "touchend", "keydown", "click"]) {
    document.addEventListener(event, () => {
      if (!context || context.state !== "running") void unlock();
    }, {capture: true, passive: true});
  }

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) pause();
    else restore();
  });
  window.addEventListener("pagehide", pause);
  window.addEventListener("pageshow", event => {
    if (event.persisted) restore();
  });
  window.QuizSound = { setScene, play, unlock };
})();
