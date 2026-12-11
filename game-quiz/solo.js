/* Solo quiz engine: one player answers the questions alone.
   No opponent, no CPU. Same snapshot shape the arena UI consumes.
   This file makes no network or DOM calls. */
(function (root, build) {
  const api = build();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.SoloQuiz = api;
})(typeof globalThis === "undefined" ? null : globalThis, function () {
  "use strict";
  const LIMIT_MS = 10000;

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
    return { id: q.id, text: q.text, question: q.text, choices: q.choices.slice(), category: q.category };
  }

  function create(questions, options = {}) {
    if (!Array.isArray(questions)) throw new TypeError("問題一覧がありません。");
    const usedText = new Set(), usedIds = new Set();
    const cleanQuestions = questions.map(questionOf).filter(q => {
      if (!q || usedIds.has(q.id) || usedText.has(q.text)) return false;
      usedIds.add(q.id); usedText.add(q.text); return true;
    });
    if (!cleanQuestions.length) throw new RangeError("遊べる問題がありません。");
    const rng = typeof options.rng === "function" ? options.rng : Math.random;
    const clock = typeof options.now === "function" ? options.now : defaultNow;
    const desired = Number.isInteger(options.count) ? options.count : 5;
    const deck = (options.shuffle === false ? cleanQuestions : scramble(cleanQuestions, rng))
      .slice(0, limit(desired, 1, cleanQuestions.length));
    const score = { points: 0, correct: 0 };
    let roundIndex = 0;
    let phase = "ready";
    let beganAt = null, deadlineAt = null, observedAt = null;
    let myAnswer = null, reveal = null;
    const q = () => deck[roundIndex];

    function observe(when) {
      const n = Number.isFinite(when) ? when : Number(clock());
      if (!Number.isFinite(n)) throw new TypeError("無効な時刻です。");
      observedAt = observedAt === null ? n : Math.max(n, observedAt);
      return observedAt;
    }

    function settle(choice, at) {
      const elapsedMs = choice === null ? LIMIT_MS : limit(at - beganAt, 0, LIMIT_MS);
      const correct = choice === q().correctIndex;
      myAnswer = {
        choice, correct, elapsedMs,
        points: correct ? 100 + Math.floor((LIMIT_MS - elapsedMs) / 100) : 0,
        timeout: choice === null
      };
      score.points += myAnswer.points;
      if (correct) score.correct++;
      reveal = {
        correctIndex: q().correctIndex, answers: [{ ...myAnswer }],
        explanation: q().explanation, source: q().source, sourceUrl: q().sourceUrl
      };
      phase = "recap";
    }

    function snapshot() {
      let remain = 0;
      if (phase === "ready") remain = LIMIT_MS;
      else if (phase === "playing") remain = limit(deadlineAt - observedAt, 0, LIMIT_MS);
      return {
        mode: "solo", phase, activePlayer: 0, roundIndex, roundNumber: roundIndex + 1,
        roundCount: deck.length, limitMs: LIMIT_MS, remainingMs: remain,
        question: publicQuestion(q()),
        scores: [{ ...score }, { points: 0, correct: 0 }],
        reveal: reveal ? { ...reveal, answers: reveal.answers.map(a => ({ ...a })) } : null,
        winner: phase === "finished" ? 0 : null
      };
    }

    function startRound(when) {
      if (phase !== "ready") return snapshot();
      const at = observe(when);
      beganAt = at;
      deadlineAt = at + LIMIT_MS;
      phase = "playing";
      return snapshot();
    }

    function answer(choice, when) {
      if (phase !== "playing" || !Number.isInteger(choice) || choice < 0 || choice >= q().choices.length) return false;
      const at = observe(when);
      if (at >= deadlineAt) { settle(null, deadlineAt); return false; }
      settle(choice, at);
      return true;
    }

    function tick(when) {
      if (phase === "playing") {
        const at = observe(when);
        if (at >= deadlineAt && !myAnswer) settle(null, deadlineAt);
      }
      return snapshot();
    }

    function next() {
      if (phase !== "recap") return snapshot();
      if (roundIndex + 1 >= deck.length) {
        phase = "finished";
        return snapshot();
      }
      roundIndex++;
      phase = "ready";
      beganAt = deadlineAt = null;
      myAnswer = null;
      reveal = null;
      return snapshot();
    }

    return Object.freeze({ isOnline: false, startRound, answer, tick, next, get state() { return snapshot(); } });
  }

  return Object.freeze({ LIMIT_MS, create });
});
