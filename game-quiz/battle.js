/* Pure game engine for the private local quiz. This file makes no network or DOM calls. */
(function (root, build) {
  const api = build();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.QuizBattle = api;
})(typeof globalThis === "undefined" ? null : globalThis, function () {
  "use strict";
  const LIMIT_MS = 10000;
  const RANK_KEY = "tv-quiz-battle-ranking-v1";
  const DAY_MS = 86400000;
  const JST_MS = 9 * 60 * 60000;
  const CPU = Object.freeze({
    quick: Object.freeze({ accuracy: 0.64, early: 1400, late: 8100 }),
    rank: Object.freeze({ accuracy: 0.76, early: 1100, late: 7100 })
  });
  const usableMode = new Set(["quick", "rank", "friend"]);

  function limit(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function defaultNow() {
    return typeof performance === "object" && typeof performance.now === "function" ? performance.now() : Date.now();
  }

  function sample(rng) {
    const value = Number(rng());
    return Number.isFinite(value) ? limit(value, 0, 1 - Number.EPSILON) : 0.5;
  }

  function scramble(list, rng) {
    const pool = list.slice();
    for (let last = pool.length - 1; last > 0; last--) {
      const i = Math.floor(sample(rng) * (last + 1));
      [pool[last], pool[i]] = [pool[i], pool[last]];
    }
    return pool;
  }

  function questionOf(raw, ordinal) {
    if (!raw || typeof raw !== "object") return null;
    const question = raw.question ?? raw.text ?? raw.prompt;
    const listed = raw.choices ?? raw.options;
    if (typeof question !== "string" || !question.trim() || !Array.isArray(listed)) return null;
    if (listed.length < 2 || listed.length > 9 || listed.some(v => typeof v !== "string" || !v.trim())) return null;
    const choices = listed.map(x => x.trim());
    if (new Set(choices).size < choices.length) return null;
    let correctIndex = raw.correctIndex ?? raw.answerIndex ?? raw.correct ?? raw.answer;
    if (typeof correctIndex === "string") correctIndex = choices.indexOf(correctIndex.trim());
    if (!Number.isInteger(correctIndex) || correctIndex < 0 || correctIndex >= choices.length) return null;
    return {
      id: String(raw.id ?? raw.qid ?? ordinal + 1),
      text: question.trim(), choices, correctIndex,
      explanation: typeof raw.explanation === "string" ? raw.explanation.trim() : "",
      category: typeof raw.category === "string" ? raw.category.trim() : "",
      source: typeof raw.source === "string" ? raw.source.trim() : "",
      sourceUrl: typeof raw.sourceUrl === "string" ? raw.sourceUrl.trim() : (typeof raw.sourceURL === "string" ? raw.sourceURL.trim() : "")
    };
  }

  function publicQuestion(q) {
    return { id:q.id, text:q.text, question:q.text, choices:q.choices.slice(), category:q.category };
  }

  function create(questions, options = {}) {
    if (!Array.isArray(questions)) throw new TypeError("問題一覧がありません。");
    const usedText = new Set(), usedIds = new Set();
    const cleanQuestions = questions.map(questionOf).filter(q => {
      if (!q || usedIds.has(q.id) || usedText.has(q.text)) return false;
      usedIds.add(q.id); usedText.add(q.text); return true;
    });
    if (!cleanQuestions.length) throw new RangeError("遊べる問題がありません。");
    const mode = options.mode ?? "quick";
    if (!usableMode.has(mode)) throw new RangeError("不明な遊び方です。");
    const rng = typeof options.rng === "function" ? options.rng : Math.random;
    const clock = typeof options.now === "function" ? options.now : defaultNow;
    const desired = Number.isInteger(options.count) ? options.count : 5;
    const deck = (options.shuffle === false ? cleanQuestions : scramble(cleanQuestions, rng))
      .slice(0,limit(desired, 1, cleanQuestions.length));
    const scores = [{ points: 0, correct: 0 }, { points: 0, correct: 0 }];
    let roundIndex = 0;
    let phase = "ready";
    let activePlayer = 0;
    let beganAt = null, deadlineAt = null, observedAt = null;
    let answers = [null, null], reveal = null, cpu = null, winner = null;
    const q = () => deck[roundIndex];

    function observe(when) {
      const n = Number.isFinite(when) ? when : Number(clock());
      if (!Number.isFinite(n)) throw new TypeError("無効な時刻です。");
      observedAt = observedAt === null ? n : Math.max(n, observedAt);
      return observedAt;
    }

    function makeAnswer(choice, at) {
      const elapsedMs = choice === null ? LIMIT_MS : limit(at - beganAt, 0, LIMIT_MS);
      const correct = choice === q().correctIndex;
      return {
        choice, correct, elapsedMs,
        points: correct ? 100 + Math.floor((LIMIT_MS - elapsedMs) / 100) : 0,
        timeout: choice === null
      };
    }

    function cpuPlan(start) {
      const opts = CPU[mode];
      const wrong = q().choices.map((_, i) => i).filter(i => i !== q().correctIndex);
      const delay = Math.floor(opts.early + sample(rng) * (opts.late - opts.early + 1));
      const choice = sample(rng) < opts.accuracy
        ? q().correctIndex : wrong[Math.floor(sample(rng) * wrong.length)];
      return { choice, at: start + delay };
    }

    function settle() {
      if (answers[0] && answers[1]) {
        for (let i = 0; i < 2; i++) {
          scores[i].points += answers[i].points;
          if (answers[i].correct) scores[i].correct++;
        }
        reveal = {
          correctIndex: q().correctIndex, answers: answers.map(a => ({...a})),
          explanation:q().explanation, source:q().source, sourceUrl:q().sourceUrl
        };
        phase = "recap";
        activePlayer = null;
      } else if (answers[0] && mode === "friend" && activePlayer === 0) {
        phase = "pass";
        activePlayer = 1;
        beganAt = deadlineAt = null;
      } else if (answers[0] && mode !== "friend") {
        phase = "waiting";
        activePlayer = null;
      }
    }

    function sync(at) {
      if (phase !== "playing" && phase !== "waiting") return;
      if (mode !== "friend" && !answers[1] && at >= cpu.at) answers[1] = makeAnswer(cpu.choice, cpu.at);
      if (phase === "playing" && at >= deadlineAt && !answers[activePlayer]) {
        answers[activePlayer] = makeAnswer(null, deadlineAt);
      }
      settle();
    }

    function snapshot() {
      let remain = 0;
      if (phase === "ready" || phase === "pass") remain = LIMIT_MS;
      else if (phase === "playing") remain = limit(deadlineAt - observedAt, 0, LIMIT_MS);
      return {
        mode, phase, activePlayer, roundIndex, roundNumber: roundIndex + 1,
        roundCount: deck.length, limitMs: LIMIT_MS, remainingMs: remain,
        question: publicQuestion(q()), scores: scores.map(a => ({...a})),
        reveal: reveal ? {...reveal, answers: reveal.answers.map(a => ({...a}))} : null,
        winner
      };
    }

    function startRound(when) {
      if (phase !== "ready" && phase !== "pass") return snapshot();
      const at = observe(when);
      beganAt = at;
      deadlineAt = at + LIMIT_MS;
      if (mode !== "friend") cpu = cpuPlan(at);
      phase = "playing";
      return snapshot();
    }

    function answer(choice,when) {
      if (phase !== "playing" || !Number.isInteger(choice) || choice < 0 || choice >= q().choices.length) return false;
      const at = observe(when);
      sync(at);
      if (phase !== "playing" || answers[activePlayer]) return false;
      answers[activePlayer] = makeAnswer(choice, at);
      settle();
      return true;
    }

    function tick(when) {
      if (phase === "playing" || phase === "waiting") sync(observe(when));
      return snapshot();
    }

    function next() {
      if (phase !== "recap") return snapshot();
      if (roundIndex + 1 >= deck.length) {
        phase = "finished";
        winner = scores[0].points === scores[1].points ? "tie" : (scores[0].points > scores[1].points ? 0 : 1);
        return snapshot();
      }
      roundIndex++;
      phase = "ready";
      activePlayer = 0;
      beganAt = deadlineAt = null;
      answers = [null, null];
      reveal = cpu = null;
      return snapshot();
    }

    return Object.freeze({ startRound, answer, tick, next, get state() { return snapshot(); } });
  }

  function rankWeek(at = Date.now()) {
    const dateMs = at instanceof Date ? at.valueOf() : Number(at);
    if (!Number.isFinite(dateMs)) return null;
    const local = new Date(dateMs + JST_MS);
    if (Number.isNaN(local.valueOf())) return null;
    const sinceMonday = (local.getUTCDay() + 6) % 7;
    const midnight = Math.floor((dateMs + JST_MS) / DAY_MS) * DAY_MS;
    const monday = new Date(midnight - sinceMonday * DAY_MS);
    return Number.isNaN(monday.valueOf()) ? null : monday.toISOString().slice(0,10);
  }

  function safeEntry(entry, at) {
    if (!entry || typeof entry !== "object") return null;
    const { points, correct } = entry;
    const n = at === undefined ? entry.at : (at instanceof Date ? at.valueOf() : Number(at));
    if (!Number.isSafeInteger(points) || points < 0 || points > 1000000
        || !Number.isSafeInteger(correct) || correct < 0 || correct > 5000
        || !Number.isFinite(n) || !rankWeek(n)) return null;
    const name = typeof entry.name === "string" ? entry.name.replace(/[\u0000-\u001F\u007F]/g,"").trim().slice(0,22) : "";
    return { name: name || "YOU", points, correct, at:n };
  }

  function rawRank(storage) {
    if (!storage || typeof storage.getItem !== "function") return [];
    try {
      const raw = storage.getItem(RANK_KEY);
      if (!raw || typeof raw !== "string" || raw.length > 200000) return [];
      const all = JSON.parse(raw);
      return Array.isArray(all) ? all.slice(0,150).map(e => safeEntry(e)).filter(Boolean) : [];
    } catch (_) { return []; }
  }

  function sortRank(entries) {
    return entries.sort((a,b) => b.points - a.points || b.correct - a.correct || a.at - b.at);
  }

  function loadRank(storage, at = Date.now()) {
    const week = rankWeek(at);
    if (!week) return [];
    return sortRank(rawRank(storage).filter(e => rankWeek(e.at) === week)).slice(0,20);
  }

  function saveRank(storage, entry, at = Date.now()) {
    const valid = safeEntry(entry, at);
    if (!valid) return {saved:false, entries: loadRank(storage, at)};
    const week = rankWeek(at);
    const list = rawRank(storage);
    const now = sortRank([...list.filter(e => rankWeek(e.at) === week), valid]).slice(0,20);
    const recent = list.filter(e => rankWeek(e.at) !== week && e.at >= valid.at - 56 * DAY_MS)
      .sort((a,b) => b.at-a.at).slice(0,120);
    try {
      storage.setItem(RANK_KEY, JSON.stringify([...now, ...recent]));
      return {saved:true, entries:now};
    } catch (_) {
      return {saved:false, entries:now};
    }
  }

  return Object.freeze({ LIMIT_MS, create, rankWeek, loadRank, saveRank, RANK_KEY });
});
