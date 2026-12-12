/* Local, versioned project exchange. Import never evaluates input. */
(function (root) {
  "use strict";
  const TYPE = "tile-atelier-project",
    VERSION = 1,
    MAX_BYTES = 3_500_000;
  const array = (x, lo, hi) =>
    Array.isArray(x) && x.length >= lo && x.length <= hi;
  const text = (x, cap) => typeof x === "string" && x.length <= cap;
  const int = (x, lo, hi) => Number.isInteger(x) && x >= lo && x <= hi;
  const px = (x) => array(x, 256, 256) && x.every((v) => int(v, 0, 15));
  const obj = (x) => x && typeof x === "object" && !Array.isArray(x);
  const fields = (x, ks) =>
    ks.every((k) => x[k] === undefined || int(x[k], 0, 65535));
  const pos = (q, maps) =>
    obj(q) &&
    int(q.m, 0, maps.length - 1) &&
    int(q.x, 0, maps[q.m].w - 1) &&
    int(q.y, 0, maps[q.m].h - 1);
  const kinds = [
    "talk",
    "sign",
    "chest",
    "door",
    "heal",
    "shop",
    "battle",
    "switch",
    "trade",
    "clear",
  ];
  const fail = (s) => {
    throw Error(s);
  };
  const copy = (x) => JSON.parse(JSON.stringify(x));
  function strip(value) {
    return JSON.parse(JSON.stringify(value), (k, v) =>
      ["__proto__", "prototype", "constructor"].includes(k) ? undefined : v,
    );
  }
  function data(p, rev = true) {
    if (
      !obj(p) ||
      p.version !== 1 ||
      !text(p.id, 96) ||
      !text(p.title, 100) ||
      !text(p.intro, 1000) ||
      !text(p.heroName, 100)
    )
      fail("この作品の基本情報を読み込めません。");
    if (
      !array(p.palette, 16, 16) ||
      p.palette.some(
        (c) =>
          !array(c, 2, 2) || !text(c[0], 100) || !/^#[0-9a-f]{6}$/i.test(c[1]),
      )
    )
      fail("絵のパレットが壊れています。");
    if (
      !array(p.art, 1, 20) ||
      p.art.some(
        (a) =>
          !obj(a) ||
          !text(a.name, 100) ||
          typeof a.solid !== "boolean" ||
          !px(a.pixels) ||
          !root.TileAdventure.validClip(a.clip) ||
          (a.frames !== undefined &&
            (!array(a.frames, 8, 8) || a.frames.some((f) => !px(f)))),
      )
    )
      fail("絵のデータが壊れています。");
    if (!int(p.hero, 0, p.art.length - 1)) fail("主人公の絵が見つかりません。");
    if (
      !array(p.maps, 1, 8) ||
      p.maps.some(
        (m) =>
          !obj(m) ||
          !text(m.name, 100) ||
          !fields(m, ["encounter", "stepRate", "music"]) ||
          !int(m.w, 3, 20) ||
          !int(m.h, 3, 16) ||
          !array(m.tiles, m.w * m.h, m.w * m.h) ||
          m.tiles.some((t) => !int(t, 0, p.art.length - 1)),
      )
    )
      fail("マップのデータが壊れています。");
    if (!pos(p.spawn, p.maps) || (p.cp && !pos(p.cp, p.maps)))
      fail("開始地点か再開地点がマップからはみ出しています。");
    if (
      !array(p.events, 0, 96) ||
      p.events.some(
        (e) =>
          !pos(e, p.maps) ||
          !kinds.includes(e.kind) ||
          !text(e.id, 96) ||
          !fields(e, [
            "sprite",
            "look",
            "condition",
            "arg",
            "a",
            "b",
            "c",
            "cash",
            "hp",
            "atk",
            "price",
            "reward",
            "give",
            "take",
          ]) ||
          !text(e.title, 100) ||
          !text(e.text, 1000) ||
          !text(e.other, 1000) ||
          (e.sell !== undefined &&
            (!array(e.sell, 0, 4) || e.sell.some((i) => !int(i, 0, 15)))),
      )
    )
      fail("出来事のデータが壊れています。");
    if (new Set(p.events.map((e) => e.id)).size !== p.events.length)
      fail("出来事の番号が重複しています。");
    if (
      p.items !== undefined &&
      (!array(p.items, 0, 16) ||
        p.items.some(
          (i) =>
            !obj(i) ||
            !text(i.name, 100) ||
            !fields(i, ["kind", "power", "price"]),
        ))
    )
      fail("品物のデータが壊れています。");
    if (rev && p.landmark !== undefined) {
      if (!array(p.landmark, 0, 8)) fail("節目の記録が壊れています。");
      for (const r of p.landmark) {
        if (!obj(r) || !obj(r.project)) fail("節目の記録が壊れています。");
        data(r.project, false);
        delete r.project.landmark;
      }
    }
    if (
      !fields(p, [
        "hp",
        "attack",
        "startGold",
        "titleArt",
        "musicBattle",
        "musicBoss",
        "fx",
        "finishEvent",
      ]) ||
      ["clearText", "loseText"].some(
        (k) => p[k] !== undefined && !text(p[k], 1000),
      )
    )
      fail("ゲームの設定を確認してください。");
    if (p.description !== undefined && !text(p.description, 600))
      fail("紹介文は600文字までです。");
    if (p.cover !== undefined && !int(p.cover, 0, p.art.length - 1))
      fail("表紙の絵が見つかりません。");
    if (
      p.customSfx !== undefined &&
      (!obj(p.customSfx) ||
        !int(p.customSfx.hz, 90, 1600) ||
        !int(p.customSfx.ms, 40, 230) ||
        !int(p.customSfx.wave, 0, 3))
    )
      fail("効果音の設定が壊れています。");
    return p;
  }
  function encode(p) {
    const s = JSON.stringify({
      format: TYPE,
      version: VERSION,
      project: copy(p),
    });
    if (new TextEncoder().encode(s).length > MAX_BYTES)
      fail("作品データの容量が大きすぎます。");
    return s;
  }
  function decode(s) {
    if (!text(s, MAX_BYTES) || new TextEncoder().encode(s).length > MAX_BYTES)
      fail("作品ファイルが大きすぎます。");
    let file;
    try {
      file = strip(JSON.parse(s));
    } catch {
      fail("作品ファイルのJSONを読み取れません。");
    }
    if (file?.format !== TYPE || file.version !== VERSION)
      fail("対応していない作品形式です。.tile.json を選んでください。");
    return data(file.project);
  }
  function fromRGBA(rgba, w, h, palette) {
    if (!int(w, 1, 4096) || !int(h, 1, 4096) || rgba.length !== w * h * 4)
      fail("画像の大きさを確認してください。");
    const out = Array(256).fill(0),
      scale = Math.min(16 / w, 16 / h),
      dw = Math.max(1, Math.round(w * scale)),
      dh = Math.max(1, Math.round(h * scale));
    const colors = palette
      .slice(1)
      .map((c) => [1, 3, 5].map((i) => parseInt(c[1].slice(i, i + 2), 16)));
    for (let y = 0; y < dh; y++)
      for (let x = 0; x < dw; x++) {
        const ix = Math.min(w - 1, Math.floor(((x + 0.5) * w) / dw)),
          iy = Math.min(h - 1, Math.floor(((y + 0.5) * h) / dh)),
          i = (iy * w + ix) * 4;
        if (rgba[i + 3] < 128) continue;
        let best = Infinity,
          k = 1;
        for (let j = 0; j < colors.length; j++) {
          const c = colors[j],
            d =
              (rgba[i] - c[0]) ** 2 * 2 +
              (rgba[i + 1] - c[1]) ** 2 * 4 +
              (rgba[i + 2] - c[2]) ** 2;
          if (d < best) {
            best = d;
            k = j + 1;
          }
        }
        out[
          (Math.floor((16 - dh) / 2) + y) * 16 + Math.floor((16 - dw) / 2) + x
        ] = k;
      }
    return out;
  }
  function pngSize(bytes) {
    if (
      bytes.length < 33 ||
      ![137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82].every(
        (x, i) => bytes[i] === x,
      )
    )
      fail("PNG形式の画像を選んでください。");
    const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength),
      w = v.getUint32(16),
      h = v.getUint32(20);
    if (!int(w, 1, 4096) || !int(h, 1, 4096) || w * h > 8_000_000)
      fail("大きすぎるため画像を開けません。8百万画素以下にしてください。");
    return { w, h };
  }
  root.TileProject = {
    TYPE,
    VERSION,
    MAX_BYTES,
    encode,
    decode,
    pngSize,
    fromRGBA,
  };
})(typeof window === "object" ? window : globalThis);
