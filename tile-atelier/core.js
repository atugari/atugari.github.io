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
  const PALETTE = [["影","#15192a"],["墨","#24192b"],["ぶどう","#683141"],["石の青","#526482"],["深緑","#328449"],["赤茶","#bc603b"],["草","#84c669"],["赤","#e34232"],["空色","#6ddbf3"],["銀","#919eb8"],["土","#eaa56c"],["若葉","#529e4a"],["金","#ffbe46"],["肌色","#ffd797"],["霧","#c0cbdc"],["白","#fff7e6"]];
  const clone = (o) => JSON.parse(JSON.stringify(o)),
    I = (v, n = 0) => (Number.isFinite(Number(v)) ? Math.trunc(Number(v)) : n);
  const key = () =>
    globalThis.crypto?.randomUUID?.() ??
    "p" + Date.now().toString(36) + Math.random().toString(36).slice(2);
  function quant(hex) {
    const a = parseInt(hex.slice(1), 16);
    return ((a >> 19) & 31) | (((a >> 11) & 31) << 5) | (((a >> 3) & 31) << 10);
  }
  // Indexed CC0 sprites (Kenney and Shade). See the in-app credits.
  function baseArt() {
    return [
      ["草地",false,"66666666666666666666666666666666666666666666666666bb6bb6666666666666b666666666666666666666666666666666b6b66666666666666b6666666666666666666666666666666666666666666666666666666666666666666666666b6b66666666666666b6666666bb6bb6666666666666b6666666666666666666"],
      ["道",false,"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa55aaaaaaaaaaaaaa55aaaaaaaaaaaaaaaaaaaaaaaaaaaa5a666aaaaaaaaaaaaa6666aaaaaaaaaaaab666aaaaaaaaaaaaa666"],
      ["水辺",true,"8888888888888888888888888888888888888888888888888888888888888888888888f8f888888888888888888888888888888888f8f888888888888888888888888888888888888888888888888888888888888688888888886666666688886666666666666666666666666b6b66666666666666b666666666666666666666"],
      ["木",true,"66666661666666666666611111666666666611161116666666b11b6661166666666116666611666666611666661166666661666666611666666166666661166666116bbb66611666661b6bbb666b1666611b6666666b1666611bbbbbbbbb16666b1bbbbbbbbb166666b111bbb1116bb66666611a1166b6666666611a11666666"],
      ["家",true,"66666666666666666666111111116666666111111111166666b117aaaa71166666611a7777a1166661111a7777a1111611111aaaaaa1111111aaa777777aaa1111a77f7ff7f77a1111a77f7ff7f77a1111aaa777777aaa1111775f7ff7f57711117f5f7ff7f5f7111177577777757711117f57766775f7116666177667716666"],
      ["リノ",false,"0000000111110000000000177771000000000177771000000001117772111000001139372251110001111195551211100122393111222210012777777777721000111222222111000001d1faa551100000012aa555510000000011177210000000001227721000000000121aa110000000001115a11000000000011111000000","0000000111110000000000177771000000000177771000000001117772111000001139372251110001111195551211100122393111222210012777777777721000111222222111000001d1faa551100000015aa55551000000001117721210000001aa777212100000015a122211000000011122222100000001211112221000","0000111110000000000017777100000000000177771000000001112777111000001115227393110001112155591111100122221113932210012777777777721000111222222111000001155aaf1d1000000015555aa51000000001277221000000000127722100000000011aa12100000000011a511100000000001111100000","0000111110000000000017777100000000000177771000000001112777111000001115227393110001112155591111100122221113932210012777777777721000111222222111000001155aaf1d1000000015555aa5100000012127722100000001212777aa10000000112221a5100000001222221110000001222111121000","00000001100000000000001771000000000001777710000000011177771110000011152772511100011121555512111001222211112222100127777777777210001112222221110000011111111110000001755555571000001777777777710001aa12777721aa1001a5122222215a1000111122221111000000111111110000","000000011000000000000017710000000000017777100000000111777711100000111527725111000111215555121110012222111122221001277777777772100011122222211100000111111111100000017555555251000017777777715100001aa12222211000001a51222211000000011111111100000000000011110000","000000011000000000000017710000000000017777100000000111777711100000111527725111000111213ee312111001222291192222100127773993777210001112222221110000011f1dd1f11000000175aaaa571000001777222277710001aa12777721aa1001a5122222215a1000111122221111000000111111110000","00000001100000000000001771000000000001777710000000011177771110000011152772511100011121399312111001222291192222100127773993777210001112222221110000011f1dd1f11000000175aaaa5251000017722222215100001aa12222211000001a51222211000000011111111100000000000011110000"],
      ["ミナ",false,"000000000000000000000000000000000000000000000000000001111110000000001222222100000001122222211000000111222211100000015a11111110000001d1fa1a5110000001d1faa551000000012aa551110000000011144110000000001114411000000000111aa110000000001115a11000000000011111000000","000000000000000000000000000000000000000000000000000001111110000000001222222100000001122222211000000111222211100000015a11111110000001d1fa1a5110000001d1faa551000000015aa55111000000001114411210000001aa444112100000015a111111000000011111111100000001211112221000","00000000000000000000000000000000000000000000000000000111111000000000122222210000000112222221100000011122221110000001111111a51000000115a1af1d10000000155aaf1d1000000011155aa51000000001144221000000000114411100000000011aa11100000000011a511100000000001111100000","00000000000000000000000000000000000000000000000000000111111000000000122222210000000112222221100000011122221110000001111111a51000000115a1af1d10000000155aaf1d1000000011155aa5100000012114422100000001211444aa10000000111111a5100000001111111110000001222111121000","00000000000000000000000000000000000000000000000000000111111000000000122222210000000112222221100000011122221110000001111111111000000111111111100000001111111100000001411111141000001444444444410001aa11444411aa1001a5111111115a1000111111111111000000111111110000","000000000000000000000000000000000000000000000000000001111110000000001222222100000001122222211000000111222211100000011111111110000001111111111000000011111111100000014111111151000014444444415100001aa11111111000001a51111111000000011111111100000000000011110000","0000000000000000000000000000000000000000000000000000011111100000000012222221000000011222222110000001112222111000000111dddd11100000015f1dd1f5100000001f1dd1f10000000145aaaa541000001444222244410001aa11444411aa1001a5111111115a1000111111111111000000111111110000","0000000000000000000000000000000000000000000000000000011111100000000012222221000000011222222110000001112222111000000111dddd11100000015f1dd1f5100000001f1dd1f11000000145aaaa5151000014412222115100001aa11111111000001a51111111000000011111111100000000000011110000"],
      ["宝箱",false,"00000000000000000000000000000000011111111111111011111111111111111159955555599511115eeaaaaaaee511115995eeee59951111eee3e11e3eee1111eee3e11e3eee11112111eeee111211112111111111121111511111111115111155555555555511113222222222231111e5555555555e1111eeeeeeeeeeee11"],
      ["木の札",false,"0000000000000000000000111100000000111111111111000111111aa1111110011aaaa55aaaa110011aaaaaaaaaa1100115555555555110011552522225511001155555555551100115522225255110011555555555511001111112211111100011111551111100000001155110000000000115511000000000000000000000"],
      ["出入口",false,"555555555555555555aaaaaaaaaaaa555aaaaaaaaaaaaaa5aaa1111111111aaaaa111111111111aaaa112555555211aaaa115222222511aaaa115222222511aaaa115222222511aaaa115222222511aaaa115299222511aaaa115299222511aaaa115211222511aa551152222225115555115222222511555511555555551155"],
      ["石だたみ",false,"666666666666666666666e66666666666666666eee6e66666666bb6eee6b666666e6bb6eee6ee6666666666bbb6ee6b666eee6eeee66666666eee6eeee6eee6666eee6eeee6eee6666bbb6eeee6eee666e6ee666666bbb66666ee6bbb6ee6e66666666bbb6ee66666666e6bbb6bb66666666b66666e666666666666666666666"],
      ["石のかべ",true,"11111111111111111111111111111111e11ee11ee11ee11ee33ee33ee33ee33e933993399339933999999999999999999999999999999999eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee1111111111111111e11ee11ee11ee11ee33ee33ee33ee33e933993399339933999999999999999999999999999999999"],
      ["花",false,"6666666666666666666cc6666666b6b6665cc56666666b666ccffcc6666666666ccffcc6666666666b5cc5b666666666666cc66666666666666bb66666666666666666666666666666666666666cc66666666666665cc566666666666ccffcc6666666666ccffcc66b6b66666b5cc5b666b66666666cc66666666666666bb666"],
      ["まもの",false,"001111111111110001111111111111101117117aa71171111171a77aa77a17111111177aa771111111171777777171111171a222222a171111112dddddd2111111175d1dd1d57111117111d55d11171111aa71111117aa1111aa77111177aa111177111111117711111777111177711101111111111111100011111001111100"]
    ].map(([name,solid,...sheet])=>{
      const frames=sheet.map(row=>Array.from(row,v=>parseInt(v,16)));
      const pixels=(frames[6]||frames[0]).slice();
      return frames.length===1?{name,solid,pixels}:{name,solid,pixels,frames};
    });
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
      intro: "みちを あるこう。 A で はなす。",
      art: baseArt(),
      palette: clone(PALETTE),
      hero: 5,
      spawn: { m: 0, x: 2, y: 5 },
      maps: [makeMap("こもれびの むら")],
      events: [],
      items: [{ name: "はなの かぎ" }],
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
    const c = makeMap("みどりの ほこら", 15, 10, 10);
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
        "おはよう、リノ！\nたからばこを あけてね。\nかぎで とびらが ひらくよ。",
        6,
      ),
      evt(
        0,
        7,
        4,
        "sign",
        "きの ふだ",
        "みぎは ほこら。\nA で しらべる。",
        8,
      ),
      evt(0, 9, 6, "chest", "たからばこ", "はなの かぎを みつけた！", 7, {
        a: 0,
        cash: 5,
        other: "もう なにもない。",
      }),
      evt(0, 13, 5, "door", "ほこらの とびら", "", 9, {
        a: 1,
        b: 2,
        c: 5,
        condition: 1,
        arg: 0,
        other: "かぎが ひつようだ。",
      }),
      evt(1, 1, 5, "door", "むらへ", "", 9, { a: 0, b: 12, c: 5 }),
      evt(1, 7, 6, "sign", "いしの ふだ", "はなを みつけたら A。", 8),
      evt(
        1,
        7,
        2,
        "clear",
        "ひかりの はな",
        "ひかりの はなを みつけた！\nおめでとう、リノ。",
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
    const animated=p.art.some(a=>a.clip?.on && a.clip.cells.length>1);
    const out = new Uint8Array(
      animated ? 262144 : 2 ** Math.ceil(Math.log2(32768 + SIZE + TileAdventure.SIZE)),
    );
    out.fill(255);
    out.set(engine, 0);
    out.set(new TextEncoder().encode(TILE_FONT.license + "\0"), 120000);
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
        animated ? 0xa8 : 0,
      ],
      o + 144,
    );
    p.palette.forEach((x, i) =>
      hd.setUint16(o + 152 + i * 2, quant(x[1]), true),
    );
    p.art.forEach((a, i) => {
      out[o + 184 + i] = +a.solid;
      out.set(a.pixels, o + 204 + i * 256);
      if(animated){
        const offset=131072+i*2052,c=a.clip;
        out[offset]=0;
        if(c?.on&&c.cells.length>1){
          out.set([c.cells.length,60/c.fps,+c.bounce,0],offset);
          c.cells.forEach((cel,j)=>out.set(cel,offset+4+j*256));
        }
      }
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
