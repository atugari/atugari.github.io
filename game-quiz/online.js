/* Online play for the game quiz: rank matchmaking, friend matches by code,
   and the shared weekly ranking. Loaded before arena.js.
   When API_BASE is empty the whole module stays inert and the site
   behaves exactly like the offline version. */
(() => {
"use strict";
const API_BASE = window.QUIZ_API_BASE || "";
const LIMIT_MS = 10000;

async function api(method, path, body) {
  const res = await fetch(API_BASE + path, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || ("HTTP " + res.status));
  return data;
}

/* Engine-compatible adapter: same snapshot shape as QuizBattle,
   but the local player is always index 0. */
class OnlineBattle {
  constructor(session, firstState) {
    this.isOnline = true;
    this.matchId = session.matchId;
    this.token = session.token;
    this.mode = session.mode;
    this.srv = firstState;
    this.offset = firstState.serverNow - Date.now();
    this.lastPoll = 0;
    this.polling = false;
    this.nullSentFor = -1;
    this.dead = false;
  }
  serverNow() { return Date.now() + this.offset; }
  async poll() {
    if (this.polling || this.dead) return;
    this.polling = true;
    try {
      const s = await api("GET", "/api/match/state?matchId=" + encodeURIComponent(this.matchId) + "&token=" + encodeURIComponent(this.token));
      this.srv = s;
      this.offset = s.serverNow - Date.now();
      this.lastPoll = Date.now();
    } catch (_) { /* keep the last known state */ }
    this.polling = false;
  }
  snapshot() {
    const s = this.srv, slot = s.slot, other = 1 - slot;
    const mine = s.scores[slot], theirs = s.scores[other];
    let phase, remaining = 0;
    if (s.status === "finished") phase = "finished";
    else if (s.status === "waiting") phase = "ready";
    else if (s.phase === "recap") phase = "recap";
    else if (s.me.answered) phase = "waiting";
    else {
      phase = "playing";
      remaining = Math.max(0, Math.min(LIMIT_MS, s.roundEndsAt - this.serverNow()));
    }
    if (phase === "waiting") remaining = 0;
    const reveal = s.reveal ? {
      correctIndex: s.reveal.correctIndex,
      answers: [s.reveal.answers[slot], s.reveal.answers[other]],
      explanation: s.reveal.explanation, source: s.reveal.source, sourceUrl: s.reveal.sourceUrl
    } : null;
    return {
      mode: this.mode, phase, activePlayer: 0,
      roundIndex: s.round, roundNumber: s.round + 1, roundCount: s.roundCount,
      limitMs: LIMIT_MS, remainingMs: remaining,
      question: s.question || { id: "", text: "対戦相手を待っています。", choices: [], category: "" },
      scores: [{ ...mine }, { ...theirs }],
      reveal,
      winner: s.winner === null || s.winner === undefined ? null : s.winner === "tie" ? "tie" : s.winner === slot ? 0 : 1,
      labels: [s.me.name, s.opponent ? s.opponent.name + (s.opponent.cpu ? "（CPU）" : "") : "相手"],
      waitingText: "相手の回答を待っています。"
    };
  }
  get state() { return this.snapshot(); }
  startRound() { return this.snapshot(); }
  tick() {
    const now = Date.now();
    if (now - this.lastPoll > 500) this.poll();
    const snap = this.snapshot();
    if (snap.phase === "playing" && snap.remainingMs <= 0 && this.nullSentFor !== this.srv.round) {
      this.nullSentFor = this.srv.round;
      api("POST", "/api/match/answer", { matchId: this.matchId, token: this.token, round: this.srv.round, choice: null, elapsedMs: LIMIT_MS })
        .then(() => this.poll()).catch(() => {});
    }
    return snap;
  }
  answer(choice) {
    if (this.srv.status !== "playing" || this.srv.phase !== "answering" || this.srv.me.answered) return false;
    const elapsed = Math.max(0, Math.min(LIMIT_MS, this.serverNow() - this.srv.roundStartedAt));
    this.srv = { ...this.srv, me: { ...this.srv.me, answered: true } };
    api("POST", "/api/match/answer", { matchId: this.matchId, token: this.token, round: this.srv.round, choice, elapsedMs: Math.floor(elapsed) })
      .then(() => this.poll()).catch(() => {});
    return true;
  }
  next() {
    api("POST", "/api/match/next", { matchId: this.matchId, token: this.token }).then(() => this.poll()).catch(() => {});
    return this.snapshot();
  }
}

let wait = null; // {kind, matchId, token, timer}
function stopWait() {
  if (wait && wait.timer) clearInterval(wait.timer);
  wait = null;
}
async function cancelWait() {
  const w = wait;
  stopWait();
  if (w && w.matchId) { try { await api("POST", "/api/match/cancel", { matchId: w.matchId, token: w.token }); } catch (_) {} }
}

const QuizOnline = {
  available: !!API_BASE,
  searching: () => !!wait,

  handles(mode) { return !!API_BASE && mode === "rank"; },

  abandonWaits() { if (wait) cancelWait(); },

  async begin(mode, ctx) {
    if (wait) { await cancelWait(); ctx.status("相手探しをやめました。"); return; }
    ctx.status("対戦相手を探しています…");
    let created;
    try {
      created = await api("POST", "/api/match/quick", { name: ctx.name(), platform: ctx.platform() });
    } catch (_) {
      ctx.status("オンラインに接続できなかったので、CPU対戦に切り替えました。");
      ctx.startLocal();
      return;
    }
    const startedAt = Date.now();
    wait = { kind: "rank", matchId: created.matchId, token: created.token, timer: 0 };
    const check = async () => {
      if (!wait || wait.matchId !== created.matchId) return;
      let s;
      try { s = await api("GET", "/api/match/state?matchId=" + encodeURIComponent(created.matchId) + "&token=" + encodeURIComponent(created.token)); }
      catch (_) { s = null; }
      if (!wait || wait.matchId !== created.matchId) return;
      if (s && s.status === "playing") {
        stopWait();
        ctx.status("");
        ctx.startWithEngine(new OnlineBattle({ matchId: created.matchId, token: created.token, mode: "rank" }, s), "rank");
        return;
      }
      if (Date.now() - startedAt > 9000) {
        await cancelWait();
        ctx.status("相手が見つからなかったので、CPU対戦に切り替えました。");
        ctx.startLocal();
      }
    };
    wait.timer = setInterval(check, 800);
    check();
  },

  async beginFriendCreate(ctx) {
    if (wait) { await cancelWait(); ctx.status("合言葉の対戦をやめました。"); return; }
    let created;
    try {
      created = await api("POST", "/api/match/friend/create", { name: ctx.name(), platform: ctx.platform() });
    } catch (_) { ctx.status("オンラインに接続できませんでした。"); return; }
    ctx.status("合言葉は " + created.code + " です。相手がこの合言葉で入るのを待っています。もう一度押すとやめられます。");
    wait = { kind: "friend", matchId: created.matchId, token: created.token, timer: 0 };
    const check = async () => {
      if (!wait || wait.matchId !== created.matchId) return;
      let s;
      try { s = await api("GET", "/api/match/state?matchId=" + encodeURIComponent(created.matchId) + "&token=" + encodeURIComponent(created.token)); }
      catch (_) { s = null; }
      if (!wait || wait.matchId !== created.matchId) return;
      if (s && s.status === "playing") {
        stopWait();
        ctx.status("");
        ctx.startWithEngine(new OnlineBattle({ matchId: created.matchId, token: created.token, mode: "friend" }, s), "friend");
      }
    };
    wait.timer = setInterval(check, 1000);
    check();
  },

  async beginFriendJoin(ctx, code) {
    let joined;
    try {
      joined = await api("POST", "/api/match/friend/join", { name: ctx.name(), code });
    } catch (_) { ctx.status("その合言葉の対戦が見つかりませんでした。"); return; }
    let s;
    try { s = await api("GET", "/api/match/state?matchId=" + encodeURIComponent(joined.matchId) + "&token=" + encodeURIComponent(joined.token)); }
    catch (_) { ctx.status("オンラインに接続できませんでした。"); return; }
    stopWait();
    ctx.status("");
    ctx.startWithEngine(new OnlineBattle({ matchId: joined.matchId, token: joined.token, mode: "friend" }, s), "friend");
  },

  async fetchRanking() {
    if (!API_BASE) return null;
    try {
      const r = await api("GET", "/api/ranking");
      return Array.isArray(r.entries) ? r.entries : null;
    } catch (_) { return null; }
  },

  async submitScore(name, results) {
    if (!API_BASE) return null;
    try { return await api("POST", "/api/ranking/submit", { name, results }); }
    catch (_) { return null; }
  }
};
window.QuizOnline = QuizOnline;

/* Panel wiring: shown only when an API is configured. */
document.addEventListener("DOMContentLoaded", () => {
  if (!API_BASE) return;
  const panel = document.getElementById("online-panel");
  if (!panel) return;
  panel.hidden = false;
  const status = (t) => { const el = document.getElementById("online-status"); if (el) el.textContent = t; };
  const ctx = window.__quizOnlineCtx;
  document.getElementById("friend-create")?.addEventListener("click", () => { if (ctx) QuizOnline.beginFriendCreate({ ...ctx, status }); });
  document.getElementById("friend-join")?.addEventListener("click", () => {
    if (!ctx) return;
    const code = (document.getElementById("friend-code")?.value || "").trim();
    if (code.length !== 6) { status("合言葉は6文字で入力してください。"); return; }
    QuizOnline.beginFriendJoin({ ...ctx, status }, code);
  });
});
})();
