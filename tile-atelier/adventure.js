/* Stage 2 adventure schema. Older ATL1 projects upgrade in-memory on opening. */
(function (root) {
  "use strict";
  const MAGIC = 0x32585441,
    SIZE = 37564,
    X = 48348,
    paletteSfx = ["なし", "ひびき", "きらめき", "自作"],
    music = ["なし", "こもれび", "いしのみち", "たたかい", "とりで"];
  const keys = ["left", "right", "up", "down"],
    inventoryLabels = ["使うとなくなる", "大事な物", "装備"];
  const melodies = [
    [0],
    [262, 330, 392, 440, 392, 330, 294, 330],
    [220, 262, 330, 392, 330, 294, 247, 220],
    [330, 392, 523, 392, 349, 440, 523, 440],
    [196, 294, 247, 330, 262, 392, 294, 440],
  ];
  const range = (x, lo, hi, fallback) =>
    Number.isInteger(x) && x >= lo && x <= hi ? x : fallback;
  const item = (name, kind = 1, power = 0, price = 0) => ({
    name,
    kind,
    power,
    price,
  });
  function extend(p) {
    p.stage = 3;
    p.customSfx ??= { hz: 520, ms: 130, wave: 2 };
    p.hp = range(p.hp, 1, 99, 18);
    p.attack = range(p.attack, 1, 30, 4);
    p.startGold = range(p.startGold, 0, 999, 16);
    p.titleArt = range(p.titleArt, 0, p.art.length - 1, p.hero);
    p.clearText ??= "クリア！";
    p.loseText ??= "ひとやすみ して、また いこう。";
    p.musicBattle ??= 3;
    p.musicBoss ??= 4;
    p.fx ??= 1;
    p.landmark ??= [];
    p.cp ??= { ...p.spawn };
    p.finishEvent ??= 255;
    p.items ??= [];
    if (!p.items.length) p.items.push(item("かき゛"));
    p.items = p.items.map((x) => ({ ...item(x.name ?? "しなもの"), ...x }));
    p.maps.forEach((m, i) => {
      m.music ??= i ? 2 : 1;
      m.encounter ??= 255;
      m.stepRate ??= 8;
    });
    p.events.forEach((e) => {
      e.hp ??= 9;
      e.atk ??= 3;
      e.boss ??= false;
      e.sell ??= [];
      e.price ??= 0;
      e.reward ??= 0;
      e.give ??= 255;
      e.take ??= 255;
    });
    return p;
  }
  function newFrame(a, dir, n) {
    if (dir === 3 && n === 0) return a.slice();
    const out = Array(256).fill(0);
    // Start from the drawn figure but provide independent silhouette adjustments for the four directions.
    for (let y = 0; y < 16; y++)
      for (let x = 0; x < 16; x++) {
        const dx = dir === 0 ? -1 : dir === 1 ? 1 : 0;
        const i = y * 16 + x,
          xx = x + dx,
          yy = y - (n && y < 12 ? 1 : 0);
        if (xx < 0 || xx > 15 || yy < 0 || yy > 15) continue;
        let col = a[i];
        if (dir === 2 && [2, 13].includes(col) && y >= 3 && y <= 7) col = 5;
        out[yy * 16 + xx] = col;
      }
    return out;
  }
  function framesFor(a) {
    return Array.from({ length: 8 }, (_, i) =>
      newFrame(a.pixels, i >> 1, i & 1),
    );
  }
  function ensureFrames(a) {
    if (!Array.isArray(a.frames) || a.frames.length !== 8)
      a.frames = framesFor(a);
    return a.frames;
  }
  function starter(p, C) {
    extend(p);
    p.items.push(
      item("くすり", 0, 8, 5),
      item("きの つるき゛", 2, 2, 9),
      item("いしの かけら", 1, 0, 0),
    );
    const maps = p.maps;
    maps[1].encounter = 255;
    const mk = (m, x, y, k, title, text, sprite, extra = {}) => ({
      ...C.evt(m, x, y, k, title, text, sprite),
      ...extra,
    });
    p.events.push(
      mk(0, 6, 4, "shop", "おみせ", "なにを かいますか？", 6, {
        sell: [1, 2],
        other: "また きてね。",
      }),
      mk(0, 4, 6, "heal", "やと゛や", "すっかり け゛んきに なった。", 6, {
        price: 2,
        other: "おかねか゛ たりない。",
      }),
      mk(1, 5, 6, "battle", "いしの まもの", "いしの まものに かった！", 13, {
        hp: 8,
        atk: 2,
        reward: 7,
        give: 3,
      }),
      mk(1, 10, 6, "trade", "こうかん", "かけらを わたした。", 6, {
        take: 3,
        give: 1,
        other: "いしの かけらを もってきて。",
      }),
      mk(1, 6, 3, "switch", "いしの ほ゛たん", "おくの とひ゛らを あけた。", 8),
    );
    const gate = p.events.length - 1;
    p.events[6].condition = 2;
    p.events[6].arg = gate;
    p.events[6].other = "ほ゛たんを おしてね。";
    for (const a of [p.art[5], p.art[6], p.art[13]]) ensureFrames(a);
    return p;
  }
  function verify(p, C) {
    const issues = [];
    const report = (label, reason) => issues.push({ label, reason });
    const validId = (i) => Number.isInteger(i) && i >= 0 && i < p.items.length;
    const validNum = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
    const validText = (s, cap) => {
      const t = C.jtext(s, cap);
      return !t.bad.length && !t.overflow;
    };
    p.art.forEach((a) => {
      if (
        a.frames !== undefined &&
        (!Array.isArray(a.frames) ||
          a.frames.length !== 8 ||
          a.frames.some(
            (f) =>
              !Array.isArray(f) ||
              f.length !== 256 ||
              f.some((x) => !validNum(x, 0, 15)),
          ))
      )
        report(a.name, "4方向それぞれの2コマが正しくありません。");
    });
    if (p.items.length > 16) report("品物", "品物は16個までです。");
    for (const e of p.items)
      if (
        !validText(e.name, 19) ||
        !e.name ||
        !validNum(e.kind, 0, 2) ||
        !validNum(e.power, 0, 99) ||
        !validNum(e.price, 0, 999)
      )
        report(e.name || "品物", "品物の名前・強さ・価格を確認してください。");
    if (!validText(p.loseText, 55) || !validText(p.clearText, 55))
      report(
        "ゲーム設定",
        "ゲームオーバー・クリアの文章は使える文字で55字分までです。",
      );
    for (const key of ["clearText", "loseText"])
      if (!String(p[key]).trim())
        report("ゲーム設定", "クリア・ゲームオーバーの文章を入れてください。");
    const cp = p.cp,
      m = p.maps[cp?.m];
    if (
      !m ||
      !validNum(cp.x, 0, m.w - 1) ||
      !validNum(cp.y, 0, m.h - 1) ||
      p.art[m.tiles[cp.y * m.w + cp.x]].solid
    )
      report("再開地点", "通れるマスを指定してください。");
    if (p.finishEvent !== 255 && !p.events[p.finishEvent])
      report("クリア条件", "対象の出来事がありません。");
    for (const e of p.events) {
      const label = e.title;
      if (
        e.kind === "shop" &&
        (!Array.isArray(e.sell) ||
          !e.sell.length ||
          e.sell.length > 4 ||
          e.sell.some((i) => !validId(i)) ||
          new Set(e.sell).size !== e.sell.length)
      )
        report(label, "お店の品物を1〜4種類、重複なしで選んでください。");
      if (
        e.kind === "battle" &&
        (!validNum(e.hp, 1, 99) ||
          !validNum(e.atk, 1, 30) ||
          !(e.give === 255 || validId(e.give)) ||
          !validNum(e.reward, 0, 999))
      )
        report(label, "敵の体力・つよさ・戦利品を確認してください。");
      if (e.kind === "heal" && !validNum(e.price, 0, 999))
        report(label, "回復の料金は0〜999です。");
      if (
        e.kind === "trade" &&
        (!(e.take === 255 || validId(e.take)) ||
          !(e.give === 255 || validId(e.give)) ||
          (e.take === 255 && e.give === 255))
      )
        report(label, "渡す品物か、受け取る品物を選んでください。");
    }
    p.maps.forEach((m) => {
      if (m.encounter !== 255 && p.events[m.encounter]?.kind !== "battle")
        report(m.name, "歩いて出会う敵に戦いの出来事を選んでください。");
      if (!validNum(m.stepRate, 2, 99))
        report(m.name, "遭遇の間隔は2〜99歩です。");
    });
    return issues;
  }
  function encode(p, out, o, txt) {
    const v = new DataView(out.buffer);
    const f = p.customSfx;
    v.setUint16(o + 37556, f.hz, true);
    out.set([f.ms, f.wave], o + 37558);
    v.setUint32(o, MAGIC, true);
    out.set(
      [
        p.hp,
        p.attack,
        p.titleArt,
        p.musicBattle,
        p.musicBoss,
        p.fx,
        p.cp.m,
        p.cp.x,
        p.cp.y,
        p.finishEvent,
      ],
      o + 4,
    );
    v.setUint16(o + 14, p.startGold, true);
    txt(o + 16, p.loseText, 55);
    txt(o + 72, p.clearText, 55);
    p.items.forEach((i, k) => {
      const j = o + 128 + k * 24;
      out.set([i.kind, i.power], j);
      v.setUint16(j + 2, i.price, true);
      txt(j + 4, i.name, 19);
    });
    p.maps.forEach((m, k) =>
      out.set([m.music, m.encounter, m.stepRate, 0], o + 512 + k * 4),
    );
    p.events.forEach((e, k) => {
      const j = o + 544 + k * 12;
      out.set(
        [e.hp, e.atk, +e.boss, e.give, e.take, e.sell.length, ...e.sell],
        j,
      );
      v.setUint16(j + 10, e.kind === "battle" ? e.reward : e.price, true);
    });
    p.art.forEach((a, i) => {
      const j = o + 1696 + i * 1793;
      const f = Array.isArray(a.frames) ? a.frames : null;
      if (!f) return;
      out[j] = 1;
      for (let k = 0; k < 7; k++) out.set(f[k === 6 ? 7 : k], j + 1 + 256 * k);
    });
  }
  function state(p, s) {
    return {
      ...s,
      hp: p.hp,
      cp: { ...p.cp },
      cash: p.startGold,
      turn: 0,
      frame: 0,
      ui: null,
      lose: false,
      finishAfter: false,
      mute: false,
      lastSfx: 0,
    };
  }
  function act(p, s, e, index, allowed, encounter = false) {
    const add = (i) => {
      if (p.items[i]) s.items[i] = Math.min(99, (s.items[i] ?? 0) + 1);
    };
    function finish() {
      if (!encounter) s.done[e.id] = true;
      if (index === p.finishEvent && !encounter) s.finishAfter = true;
    }
    if (e.kind === "heal") {
      if (s.cash < e.price) {
        s.dialog = e.other || "おかねか゛ たりない。";
        return true;
      }
      s.cash -= e.price;
      s.hp = p.hp;
      s.cp = { m: s.m, x: s.x, y: s.y };
      s.dialog = e.text;
      finish();
      s.lastSfx = 2;
    } else if (e.kind === "shop") {
      s.ui = { mode: "shop", index, cursor: 0 };
    } else if (e.kind === "battle") {
      if (!encounter && s.done[e.id]) {
        s.dialog = e.other || "もう あいては いない。";
        return true;
      }
      s.ui = { mode: "battle", index, hp: e.hp, encounter };
    } else if (e.kind === "switch") {
      finish();
      s.dialog = e.text;
      s.lastSfx = 1;
    } else if (e.kind === "trade") {
      if (s.done[e.id] || (e.take !== 255 && !s.items[e.take])) {
        s.dialog = e.other || "それは もっていない。";
        return true;
      }
      if (e.take !== 255) s.items[e.take]--;
      add(e.give);
      finish();
      s.dialog = e.text;
      s.lastSfx = 2;
    } else return false;
    if (s.finishAfter && !s.dialog) {
      s.clear = true;
      s.finishAfter = false;
    }
    return true;
  }
  function menu(s) {
    s.ui = { mode: "items", cursor: 0 };
  }
  function battleIn(p, s, k) {
    const ui = s.ui,
      e = p.events[ui.index],
      itemIDs = p.items.map((_, i) => i).filter((i) => s.items[i]);
    const itemEffect = (i) => {
      const v = p.items[i];
      if (v?.kind !== 0 || !s.items[i]) return false;
      s.items[i]--;
      s.hp = Math.min(p.hp, s.hp + v.power);
      s.lastSfx = 2;
      return true;
    };
    if (ui.mode === "items") {
      if (k === "b") {
        s.ui = null;
        return;
      }
      if (k === "up") ui.cursor = Math.max(0, ui.cursor - 1);
      if (k === "down")
        ui.cursor = Math.min(Math.max(0, itemIDs.length - 1), ui.cursor + 1);
      if (k === "a") {
        const i = itemIDs[ui.cursor];
        s.dialog = itemEffect(i)
          ? "からた゛か゛ かいふくした。"
          : "つかえる くすりか゛ ない。";
        s.ui = null;
      }
      return;
    }
    if (ui.mode === "shop") {
      if (k === "b") {
        s.ui = null;
        return;
      }
      if (k === "up") ui.cursor = Math.max(0, ui.cursor - 1);
      if (k === "down") ui.cursor = Math.min(e.sell.length - 1, ui.cursor + 1);
      if (k === "a") {
        const i = e.sell[ui.cursor],
          v = p.items[i];
        if (v && s.cash >= v.price && (s.items[i] ?? 0) < 99) {
          s.cash -= v.price;
          s.items[i] = (s.items[i] ?? 0) + 1;
          s.lastSfx = 2;
          s.dialog = "かいました。";
        } else s.dialog = "かえません。";
      }
      return;
    }
    if (ui.mode === "battle" && ["a", "b"].includes(k)) {
      if (k === "a") {
        const armor = Math.max(
          0,
          ...itemIDs.map((i) => (p.items[i].kind === 2 ? p.items[i].power : 0)),
        );
        ui.hp -= p.attack + armor;
        s.lastSfx = 1;
      } else if (!itemEffect(itemIDs.find((i) => p.items[i].kind === 0)))
        return;
      if (ui.hp <= 0) {
        s.cash = Math.min(65535, s.cash + e.reward);
        if (p.items[e.give])
          s.items[e.give] = Math.min(99, (s.items[e.give] ?? 0) + 1);
        if (!ui.encounter) {
          s.done[e.id] = true;
          if (ui.index === p.finishEvent) s.finishAfter = true;
        }
        s.ui = null;
        s.dialog = e.text || "かった！";
        return;
      }
      s.hp = Math.max(0, s.hp - e.atk);
      if (!s.hp) {
        s.ui = null;
        s.lose = true;
        s.dialog = p.loseText;
      }
    }
  }
  root.TileAdventure = {
    MAGIC,
    SIZE,
    X,
    keys,
    paletteSfx,
    music,
    melodies,
    inventoryLabels,
    extend,
    starter,
    ensureFrames,
    verify,
    encode,
    state,
    act,
    battleIn,
    menu,
  };
})(globalThis);
