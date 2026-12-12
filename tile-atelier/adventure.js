/* Stage 2 adventure schema. Older ATL1 projects upgrade in-memory on opening. */
(function (root) {
  "use strict";
  const MAGIC = 0x32585441,
    SIZE = 37564,
    X = 48348,
    paletteSfx = ["なし","ひびき","きらめき","自作","木琴","水しずく","小さなベル","レトロ","宇宙船","妖精","からくり","クリスタル","和の鈴","重低音"],
    music = ["なし","こもれび","いしのみち","たたかい","とりで","潮風の港","星降る湖","お祭り広場","霧の森","砂の遺跡","雪あかり","雲の上へ","夜の酒場","からくり工房","追いつめろ","竜の王座","旅の終わり"];
  const keys = ["left", "right", "up", "down"],
    inventoryLabels = ["使うとなくなる", "大事な物", "装備"];
  const melodies = [[16,0,36,45,41,43,36,38,41,43,60,64,67,69,0,67,64,62,64,60,0,64,67,0,64,62,65,69,0,72,69,0,67,65,62,0,64,67,0,62,0,0,72,64,67,0,69,67,0,64,62,67,0,71,62,0,64,67,65,69,0,72,69,67,65,62,64,62,0,71,60,0,0,0],[19,1,33,41,43,40,33,40,38,40,57,0,0,60,64,0,60,59,65,0,0,0,60,0,59,57,67,59,0,62,0,59,67,0,64,0,0,0,59,0,0,0,69,0,0,67,64,0,60,57,64,59,0,60,0,0,59,57,62,65,0,0,64,60,0,62,59,0,0,0,57,0,0,0],[9,2,38,46,48,38,46,43,45,38,62,65,69,0,69,65,67,69,70,74,0,69,70,74,70,69,72,67,64,0,72,67,69,64,74,65,69,0,65,64,62,65,70,74,0,76,74,70,69,65,67,70,0,74,70,67,65,64,69,64,69,72,0,76,69,64,74,0,69,65,62,0,65,69],[11,3,31,38,31,39,41,39,36,38,55,62,57,62,0,58,55,62,65,57,62,65,0,60,57,62,67,62,55,62,0,58,62,55,63,58,67,63,0,62,58,63,69,65,60,65,0,57,60,65,67,63,62,58,0,55,58,63,60,63,67,63,0,60,58,57,62,0,57,62,0,65,62,0],[14,4,38,43,45,38,47,42,43,45,66,0,69,62,0,66,69,71,74,0,71,67,0,74,71,67,73,0,69,64,76,0,73,69,74,0,0,69,0,66,64,62,71,74,0,71,74,0,69,66,73,69,66,0,69,0,66,64,67,0,71,74,67,0,66,64,69,64,0,73,62,0,0,0],[23,1,35,40,44,42,37,40,42,35,66,0,0,0,63,0,61,0,59,0,68,0,0,0,64,0,63,0,0,0,71,0,68,66,61,0,0,0,0,0,0,0,64,0,0,0,68,0,71,0,66,0,63,0,0,0,70,0,73,0,0,0,70,0,66,61,59,0,0,0,0,0,0,0],[10,4,41,46,41,48,46,48,41,41,72,72,69,72,0,74,77,65,74,74,70,74,0,77,74,70,72,72,69,72,0,77,69,65,67,67,72,72,0,76,72,67,70,74,77,74,0,70,77,74,72,72,76,72,0,79,67,72,77,69,72,74,0,72,69,65,69,0,67,65,0,65,0,0],[18,1,36,41,38,44,41,43,46,36,63,67,0,0,72,0,0,70,68,65,0,0,60,0,0,0,62,65,0,0,68,0,0,65,63,60,0,0,68,0,0,0,72,65,0,0,68,0,0,72,70,67,0,0,62,0,0,67,65,62,0,0,70,0,0,62,63,60,0,0,0,0,0,0],[13,3,33,34,33,34,40,38,34,33,57,58,0,64,57,58,61,64,65,62,58,0,65,62,58,57,61,64,0,69,61,57,58,57,62,58,0,65,58,62,65,58,64,0,0,67,64,0,61,58,62,65,0,69,65,62,58,57,58,0,62,58,62,0,58,57,57,0,0,0,64,0,61,58],[20,0,39,48,44,46,43,41,46,39,75,0,74,70,0,0,67,70,72,0,0,67,0,0,63,67,68,0,72,75,0,0,72,68,70,0,0,0,65,0,0,0,74,0,70,67,0,0,70,74,72,0,0,68,0,0,65,68,70,0,74,77,0,0,74,70,75,0,0,0,0,0,0,0],[12,0,41,36,38,43,40,45,41,43,65,69,72,0,69,72,65,0,64,67,72,0,72,67,64,0,62,65,69,0,74,69,65,0,71,67,62,0,67,71,67,0,64,67,71,0,74,71,67,0,69,72,60,0,72,69,67,0,65,69,72,0,74,69,65,62,67,0,0,71,0,72,0,0],[15,4,34,39,36,41,34,41,42,34,61,0,0,65,0,61,58,70,66,0,0,63,0,66,63,58,60,0,0,63,0,66,63,60,65,0,68,60,0,0,65,60,70,0,0,65,0,61,65,58,68,0,0,65,0,60,65,68,66,0,70,66,0,0,65,61,58,0,0,61,0,65,58,0],[10,3,40,40,43,45,48,47,50,40,64,0,67,64,71,0,67,64,76,0,71,64,71,0,67,64,67,0,71,67,74,0,71,67,69,0,72,69,76,0,72,69,72,0,67,72,76,0,72,67,71,0,66,71,74,0,71,66,74,0,69,66,74,0,69,66,76,0,71,67,64,0,67,71],[8,2,35,35,43,43,40,42,45,35,59,66,59,62,66,59,62,66,71,66,59,62,66,59,62,66,67,62,67,71,67,62,67,71,73,67,66,62,67,66,62,67,64,71,64,67,64,71,64,67,66,73,66,69,66,73,66,69,69,64,61,69,64,66,61,69,71,0,66,0,62,0,61,59],[10,2,33,34,33,34,41,40,38,40,69,57,57,64,69,57,57,64,70,58,58,65,70,58,58,65,69,61,64,57,61,69,64,61,70,65,62,58,62,70,65,62,65,65,61,65,69,65,61,65,64,64,58,64,67,64,58,64,62,65,62,69,65,69,62,58,64,0,67,64,58,0,64,58],[18,0,36,40,41,43,36,45,43,36,60,0,64,67,0,72,0,0,71,0,67,64,0,67,0,0,69,0,65,72,0,69,0,0,67,0,0,0,62,0,64,67,72,0,71,67,0,64,0,0,69,0,67,64,0,60,0,0,62,0,67,71,0,74,0,71,72,0,0,0,0,0,0,0]],
    clips = [[[0,2,1,0],[0,2,2,67,72],[0,2,6,60,64,67,72,76,79],[0,2,4,69,72,76,81],[0,2,4,76,63,48,40],[0,2,5,72,67,64,60,55],[0,2,4,55,67,71,79],[0,2,7,62,69,74,78,81,86,90],[0,2,2,64,57],[0,2,5,72,76,79,84,79]],[[1,5,1,0],[1,5,2,67,72],[1,5,6,60,64,67,72,76,79],[1,5,4,69,72,76,81],[1,3,4,76,63,48,40],[1,5,5,72,67,64,60,55],[1,5,4,55,67,71,79],[1,5,7,62,69,74,78,81,86,90],[1,5,2,64,57],[1,5,5,72,76,79,84,79]],[[0,4,2,28,0],[0,4,4,74,79,79,84],[0,4,12,67,72,71,76,74,79,79,84,83,88,86,91],[0,4,8,76,81,79,84,83,88,88,93],[0,2,8,83,88,70,75,55,60,47,52],[0,4,10,79,84,74,79,71,76,67,72,62,67],[0,4,8,62,67,74,79,78,83,86,91],[0,4,14,69,74,76,81,81,86,85,90,88,93,93,98,97,102],[0,4,4,71,76,64,69],[0,4,10,79,84,83,88,86,91,91,96,86,91]],[[0,2,1,0],[0,2,2,67,72],[0,2,6,60,64,67,72,76,79],[0,2,4,69,72,76,81],[0,2,4,76,63,48,40],[0,2,5,72,67,64,60,55],[0,2,4,55,67,71,79],[0,2,7,62,69,74,78,81,86,90],[0,2,2,64,57],[0,2,5,72,76,79,84,79]],[[2,4,2,0,0],[2,4,4,62,0,67,0],[2,4,12,55,0,59,0,62,0,67,0,71,0,74,0],[2,4,8,64,0,67,0,71,0,76,0],[2,2,8,71,0,58,0,43,0,35,0],[2,4,10,67,0,62,0,59,0,55,0,50,0],[2,4,8,50,0,62,0,66,0,74,0],[2,4,14,57,0,64,0,69,0,73,0,76,0,81,0,85,0],[2,4,4,59,0,52,0],[2,4,10,67,0,71,0,74,0,79,0,74,0]],[[1,3,2,28,0],[1,3,4,63,70,68,75],[1,3,12,56,63,60,67,63,70,68,75,72,79,75,82],[1,3,8,65,72,68,75,72,79,77,84],[1,2,8,72,79,59,66,44,51,36,43],[1,3,10,68,75,63,70,60,67,56,63,51,58],[1,3,8,51,58,63,70,67,74,75,82],[1,3,14,58,65,65,72,70,77,74,81,77,84,82,89,86,93],[1,3,4,60,67,53,60],[1,3,10,68,75,72,79,75,82,80,87,75,82]],[[0,6,3,0,0,28],[0,6,4,74,79,0,86],[0,6,8,67,71,74,79,83,86,0,93],[0,6,6,76,79,83,88,0,95],[0,4,6,83,70,55,47,0,54],[0,6,7,79,74,71,67,62,0,69],[0,6,6,62,74,78,86,0,93],[0,6,9,69,76,81,85,88,93,97,0,104],[0,6,4,71,64,0,71],[0,6,7,79,83,86,91,86,0,93]],[[2,3,3,0,0,28],[2,3,4,55,60,0,48],[2,3,8,48,52,55,60,64,67,0,55],[2,3,6,57,60,64,69,0,57],[2,2,6,64,51,36,28,0,28],[2,3,7,60,55,52,48,43,0,31],[2,3,6,43,55,59,67,0,55],[2,3,9,50,57,62,66,69,74,78,0,66],[2,3,4,52,45,0,33],[2,3,7,60,64,67,72,67,0,55]],[[3,3,2,28,0],[3,3,4,55,60,60,65],[3,3,12,48,53,52,57,55,60,60,65,64,69,67,72],[3,3,8,57,62,60,65,64,69,69,74],[3,2,8,64,69,51,56,36,41,28,33],[3,3,10,60,65,55,60,52,57,48,53,43,48],[3,3,8,43,48,55,60,59,64,67,72],[3,3,14,50,55,57,62,62,67,66,71,69,74,74,79,78,83],[3,3,4,52,57,45,50],[3,3,10,60,65,64,69,67,72,72,77,67,72]],[[1,3,2,28,0],[1,3,4,88,76,93,81],[1,3,12,81,69,85,73,88,76,93,81,97,85,100,88],[1,3,8,90,78,93,81,97,85,102,90],[1,2,8,97,85,84,72,69,57,61,49],[1,3,10,93,81,88,76,85,73,81,69,76,64],[1,3,8,76,64,88,76,92,80,100,88],[1,3,14,83,71,90,78,95,83,99,87,102,90,107,95,111,99],[1,3,4,85,73,78,66],[1,3,10,93,81,97,85,100,88,105,93,100,88]],[[0,4,2,0,0],[0,4,4,58,0,63,0],[0,4,12,51,0,55,0,58,0,63,0,67,0,70,0],[0,4,8,60,0,63,0,67,0,72,0],[0,2,8,67,0,54,0,39,0,31,0],[0,4,10,63,0,58,0,55,0,51,0,46,0],[0,4,8,46,0,58,0,62,0,70,0],[0,4,14,53,0,60,0,65,0,69,0,72,0,77,0,81,0],[0,4,4,55,0,48,0],[0,4,10,63,0,67,0,70,0,75,0,70,0]],[[2,5,2,28,0],[2,5,4,67,72,72,77],[2,5,12,60,65,64,69,67,72,72,77,76,81,79,84],[2,5,8,69,74,72,77,76,81,81,86],[2,3,8,76,81,63,68,48,53,40,45],[2,5,10,72,77,67,72,64,69,60,65,55,60],[2,5,8,55,60,67,72,71,76,79,84],[2,5,14,62,67,69,74,74,79,78,83,81,86,86,91,90,95],[2,5,4,64,69,57,62],[2,5,10,72,77,76,81,79,84,84,89,79,84]],[[1,6,3,0,0,28],[1,6,4,69,74,0,79],[1,6,8,62,66,69,74,78,81,0,86],[1,6,6,71,74,78,83,0,88],[1,4,6,78,65,50,42,0,47],[1,6,7,74,69,66,62,57,0,62],[1,6,6,57,69,73,81,0,86],[1,6,9,64,71,76,80,83,88,92,0,97],[1,6,4,66,59,0,64],[1,6,7,74,78,81,86,81,0,86]],[[2,5,2,28,0],[2,5,4,60,48,65,53],[2,5,12,53,41,57,45,60,48,65,53,69,57,72,60],[2,5,8,62,50,65,53,69,57,74,62],[2,3,8,69,57,56,44,41,29,33,28],[2,5,10,65,53,60,48,57,45,53,41,48,36],[2,5,8,48,36,60,48,64,52,72,60],[2,5,14,55,43,62,50,67,55,71,59,74,62,79,67,83,71],[2,5,4,57,45,50,38],[2,5,10,65,53,69,57,72,60,77,65,72,60]]];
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
    if (!p.items.length) p.items.push(item("かぎ"));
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
      item("きの つるぎ", 2, 2, 9),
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
      mk(0, 4, 6, "heal", "やどや", "すっかり げんきに なった。", 6, {
        price: 2,
        other: "おかねが たりない。",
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
      mk(1, 6, 3, "switch", "いしの ぼたん", "おくの とびらを あけた。", 8),
    );
    const gate = p.events.length - 1;
    p.events[6].condition = 2;
    p.events[6].arg = gate;
    p.events[6].other = "ぼたんを おしてね。";
    for (const a of [p.art[5], p.art[6], p.art[13]]) ensureFrames(a);
    return p;
  }
  function verify(p, C) {
    const issues = [];
    const report = (label, reason) => issues.push({ label, reason });
    const validId = (i) => Number.isInteger(i) && i >= 0 && i < p.items.length;
    const validNum = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
    if (![p.musicBoss,p.musicBattle,...p.maps.map(m=>m.music)].every(v=>validNum(v,0,music.length-1)) || !validNum(p.fx,0,paletteSfx.length-1)) report("音","曲や効果音を選び直してください。");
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
        s.dialog = e.other || "おかねが たりない。";
        return true;
      }
      s.cash -= e.price;
      s.hp = p.hp;
      s.cp = { m: s.m, x: s.x, y: s.y };
      s.dialog = e.text;
      finish();
      s.lastSfx = 3;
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
      s.lastSfx = 3;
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
          ? "からだが かいふくした。"
          : "つかえる くすりが ない。";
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
          s.lastSfx = 6;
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
        s.lastSfx = 4;
      } else if (!itemEffect(itemIDs.find((i) => p.items[i].kind === 0)))
        return;
      if (ui.hp <= 0) {
        s.lastSfx = 7;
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
        s.lastSfx = 5;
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
    clips,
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
