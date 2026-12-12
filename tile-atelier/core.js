(function (root) {
  "use strict";
  const VERSION = 1,
    MAX = { maps: 8, events: 96, art: 20, w: 20, h: 16 },
    SIZE = 48348,
    KINDS = {
      talk: 1,
      sign: 2,
      chest: 3,
      door: 4,
      heal: 5,
      shop: 6,
      battle: 7,
      switch: 8,
      trade: 9,
      clear: 10,
    };
  const LABEL = {
    talk: "話す",
    sign: "看板・調べる",
    chest: "宝箱",
    door: "ドア・ワープ",
    heal: "回復",
    shop: "お店",
    battle: "戦い",
    switch: "スイッチ",
    trade: "渡す・受け取る",
    clear: "クリア",
  };
  const PALETTE = [
    ["影", "#1b2530"],
    ["深い森", "#264a41"],
    ["こげ茶", "#563741"],
    ["海の青", "#3056a4"],
    ["葉の緑", "#397654"],
    ["赤茶", "#9b523a"],
    ["若葉", "#6ba655"],
    ["夕焼け", "#ed7548"],
    ["水色", "#64afd3"],
    ["紫", "#9b80c5"],
    ["土の色", "#cba575"],
    ["明るい葉", "#a1cd6d"],
    ["山吹色", "#ffd666"],
    ["肌色", "#ffd5a1"],
    ["うす空色", "#bfefe9"],
    ["白", "#fff5d9"],
  ];
  const clone = (o) => JSON.parse(JSON.stringify(o)),
    I = (v, n = 0) => (Number.isFinite(Number(v)) ? Math.trunc(Number(v)) : n);
  const key = () =>
    globalThis.crypto?.randomUUID?.() ??
    "p" + Date.now().toString(36) + Math.random().toString(36).slice(2);
  function quant(hex) {
    const a = parseInt(hex.slice(1), 16);
    return ((a >> 19) & 31) | (((a >> 11) & 31) << 5) | (((a >> 3) & 31) << 10);
  }
  function paint(name, solid, fn) {
    return {
      name,
      solid,
      pixels: Array.from({ length: 256 }, (_, i) => fn(i % 16, i >> 4) & 15),
    };
  }
  // Sixteen-colour, 16 × 16 drawing sheets for newly created games.
  function baseArt() {
    let seed = 31;
    const random = (n) => (seed = (seed * 16807) % 2147483647) % n;
    const sheet = (name, solid, bg, rows = [], y = 0) =>
      paint(name, solid, (x, j) => {
        const r = rows[j - y] || "",
          c = r[x - Math.floor((16 - r.length) / 2)];
        return c && c !== "."
          ? parseInt(c, 16)
          : typeof bg === "function"
            ? bg(x, j)
            : bg;
      });
    const grass = () => (random(90) < 2 ? 4 : random(80) < 2 ? 11 : 6);
    function person(name, hair, coat) {
      const front = [
        "....2222222",
        "...277777772",
        "..27ccc777772",
        "..27777777552",
        ".2555555555552",
        "..255dddddd52",
        "..25d2dddd2d2",
        "..2ddddddddd2",
        "...25ddddd52",
        "..228cccc8822",
        ".28f8333388f82",
        ".2d883cc388dd2",
        "..22333333222",
        "...22222222",
        "...2552.2552",
        "...2222.2222",
      ];
      const back = [
        ...front.slice(0, 5),
        "..25555555552",
        "..25555555552",
        "..25555555552",
        "...222555222",
        "..288cccc8882",
        ".28f8255528f82",
        ".2d882aca28dd2",
        "..22325552322",
        ...front.slice(13),
      ];
      const left = [
        ".....222222....",
        "....27777772...",
        "...2ccc777772..",
        "..27777777552..",
        ".255555555552..",
        "...2dddd55552..",
        "...2d2dd5d552..",
        "..2dddddd552...",
        "...25ddd2222...",
        "....2cc888252..",
        "....238ff8252..",
        "....238dd8252..",
        "....23333222...",
        "....2222222....",
        "....2552252....",
        "....2222222....",
      ];
      const right = left.map((r) => [...r].reverse().join(""));
      const draw = (rows) =>
        sheet(
          name,
          false,
          0,
          rows.map((r) => r.replaceAll("7", hair).replaceAll("8", coat)),
        );
      const figure = draw(front);
      figure.frames = [left, right, back, front].flatMap((rows, dir) => {
        const step = rows.slice();
        step.splice(
          13,
          3,
          dir < 2 ? "...222222222..." : "...22222222",
          "...2552..2252..",
          "...222...2222..",
        );
        if (dir === 1)
          step.splice(
            13,
            3,
            ...step.slice(13).map((r) => [...r].reverse().join("")),
          );
        return [draw(rows).pixels, draw(step).pixels];
      });
      return figure;
    }
    return [
      sheet("草地", false, grass, ["..b..", "...b."], 10),
      sheet(
        "道",
        false,
        () => (random(15) ? 13 : 10),
        ["..aaa.....ff", "...a........"],
        5,
      ),
      sheet(
        "水辺",
        true,
        (x, y) =>
          (y + Math.floor(Math.sin((x * Math.PI) / 8) * 1.4)) % 8 === 2 ? 8 : 3,
        ["..eee.........", ".......88....."],
        4,
      ),
      sheet("木", true, grass, [
        "......1111......",
        "....11bbbb11....",
        "...1bbbbbb661...",
        "..1bbbbb666661..",
        ".1bbb6666646641.",
        ".1b666664446641.",
        "1bb6644446666441",
        "1b66644666664441",
        "1666446666444441",
        "1444444444444111",
        ".11144444111111.",
        "...1111552111...",
        ".....125521.....",
        "...4412522144...",
        "..441255522144..",
        "....44444444....",
      ]),
      sheet("家", true, grass, [
        "......2222......",
        ".....27cc72..22.",
        "....27c77772252.",
        "...27c777557252.",
        "..2777755775722.",
        ".27775577755572.",
        "2775577755555572",
        "2222222222222222",
        ".25dddddddddd52.",
        ".2fff2222f333f2.",
        ".2fdf2552f383f2.",
        ".2fff2552f333f2.",
        ".2fdf25c2f555f2.",
        ".2fff2552fffff2.",
        ".22222222222222.",
        "....4aaaaaa4....",
      ]),
      person("リノ", "7", "8"),
      person("ミナ", "5", "9"),
      sheet(
        "宝箱",
        false,
        0,
        [
          "..2222222222..",
          ".2cccccccccc2.",
          "2c7555555557c2",
          "2c7555555557c2",
          "2cccccccccccc2",
          "22222cffc22222",
          "2c552c22c255c2",
          "2c552cccc255c2",
          "2c5555555555c2",
          "22222222222222",
        ],
        4,
      ),
      sheet(
        "木の札",
        false,
        0,
        [
          "222222222222",
          "2caaaaaaaa52",
          "2a55555555a2",
          "2aaaaaaaaaa2",
          "2a555555aaa2",
          "255555555552",
          "222222222222",
          "252",
          "252",
          "252",
          "222",
        ],
        4,
      ),
      sheet(
        "出入口",
        false,
        0,
        [
          "....222222....",
          "..22aaaaaa22..",
          ".2aa222222aa2.",
          "2aa20000002aa2",
          "2a2000000002a2",
          "2a2000000002a2",
          "22200000000222",
          "2a2000000002a2",
          "2a2000000002a2",
          "2a2000000002a2",
          "22200000000222",
          "2a2000000002a2",
          "2a2000000002a2",
          "222aaaaaaaa222",
        ],
        2,
      ),
      sheet("石だたみ", false, (x, y) =>
        x === 0 || y === 0 ? 1 : random(13) ? 8 : 14,
      ),
      sheet("石のかべ", true, (x, y) =>
        y % 4 === 0 || (x + 4 * (y >> 2)) % 8 === 0 ? 0 : y % 4 === 1 ? 5 : 2,
      ),
      sheet(
        "花",
        false,
        grass,
        [
          "...ff.....",
          "..fcff....",
          "...ff...77",
          "....4..7c7",
          "..b.4...7.",
          "...44..4..",
          "....444b..",
          "....44....",
        ],
        4,
      ),
      sheet(
        "小石のまもの",
        false,
        0,
        [
          "....0000....",
          "..00888800..",
          ".08ee888880.",
          "08ee88888330",
          "088088880830",
          "088f8888f830",
          "038888888330",
          "003333333300",
          ".0000000000.",
        ],
        5,
      ),
    ];
  }
  function makeMap(name, w = 15, h = 10, base = 0) {
    return { name, w, h, tiles: Array(w * h).fill(base) };
  }
  function evt(m, x, y, kind, title, text, sprite = 255, extra = {}) {
    return {
      id: key(),
      m,
      x,
      y,
      kind,
      title,
      text,
      sprite,
      look: 3,
      condition: 0,
      arg: 0,
      a: 255,
      b: 0,
      c: 0,
      cash: 0,
      other: "",
      ...extra,
    };
  }
  function fresh(blank = false) {
    const p = {
      version: 1,
      id: key(),
      title: blank ? "あたらしい ぼうけん" : "こもれびの ひみつ",
      heroName: "リノ",
      intro: "みちを あるこう。 A て゛ はなす。",
      art: baseArt(),
      palette: clone(PALETTE),
      hero: 5,
      spawn: { m: 0, x: 2, y: 5 },
      maps: [makeMap("こもれびの むら")],
      events: [],
      items: [{ name: "はなの かき゛" }],
      updated: Date.now(),
      stage: 1,
    };
    if (blank) return TileAdventure.extend(p);
    const m = p.maps[0];
    for (let y = 0; y < m.h; y++)
      for (let x = 0; x < m.w; x++) {
        let t = 0;
        if (!x || !y || x === 14 || y === 9) t = 3;
        else if (y === 5 || (x === 9 && y > 3 && y < 8)) t = 1;
        else if (y > 6 && x < 5) t = 2;
        else if (y === 2 && [3, 6, 11].includes(x)) t = 4;
        else if (
          (y === 2 && [4, 8, 10, 13].includes(x)) ||
          (y === 7 && [6, 12].includes(x))
        )
          t = 3;
        else if ((y === 3 && [3, 6, 11].includes(x)) || (x === 11 && y === 4))
          t = 1;
        else if ((x * 9 + y * 7) % 19 === 0) t = 12;
        m.tiles[y * 15 + x] = t;
      }
    const c = makeMap("みと゛りの ほこら", 15, 10, 10);
    for (let y = 0; y < 10; y++)
      for (let x = 0; x < 15; x++)
        if (
          !x ||
          !y ||
          x === 14 ||
          y === 9 ||
          (y === 4 && x >= 3 && x <= 10 && x !== 7)
        )
          c.tiles[y * 15 + x] = 11;
    p.maps.push(c);
    p.events = [
      evt(
        0,
        3,
        5,
        "talk",
        "ミナ",
        "おはよう、リノ！\nたからは゛こを あけてね。\nかき゛か゛ あれは゛ おくに いけるよ。",
        6,
      ),
      evt(
        0,
        7,
        4,
        "sign",
        "きの ふた゛",
        "みき゛は ほこら。\nA て゛ しらへ゛る。",
        8,
      ),
      evt(0, 9, 6, "chest", "たからは゛こ", "はなの かき゛を みつけた！", 7, {
        a: 0,
        cash: 5,
        other: "もう なにもない。",
      }),
      evt(0, 13, 5, "door", "ほこらの とひ゛ら", "", 9, {
        a: 1,
        b: 2,
        c: 5,
        condition: 1,
        arg: 0,
        other: "かき゛か゛ ひつようた゛。",
      }),
      evt(1, 1, 5, "door", "むらへ", "", 9, { a: 0, b: 12, c: 5 }),
      evt(1, 7, 6, "sign", "いしの ふた゛", "はなを みつけたら A。", 8),
      evt(
        1,
        7,
        2,
        "clear",
        "ひかりの はな",
        "ひかりの はなを みつけた！\nおめて゛とう、リノ。",
        7,
      ),
    ];
    return TileAdventure.starter(p, { evt });
  }
  function jtext(s, cap = 179) {
    const out = [],
      bad = new Set();
    for (const ch of String(s ?? "")) {
      let set = Object.hasOwn(TILE_FONT.codes, ch)
        ? ch
        : ch
            .normalize("NFD")
            .replaceAll("\u3099", "゛")
            .replaceAll("\u309a", "゜");
      for (const c of set) {
        const code = TILE_FONT.codes[c];
        if (code === undefined) {
          bad.add(ch);
          out.push(63);
        } else out.push(code);
      }
    }
    return {
      bytes: out.slice(0, cap),
      bad: [...bad],
      overflow: out.length > cap,
    };
  }
  function verify(p) {
    const out = [],
      err = (label, reason) => out.push({ label, reason });
    if (
      !p ||
      p.version !== 1 ||
      !Array.isArray(p.maps) ||
      !Array.isArray(p.art) ||
      !Array.isArray(p.events) ||
      !p.spawn ||
      !Array.isArray(p.palette)
    )
      return [
        { label: "作品", reason: "読み込める作品の形式ではありません。" },
      ];
    const text = (label, s, len) => {
      const t = jtext(s, len);
      if (t.bad.length) err(label, "使えない文字：" + t.bad.join(" "));
      if (t.overflow)
        err(label, "文字が多すぎます。上限は " + len + " 字分です。");
    };
    if (!String(p.title ?? "").trim()) err("作品", "題名を入れてください。");
    text("題名", p.title, 27);
    text("はじめの文", p.intro, 111);
    if (
      !p.art.length ||
      p.art.length > MAX.art ||
      p.art.some(
        (a) =>
          !Array.isArray(a.pixels) ||
          a.pixels.length !== 256 ||
          a.pixels.some((c) => !Number.isInteger(c) || c < 0 || c > 15),
      )
    )
      err("絵", "絵は16×16・20枚までです。");
    if (
      p.palette.length !== 16 ||
      p.palette.some((c) => !/^#[0-9a-f]{6}$/i.test(c[1]))
    )
      err("色", "16色のパレットを選んでください。");
    if (!Number.isInteger(p.hero) || p.hero < 0 || p.hero >= p.art.length)
      err("主人公", "主人公の絵を選んでください。");
    if (!p.maps.length || p.maps.length > MAX.maps)
      err("マップ", "マップは1〜8枚にしてください。");
    const space = (m, x, y) => {
      const map = p.maps[m];
      return (
        !!map &&
        [x, y, m].every(Number.isInteger) &&
        x >= 0 &&
        y >= 0 &&
        x < map.w &&
        y < map.h
      );
    };
    for (const m of p.maps)
      if (
        ![m.w, m.h].every(Number.isInteger) ||
        m.w < 3 ||
        m.h < 3 ||
        m.w > MAX.w ||
        m.h > MAX.h ||
        !Array.isArray(m.tiles) ||
        m.tiles.length !== m.w * m.h ||
        m.tiles.some((c) => !Number.isInteger(c) || c < 0 || c >= p.art.length)
      )
        err(m.name || "マップ", "マップの大きさかタイルが正しくありません。");
    function walkable(m, x, y) {
      return (
        space(m, x, y) && !p.art[p.maps[m].tiles?.[y * p.maps[m].w + x]]?.solid
      );
    }
    if (!walkable(p.spawn.m, p.spawn.x, p.spawn.y))
      err("開始位置", "通れるマスに開始位置を置いてください。");
    if (p.events.length > MAX.events) err("出来事", "出来事は96個までです。");
    const seen = new Set();
    for (const e of p.events) {
      const label = e.title || LABEL[e.kind] || "出来事",
        pos = [e.m, e.x, e.y].join("/");
      if (!space(e.m, e.x, e.y)) err(label, "出来事の場所がマップの外です。");
      if (seen.has(pos)) err(label, "同じマスに別の出来事が置かれています。");
      seen.add(pos);
      if (!KINDS[e.kind]) err(label, "この版ではまだ使えない出来事です。");
      if (e.kind === "door" && !walkable(e.a, e.b, e.c))
        err(label, "行き先を通れるマスに指定してください。");
      if (
        e.kind === "chest" &&
        e.a !== 255 &&
        (e.a < 0 || e.a >= p.items?.length)
      )
        err(label, "宝箱の中身を選んでください。");
      if (
        !Number.isInteger(e.sprite) ||
        e.sprite < 0 ||
        (e.sprite !== 255 && e.sprite >= p.art.length)
      )
        err(label, "絵を選び直してください。");
      if (
        (e.condition === 1 && (e.arg < 0 || e.arg >= p.items?.length)) ||
        (e.condition === 2 && (e.arg < 0 || e.arg >= p.events.length))
      )
        err(label, "条件の対象を選んでください。");
      if (
        (e.kind === "talk" || e.kind === "sign") &&
        !String(e.text ?? "").trim()
      )
        err(label, "文章を入れてください。");
      text(label + "の名前", e.title, 23);
      text(label + "の文章", e.text, 179);
      text(label + "の別の文章", e.other, 179);
    }
    return [
      ...out,
      ...TileAdventure.verify(TileAdventure.extend(p), { jtext }),
    ];
  }
  function pack(p, engine, cartridge = false) {
    const issues = verify(p);
    if (issues.length) throw Error(issues[0].label + "：" + issues[0].reason);
    // 32KiB engine followed by uncompressed fixed-alignment project data.
    const out = new Uint8Array(
      2 ** Math.ceil(Math.log2(32768 + SIZE + TileAdventure.SIZE)),
    );
    out.fill(255);
    out.set(engine, 0);
    out.fill(0, 32768, 32768 + SIZE + TileAdventure.SIZE);
    // The supplied engine has a GBA boot header. Keep it only for cartridge exports.
    if (!cartridge) out.fill(0, 4, 160);
    else if (
      engine.length < 192 ||
      out[0xb2] !== 0x96 ||
      out[4] !== 0x24 ||
      out[159] !== 7
    )
      throw Error("実機用の起動データを確認できません。");
    const hd = new DataView(out.buffer),
      o = 32768;
    hd.setUint32(o, 0x314c5441, true);
    const tx = (addr, s, max) => out.set(jtext(s, max).bytes, addr);
    tx(o + 4, p.title, 27);
    tx(o + 32, p.intro, 111);
    out.set(
      [
        p.spawn.m,
        p.spawn.x,
        p.spawn.y,
        p.hero,
        p.maps.length,
        p.events.length,
        p.art.length,
        0,
      ],
      o + 144,
    );
    p.palette.forEach((x, i) =>
      hd.setUint16(o + 152 + i * 2, quant(x[1]), true),
    );
    p.art.forEach((a, i) => {
      out[o + 184 + i] = +a.solid;
      out.set(a.pixels, o + 204 + i * 256);
    });
    p.maps.forEach((m, i) => {
      const z = o + 5324 + i * 322;
      out.set([m.w, m.h], z);
      for (let y = 0; y < m.h; y++)
        out.set(m.tiles.slice(y * m.w, (y + 1) * m.w), z + 2 + y * 20);
    });
    p.events.forEach((e, i) => {
      const z = o + 7900 + i * 400;
      out.set(
        [
          e.m,
          e.x,
          e.y,
          KINDS[e.kind],
          e.sprite,
          e.look,
          e.a,
          e.b,
          e.c,
          e.d ?? 0,
          e.condition ?? 0,
          e.arg ?? 0,
        ],
        z,
      );
      hd.setUint16(z + 12, Math.min(65535, Math.max(0, e.cash ?? 0)), true);
      tx(z + 16, e.title, 23);
      tx(z + 40, e.text, 179);
      tx(z + 220, e.other, 179);
    });
    TileAdventure.encode(p, out, o + SIZE, tx);
    TILE_FONT.rows.forEach((line, i) => out.set(line, o + 46300 + i * 8));
    let sum = 0x19;
    for (let i = 0xa0; i <= 0xbc; i++) sum += out[i];
    out[0xbd] = -sum & 255;
    return out;
  }
  function play(p, checkpoint = null) {
    return checkpoint
      ? { ...TileAdventure.state(p, {}), ...clone(checkpoint) }
      : TileAdventure.state(p, {
          m: p.spawn.m,
          x: p.spawn.x,
          y: p.spawn.y,
          dir: "down",
          items: {},
          done: {},
          dialog: "",
          clear: false,
        });
  }
  const DIRECTION = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };
  function hit(p, state, command) {
    const s = state;
    const at = (x, y) =>
        p.events.find((e, i) => e.m === s.m && e.x === x && e.y === y),
      allowed = (e) =>
        !e.condition ||
        (e.condition === 1 && s.items[e.arg]) ||
        (e.condition === 2 && s.done[p.events[e.arg]?.id]);
    function use(e) {
      if (!e) return;
      if (!allowed(e)) {
        s.dialog = e.other;
        return;
      }
      const index = p.events.indexOf(e);
      if (TileAdventure.act(p, s, e, index, true)) return;
      if (index === p.finishEvent) s.finishAfter = true;
      if (e.kind === "door") {
        const m = p.maps[e.a];
        if (!m || e.b < 0 || e.b >= m.w || e.c < 0 || e.c >= m.h) {
          s.dialog = "行き先が設定されていません。";
          return;
        }
        s.m = e.a;
        s.x = e.b;
        s.y = e.c;
        s.done[e.id] = true;
        if (s.finishAfter) {
          s.clear = true;
          s.finishAfter = false;
        }
        return;
      }
      if (["chest", "battle"].includes(e.kind) && s.done[e.id]) {
        s.dialog = e.other;
        return;
      }
      if (e.kind === "chest") {
        if (e.a !== 255) s.items[e.a] = Math.min(99, (s.items[e.a] ?? 0) + 1);
        s.cash = Math.min(65535, s.cash + e.cash);
        s.lastSfx = 2;
      }
      s.done[e.id] = true;
      s.dialog = e.text;
      if (e.kind === "clear") s.clear = true;
    }
    s.lastSfx = 0;
    if (s.dialog) {
      if (command === "a" || command === "b") {
        s.dialog = "";
        if (s.lose) {
          s.lose = false;
          s.hp = p.hp;
          Object.assign(s, s.cp);
          s.cash = Math.floor(s.cash / 2);
        }
        if (s.finishAfter) {
          s.clear = true;
          s.finishAfter = false;
        }
      }
      return s;
    }
    if (s.clear) return s;
    if (s.ui) {
      TileAdventure.battleIn(p, s, command);
      return s;
    }
    if (command === "b") {
      TileAdventure.menu(s);
      return s;
    }
    if (command === "a") {
      const [dx, dy] = DIRECTION[s.dir];
      use(at(s.x + dx, s.y + dy) || at(s.x, s.y));
      return s;
    }
    if (!DIRECTION[command]) return s;
    s.dir = command;
    const [dx, dy] = DIRECTION[command],
      x = s.x + dx,
      y = s.y + dy,
      m = p.maps[s.m];
    if (x < 0 || y < 0 || x >= m.w || y >= m.h) return s;
    const e = at(x, y);
    if (e?.kind === "door" && allowed(e)) {
      use(e);
      return s;
    }
    if (
      !p.art[m.tiles[y * m.w + x]].solid &&
      (!e ||
        e.sprite === 255 ||
        (["chest", "battle"].includes(e.kind) && s.done[e.id]))
    ) {
      s.x = x;
      s.y = y;
      s.frame ^= 1;
      s.turn++;
      const mapRules = p.maps[s.m];
      if (mapRules.encounter !== 255 && s.turn % mapRules.stepRate === 0) {
        const e = p.events[mapRules.encounter];
        if (e?.kind === "battle")
          TileAdventure.act(p, s, e, mapRules.encounter, true, true);
      }
    }
    return s;
  }
  root.TileCore = {
    VERSION,
    MAX,
    SIZE,
    KINDS,
    LABEL,
    PALETTE,
    evt,
    fresh,
    clone,
    play,
    hit,
    pack,
    verify,
    makeMap,
    jtext,
    quant,
    key,
    I,
  };
})(globalThis);
