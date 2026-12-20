"use strict";
const Proj = TileProject,
  Adv = TileAdventure,
  Snd = TileSound,
  C = TileCore,
  $ = (q, r = document) => r.querySelector(q),
  main = $("#main"),
  modal = $("#modal");
const escape = (v) =>
  readable(v ?? "").replace(
    /[&<>"']/g,
    (ch) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        ch
      ],
  );
const storeKey = "tile-atelier:projects:v1",
  saveKey = "tile-atelier:play:v1:",
  defaultKeys = {
    left: "ArrowLeft",
    right: "ArrowRight",
    up: "ArrowUp",
    down: "ArrowDown",
    a: "z",
    b: "x",
    start: "Enter",
  };
function stored(k, d) {
  try {
    return JSON.parse(localStorage.getItem(k)) ?? d;
  } catch {
    return d;
  }
}
let upload = null,
  guided = null,
  trialSlot = 0,
  mapCopy = null,
  corner = null;
let projects = stored(storeKey, []),
  keys = stored("tile-atelier:keys", defaultKeys),
  p = null,
  tab = "map",
  mobile = "canvas",
  screen = "home",
  map = 0,
  tile = 0,
  art = 5,
  pxCol = 7,
  tool = "pen",
  pixelTool = "pen",
  evId = "",
  view = null,
  playBack = "home",
  playing = null,
  fromSample = false,
  past = [],
  future = [],
  pointer = null,
  saveStatus = "保存前",
  msgTimer,
  vision = "normal",
  gameLoop = 0;
const label = {
    map: "マップ",
    pixel: "ドット絵",
    events: "出来事",
    data: "品物",
    sound: "音楽・効果音",
    graph: "地図の接続",
    settings: "設定",
  },
  tools = {
    pen: "ペン",
    erase: "消す",
    fill: "塗りつぶし",
    pick: "スポイト",
    start: "開始位置",
    checkpoint: "復活地点",
    copytiles: "範囲をコピー",
    pastetiles: "はりつけ",
    line: "直線",
    rect: "四角",
    move: "ずらす",
  };
const notes = {
  map: "素材から絵を選び、作りたいマスを押します。開始位置もここで決めます。",
  pixel:
    "16×16の絵を直します。主人公や村人は、影の色が背景のない部分になります。",
  events:
    "話す人、看板、宝箱、ドアを置けます。道具で種類を選んで、置くマスを押してください。",
  data: "品物の効果と価格、主人公の強さを決めます。",
  sound: "曲を選び、試聴してから場面に割り当てます。",
  graph: "ドアで行ける場所と、つながっていない場所を確かめます。",
  settings: "ゲームの題名と、いちばん最初に立つ場所を決めます。",
};
let removedProject = null,
  unsaved = false;
const recent = () =>
  [...projects].sort((a, b) => (b.updated || 0) - (a.updated || 0));
window.addEventListener("beforeunload", (e) => {
  if (unsaved) {
    e.preventDefault();
    e.returnValue = true;
  }
});
function toast(text) {
  if (modal.open) return boxError(text);
  $("#msg").textContent = text;
  clearTimeout(msgTimer);
  msgTimer = setTimeout(() => ($("#msg").textContent = ""), 2900);
}
function save() {
  if (!p) return;
  p.updated = Date.now();
  if (!projects.some((a) => a.id === p.id)) projects.push(p);
  try {
    localStorage.setItem(storeKey, JSON.stringify(projects));
    unsaved = false;
    saveStatus = "✓ 保存済み";
  } catch {
    unsaved = true;
    saveStatus = "保存できません。作品ファイルを保存してください";
  }
  const el = $("#saved");
  if (el) el.textContent = saveStatus;
  const backupButton = $("#rescue");
  if (backupButton) backupButton.hidden = !unsaved;
}
function persist() {
  try {
    localStorage.setItem(storeKey, JSON.stringify(projects));
    return true;
  } catch {
    toast("ブラウザーに保存できません");
    return false;
  }
}
function setProject(q) {
  brushSprite=null;resetTimeline();mapLive=false;
  p = Adv.extend(q);
  mapCopy = null;
  duplicate = null;
  corner = null;
  frame = 6;
  map = q.spawn?.m ?? 0;
  art = q.hero ?? 5;
  tile = 0;
  evId = "";
  tab = "map";
  tool = "pen";
  pixelTool = "pen";
  mobile = "canvas";
  past = [];
  future = [];
  save();
}
const selections=new WeakMap();
function historyCopy(){
  const q=C.clone(p);
  if(tab==="pixel")selections.set(q,{art,frame,animMode,cel});
  return q;
}
function snapshot() {
  past.push(historyCopy());
  if (past.length > 45) past.shift();
  future = [];
}
function restore(q) {
  const i = projects.findIndex((x) => x.id === q.id);
  if (i >= 0) projects[i] = q;
  p = q;brushSprite=null;
  const focus=selections.get(q);
  if(tab==="pixel"&&focus){
    ({art,frame,animMode,cel}=focus);
    mobile="canvas";
  }
  previewing=false;
  map = Math.min(p.maps.length - 1, map);
  art = Math.min(p.art.length - 1, art);
  tile = Math.min(p.art.length - 1, tile);
  duplicate = null;
  corner = null;
  save();
  editor();
}
function open(name) {
  clearInterval(previewTimer);
  if (pointer) {
    pointer = null;
    save();
  }
  if (screen === "sound" || name !== "play") Snd.stop();
  if (screen === "play" && name !== "play") {
    playing = null;
    if (gameLoop) cancelAnimationFrame(gameLoop);
    gameLoop = 0;
  }
  screen = name;
  window.scrollTo(0, 0);
  render();
}
function box(html) {
  $("#modalBody").innerHTML = html;
  modal.showModal();
}
function boxError(message) {
  let error = $("#box-error");
  if (!error) {
    error = document.createElement("p");
    error.id = "box-error";
    error.className = "note";
    error.setAttribute("role", "alert");
    $("#modalBody").append(error);
  }
  error.textContent = message;
}
function closeBox() {
  if (modal.open) modal.close();
}
// Lucide and Feather, ISC/MIT. See icons-license.txt.
const iconPaths = {
  "map": "<path d=\"M14.106 5.553a2 2 0 0 0 1.788 0l3.659-1.83A1 1 0 0 1 21 4.619v12.764a1 1 0 0 1-.553.894l-4.553 2.277a2 2 0 0 1-1.788 0l-4.212-2.106a2 2 0 0 0-1.788 0l-3.659 1.83A1 1 0 0 1 3 19.381V6.618a1 1 0 0 1 .553-.894l4.553-2.277a2 2 0 0 1 1.788 0z\" />\n  <path d=\"M15 5.764v15\" />\n  <path d=\"M9 3.236v15\" />",
  "pixel": "<path d=\"M12 22a1 1 0 0 1 0-20 10 9 0 0 1 10 9 5 5 0 0 1-5 5h-2.25a1.75 1.75 0 0 0-1.4 2.8l.3.4a1.75 1.75 0 0 1-1.4 2.8z\" />\n  <circle cx=\"13.5\" cy=\"6.5\" r=\".5\" fill=\"currentColor\" />\n  <circle cx=\"17.5\" cy=\"10.5\" r=\".5\" fill=\"currentColor\" />\n  <circle cx=\"6.5\" cy=\"12.5\" r=\".5\" fill=\"currentColor\" />\n  <circle cx=\"8.5\" cy=\"7.5\" r=\".5\" fill=\"currentColor\" />",
  "events": "<path d=\"M16 10a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 14.286V4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z\" />\n  <path d=\"M20 9a2 2 0 0 1 2 2v10.286a.71.71 0 0 1-1.212.502l-2.202-2.202A2 2 0 0 0 17.172 19H10a2 2 0 0 1-2-2v-1\" />",
  "data": "<path d=\"M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z\" />\n  <path d=\"M12 22V12\" />\n  <polyline points=\"3.29 7 12 12 20.71 7\" />\n  <path d=\"m7.5 4.27 9 5.15\" />",
  "sound": "<path d=\"M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z\" />\n  <path d=\"M16 9a5 5 0 0 1 0 6\" />\n  <path d=\"M19.364 18.364a9 9 0 0 0 0-12.728\" />",
  "graph": "<path d=\"M9 5h8.5a1 1 0 0 1 0 7h-11a1 1 0 0 0 0 7H15\" />\n  <circle cx=\"18\" cy=\"19\" r=\"3\" />\n  <circle cx=\"6\" cy=\"5\" r=\"3\" />",
  "settings": "<path d=\"M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915\" />\n  <circle cx=\"12\" cy=\"12\" r=\"3\" />",
  "plus": "<path d=\"M5 12h14\" />\n  <path d=\"M12 5v14\" />",
  "play": "<path d=\"M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z\" />",
  "up": "<path d=\"M12 3v12\" />\n  <path d=\"m17 8-5-5-5 5\" />\n  <path d=\"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4\" />",
  "down": "<path d=\"M12 15V3\" />\n  <path d=\"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4\" />\n  <path d=\"m7 10 5 5 5-5\" />",
  "undo": "<path d=\"M9 14 4 9l5-5\" />\n  <path d=\"M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5 5.5 5.5 0 0 1-5.5 5.5H11\" />",
  "folder": "<path d=\"m6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2\" />",
  "arrow": "<path d=\"M5 12h14\" />\n  <path d=\"m12 5 7 7-7 7\" />"
};
function ico(k) {
  return `<svg class="icon" aria-hidden="true" viewBox="0 0 24 24">${iconPaths[k]}</svg>`;
}
function choice() {
  box(`<div class="header2"><h2>新しい作品</h2><button data-close aria-label="閉じる">×</button></div>
 <div class="choices">${[
   ["guide-start", "hero", "案内つきで作る", "初めての方に・全5ステップ"],
   ['new="template"', "house", "見本から作る", "村とほこらを自由にアレンジ"],
   ['new="blank"', "tree", "まっさらから作る", "草地から始める"],
 ]
   .map(
     ([attr, img, n, h]) =>
       `<button data-${attr}><img src="${img}.png" alt=""><span>${n}<small>${h}</small></span>${ico("arrow")}</button>`,
   )
   .join("")}</div>`);
}
function projectList() {
  return `<section class="shell library"><div class="header2"><h1>作品</h1><div class="row"><button data-import-project>${ico("up")}読み込む</button><button class="primary" data-create>${ico("plus")}新しく作る</button></div></div>
 ${removedProject ? `<p class="note" role="status">「${escape(removedProject.title)}」を削除しました <button data-recover>元に戻す</button></p>` : ""}
 <p class="muted">このブラウザーに保存済み</p>
 <div class="library-grid">${
   recent()
     .map(
       (q) => `<article class="card">
 <button class="preview" data-project="${escape(q.id)}"><canvas width="240" height="160" aria-hidden="true"></canvas><strong>${escape(q.title)}</strong><small>${new Date(q.updated).toLocaleString("ja-JP")} ・ 地図 ${q.maps.length}枚</small></button>
 <div class="row"><button data-dupe="${escape(q.id)}">複製</button><button data-backup="${escape(q.id)}">作品ファイルを保存</button><button data-delete="${escape(q.id)}">削除</button></div></article>`,
     )
     .join("") ||
   '<button class="empty" data-create>＋ 最初の作品を作る</button>'
 }</div></section>`;
}
function home() {
  const last = recent()[0];
  main.innerHTML = `<section class="shell landing">
 <div class="sky">
 <div class="intro"><span class="kicker">ドット絵ゲーム制作ツール</span>
 <h1>小さな世界を、<br><span>自分の手で。</span></h1>
 <p>地図と会話で、冒険ゲームを作ろう。</p>
 <div class="row">${last ? `<button class="primary resume" data-project="${escape(last.id)}">${ico("folder")}編集を再開</button>` : ""}<button class="${last ? "" : "primary"}" data-create>${ico("plus")}作り始める</button>${last ? "" : `<button class="warm" data-sample>${ico("play")}見本を遊ぶ</button>`}</div>
 ${last ? `<small>前回 · ${escape(last.title)}</small>` : ""}</div>
 <img class="island" src="island.png" alt="緑の森と村のマップ例（Kenney）"></div>
 <div class="header2"><h2>アトリエ</h2><small>このブラウザーに自動保存</small></div>
 <div class="actions">${[
   [
     last ? "sample" : "guide-start",
     "hero",
     last ? "見本を遊ぶ" : "案内つきで作る",
     last ? "村の秘密を探そう" : "5ステップで体験",
   ],
   ['page="list"', "box", "保存した作品", projects.length + " 件の作品"],
   ["import-project", "sign", "ファイルを開く", "編集用 .tile.json"],
 ]
   .map(
     ([attr, img, name, hint]) =>
       `<button data-${attr}><img src="${img}.png" alt=""><span>${name}<small>${hint}</small></span>${ico("arrow")}</button>`,
   )
   .join("")}</div>
 </section>`;
}
function render() {
  document.body.dataset.screen = screen;
  if (screen === "home") home();
  else if (screen === "list") {
    main.innerHTML = projectList();
    const sorted = recent();
    main.querySelectorAll(".preview canvas").forEach((el, i) => {
      const q = sorted[i];
      drawGame(el, q, C.play(q));
    });
  } else if (screen === "edit") editor();
  else if (screen === "play") playPage();
  else if (screen === "export") exportPage();
  else info(screen);
}
function button(k, on, id = "tool") {
  return `<button data-${id}="${k}" aria-pressed="${on}">${tools[k] ?? label[k] ?? k}</button>`;
}
function opt(arr, n, disabled = false) {
  return arr
    .map(
      (v, i) =>
        `<option value="${i}" ${n === i ? "selected" : ""} ${disabled ? "disabled" : ""}>${escape(v)}</option>`,
    )
    .join("");
}
function field(title, html) {
  return `<label class="field"><span>${title}</span>${html}</label>`;
}
let brushSprite=null, shelfTarget="map", shelfGroup=0;
const shelfButton=(target,label)=>`<button class="pick-art" data-shelf="${target}">${label}</button>`;
function shelfItem(i){
  const [,kind,rows]=TileShelf[shelfGroup];
  const [name,solid,...data]=rows[i];
  const frames=data.map(str=>Array.from(str,h=>parseInt(h,16)));
  const pixels=(frames[6]||frames[0]).slice();
  if(kind==="map"&&shelfTarget!=="event"){
    const grass=C.fresh(true).art[0].pixels;
    pixels.forEach((v,j)=>{if(!v)pixels[j]=grass[j]});
  }
  return {name,solid:kind==="map"&&solid,pixels,...(frames.length===8?{frames}:{}),sourceKind:kind};
}
function shelfMatch(a){
  return p.art.findIndex(b=>!b.clip&&b.name===a.name&&b.solid===a.solid&&b.pixels.join()===a.pixels.join()&&JSON.stringify(b.frames)===JSON.stringify(a.frames));
}
function showShelf(group){
  shelfGroup=group;
  const [,kind,rows]=TileShelf[group];
  const action={event:"選んだ出来事の絵を変更",pixel:"選んだ絵を編集"}[shelfTarget]||{map:"地図に置く絵を選択",battle:"戦える敵を選択",talk:"話せる人を選択"}[kind];
  box(`<div class="header2"><h2>絵を選ぶ</h2><button data-close>閉じる</button></div>
  <div class="row categories">${TileShelf.map(([name],i)=>`<button data-group="${i}" aria-pressed="${i===group}">${name}</button>`).join("")}</div>
  <p>${action}　<small>使用枠 ${p.art.length}/20</small></p>
  <div class="shelf-grid">${rows.map(([name],i)=>`<button data-take="${i}"><canvas width="16" height="16"></canvas>${name}</button>`).join("")}</div>`);
  modal.scrollTop=0;
  document.querySelectorAll("[data-take]").forEach((b,i)=>{
    const a=shelfItem(i);
    artDraw(b.querySelector("canvas").getContext("2d"),{palette:p.palette,art:[a]},0,0,0,1,true);
    if(shelfMatch(a)>=0)b.insertAdjacentHTML("beforeend","<small>追加済み</small>");
  });
}
function freeSlots(){
  const inUse=new Set([p.hero,p.cover,p.titleArt,...p.events.map(e=>e.sprite)]);
  p.maps.forEach(m=>m.tiles.forEach(i=>inUse.add(i)));
  return p.art.map((_,i)=>i).filter(i=>i>=14&&!inUse.has(i));
}
function takeArt(i,replace){
  const a=shelfItem(i),kind=a.sourceKind;
  let slot=shelfMatch(a);
  const event=p.events.find(e=>e.id===evId);
  if(slot<0){
    if(p.art.length>=20&&replace===undefined){
      const slots=freeSlots();
      box(`<h2>絵は1作品に20種類まで</h2><p>${slots.length?"「"+escape(a.name)+"」と入れ替える未使用の絵を選んでください。元の絵とアニメは消えます。":"地図や出来事で使っている絵を外すと入れ替えられます。"}</p><div class="row">${slots.map(n=>`<button data-take="${i}" data-replace="${n}">${n+1} · ${escape(p.art[n].name)}と交換</button>`).join("")}</div><div class="row"><button data-group="${shelfGroup}">戻る</button><button data-close>やめる</button></div>`);
      return;
    }
    if(replace!==undefined&&!freeSlots().includes(replace))return;
    snapshot();
    slot=replace??p.art.length;
    p.art[slot]=a;
    if(replace!==undefined){mapCopy=null;duplicate=null;}
  }else if(shelfTarget==="event")snapshot();
  closeBox();
  resetTimeline();frame=6;
  if(shelfTarget==="event"&&event){
    event.sprite=slot;mobile="details";
  }else{
    mobile="canvas";evId="";duplicate=null;corner=null;
    if(shelfTarget==="pixel"){tab="pixel";art=slot;}
    else if(kind==="map"){tab="map";tool="pen";tile=slot;}
    else{tab="events";tool=kind;brushSprite=slot;}
  }
  save();editor();
  if(shelfTarget!=="event")$(".workspace .center")?.scrollIntoView({block:"start"});
}

function tiles(what, selected) {
  return (
    '<div class="tile-grid">' +
    p.art
      .map(
        (a, i) =>
          `<button data-${what}="${i}" aria-pressed="${i === selected}"><canvas width="16" height="16" data-thumb="${i}"></canvas>${escape(a.name)}</button>`,
      )
      .join("") +
    "</div>"
  );
}
function panel(name, body, role) {
  return `<div class="card ${role}"><h2>${name}</h2>${body}</div>`;
}
let showGrid = true,showFrames=false;
const poses=["左・立つ","左・歩く","右・立つ","右・歩く","後・立つ","後・歩く","前・立つ","前・歩く"];
function actionName(){
 if(tab==="events")return duplicate?"コピー先を選択":"追加　"+C.LABEL[tool];
 if(tab==="pixel")return p.art[art].name+"　"+tools[pixelTool];
 return ({pen:p.art[tile].name+"を置く",erase:"草地に戻す",fill:p.art[tile].name+"で塗りつぶす",pick:"絵を拾う",start:"開始位置を選ぶ",checkpoint:"復活地点を選ぶ"})[tool]||tools[tool];
}
function gbaColor(hex) {
  const packed = C.quant(hex);
  return (
    "#" +
    [0, 5, 10]
      .map((n) =>
        Math.round((((packed >> n) & 31) * 255) / 31)
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")
  );
}
function transparentSprite(i){
 return i===p.hero || p.events.some(e=>e.sprite===i) || !!p.art[i]?.frames;
}
function colorPreview() {
  const mini = $("#native");
  if (!mini) return;
  const palette = p.palette.map(([name, color]) => [name, gbaColor(color)]);
  mini.getContext("2d").clearRect(0,0,16,16);
  artDraw(
    mini.getContext("2d"),
    { ...p, palette },
    art,
    0,
    0,
    1,
    transparentSprite(art),
    false,
    displayedPixels(),
  );
  const match = palette.findIndex(
    (pair, i) => i !== pxCol && pair[1] === palette[pxCol][1],
  );
  $("#swatch").style.background = palette[pxCol][1];
  $("#native-info").textContent =
    match < 0 ? palette[pxCol][0]+"（GBA）" : palette[match][0] + " と同色";
}

// Playback never changes the selected drawing or the direction/step artwork.
let animMode=false,cel=0,ghost=false,previewing=false,loopStart=0,
    previewTimer=0,gameStart=0,lastBeat="",mapLive=false;
const sequence=a=>a?.clip?.on && a.clip.cells.length>1 ? a.clip : null;
const atTime=(a,ms)=>{const clip=sequence(a);return clip?.cells[clip?Adv.celAt(clip,ms):0];};
function resetTimeline(){
  animMode=false;cel=0;previewing=false;ghost=false;showFrames=false;
}
function sequenceTools(a){
  const c=a.clip;
  if(!c)return `<div class="movie"><p>元の絵を残して、最大8コマで動かせます。</p><div class="row"><button class="primary" data-movie="make">絵を複製して始める</button>${a.frames?'<button data-movie="walk">歩く2コマを使う</button>':""}<button data-png>PNGから</button></div></div>`;
  const count=c.cells.length;
  return `<div class="movie">
  <div class="movie-top"><canvas id="motion-preview" width="16" height="16" aria-label="再生見本"></canvas>
  <button class="primary" data-movie="play" ${count<2?"disabled":""}>${previewing?"Ⅱ 停止":"▶ 再生"}</button>
  <label>速さ<select data-rate>${[1,2,3,4,5,6,10,12].map(v=>`<option value="${v}" ${v===c.fps?"selected":""}>毎秒${v}コマ</option>`).join("")}</select></label></div>
  <div class="film">${c.cells.map((_,i)=>`<button data-cel="${i}" aria-label="${i+1}コマ目を編集" aria-pressed="${cel===i}"><canvas width="16" height="16"></canvas>${i+1}</button>`).join("")}</div>
  <div class="celbar"><b>${cel+1} / ${count}</b>
  <button data-movie="copy" ${count>=8?"disabled":""}>＋ 複製</button>
  <button data-movie="left" aria-label="前へ移動" ${cel?"":"disabled"}>←</button>
  <button data-movie="right" aria-label="後ろへ移動" ${cel+1<count?"":"disabled"}>→</button>
  <button data-movie="remove" ${count<2?"disabled":""}>削除</button></div>
  <div class="toggles"><label><input type="checkbox" data-loop-flag="on" ${c.on?"checked":""}>ゲームで再生</label>
  <label><input type="checkbox" data-loop-flag="bounce" ${c.bounce?"checked":""}>往復</label>
  <label><input type="checkbox" data-ghost ${ghost?"checked":""}>前を透かす</label></div>
  ${count===1?'<small>「＋ 複製」で2コマ目を追加。</small>':'<small id="same-frames" hidden>同じ絵です。選んだコマを描き変えよう。</small>'}
  </div>`;
}
function motionAction(op){
  const a=p.art[art],c=a.clip;
  if(op==="base"||op==="sequence"){
    animMode=op==="sequence";previewing=false;
    editor();return;
  }
  if(op==="play"){
    previewing=!previewing;loopStart=performance.now();
    editor();return;
  }
  snapshot();previewing=false;
  if(op==="make"||op==="walk"){
    const n=op==="walk"?frame&~1:frame;
    const source=i=>i===6?a.pixels:a.frames?.[i]||a.pixels;
    a.clip={on:true,bounce:false,fps:4,cells:[source(n).slice(),source(op==="walk"?n+1:n).slice()]};
    cel=1;
    previewing=op==="walk";loopStart=performance.now();
  }else if(op==="copy"){
    c.cells.splice(cel+1,0,c.cells[cel].slice());cel++;
  }else if(op==="remove"){
    c.cells.splice(cel,1);cel=Math.min(cel,c.cells.length-1);
  }else{
    const target=cel+(op==="left"?-1:1);
    [c.cells[cel],c.cells[target]]=[c.cells[target],c.cells[cel]];cel=target;
  }
  save();editor();
  if(op==="make"||op==="walk")$(".movie")?.scrollIntoView({block:"start"});
}
function paintFrames(previewOnly=false){
  if(!animMode||!p.art[art].clip)return;
  const a=p.art[art],c=a.clip;
  const draw=(canvas,row)=>{
    const ctx=canvas.getContext("2d");ctx.clearRect(0,0,16,16);
    artDraw(ctx,p,art,0,0,1,transparentSprite(art),false,row);
  };
  if(!previewOnly)document.querySelectorAll("[data-cel]").forEach((b,i)=>draw(b.querySelector("canvas"),c.cells[i]));
  const hint=$("#same-frames");
  if(!previewOnly&&hint)hint.hidden=c.cells.some(row=>row.some((v,i)=>v!==c.cells[0][i]));
  const preview=$("#motion-preview");
  if(preview)draw(preview,c.cells[previewing?Adv.celAt(c,performance.now()-loopStart):cel]);
}
function syncPreview(){
  clearInterval(previewTimer);
  if(tab==="pixel"&&animMode&&previewing&&$("#motion-preview")){
    previewTimer=setInterval(()=>{if(!document.hidden&&!modal.open)paintFrames(true)},33);
  }else if(tab==="map"&&mapLive&&$("#board")){
    let last="";
    previewTimer=setInterval(()=>{
      if(document.hidden||modal.open||pointer)return;
      const key=beatKey(p,performance.now());
      if(key!==last){last=key;drawEditor();}
    },33);
  }
}
function beatKey(q,ms){
  let key="";
  for(const a of q.art){const c=sequence(a);if(c)key+=Adv.celAt(c,ms);}
  return key;
}

function editor() {
  if(p){
    const clip=p.art[art]?.clip;
    cel=Math.min(cel,(clip?.cells.length||1)-1);
    if(!clip||clip.cells.length<2)previewing=false;
  }
  if (!p) {
    screen = "list";
    render();
    return;
  }
  const m = p.maps[map],
    selected = p.events.find((e) => e.id === evId),
    issues = C.verify(p);
  let side = "",
    middle = "",
    right = "";
  if (tab === "map") {
    side = `<div class="row">${["pen", "erase", "fill", "pick", "start", "checkpoint", "copytiles"].map((x) => button(x, x === tool)).join("") + `<button data-tool="pastetiles" aria-pressed="${tool === "pastetiles"}" ${mapCopy ? "" : "disabled"}>はりつけ</button>`}</div><h3 style="margin:1rem 0 .5rem">置く絵</h3>${tiles("tile", tile)}`;
    middle = `<p class="muted">${escape(m.name)} · ${m.w}×${m.h} ${tool === "copytiles" ? (corner ? "・反対の角を押す" : "・範囲の最初の角を押す") : tool === "pastetiles" ? "・はりつけ先の左上を押す" : ""}</p><div class="mapframe"><canvas id="board" width="${m.w * 16}" height="${m.h * 16}" aria-label="マップ編集盤"></canvas></div>`;
    right =
      field(
        "マップ",
        `<select data-selectmap>${opt(
          p.maps.map((a) => a.name),
          map,
        )}</select>`,
      ) +
      `<div class="row"><button data-map-add ${p.maps.length >= 8 ? "disabled" : ""}>マップを追加</button></div>` +
      field(
        "マップの名前",
        `<input maxlength="30" data-map-name value="${escape(m.name)}">`,
      ) +
      `<p class="pill">選んだ絵：${escape(p.art[tile].name)}</p>` +
      field(
        "この絵の上を歩ける？",
        `<select data-solid><option value="0" ${!p.art[tile].solid ? "selected" : ""}>通れる</option><option value="1" ${p.art[tile].solid ? "selected" : ""}>通れない</option></select>`,
      ) +
      field(
        "歩いて出会う敵",
        `<select data-mfield="encounter"><option value="255" ${m.encounter === 255 ? "selected" : ""}>出ない</option>${p.events.map((x, i) => (x.kind === "battle" ? `<option value="${i}" ${m.encounter === i ? "selected" : ""}>${escape(x.title)}</option>` : "")).join("")}</select>`,
      ) +
      field(
        "何歩ごとに出る？",
        `<input type="number" min="2" max="99" data-mfield="stepRate" value="${m.stepRate}">`,
      ) +
      `<button data-resize>大きさを変える</button><p class="muted">同じ絵のマスすべてに反映。</p>`;
  } else if (tab === "pixel") {
    side = `<button data-png>PNGを取り込む</button><div class="row">${["pen", "erase", "fill", "pick", "line", "rect", "move"].map((x) => button(x, x === pixelTool, "ptool")).join("")}</div><div class="row" style="margin:.6rem 0"><button data-transform="flipX">左右反転</button><button data-transform="flipY">上下反転</button><button data-transform="turn">右に回転</button></div>${tiles("art", art)}<button data-art-add ${p.art.length >= 20 ? "disabled" : ""}>絵を追加</button>`;
    const body = `${sequence(p.art[art])?'<small>ゲームではアニメを表示中。基本の絵に戻すには「ゲームで再生」をオフ。</small>':""}<button data-poses aria-expanded="${showFrames}" aria-controls="poses">向きと動き　${poses[frame]} ${showFrames?"▴":"▾"}</button>
      <div id="poses" ${showFrames?"":"hidden"}><div class="row frames">${poses.map((x,i)=>`<button data-frame="${i}" aria-pressed="${i===frame}"><canvas width="16" height="16" data-pose="${i}"></canvas>${x}</button>`).join("")}</div></div>`;
    middle=`<div class="edit-switch"><button data-movie="base" aria-pressed="${!animMode}">基本の絵</button><button data-movie="sequence" aria-pressed="${animMode}">アニメ${sequence(p.art[art])?" ●":""}</button></div>${animMode?sequenceTools(p.art[art]):body}<div class="native"><canvas id="native" width="16" height="16"></canvas>等倍 <i id="swatch"></i><span id="native-info"></span></div><div class="mapframe pixel"><canvas id="pixels" width="384" height="384" aria-label="ドット絵編集盤"></canvas></div>`;
    if(animMode&&!p.art[art].clip)middle=middle.split('<div class="native">')[0];
    const sorted = p.palette
      .map((x, i) => ({ x, i, v: brightness(x[1]) }))
      .sort((a, b) => a.v - b.v);
    right =
      field(
        "絵の名前",
        `<input data-art-name maxlength="25" value="${escape(p.art[art].name)}">`,
      ) +
      `<div class="palette">${sorted.map(({ x, i }) => `<button data-color="${i}" aria-pressed="${i === pxCol}"><b style="background:${x[1]}"></b>${escape(x[0])}</button>`).join("")}</div>` +
      field(
        "選んだ色を変更",
        `<input type="color" data-custom value="${p.palette[pxCol][1]}">`,
      ) +
      field(
        "色の名前",
        `<input data-colorname maxlength="15" value="${escape(p.palette[pxCol][0])}">`,
      ) +
      field(
        "色の見え方を試す",
        `<select data-vision>${["通常", "P型の目安", "D型の目安", "T型の目安", "明るさだけ"].map((x, i) => `<option value="${i}" ${vision === String(i) || (!i && vision === "normal") ? "selected" : ""}>${x}</option>`).join("")}</select>`,
      );
  } else if (tab === "events") {
    side =
      `<div class="row">${Object.keys(C.KINDS)
        .map(
          (x) =>
            `<button data-kind="${x}" aria-pressed="${tool === x}">${C.LABEL[x]}</button>`,
        )
        .join("")}</div>` +
      field(
        "マップ",
        `<select data-selectmap>${opt(
          p.maps.map((a) => a.name),
          map,
        )}</select>`,
      ) +
      `<ul class="event-list">${p.events
        .filter((e) => e.m === map)
        .map(
          (e) =>
            `<li><button data-event="${escape(e.id)}" aria-pressed="${evId === e.id}">${p.events.indexOf(e)+1}　${escape(e.title)}</button></li>`,
        )
        .join("")}</ul>`;
    middle = `<p class="muted">${escape(m.name)} · 数字で編集、空きマスで追加</p><div class="mapframe"><canvas id="board" width="${m.w * 16}" height="${m.h * 16}" aria-label="出来事を置く盤"></canvas></div>`;
    right = selected
      ? eventForm(selected)
      : "<p>地図の数字か一覧から選んでください。</p>";
  } else if (tab === "data") {
    side =
      "<p>品物は最大16種類です。</p><button data-add-item>品物を追加</button>";
    middle = p.items
      .map(
        (x, i) =>
          `<article class="card"><h3>${escape(x.name)}</h3>${field("品物の名前", `<input data-item="${i}" data-ifield="name" value="${escape(x.name)}">`)}${field("種類", `<select data-item="${i}" data-ifield="kind">${opt(Adv.inventoryLabels, x.kind)}</select>`)}<div class="row">${field("効果・装備の強さ", `<input type="number" min="0" max="99" data-item="${i}" data-ifield="power" value="${x.power}">`)}${field("店での価格", `<input type="number" min="0" max="999" data-item="${i}" data-ifield="price" value="${x.price}">`)}</div></article>`,
      )
      .join("");
    right =
      field("主人公の体力（1〜99）", numProp("hp", 1, 99)) +
      field("主人公の攻撃（1〜30）", numProp("attack", 1, 30)) +
      field("最初のお金（0〜999）", numProp("startGold", 0, 999)) +
      '<p class="muted">装備は持っている中で一番強いものを使います。薬は持ち物でA、戦いではBで使います。</p>';
  } else if (tab === "sound") {

    middle = `<div class="studio"><span id="listening" aria-live="polite">試聴だけでは変更されません</span><button data-audio-stop>■ 停止</button><div id="applySound" hidden></div></div><h2>BGM</h2>
    <div class="tracks">${Adv.music.slice(1).map((name,i)=>`<button data-audio-theme="${i+1}" aria-pressed="false"><span aria-hidden="true">▶</span>${escape(name)}</button>`).join("")}</div>
    <h2>効果音</h2>
    <label>試す場面<select id="listen">${opt(["決定","宝箱","回復","攻撃","敗北","購入","勝利","カーソル","セーブ"],1)}</select></label>
    <div class="tracks">${Adv.paletteSfx.map((name,i)=>!i||i===3?"":`<button data-audio-effect="${i}" aria-pressed="false"><span aria-hidden="true">♪</span>${name}</button>`).join("")}</div>`;
    side = `<article><h3>効果音を自作</h3><p class="muted">「音の設定」で効果音を「自作」に。</p>${field("高さ（90〜1600 Hz）", `<input type="number" min="90" max="1600" data-fxfield="hz" value="${p.customSfx.hz}">`)}${field("長さ（40〜230ミリ秒）", `<input type="number" min="40" max="230" data-fxfield="ms" value="${p.customSfx.ms}">`)}${field("音色", `<select data-fxfield="wave">${opt(["細い", "軽い", "ふつう", "太め"], p.customSfx.wave)}</select>`)}<button data-audio-custom>自作の音を試聴</button></article>`;
    right =
      field(
        "対象のマップ",
        `<select data-selectmap>${opt(
          p.maps.map((x) => x.name),
          map,
        )}</select>`,
      ) +
      field(
        "このマップのBGM",
        `<select data-mfield="music">${opt(Adv.music, p.maps[map].music)}</select>`,
      ) +
      field(
        "戦いのBGM",
        `<select data-pfield="musicBattle" data-num>${opt(Adv.music, p.musicBattle)}</select>`,
      ) +
      field(
        "ボスのBGM",
        `<select data-pfield="musicBoss" data-num>${opt(Adv.music, p.musicBoss)}</select>`,
      ) +
      field(
        "効果音",
        `<select data-pfield="fx" data-num>${opt(Adv.paletteSfx, p.fx)}</select>`,
      );
  } else if (tab === "graph") {
    side =
      '<p>ドアの行き先を確認できます。</p><button data-tab="events">出来事を直す</button>';
    const reachable = new Set([p.spawn.m]);
    let changed = true;
    while (changed) {
      changed = false;
      for (const e of p.events)
        if (
          e.kind === "door" &&
          reachable.has(e.m) &&
          p.maps[e.a] &&
          !reachable.has(e.a)
        ) {
          reachable.add(e.a);
          changed = true;
        }
    }
    middle = p.maps
      .map(
        (a, i) =>
          `<article class="card"><h3>${escape(a.name)}</h3><p>${i === p.spawn.m ? "開始マップ" : reachable.has(i) ? "✓ 道があります" : "！ 開始マップからつながっていません"}</p><ul>${
            p.events
              .filter((e) => e.kind === "door" && e.m === i)
              .map(
                (e) =>
                  `<li>${escape(e.title)}：${p.maps[e.a] ? escape(p.maps[e.a].name) + " (" + (e.b + 1) + "," + (e.c + 1) + ")" : "！ 行き先未設定"}</li>`,
              )
              .join("") || "<li>出発するドアなし</li>"
          }</ul></article>`,
      )
      .join("");
    right = issues.length
      ? `<ul>${issues.map((x) => `<li>${escape(x.label)}：${escape(x.reason)}</li>`).join("")}</ul>`
      : "<p>✓ 書き出せます。</p>";
  } else {
    side =
      '<p>題名と主人公を変えて、自分の冒険にしましょう。</p><button data-page="export" class="primary">書き出しへ</button><div class="row"><button data-snapshot>今の状態を保存</button><button data-restore-points>以前の状態に戻す</button></div>';
    middle =
      field(
        "ゲームの題名",
        `<input maxlength="27" data-pfield="title" value="${escape(p.title)}">`,
      ) +
      field(
        "紹介文（あらすじと遊び方）",
        `<textarea data-pfield="description" maxlength="600">${escape(p.description ?? "")}</textarea>`,
      ) +
      field(
        "作品ファイルの表紙",
        `<select data-pfield="cover" data-num>${opt(
          p.art.map((x) => x.name),
          p.cover ?? p.hero,
        )}</select>`,
      ) +
      field(
        "タイトル画面の説明",
        `<textarea data-pfield="intro">${escape(p.intro)}</textarea>`,
      ) +
      field(
        "主人公の呼び名（編集用）",
        `<input maxlength="20" data-pfield="heroName" value="${escape(p.heroName)}">`,
      ) +
      field(
        "主人公の絵",
        `<select data-pfield="hero" data-num>${opt(
          p.art.map((x) => x.name),
          p.hero,
        )}</select>`,
      ) +
      field(
        "タイトル画面の絵",
        `<select data-pfield="titleArt" data-num>${opt(
          p.art.map((x) => x.name),
          p.titleArt,
        )}</select>`,
      ) +
      field(
        "ゲームオーバーの文章",
        `<textarea data-pfield="loseText">${escape(p.loseText)}</textarea>`,
      ) +
      field(
        "クリア画面の文章",
        `<textarea data-pfield="clearText">${escape(p.clearText)}</textarea>`,
      ) +
      field(
        "終えるとクリアになる出来事",
        `<select data-pfield="finishEvent" data-num><option value="255">指定なし・クリア出来事を使う</option>${opt(
          p.events.map((x) => x.title),
          p.finishEvent,
        )}</select>`,
      );
    right =
      `<p>開始位置：${escape(p.maps[p.spawn.m]?.name)} (${p.spawn.x + 1},${p.spawn.y + 1})</p><button data-spawn>開始位置を変更</button><p>復活地点：${escape(p.maps[p.cp.m]?.name)}（${p.cp.x + 1}, ${p.cp.y + 1}）</p><button data-setcp>復活地点を変更</button><h3 style="margin-top:1rem">宝箱の中身</h3>` +
      field(
        "鍵などの名前（編集用）",
        `<input maxlength="22" data-item-name value="${escape(p.items[0].name)}">`,
      );
  }
  if(tab==="map"||tab==="pixel"||tab==="events"){
    const pick=shelfButton(tab,"＋ 絵を選ぶ（マモノ・人物など）");
    middle=pick+middle;
    side=pick+side;
    if(tab==="events"&&["talk","battle"].includes(tool)&&brushSprite!=null&&p.art[brushSprite]?.sourceKind===tool){
      middle=middle.replace("数字で編集、空きマスで追加",escape(p.art[brushSprite].name)+"を空きマスに置く");
    }
  }
  if(tab==="map"&&["pen","fill"].includes(tool)){
    const special=({battle:["battle","戦える敵を置く"],talk:["talk","話せる人を置く"]})[p.art[tile].sourceKind]||{5:["start","主人公の開始位置にする"],6:["talk","話せる人を置く"],7:["chest","開けられる宝箱を置く"],8:["sign","読める看板を置く"],9:["door","移動できるドアを置く"],13:["battle","戦える敵を置く"]}[tile];
    if(special) middle=middle.replace('<div class="mapframe">',`<div class="tile-note">今は絵だけ <button data-interact="${special[0]}">${special[1]}</button></div><div class="mapframe">`);
  }
  if(tab==="map")middle+=`<div class="map-actions"><button data-open-animation>${escape(p.art[tile].name)}を動かす</button>${p.art.some(sequence)?`<button data-map-motion aria-pressed="${mapLive}">${mapLive?"■ 停止":"▶ 地図で再生"}</button>`:""}</div>`;
  const spatial = ["map", "pixel", "events"].includes(tab);
  const quick =
    tab === "map"
      ? tiles("tile", tile)
      : tab === "pixel"
        ? `<div class="strip">${p.palette.map(([name, color], i) => `<button data-color="${i}" aria-label="${escape(name)}" aria-pressed="${pxCol === i}" style="background:${color}"></button>`).join("")}</div>`
        : "";
  const actions =
    tab === "map"
      ? ["pen", "erase", "fill", "pick"]
      : tab === "pixel"
        ? ["pen", "erase", "fill", "pick"]
        : [];
  const titles = {
    map: ["素材", "地図設定"],
    pixel: ["ツール", "色と名前"],
    events: ["種類と一覧", "内容"],
    data: ["品物追加", "主人公"],
    sound: ["自作音", "音の設定"],
    settings: ["編集履歴", "開始位置"],
    graph: ["ドア編集", "エラー"],
  }[tab];
  const scroll = $(".quick .tile-grid,.quick .strip")?.scrollLeft || 0;
  const tabPos = $(".modes")?.scrollLeft || 0;
  main.innerHTML = `<section class="desk">
 <div class="bar"><div class="filename"><b id="projectTitle">${escape(p.title)}</b><small id="saved">${escape(saveStatus)}</small></div>
 <button id="rescue" data-backup-current ${unsaved ? "" : "hidden"}>作品ファイルを保存</button>
 <button data-undo aria-label="元に戻す" title="元に戻す" ${past.length ? "" : "disabled"}>${ico("undo")}</button>
 <button data-redo aria-label="やり直す" title="やり直す" ${future.length ? "" : "disabled"}>${ico("undo")}</button>
 <button class="primary" data-play>${ico("play")}試しに遊ぶ</button><button data-page="export">${ico("down")}書き出す</button></div>
 <nav class="modes" aria-label="編集モード">${Object.entries(label)
   .map(
     ([k, n]) =>
       `<button data-tab="${k}" aria-pressed="${tab === k}">${ico(k)}${n}</button>`,
   )
   .join("")}</nav>
 ${guideBar()}
 <div class="mobilebar">${["tools", "canvas", "details"].map((v, i) => `<button data-mobile="${v}" aria-pressed="${v === mobile}">${[titles[0], ({map:"地図",events:"配置",data:"品物一覧",settings:"作品情報",graph:"接続先",pixel:"描く",sound:"試聴"})[tab], titles[1]][i]}</button>`).join("")}</div>
 <div class="workspace" data-mode="${tab}" data-mobile="${mobile}">
 ${panel(titles[0], side, "tools")}
 <div class="card center">
 ${spatial ? `<div class="header2"><strong class="action-name">${escape(actionName())}</strong><button data-grid aria-pressed="${showGrid}">マス目</button></div>` : ""}
 ${middle}
 ${spatial ? `<div class="quick"><div class="row">${actions.map((k) => button(k, k === (tab === "pixel" ? pixelTool : tool), tab === "map" ? "tool" : "ptool")).join("")}</div>${quick}</div>` : ""}
 <details><summary>操作のヒント</summary><p>${notes[tab]}</p></details></div>
 ${panel(titles[1], right, "details")}</div>
 <details class="capacity"><summary>容量とエラー${issues.length?"（"+issues.length+"件）":""}</summary><small id="size">絵 ${p.art.length}/20　地図 ${p.maps.length}/8　出来事 ${p.events.length}/96　${issues.length ? "要確認 " + issues.length + "件" : "✓ 書き出し可能"}</small></details></section>`;
  const rail = $(".quick .tile-grid,.quick .strip");
  if (rail) rail.scrollLeft = scroll;
  $(".modes").scrollLeft = tabPos;
  drawEditor();
  bindCanvas();
  syncPreview();
  const mode = $(".modes [aria-pressed=true]");
  if (mode) {
    const bar = $(".modes");
    if (
      mode.offsetLeft < bar.scrollLeft ||
      mode.offsetLeft + mode.offsetWidth > bar.scrollLeft + bar.clientWidth
    )
      bar.scrollLeft = mode.offsetLeft - 60;
  }
}
function numProp(k, min, max) {
  return `<input type="number" min="${min}" max="${max}" data-pfield="${k}" data-num value="${p[k]}">`;
}
function itemPicker(k, n) {
  return `<select data-efield="${k}" data-num><option value="255" ${n === 255 ? "selected" : ""}>なし</option>${opt(
    p.items.map((x) => x.name),
    n,
  )}</select>`;
}
function stage2Fields(e) {
  const num = (k, lo, hi) =>
    `<input data-efield="${k}" type="number" min="${lo}" max="${hi}" value="${e[k]}">`;
  if (e.kind === "heal") return field("必要なお金", num("price", 0, 999));
  if (e.kind === "shop")
    return (
      "<h3>売る品物（最大4種類）</h3>" +
      p.items
        .map(
          (i, k) =>
            `<label class="field"><span><input type="checkbox" style="width:auto;min-height:0" data-shop-item="${k}" ${e.sell.includes(k) ? "checked" : ""}> ${escape(i.name)}：${i.price} G</span></label>`,
        )
        .join("")
    );
  if (e.kind === "battle")
    return (
      field("敵の体力", num("hp", 1, 99)) +
      field("敵の攻撃", num("atk", 1, 30)) +
      field("勝ったときのお金", num("reward", 0, 999)) +
      field("勝ったときの品物", itemPicker("give", e.give)) +
      field(
        "普通の敵・ボス",
        `<select data-efield="boss" data-num>${opt(["普通の敵", "ボス"], +e.boss)}</select>`,
      ) +
      `<p class="note">素手なら勝つまで約 ${Math.ceil(e.hp / p.attack)} 回。相手の攻撃を ${Math.ceil(p.hp / e.atk)} 回受けると体力が尽きます。</p>`
    );
  if (e.kind === "trade")
    return (
      field("主人公が渡す品物", itemPicker("take", e.take)) +
      field("主人公が受け取る品物", itemPicker("give", e.give))
    );
  return "";
}
function eventForm(e) {
  const ef = (name, v, type = "text") =>
    `<input data-efield="${name}" type="${type}" value="${escape(v)}" ${type === "number" ? 'min="0" max="65535"' : ""}>`;
  const idx = p.events.indexOf(e);
  return (
    shelfButton("event",e.kind==="battle"?"マモノの絵を変える":"絵を変える") + field("出来事の名前", ef("title", e.title)) +
    field(
      "種類",
      `<select data-efield="kind">${Object.keys(C.KINDS)
        .map(
          (k) =>
            `<option value="${k}" ${e.kind === k ? "selected" : ""}>${C.LABEL[k]}</option>`,
        )
        .join("")}</select>`,
    ) +
    field(
      "絵",
      `<select data-efield="sprite" data-num><option value="255" ${e.sprite === 255 ? "selected" : ""}>絵なし</option>${opt(
        p.art.map((a) => a.name),
        e.sprite,
      )}</select>`,
    ) +
    field(
      "キャラの向き",
      `<select data-efield="look" data-num>${opt(["左", "右", "上", "下"], e.look)}</select>`,
    ) +
    field(e.kind==="talk"?"セリフ":"表示する文", `<textarea data-efield="text">${escape(e.text)}</textarea>`) +
    `<div id="textcheck" class="muted">${textCheck(e.text)}</div><details><summary>表示を確認</summary><div id="textview" class="play-caption">${escape(previewText(e.text))}</div></details>` +
    (e.kind === "chest"
      ? field(
          "中身",
          `<select data-efield="a" data-num><option value="255" ${e.a === 255 ? "selected" : ""}>品物なし</option>${opt(
            p.items.map((x) => x.name),
            e.a,
          )}</select>`,
        ) + field("お金（0〜65535）", ef("cash", e.cash, "number"))
      : e.kind === "door"
        ? field(
            "行き先のマップ",
            `<select data-efield="a" data-num><option value="255" ${e.a === 255 ? "selected" : ""}>選んでください</option>${opt(
              p.maps.map((x) => x.name),
              e.a,
            )}</select>`,
          ) +
          field(
            "着くマス・左から（1〜20）",
            `<input data-efield="b" data-inset type="number" min="1" max="20" value="${e.b === 255 ? "" : e.b + 1}">`,
          ) +
          field(
            "着くマス・上から（1〜16）",
            `<input data-efield="c" data-inset type="number" min="1" max="16" value="${e.c === 255 ? "" : e.c + 1}">`,
          )
        : "") +
    stage2Fields(e) +
    field(
      "いつ使える？",
      `<select data-efield="condition" data-num>${opt(["いつでも", "品物を持っていたら", "別の出来事を終えたら"], e.condition)}</select>`,
    ) +
    (e.condition === 1
      ? field(
          "どの品物？",
          `<select data-efield="arg" data-num>${opt(
            p.items.map((x) => x.name),
            e.arg,
          )}</select>`,
        )
      : e.condition === 2
        ? field(
            "どの出来事？",
            `<select data-efield="arg" data-num>${p.events.map((a, i) => `<option value="${i}" ${e.arg === i ? "selected" : ""} ${i === idx ? "disabled" : ""}>${escape(a.title)}</option>`).join("")}</select>`,
          )
        : "") +
    field(
      "条件に合わない・すでに開けたとき",
      `<textarea data-efield="other">${escape(e.other)}</textarea>`,
    ) +
    `<div class="row"><button data-test-event>この出来事を試す</button><button data-event-dupe>複製して置く</button><button data-event-del>削除</button></div>`
  );
}
function brightness(hex) {
  return [0.2126, 0.7152, 0.0722].reduce(
    (a, k, i) => a + k * parseInt(hex.slice(1 + 2 * i, 3 + 2 * i), 16),
    0,
  );
}
function lookColor(hex) {
  if (vision === "normal" || vision === "0") return hex;
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const y = brightness(hex),
    v =
      vision === "1"
        ? [0.55 * r + 0.45 * g, 0.56 * r + 0.44 * g, b]
        : vision === "2"
          ? [0.62 * r + 0.38 * g, 0.7 * r + 0.3 * g, b]
          : vision === "3"
            ? [r, 0.46 * g + 0.54 * b, 0.43 * g + 0.57 * b]
            : [y, y, y];
  return "rgb(" + v.map(Math.round).join(",") + ")";
}
function artDraw(ctx, q, idx, x, y, scale, transparent = false, sim = false) {
  const a = q.art[idx];
  if (!a) return;
  const frameData = arguments[8] ?? a.pixels;
  for (let y0 = 0; y0 < 16; y0++)
    for (let x0 = 0; x0 < 16; x0++) {
      const c = frameData[y0 * 16 + x0];
      if (c || !transparent) {
        ctx.fillStyle = sim ? lookColor(q.palette[c][1]) : q.palette[c][1];
        ctx.fillRect(x + x0 * scale, y + y0 * scale, scale, scale);
      }
    }
}
function eventPose(q,e){
 const sprite=q.art[e.sprite];
 return e.look===3?sprite?.pixels:sprite?.frames?.[e.look*2];
}
function drawEditor() {
  const stamp=performance.now();
  colorPreview();
  document
    .querySelectorAll("canvas[data-thumb]")
    .forEach(el=>{
      const i=Number(el.dataset.thumb),ctx=el.getContext("2d");
      ctx.clearRect(0,0,16,16);
      artDraw(ctx,p,i,0,0,1,transparentSprite(i));
    });
  const canvas = $("#board");
  if (canvas) {
    const ctx = canvas.getContext("2d"),
      m = p.maps[map];
    for (let y = 0; y < m.h; y++)
      for (let x = 0; x < m.w; x++) {
        artDraw(ctx,p,m.tiles[y*m.w+x],x*16,y*16,1,false,false,tab==="map"&&mapLive?atTime(p.art[m.tiles[y*m.w+x]],stamp):undefined);
        ctx.strokeStyle = "#172c263d";
        if (showGrid) ctx.strokeRect(x * 16 + 0.5, y * 16 + 0.5, 15, 15);
      }
    p.events.forEach((e, i) => {
      if (e.m !== map) return;
      if (e.sprite !== 255)
        artDraw(ctx, p, e.sprite, e.x * 16, e.y * 16, 1, true,false,(tab==="map"&&mapLive?atTime(p.art[e.sprite],stamp):null)??eventPose(p,e));
      if (tab === "events") {
        ctx.fillStyle = e.id === evId ? "#853c13" : "#23343e";
        ctx.fillRect(e.x * 16, e.y * 16, 16, 14);
        ctx.fillStyle = "white";
        ctx.font = "bold 12px sans-serif";
        ctx.fillText(i + 1, e.x * 16 + 1, e.y * 16 + 11, 14);
      }
    });
    if (p.spawn.m === map) {
      const s = p.spawn;
      artDraw(ctx,p,p.hero,s.x*16,s.y*16,1,true,false,tab==="map"&&mapLive?atTime(p.art[p.hero],stamp):undefined);
      ctx.strokeStyle = "#fff5af";
      ctx.lineWidth = 2;
      ctx.strokeRect(s.x * 16 + 1, s.y * 16 + 1, 14, 14);
      ctx.lineWidth = 1;
    }
  }
  const pixels = $("#pixels");
  if (pixels) {
    paintFrames();
    if(showFrames)document.querySelectorAll("[data-pose]").forEach(c=>{
      const n=Number(c.dataset.pose),sheet=p.art[art];
      const g=c.getContext("2d");g.clearRect(0,0,16,16);
      artDraw(g,p,art,0,0,1,true,false,n===6?sheet.pixels:sheet.frames?.[n]);
    });
    const ctx = pixels.getContext("2d");
    ctx.clearRect(0,0,384,384);
    artDraw(ctx,p,art,0,0,24,transparentSprite(art),true,displayedPixels());
    if(animMode&&ghost&&cel>0){
      ctx.save();ctx.globalAlpha=.25;
      artDraw(ctx,p,art,0,0,24,transparentSprite(art),true,p.art[art].clip.cells[cel-1]);
      ctx.restore();
    }
    ctx.strokeStyle = "#102d3a60";
    if (showGrid)
      for (let i = 0; i < 16; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 24, 0);
        ctx.lineTo(i * 24, 384);
        ctx.moveTo(0, i * 24);
        ctx.lineTo(384, i * 24);
        ctx.stroke();
      }
  }
}
function drawGame(canvas, q, s,refresh=false) {
  const ms=canvas?.id==="game"?Math.max(0,performance.now()-gameStart):0;
  if (!canvas || !s) return;
  const ctx = canvas.getContext("2d"),
    m = q.maps[s.m];
  const ox = m.w <= 15 ? Math.trunc((15 - m.w) / 2) : -Math.max(0, s.x - 7),
    oy = m.h <= 10 ? Math.trunc((10 - m.h) / 2) : -Math.max(0, s.y - 5);
  ctx.fillStyle = "#32644f";
  ctx.fillRect(0, 0, 240, 160);
  for (let y = 0; y < m.h; y++)
    for (let x = 0; x < m.w; x++)
      artDraw(ctx,q,m.tiles[y*m.w+x],(x+ox)*16,(y+oy)*16,1,false,false,atTime(q.art[m.tiles[y*m.w+x]],ms));
  q.events.forEach((e) => {
    if (
      e.m === s.m &&
      e.sprite !== 255 &&
      !(["chest", "battle"].includes(e.kind) && s.done[e.id])
    )
      artDraw(ctx, q, e.sprite, (e.x + ox) * 16, (e.y + oy) * 16, 1, true,false,atTime(q.art[e.sprite],ms)??eventPose(q,e));
  });
  const hero = q.art[q.hero],
    k = Adv.keys.indexOf(s.dir) * 2 + s.frame;
  artDraw(
    ctx,
    q,
    q.hero,
    (s.x + ox) * 16,
    (s.y + oy) * 16,
    1,
    true,
    false,
    atTime(hero,ms)??(k === 6 ? hero.pixels : hero.frames?.[k]),
  );
  if(!refresh&&canvas.id==="game"){
    const box=$("#dialogue");
    box.hidden=!s.dialog;
    box.classList.toggle("above",s.y+oy>=5);
    if(s.dialog){
      const start=(s.dialogPage||0)*4;
      box.textContent=dialogLines(s.dialog).slice(start,start+4).map(row=>row.map(o=>o.ch).join("")).join("\n");
    }
  }
}
function readable(s){
 return String(s).replaceAll("゛","\u3099").replaceAll("゜","\u309a").normalize("NFC");
}
const letters=Object.fromEntries(Object.entries(TILE_FONT.codes).map(([c,n])=>[n,c]));
letters[32]=" ";
function dialogLines(s){
 const lines=[[]],bytes=C.jtext(s).bytes;
 let x=0;
 for(let i=0;i<bytes.length;i++){
   let id=bytes[i];
   let ch=letters[id];
   const joined=TILE_FONT.combined[id][bytes[i+1]-246];
   if(joined){id=joined;ch=readable(ch+letters[bytes[++i]]);}
   const bits=TILE_FONT.large[id];
   const w=id>=32&&id<=126&&!bits[0]&&bits.every(v=>v<256)?8:16;
   if(id===10||x+w>224){lines.push([]);x=0;}
   if(id!==10){lines.at(-1).push({id,x,ch});x+=w;}
 }
 return lines;
}
function textCheck(s) {
  const q = C.jtext(s);
  return q.bad.length
    ? "！ 使えない文字：" + q.bad.join(" ")
    : q.overflow
      ? "！ 179字分を超えています。"
      : q.bytes.length + " / 179 字分";
}
function previewText(s) {
  return readable(s);
}
function fill(a, w, h, x, y, v) {
  const before = a[y * w + x];
  if (before === v) return;
  const q = [y * w + x];
  a[q[0]] = v;
  for (let i = 0; i < q.length; i++) {
    const z = q[i],
      u = z % w;
    for (const n of [
      u ? z - 1 : -1,
      u + 1 < w ? z + 1 : -1,
      z >= w ? z - w : -1,
      z + w < w * h ? z + w : -1,
    ])
      if (n >= 0 && a[n] === before) {
        a[n] = v;
        q.push(n);
      }
  }
}
function line(a, w, x0, y0, x1, y1, v) {
  let dx = Math.abs(x1 - x0),
    sx = x0 < x1 ? 1 : -1,
    dy = -Math.abs(y1 - y0),
    sy = y0 < y1 ? 1 : -1,
    er = dx + dy;
  for (;;) {
    a[y0 * w + x0] = v;
    if (x0 === x1 && y0 === y1) break;
    let e = 2 * er;
    if (e >= dy) {
      er += dy;
      x0 += sx;
    }
    if (e <= dx) {
      er += dx;
      y0 += sy;
    }
  }
}
let duplicate = null,
  frame = 6,
  ownMute = false;
const displayedPixels = () =>
  animMode&&p.art[art].clip?p.art[art].clip.cells[cel]:frame === 6 ? p.art[art].pixels : Adv.ensureFrames(p.art[art])[frame];
function place(x, y) {
  const m = p.maps[map],
    i = y * m.w + x,
    k = tool;
  if (tab === "events") {
    let existing = p.events.find((e) => e.m === map && e.x === x && e.y === y);
    if (existing) {
      evId = existing.id;
      mobile = "details";
      editor();
      return;
    }
    if (!C.KINDS[k] && !duplicate) {
      toast("先に道具で種類を選んでください。");
      return;
    }
    if (p.events.length >= 96) return toast("これ以上、出来事を置けません。");
    snapshot();
    const defaults = {
      talk: [6, "こんにちは。"],
      sign: [8, "ここを しらべた。"],
      chest: [7, "なかみを みつけた！"],
      door: [9, ""],
      heal: [6, "げんきに なった。"],
      shop: [6, "いらっしゃい。"],
      battle: [13, "かった！"],
      switch: [8, "ぼたんを おした。"],
      trade: [6, "ありがとう。"],
      clear: [7, "おめでとう。"],
    };
    const type = duplicate?.kind ?? k,
      [baseSprite, text] = defaults[type],
      sprite=brushSprite!=null&&p.art[brushSprite]?.sourceKind===type?brushSprite:baseSprite;
    const ev = C.evt(
      map,
      x,
      y,
      type,
      {
        talk: "はなす",
        sign: "ふだ",
        chest: "たからばこ",
        door: "とびら",
        heal: "かいふく",
        shop: "おみせ",
        battle: "たたかい",
        switch: "ぼたん",
        trade: "こうかん",
        clear: "クリア",
      }[type],
      text,
      sprite,
      duplicate ? { ...duplicate, id: C.key(), m: map, x, y } : {},
    );
    duplicate = null;
    p.events.push(ev);
    Adv.extend(p);
    evId = ev.id;
    mobile = "details";
    save();
    editor();
    return;
  }
  if (k === "pick") {
    tile = m.tiles[i];
    tool = "pen";
    editor();
    return;
  }
  if (k === "start" || k === "checkpoint") {
    if (p.art[m.tiles[i]].solid) {
      toast("通れるマスを選んでください。");
      return;
    }
    if (k === "checkpoint") {
      p.cp = { m: map, x, y };
      toast("再開地点を置きました。");
    } else {
      p.spawn = { m: map, x, y };
      toast("開始位置を置きました。");
    }
  } else if (k === "fill") fill(m.tiles, m.w, m.h, x, y, tile);
  else m.tiles[i] = k === "erase" ? 0 : tile;
  drawEditor();
}
function bindCanvas() {
  const el = $("#board") || $("#pixels");
  if (!el) return;
  const isArt = el.id === "pixels";
  function xy(e) {
    const r = el.getBoundingClientRect(),
      w = isArt ? 16 : p.maps[map].w,
      h = isArt ? 16 : p.maps[map].h;
    return [
      Math.max(
        0,
        Math.min(w - 1, Math.floor(((e.clientX - r.left) / r.width) * w)),
      ),
      Math.max(
        0,
        Math.min(h - 1, Math.floor(((e.clientY - r.top) / r.height) * h)),
      ),
    ];
  }
  el.onpointerdown = (e) => {
    if (e.button !== 0 || pointer) return;
    e.preventDefault();
    const [x, y] = xy(e);
    if (tab === "events") {
      place(x, y);
      return;
    }
    if (isArt && pixelTool === "pick") {
      pxCol = displayedPixels()[y * 16 + x];
      pixelTool = "pen";
      editor();
      return;
    }
    if (!isArt && (tool === "copytiles" || tool === "pastetiles")) {
      const m = p.maps[map];
      if (tool === "pastetiles") {
        if (!mapCopy || x + mapCopy.w > m.w || y + mapCopy.h > m.h)
          return toast("範囲が外にはみ出します。");
        snapshot();
        for (let j = 0; j < mapCopy.h; j++)
          for (let i = 0; i < mapCopy.w; i++)
            m.tiles[(y + j) * m.w + x + i] = mapCopy.a[j * mapCopy.w + i];
        save();
        tool = "pen";
        editor();
        toast("地形をはりつけました。出来事はそのままです。");
        return;
      }
      if (!corner || corner.m !== map) {
        corner = { x, y, m: map };
        return editor();
      }
      const l = Math.min(x, corner.x),
        t = Math.min(y, corner.y),
        w = Math.abs(x - corner.x) + 1,
        h = Math.abs(y - corner.y) + 1;
      mapCopy = {
        w,
        h,
        a: Array.from(
          { length: w * h },
          (_, i) => m.tiles[(t + Math.floor(i / w)) * m.w + l + (i % w)],
        ),
      };
      corner = null;
      tool = "pastetiles";
      editor();
      toast(w + "×" + h + "をコピー。はりつけ先を選んでください。");
      return;
    }
    if (!isArt && tool === "pick") {
      place(x, y);
      return;
    }
    snapshot();
    pointer = {
      id: e.pointerId,
      x,
      y,
      lastX: x,
      lastY: y,
      old: isArt ? displayedPixels().slice() : null,
    };
    el.setPointerCapture(e.pointerId);
    if (!isArt) {
      place(x, y);
      return;
    }
    const a = displayedPixels();
    if (pixelTool === "fill") fill(a, 16, 16, x, y, pxCol);
    else if (["pen", "erase"].includes(pixelTool))
      a[y * 16 + x] = pixelTool === "erase" ? 0 : pxCol;
    drawEditor();
  };
  el.onpointermove = (e) => {
    if (!pointer || e.pointerId !== pointer.id) return;
    const [x, y] = xy(e),
      old = pointer;
    if (x === old.lastX && y === old.lastY) return;
    if (!isArt) {
      if (tool === "pen" || tool === "erase")
        line(
          p.maps[map].tiles,
          p.maps[map].w,
          old.lastX,
          old.lastY,
          x,
          y,
          tool === "erase" ? 0 : tile,
        );
      drawEditor();
    } else {
      const a = displayedPixels();
      if (pixelTool === "pen" || pixelTool === "erase")
        line(
          a,
          16,
          old.lastX,
          old.lastY,
          x,
          y,
          pixelTool === "erase" ? 0 : pxCol,
        );
      if (
        pixelTool === "line" ||
        pixelTool === "rect" ||
        pixelTool === "move"
      ) {
        a.splice(0, 256, ...old.old);
        if (pixelTool === "line") line(a, 16, old.x, old.y, x, y, pxCol);
        if (pixelTool === "rect") {
          line(a, 16, old.x, old.y, x, old.y, pxCol);
          line(a, 16, x, old.y, x, y, pxCol);
          line(a, 16, x, y, old.x, y, pxCol);
          line(a, 16, old.x, y, old.x, old.y, pxCol);
        }
        if (pixelTool === "move") {
          a.fill(0);
          old.old.forEach((c, i) => {
            const xx = (i % 16) + x - old.x,
              yy = (i >> 4) + y - old.y;
            if (xx >= 0 && yy >= 0 && xx < 16 && yy < 16) a[yy * 16 + xx] = c;
          });
        }
      }
      drawEditor();
    }
    old.lastX = x;
    old.lastY = y;
  };
  function end(e) {
    if (pointer && pointer.id === e.pointerId) {
      pointer = null;
      save();
      editor();
    }
  }
  el.onpointerup = end;
  el.onpointercancel = end;
  el.onlostpointercapture = end;
}
function goPlay(q, sample = false, event = null) {
  if (C.verify(q).some((x) => x.label === "開始位置"))
    return toast("開始位置を通れるマスに置いてください。");
  gameStart=performance.now();lastBeat="";
  view = q;
  Snd.stop(); Snd.mute(ownMute);
  Snd.start();
  fromSample = sample;
  playBack = screen;
  if (event) {
    const m = q.maps[event.m],
      around = [
        [event.x, event.y + 1, "up"],
        [event.x - 1, event.y, "right"],
        [event.x, event.y - 1, "down"],
        [event.x + 1, event.y, "left"],
      ].find(
        ([x, y]) =>
          x >= 0 &&
          y >= 0 &&
          x < m.w &&
          y < m.h &&
          !q.art[m.tiles[y * m.w + x]].solid,
      );
    playing = C.play(q);
    playing.m = event.m;
    [playing.x, playing.y, playing.dir] = around ?? [event.x, event.y, "down"];
  } else playing = C.play(q);
  open("play");
}
function playPage() {
  const problems = C.verify(view);
  main.innerHTML = `<section class="shell play-shell"><div class="header2"><h1>${escape(view.title)}</h1><button data-play-back>${fromSample ? "ホームへ戻る" : "編集へ戻る"}</button></div>
 ${problems.length ? `<div class="note"><b>！ 設定を確認</b><ul>${problems.map((x) => `<li>${escape(x.label)}：${escape(x.reason)}</li>`).join("")}</ul></div>` : ""}
 <div class="playbox"><div class="viewport"><canvas id="game" width="240" height="160" aria-label="冒険の画面"></canvas><div id="dialogue" role="status" hidden></div></div><div class="controls"><div class="dpad"><span></span><button data-input="up" aria-label="上">↑</button><span></span><button data-input="left" aria-label="左">←</button><button data-input="down" aria-label="下">↓</button><button data-input="right" aria-label="右">→</button></div><div class="actionpad"><button data-input="a" aria-label="A 調べる">A</button><button data-input="b" aria-label="B 戻る">B</button></div></div><div id="play-status" class="banner"></div><div id="caption" class="play-caption" aria-live="polite"></div></div>
 <details><summary>キーとコントローラー</summary><p class="muted">${Object.entries(
   keys,
 )
   .map(([a, v]) =>
     escape(
       {
         left: "左",
         right: "右",
         up: "上",
         down: "下",
         a: "A",
         b: "B",
         start: "保存",
       }[a] +
         " " +
         v,
     ),
   )
   .join("・")}。<span id="pad">コントローラー未接続</span></p></details>
 <div class="row"><button data-play-reset>最初から</button><label>セーブ枠 <select data-trial-slot aria-label="試遊のセーブ枠">${opt(["1", "2", "3"], trialSlot)}</select></label><button data-play-save>セーブ</button><button data-play-load>ロード</button><button data-keysetup>キー設定</button><button data-mute>${ownMute?"音を出す":"消音"}</button>${fromSample ? '<button data-new="template">見本をコピーして編集</button>' : ""}</div><p class="muted">セーブはこの試遊専用です。</p></section>`;

  drawPlaying();
  lastInput = 0;
  oldButtons = [];
  if (!gameLoop) gameLoop = requestAnimationFrame(pad);
}
function audition(i,fx){
  $("#listening").textContent=(fx?"試聴　":"試聴中　")+(fx?Adv.paletteSfx:Adv.music)[i];
  const area=$("#applySound");
  area.hidden=false;
  area.innerHTML=(fx?"":`<select id="dest" aria-label="使う場面"><option value="[data-mfield=music]">${escape(p.maps[map].name)}</option><option value="[data-pfield=musicBattle]">戦闘</option><option value="[data-pfield=musicBoss]">ボス</option></select>`)+`<button class="primary" data-sound-use="${fx?"fx":"bgm"}" data-index="${i}">${fx?"効果音に設定":"この曲を使う"}</button>`;
}
function drawPlaying() {
  if (!$("#game")) return;
  drawGame($("#game"), view, playing);
  const s = playing,
    u = s.ui,
    m = view.maps[s.m],
    e = u && view.events[u.index];
  $("#play-status").textContent =
    "体力 " +
    s.hp +
    " / " +
    view.hp +
    " ・ お金 " +
    s.cash +
    " G ・ " +
    (ownMute ? "消音中" : "音あり");
  let label = s.dialog || "A 調べる　B 持ち物";
  if (!s.dialog && s.clear) label = view.clearText;
  if (!s.dialog && u?.mode === "battle")
    label = e.title + "：敵の体力 " + u.hp + "　Aで攻撃、Bで薬。";
  if (!s.dialog && u?.mode === "shop")
    label =
      "お店　" +
      e.sell
        .map(
          (k, i) =>
            (i === u.cursor ? "▶ " : "・ ") +
            view.items[k].name +
            " " +
            view.items[k].price +
            " G",
        )
        .join("\n") +
      "\n上下で選ぶ、Aで買う、Bで閉じる。";
  if (!s.dialog && u?.mode === "items")
    label =
      "持ち物\n" +
      view.items
        .map((x, i) => ({ x, i }))
        .filter(({ i }) => s.items[i])
        .map(
          ({ x, i }, n) =>
            (n === u.cursor ? "▶ " : "・ ") + x.name + " ×" + s.items[i],
        )
        .join("\n") +
      "\n上下で選ぶ、Aで薬を使う、Bで閉じる。";
  $("#caption").textContent = s.dialog ? dialogLines(s.dialog).length>((s.dialogPage||0)+1)*4?"A 次へ　B 閉じる":"A / B 閉じる" : readable(label);

  Snd.theme(
    u?.mode === "battle"
      ? e.boss
        ? view.musicBoss
        : view.musicBattle
      : (m?.music ?? 0),
  );
}
function command(k) {
  if (!playing || screen !== "play" || modal.open) return;
  if (k === "start") {
    savePlay();
    return;
  }
  if(playing.dialog && k==="a" && dialogLines(playing.dialog).length>((playing.dialogPage||0)+1)*4){
    playing.dialogPage=(playing.dialogPage||0)+1;
    drawPlaying();return;
  }
  if(k==="a"||k==="b") playing.dialogPage=0;
  const menu=playing.ui?.mode;
  C.hit(view, playing, k);
  if(!playing.lastSfx && playing.dialog && k==="a")playing.lastSfx=1;
  if(["shop","items"].includes(menu)&&["up","down"].includes(k))playing.lastSfx=8;
  if (playing.lastSfx && view.fx) {
    if (view.fx === 3) Snd.custom(view.customSfx);
    else Snd.effect(playing.lastSfx, view.fx);
  }
  drawPlaying();
}
function trialSaveKey() {
  return (
    saveKey +
    (fromSample ? "demo" : view.id) +
    (trialSlot ? ":" + trialSlot : "")
  );
}
function savePlay() {
  try {
    localStorage.setItem(trialSaveKey(), JSON.stringify(playing));
    if(view.fx===3)Snd.custom(view.customSfx);else Snd.effect(9,view.fx);
    toast("試遊をセーブしました。");
  } catch {
    toast("試遊を保存できません。");
  }
}
let lastInput = 0,
  oldButtons = [];
function pad(ms) {
  if (screen !== "play") {
    gameLoop = 0;
    return;
  }
  if(!document.hidden&&!modal.open&&view&&playing&&!playing.dialog){
    const next=beatKey(view,Math.max(0,ms-gameStart));
    if(next!==lastBeat){lastBeat=next;drawGame($("#game"),view,playing,true);}
  }
  let g;
  try { g = Array.from(navigator.getGamepads?.() ?? []).find(Boolean); } catch {}
  const s = $("#pad");
  if (s) s.textContent = g ? "コントローラー接続中" : "コントローラー未接続";
  if (g && !document.hidden && document.hasFocus() && !modal.open && !window.PareControls?.busy()) {
    const b = g.buttons.map((x) => x?.pressed);
    if (!modal.open && ms - lastInput > 120) {
      const key =
        b[12] || g.axes[1] < -0.55
          ? "up"
          : b[13] || g.axes[1] > 0.55
            ? "down"
            : b[14] || g.axes[0] < -0.55
              ? "left"
              : b[15] || g.axes[0] > 0.55
                ? "right"
                : null;
      if (key) {
        command(key);
        lastInput = ms;
      }
    }
    if (b[0] && !oldButtons[0]) command("a");
    if (b[1] && !oldButtons[1]) command("b");
    if (b[9] && !oldButtons[9]) command("start");
    oldButtons = b;
  }
  gameLoop = requestAnimationFrame(pad);
}
function exportPage() {
  if (!p) {
    open("list");
    return;
  }
  const errs = C.verify(p);
  main.innerHTML = `<section class="shell help"><div class="header2"><h1>書き出す</h1><button data-page="edit">編集へ戻る</button></div><article class="card"><h2>${escape(p.title)}</h2><canvas id="cover-art" width="16" height="16" class="cover-preview" aria-label="作品の表紙"></canvas><p style="white-space:pre-wrap">${escape(p.description ?? "")}</p><p></p>
 ${errs.length ? `<div class="note"><b>先に直すところ</b><ul>${errs.map((e) => `<li>${escape(e.label)}：${escape(e.reason)}</li>`).join("")}</ul></div>` : ""}
 <hr><h3>あとで編集する</h3><button data-backup-current>${ico("down")}作品ファイルを保存（.tile.json）</button><hr><h3>ゲームとして遊ぶ</h3> <label class="field">遊ぶ環境<select id="target"><option value="mgba">mGBA（エミュレーター）</option><option value="cart">GBA実機（対応カセット）</option></select></label><button class="primary" data-export ${errs.length ? "disabled" : ""}>${ico("down")}.gba を保存</button><p id="export-state" role="status"></p></article>
 <p class="note" id="cart-help" hidden>実機用は対応カセットに .gba を書き込みます。セーブには SRAM 対応が必要です。実機未検証。<a href="guide/#cart">手順を見る</a></p><details><summary>GBAの操作</summary><p>十字キーで移動、Aで調べる、Bで戻る、STARTでセーブ画面、L/Rでセーブ枠の切り替えです。</p></details></section>`;
  artDraw(
    $("#cover-art")?.getContext("2d"),
    p,
    p.cover ?? p.hero,
    0,
    0,
    1,
    false,
    null,
  );
}
function download(blob, name) {
  const link = document.createElement("a"),
    url = URL.createObjectURL(blob);
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1800);
}
function info(s) {
  const content = {
    guide: [
      "作り方：小さな冒険を作る",
      '<ol><li>「作り始める」から見本を選ぶ。</li><li>「ドット絵」でリノの服を塗り替える。</li><li>「マップ」で道や木を置く。開始位置にしたいマスは、道具の「開始位置」を押してから選ぶ。</li><li>「出来事」で村人を選び、話す文章を直す。マップをまたぐドアを置いたら、行き先を通れる場所にする。</li><li>「試しに遊ぶ」で宝箱を開け、鍵でほこらに入る。</li><li>「書き出す」で .gba を保存し、mGBAの内蔵起動環境で開く。</li></ol><p>仕掛けを色だけで区別せず、形や目印も変えましょう。</p><h2>編集の近道</h2><p>P：ペン、E：消す、I：スポイト。Ctrl/⌘+Z：元に戻す、Ctrl/⌘+Shift+Z：やり直し、F2：試遊。</p><button class="primary" data-guide-start>一緒に作る</button> <a href="guide/">宝探しの作り方</a>',
    ],
    help: [
      "よくある質問",
      "<h2>スマホでも作れますか？</h2><p>道具・編集・設定のタブで切り替えます。細かい絵はPCが向いています。</p><h2>書き出せないのはなぜ？</h2><p>開始位置、ドアの行き先、表示できない文字などを、書き出し画面で確認できます。漢字は一部の基本字に対応しています。使えない文字は書き出し前にひらがなに直してください。</p><h2>作品が消えないようにするには？</h2><p>サイトのデータを削除しないでください。書き出したROMから編集作品に戻すことはできません。「作品ファイルを保存」で .tile.json を取り出してください。別のPCでも「作品を読み込む」から開けます。</p><h2>画像はどのように変わりますか？</h2><p>PNGを縦横比を保って16×16に縮小し、今のパレットに合わせます。元画像は変更しません。</p><h2>ネットなしで使えますか？</h2><p>オフライン保存に対応したブラウザーでは、初回の読み込み後に編集・試遊・出力ができます。</p><h2>実機で遊べますか？</h2><p>「書き出す」で「GBA実機」を選び、対応カセットに転送します。動作は機種によって異なります。</p>",
    ],
    terms: [
      "利用規約",
      "<p>ユーザーが新たに作った絵・文章・マップなどの権利はユーザーに帰属します。作成者は、同梱の自作エンジン・見本素材・BGM・効果音を、作成したROMに含めて配ることができます。同梱フォントのライセンス表示は残してください。他人の権利を侵害する素材を使用・配布しないでください。</p><p>初期版は公開投稿、アカウント、作品のアップロードを設けていません。公開機能を将来追加する場合、運営者が連絡・削除窓口を明示します。</p>",
    ],
    privacy: [
      "プライバシーポリシー",
      '<h2>ブラウザーに保存される情報</h2><p>タイルアトリエでは、作品データ（取り込んだ画像を含む）、試遊のセーブ、編集途中に残した記録、キー設定などを、お使いのブラウザー内に保存します。作品や設定をサーバーに送信する機能はなく、運営者はこれらのデータを受け取りません。</p><p>ブラウザーの設定からこのサイトの保存データを消せます。削除する前に、残しておきたい作品は「作品ファイルを保存」でバックアップしてください。</p><h2>広告とアクセス集計</h2><p>作り方ガイドでは、Google AdSense が Cookie を使って広告を表示する場合があります。詳しくは<a href="/privacy.html#advertising">パレあそびのプライバシーポリシー</a>をご覧ください。</p><h2>お問い合わせ</h2><p>このポリシーやデータの扱いに関するご質問は、<a href="https://pareasobi.com/nanpure/contact/" target="_blank" rel="noopener noreferrer">パレあそびのお問い合わせページ</a>からご連絡ください。</p>',
    ],
    license: [
      "ライセンス",
      '<p>キャラクターは Shade の <a href="https://opengameart.org/content/puny-characters">Puny Characters</a>。背景・建物・道具・敵は Kenney の <a href="https://opengameart.org/content/tiny-town">Tiny Town</a>、<a href="https://opengameart.org/content/tiny-battle">Tiny Battle</a>、<a href="https://opengameart.org/content/tiny-dungeon">Tiny Dungeon</a>。いずれも <a href="https://creativecommons.org/publicdomain/zero/1.0/">CC0</a> の素材を切り出し、ゲーム用に減色しています。</p><p>操作アイコンは <a href="./icons-license.txt">Lucide・Feather（ISC / MIT）</a>。BGM・効果音は本ツール用に制作。実機版には起動に必要なヘッダーが含まれます。商用ゲームのROMやBIOSは含みません。第三者の商標・ロゴの権利は各権利者に帰属します。</p><p>文字は DotGothic16 を変換した Tile Atelier 16 を使用。Copyright 2020 The DotGothic16 Project Authors。<a href="./OFL.txt">SIL Open Font License 1.1 全文</a>。GBA版はタイトルでSELECT、左右でページ移動、Bで戻ります。</p><p>ブラウザー試遊は自作の再現ロジックであり、エミュレーターは内蔵しません。外部検証に使用した mGBA は<a href="https://github.com/mgba-emu/mgba/blob/master/LICENSE">MPL-2.0</a>で別配布です。資料：<a href="https://mgba-emu.github.io/gbatek/">GBATEK</a>。</p>',
    ],
  };
  let [title, html] = content[s] ?? content.help;
  if (s === "help" || s === "privacy")
    html = html.replace(
      /<h2>(.*?)<\/h2>([\s\S]*?)(?=<h2>|$)/g,
      "<details><summary>$1</summary>$2</details>",
    );
  main.innerHTML = `<section class="shell help"><h1>${title}</h1><div class="card">${html}</div><button data-page="home">ホームへ</button></section>`;
}
function editChange(el) {
  if (!p) return;
  const d = el.dataset;
  if(tab==="sound"&&(d.pfield||d.mfield||"selectmap" in d))Snd.stop();
  if ("selectmap" in d) {
    map = Number(el.value);
    evId = "";
    editor();
    return;
  }
  if ("fxfield" in d) {
    const [lo, hi] = { hz: [90, 1600], ms: [40, 230], wave: [0, 3] }[d.fxfield];
    snapshot();
    p.customSfx[d.fxfield] = Math.min(hi, Math.max(lo, C.I(el.value, lo)));
    el.value = p.customSfx[d.fxfield];
    save();
    return;
  }
  if ("vision" in d) {
    vision = el.value;
    drawEditor();
    return;
  }
  if (
    !(
      "mapName" in d ||
      "solid" in d ||
      "artName" in d ||
      "custom" in d ||
      "colorname" in d ||
      "efield" in d ||
      "pfield" in d ||
      "itemName" in d ||
      "ifield" in d ||
      "mfield" in d ||
      "shopItem" in d
    )
  )
    return;
  snapshot();
  if ("ifield" in d)
    p.items[+d.item][d.ifield] = d.ifield === "name" ? el.value : C.I(el.value);
  if ("mfield" in d) p.maps[map][d.mfield] = C.I(el.value);
  if ("shopItem" in d) {
    const e = p.events.find((x) => x.id === evId),
      i = +d.shopItem;
    if (el.checked && e.sell.length < 4) e.sell.push(i);
    else if (!el.checked) e.sell = e.sell.filter((x) => x !== i);
    else {
      el.checked = false;
      toast("お店の品物は4種類まで。");
    }
  }
  if ("mapName" in d) p.maps[map].name = el.value || "マップ";
  if ("solid" in d) p.art[tile].solid = el.value === "1";
  if ("artName" in d) p.art[art].name = el.value || "絵";
  if ("custom" in d) p.palette[pxCol][1] = el.value;
  if ("colorname" in d) p.palette[pxCol][0] = el.value || "色";
  if ("itemName" in d) p.items[0].name = el.value || "かぎ";
  if ("pfield" in d) p[d.pfield] = "num" in d ? Number(el.value) : el.value;
  if ("efield" in d) {
    const e = p.events.find((a) => a.id === evId);
    if (e) {
      e[d.efield] =
        "inset" in d
          ? el.value
            ? Number(el.value) - 1
            : 255
          : "num" in d || el.type === "number"
            ? C.I(el.value)
            : el.value;
      if (d.efield === "condition")
        e.arg = e.condition === 2 ? (p.events[0]?.id === e.id ? 1 : 0) : 0;
    }
  }
  save();
  const size = $("#size");
  if (size)
    size.textContent = `容量：絵 ${p.art.length}/20 · マップ ${p.maps.length}/8 · 出来事 ${p.events.length}/96　設定の確認 ${C.verify(p).length}件`;
  if (el.tagName === "INPUT" || el.tagName === "TEXTAREA") {
    const undo = $("[data-undo]"),
      redo = $("[data-redo]");
    if (undo) undo.disabled = !past.length;
    if (redo) redo.disabled = !future.length;
    if (d.pfield === "title" && $("#projectTitle"))
      $("#projectTitle").textContent = p.title;
    if ("custom" in d) {
      drawEditor();
      document.querySelectorAll("[data-color]").forEach((btn) => {
        const chip = btn.querySelector("b") || btn;
        chip.style.background = p.palette[Number(btn.dataset.color)][1];
      });
    }
  } else editor();
}
document.addEventListener("change", (e) => {
  const d=e.target.dataset;
  if("ghost" in d){ghost=e.target.checked;drawEditor();return;}
  if("rate" in d||"loopFlag" in d){
    const c=p.art[art].clip;
    snapshot();
    if("rate" in d)c.fps=+e.target.value;
    else c[d.loopFlag]=e.target.checked;
    loopStart=performance.now();save();editor();return;
  }
  if(e.target.id==="target")$("#cart-help").hidden=e.target.value!=="cart";
  if ("trialSlot" in e.target.dataset) {
    trialSlot = +e.target.value;
    return;
  }
  if (e.target.id === "import-project-file") chooseProject(e.target);
  else editChange(e.target);
});
document.addEventListener("input", (e) => {
  if (e.target.dataset.efield === "text") {
    const q = $("#textcheck"),
      v = $("#textview");
    if (q) q.textContent = textCheck(e.target.value);
    if (v) v.textContent = previewText(e.target.value);
  }
});
const guideSteps = [
  ["服を塗る", "下の色を選び、服をタップ。", "pixel"],
  [
    "地図を描く",
    "木を選び、草地をタップ。",
    "map",
  ],
  [
    "村人の言葉を変える",
    "「1」を押してミナのセリフを変更。",
    "events",
  ],
  [
    "題名を決める",
    "「ゲームの題名」を変更。",
    "settings",
  ],
  [
    "遊んで確認",
    "「試しに遊ぶ」→「編集へ戻る」。",
    "map",
  ],
];
function guideBar() {
  if (!guided || guided.id !== p?.id) return "";
  const [a, b, target] = guideSteps[guided.i];
  return `<div class="guide-ribbon"><div><b>${guided.i + 1}/5　${a}</b><div>${b}</div></div><div class="row">${tab===target?"":"<button data-guide-go>手順に戻る</button>"}<button data-guide-next>${guided.i === 4 ? "書き出す" : "次へ"}</button></div></div>`;
}
function fileName(q, s) {
  return (
    (String(q.title)
      .replace(/[\\/:*?"<>|]/g, "_")
      .slice(0, 62) || "tile-atelier") + s
  );
}
function backup(q) {
  try {
    download(
      new Blob([Proj.encode(q)], { type: "application/json" }),
      fileName(q, ".tile.json"),
    );
    toast("作品ファイルを書き出しました。");
  } catch (e) {
    toast(e.message);
  }
}
async function chooseProject(el) {
  const f = el.files?.[0];
  if (!f) return;
  try {
    if (f.size > Proj.MAX_BYTES) throw Error("作品ファイルが大きすぎます。");
    const q = Adv.extend(Proj.decode(await f.text()));
    upload = q;
    if (!modal.open || !el.isConnected) {
      upload = null;
      return;
    }
    $("#modalBody").innerHTML =
      `<h2>${escape(q.title)} を読み込む</h2><p>${escape(q.description ?? "") || "紹介文なし"}</p><p>元の作品を残すなら「別作品として追加」。試遊のセーブと「記録を残す」は作品ファイルに含まれません。</p><button class="primary" data-import-add>別作品として追加</button>${projects.length ? field("入れ替える作品（選択必須）", `<select id="replace-project"><option value="">選んでください</option>${projects.map((r, i) => `<option value="${i}">${escape(r.title)}</option>`).join("")}</select>`) + `<button data-import-ask>選んだ作品との入れ替えへ</button>` : ""}<button data-close>やめる</button>`;
  } catch (e) {
    toast(e.message || "作品を読み込めません。");
  }
}
function useImport(idx = null) {
  if (!upload) return;
  const prior = projects;
  const q = C.clone(upload);
  q.updated = Date.now();
  q.id = C.key();
  projects =
    idx === null
      ? [...projects, q]
      : projects.map((old, i) => (i === idx ? q : old));
  if (!persist()) {
    projects = prior;
    return;
  }
  upload = null;
  closeBox();
  setProject(q);
  open("edit");
  toast("作品を読み込みました。");
}
async function applyPNG() {
  const el = $("#png-file"),
    f = el?.files?.[0];
  if (!$("#png-rights")?.checked)
    return toast("使ってよい絵か確認してください。");
  if (!f || f.size > 8_000_000) return toast("8MB以下のPNGを選んでください。");
  const source = p,
    slot = art,
    n = frame,
    mode = $("#png-mode").value;
  try {
    const bytes = new Uint8Array(await f.arrayBuffer()),
      { w, h } = Proj.pngSize(bytes);
    if (mode === "sequence" && (h!==16||w<32||w>128||w%16))throw Error("高さ16、幅32〜128の横一列に2〜8コマ並べてください。");
    if (mode === "sheet" && (w !== 64 || h !== 32))
      throw Error("8コマは横64×縦32のPNGにしてください。");
    const bitmap = await createImageBitmap(
      new Blob([bytes], { type: "image/png" }),
    );
    if (p !== source || !modal.open || !el.isConnected) {
      bitmap.close();
      return;
    }
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const c = canvas.getContext("2d", { willReadFrequently: true });
    c.drawImage(bitmap, 0, 0);
    bitmap.close();
    const result = Array.from({ length: mode === "sequence" ? w/16 : mode === "sheet" ? 8 : 1 }, (_, i) => {
      const w2 = mode !== "one" ? 16 : w,
        h2 = mode === "sheet" ? 16 : h;
      return Proj.fromRGBA(
        c.getImageData((mode==="sequence"?i:i%4)*16, mode==="sequence"?0:Math.floor(i / 4)*16, w2, h2).data,
        w2,
        h2,
        p.palette,
      );
    });
    snapshot();
    const a = p.art[slot];
    if(mode==="sequence"){
      a.clip={on:true,bounce:false,fps:4,cells:result};
      cel=0;animMode=true;previewing=true;loopStart=performance.now();
    }else if (mode === "sheet") {
      resetTimeline();frame=6;
      a.frames = result;
      a.pixels = result[6].slice();
    } else if(animMode){
      if(!a.clip){cel=0;a.clip={on:true,bounce:false,fps:4,cells:[result[0]]};}
      else a.clip.cells[cel]=result[0];
    } else if (n === 6) {
      a.pixels = result[0];
    } else {
      Adv.ensureFrames(a)[n] = result[0];
    }
    save();
    closeBox();
    mobile="canvas";editor();
    toast("PNGを取り込みました。元の画像は変更していません。");
  } catch (e) {
    toast(e.message || "PNGを取り込めませんでした。");
  }
}
function clicked(el) {
  const d = el.dataset;
  if("shelf" in d){
    shelfTarget=d.shelf;
    const e=p.events.find(e=>e.id===evId);
    return showShelf(d.shelf==="event"&&e?.kind==="talk"?1:0);
  }
  if("group" in d)return showShelf(+d.group);
  if("take" in d)return takeArt(+d.take,"replace" in d?+d.replace:undefined);
  if("interact" in d){
    brushSprite=tile;
    tool=d.interact;
    duplicate=null;evId="";mobile="canvas";
    if(tool!=="start")tab="events";
    editor();return;
  }
  if("openAnimation" in d){
    resetTimeline();art=tile;frame=6;animMode=true;tab="pixel";mobile="canvas";editor();$(".edit-switch")?.scrollIntoView({block:"nearest"});return;
  }
  if("mapMotion" in d){mapLive=!mapLive;editor();return;}
  if("movie" in d)return motionAction(d.movie);
  if("cel" in d){cel=+d.cel;previewing=false;editor();return;}
  if ("grid" in d) {
    showGrid = !showGrid;
    editor();
    return;
  }
  if ("guideStart" in d) {
    closeBox();
    setProject(C.fresh());
    guided = { i: 0, id: p.id };
    tab = "pixel";
    return open("edit");
  }
  if ("guideGo" in d && guided) {
    tab = guideSteps[guided.i][2];
    if(tab==="events"){map=0;tool="talk";evId="";}
    if(tab==="map"){tool="pen";tile=guided.i===1?3:0;}
    mobile = "canvas";
    return editor();
  }
  if ("guideNext" in d && guided) {
    if (++guided.i >= guideSteps.length) {
      guided = null;
      return open("export");
    }
    tab = guideSteps[guided.i][2];
    if(tab==="events"){map=0;tool="talk";evId="";}
    if(tab==="map"){tool="pen";tile=guided.i===1?3:0;}
    mobile = "canvas";
    return editor();
  }
  if ("backup" in d) return backup(projects.find((q) => q.id === d.backup));
  if ("backupCurrent" in d) return backup(p);
  if ("importProject" in d) {
    upload = null;
    return box(
      '<h2>作品を読み込む</h2><p>編集に使う .tile.json を選びます。ファイルは端末の中だけで読みます。</p><div class="dropzone"><input id="import-project-file" aria-label="作品ファイル" type="file" accept=".json,application/json"></div><button data-close>やめる</button>',
    );
  }
  if ("importAdd" in d) return useImport();
  if ("importAsk" in d) {
    const v = $("#replace-project").value;
    if (v === "") return toast("入れ替える作品を選んでください。");
    const q = projects[+v];
    return ($("#modalBody").innerHTML =
      `<h2>作品を入れ替えますか？</h2><p>「${escape(q.title)}」が作品一覧から置き換わります。必要なら先に保存してください。</p><button data-backup="${escape(q.id)}">古い作品を保存</button> <button data-import-replace="${+v}">確定して入れ替える</button> <button data-close>やめる</button>`);
  }
  if ("importReplace" in d) return useImport(+d.importReplace);
  if ("png" in d){
    box(
      '<h2>PNGを取り込む</h2><p>大きさを合わせ、いまのパレットの色に直して、選んだ絵に入れます。</p><div class="dropzone"><input id="png-file" aria-label="PNG画像" type="file" accept="image/png,.png"></div><label class="field"><span>取り込む先</span><select id="png-mode"><option value="one">いま選んでいるコマだけ</option><option value="sequence">アニメ（16×16を横に2〜8コマ）</option><option value="sheet">歩行8コマ（64×32：左・右・上・下の順で2コマずつ）</option></select></label><label><input id="png-rights" type="checkbox">自分の絵、または使ってよい絵です</label><div class="row"><button data-png-apply>絵に入れる</button><button data-close>やめる</button></div>',
    );
    if(animMode&&!p.art[art].clip)$("#png-mode").value="sequence";
    return;
  }
  if ("pngApply" in d) return applyPNG();
  if ("page" in d) return open(d.page);
  if ("close" in d) return closeBox();
  if ("create" in d) return choice();
  if ("sample" in d) return goPlay(C.fresh(), true);
  if ("new" in d) {
    closeBox();
    setProject(C.fresh(d.new === "blank"));
    open("edit");
    return;
  }
  if ("project" in d) {
    setProject(projects.find((q) => q.id === d.project));
    open("edit");
    return;
  }
  if ("dupe" in d) {
    const copy = C.clone(projects.find((q) => q.id === d.dupe));
    copy.id = C.key();
    copy.title = copy.title.slice(0, 19) + " 2";
    setProject(copy);
    open("edit");
    return;
  }
  if ("delete" in d)
    return box(
      `<h2>この作品を削除？</h2><p>${escape(projects.find((q) => q.id === d.delete)?.title)}</p><button data-do-delete="${escape(d.delete)}">削除する</button> <button data-close>戻る</button>`,
    );
  if ("doDelete" in d) {
    const prior = projects,
      victim = projects.find((q) => q.id === d.doDelete);
    closeBox();
    if (!victim) return;
    projects = projects.filter((q) => q !== victim);
    if (!persist()) {
      projects = prior;
      return;
    }
    removedProject = victim;
    if (p?.id === victim.id) p = null;
    open("list");
    return;
  }
  if ("recover" in d && removedProject) {
    projects.push(removedProject);
    if (!persist()) {
      projects.pop();
      return;
    }
    removedProject = null;
    open("list");
    return;
  }
  if ("tab" in d) {
    duplicate = null;
    if(tab==="sound") Snd.stop();
    tab = d.tab;
    showFrames=false;
    if (tab === "map" && !tools[tool]) tool = "pen";
    if (tab === "events" && !C.KINDS[tool]) tool = "talk";
    mobile = "canvas";
    editor();
    return;
  }
  if ("mobile" in d) {
    if(tab==="sound")Snd.stop();
    mobile = d.mobile;
    editor();
    return;
  }
  if ("undo" in d && past.length) {
    future.push(historyCopy());
    restore(past.pop());
    return;
  }
  if ("redo" in d && future.length) {
    past.push(historyCopy());
    restore(future.pop());
    return;
  }
  if ("tool" in d || "kind" in d) {
    tool = d.tool ?? d.kind;
    corner = null;
    if (d.kind) {duplicate = null;brushSprite=null;}
    mobile = "canvas";
    editor();
    return;
  }
  if ("ptool" in d) {
    pixelTool = d.ptool;
    mobile = "canvas";
    editor();
    return;
  }
  if ("tile" in d) {
    tile = Number(d.tile);
    if (tool !== "fill") tool = "pen";
    mobile = "canvas";
    editor();
    return;
  }
  if ("art" in d) {
    resetTimeline();art = Number(d.art);
    animMode=!!p.art[art].clip;
    frame = 6;
    mobile = "canvas";
    editor();
    return;
  }
  if("poses" in d){showFrames=!showFrames;editor();return;}
  if ("frame" in d) {
    frame = Number(d.frame);
    if (frame !== 6) Adv.ensureFrames(p.art[art]);
    editor();
    return;
  }
  if ("mute" in d) {
    ownMute = !ownMute;
    $("[data-mute]").textContent=ownMute?"音を出す":"消音";
    Snd.mute(ownMute);
    drawPlaying();
    return;
  }
  if ("soundUse" in d) {
    const field=d.soundUse==="fx"?"[data-pfield=fx]":$("#dest").value;
    const input=$(field);
    input.value=d.index;
    Snd.stop();editChange(input);
    toast("音の設定を更新しました");return;
  }
  if ("audioCustom" in d) {
    $("#applySound").hidden=true;$("#listening").textContent="試聴　自作";
    Snd.mute(false); Snd.start(); Snd.stop();
    Snd.custom(p.customSfx);
    return;
  }
  if ("audioTheme" in d) {
    Snd.mute(false); Snd.start();
    document.querySelectorAll("[data-audio-effect]").forEach(b=>b.setAttribute("aria-pressed","false"));
    document.querySelectorAll("[data-audio-theme]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.audioTheme===d.audioTheme));
    Snd.theme(+d.audioTheme); audition(+d.audioTheme,false);
    return;
  }
  if ("audioEffect" in d) {
    Snd.mute(false); Snd.start(); Snd.stop();
    document.querySelectorAll("[data-audio-theme]").forEach(b=>b.setAttribute("aria-pressed","false"));
    document.querySelectorAll("[data-audio-effect]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.audioEffect===d.audioEffect));
    Snd.effect(1+Number($("#listen").value), +d.audioEffect);audition(+d.audioEffect,true);
    return;
  }
  if ("audioStop" in d) {
    $("#listening").textContent="試聴を停止しました";$("#applySound").hidden=true;
    document.querySelectorAll(".tracks button").forEach(b=>b.setAttribute("aria-pressed","false"));
    Snd.stop();
    return;
  }
  if ("addItem" in d) {
    if (p.items.length >= 16) return toast("品物は16個までです。");
    snapshot();
    p.items.push({ name: "しなもの", kind: 0, power: 4, price: 3 });
    save();
    editor();
    return;
  }
  if ("setcp" in d) {
    tab = "map";
    tool = "checkpoint";
    map = p.cp.m;
    mobile = "canvas";
    editor();
    return;
  }
  if ("snapshot" in d) {
    const q = stored("tile-atelier:landmarks:" + p.id, []);
    q.unshift({ at: Date.now(), p: C.clone(p) });
    try {
      localStorage.setItem(
        "tile-atelier:landmarks:" + p.id,
        JSON.stringify(q.slice(0, 8)),
      );
      toast("記録を残しました。");
    } catch {
      toast("記録を保存できません。");
    }
    return;
  }
  if ("restorePoints" in d) {
    const q = stored("tile-atelier:landmarks:" + p.id, []);
    return box(
      "<h2>記録から戻す</h2><p>今の状態は、元に戻す操作で戻せます。</p>" +
        q
          .map(
            (x, i) =>
              '<p><button data-landmark="' +
              i +
              '">' +
              escape(new Date(x.at).toLocaleString("ja-JP")) +
              "</button></p>",
          )
          .join("") +
        "<button data-close>閉じる</button>",
    );
  }
  if ("landmark" in d) {
    const q = stored("tile-atelier:landmarks:" + p.id, [])[+d.landmark];
    if (q) {
      snapshot();
      closeBox();
      restore(Adv.extend(q.p));
    }
    return;
  }
  if ("color" in d) {
    pxCol = Number(d.color);
    mobile = "canvas";
    if (pixelTool === "erase") pixelTool = "pen";
    editor();
    return;
  }
  if ("spawn" in d) {
    tab = "map";
    tool = "start";
    mobile = "canvas";
    editor();
    return;
  }
  if ("mapAdd" in d) {
    if (p.maps.length >= 8) return;
    snapshot();
    p.maps.push(C.makeMap("マップ " + (p.maps.length + 1)));
    map = p.maps.length - 1;
    save();
    editor();
    return;
  }
  if ("artAdd" in d) {
    if (p.art.length >= 20) return;
    snapshot();
    frame = 6;
    mobile = "canvas";
    resetTimeline();
    p.art.push({
      name: "あたらしい え",
      solid: false,
      pixels: Array(256).fill(0),
    });
    art = p.art.length - 1;
    save();
    editor();
    return;
  }
  if ("transform" in d) {
    if(animMode&&!p.art[art].clip)return toast("先にアニメのコマを作ってください。");
    snapshot();
    const a = displayedPixels(),
      f = a.slice();
    for (let y = 0; y < 16; y++)
      for (let x = 0; x < 16; x++)
        displayedPixels()[y * 16 + x] =
          f[
            d.transform === "flipX"
              ? y * 16 + 15 - x
              : d.transform === "flipY"
                ? (15 - y) * 16 + x
                : (15 - x) * 16 + y
          ];
    save();
    editor();
    return;
  }
  if ("resize" in d)
    return box(
      `<h2>マップの大きさ</h2><p>外にはみ出す絵は消えます。出来事と開始位置が外にはみ出すときは変更できません。</p>${field("横（3〜20）", `<input id="mw" type="number" min="3" max="20" value="${p.maps[map].w}">`)}${field("縦（3〜16）", `<input id="mh" type="number" min="3" max="16" value="${p.maps[map].h}">`)}<button data-do-resize>変更する</button> <button data-close>戻る</button>`,
    );
  if ("doResize" in d) {
    const w = C.I($("#mw").value),
      h = C.I($("#mh").value);
    if (w < 3 || h < 3 || w > 20 || h > 16)
      return boxError("幅は3〜20、高さは3〜16です。");
    if (
      p.events.some(
        (e) =>
          (e.m === map && (e.x >= w || e.y >= h)) ||
          (e.kind === "door" && e.a === map && (e.b >= w || e.c >= h)),
      ) ||
      [p.spawn, p.cp].some((pos) => pos.m === map && (pos.x >= w || pos.y >= h))
    )
      return boxError("出来事・開始位置・再開地点を範囲内に移してください。");
    snapshot();
    const m = p.maps[map],
      a = C.makeMap(m.name, w, h);
    for (let i = 0; i < h; i++)
      for (let j = 0; j < w; j++)
        if (i < m.h && j < m.w) a.tiles[i * w + j] = m.tiles[i * m.w + j];
    p.maps[map] = { ...m, ...a };
    mapCopy = null;
    corner = null;
    save();
    closeBox();
    editor();
    return;
  }
  if ("event" in d) {
    evId = d.event;
    mobile = "details";
    editor();
    return;
  }
  if ("eventDupe" in d) {
    duplicate = C.clone(p.events.find((e) => e.id === evId));
    mobile = "canvas";
    toast("複製を置くマスを押してください。");
    editor();
    return;
  }
  if ("eventDel" in d) {
    const i = p.events.findIndex((e) => e.id === evId);
    snapshot();
    p.events.splice(i, 1);
    if (p.finishEvent === i) p.finishEvent = 255;
    else if (p.finishEvent !== 255 && p.finishEvent > i) p.finishEvent--;
    p.maps.forEach((m) => {
      if (m.encounter === i) m.encounter = 255;
      else if (m.encounter !== 255 && m.encounter > i) m.encounter--;
    });
    p.events.forEach((e) => {
      if (e.condition === 2) {
        if (e.arg === i) e.arg = 255;
        else if (e.arg > i && e.arg < 255) e.arg--;
      }
    });
    evId = "";
    save();
    editor();
    return;
  }
  if ("testEvent" in d)
    return goPlay(
      p,
      false,
      p.events.find((e) => e.id === evId),
    );
  if ("play" in d) return goPlay(p);
  if ("playBack" in d) return open(fromSample ? "home" : playBack);
  if ("playReset" in d) {
    playing = C.play(view);
    drawPlaying();
    return;
  }
  if ("playSave" in d) return savePlay();
  if ("playLoad" in d) {
    const s = stored(trialSaveKey(), null);
    if (
      s &&
      view.maps[s.m] &&
      s.x >= 0 &&
      s.x < view.maps[s.m].w &&
      s.y >= 0 &&
      s.y < view.maps[s.m].h &&
      (!s.ui ||
        s.ui.mode === "items" ||
        view.events[s.ui.index]?.kind === s.ui.mode)
    ) {
      playing = C.play(view, s);
      drawPlaying();
    } else toast("試遊の保存がありません。");
    return;
  }
  if ("input" in d) return command(d.input);
  if ("keysetup" in d)
    return box(
      `<h2>キーの割り当て</h2><p>入力欄を押し、登録したいキーを押します。</p>${Object.entries(
        keys,
      )
        .map(([k, v]) =>
          field(
            escape(
              {
                left: "左",
                right: "右",
                up: "上",
                down: "下",
                a: "A",
                b: "B",
                start: "保存",
              }[k],
            ),
            `<input data-key-bind="${k}" value="${escape(v)}" readonly>`,
          ),
        )
        .join("")}<button data-close>完了</button>`,
    );
  if ("export" in d) {
    const cart = $("#target").value === "cart",
      project = C.clone(p);
    el.disabled = true;
    const status = $("#export-state");
    status.textContent = "1/2 設定を確認中…";
    requestAnimationFrame(() =>
      setTimeout(() => {
        try {
          const rom = C.pack(
            project,
            Uint8Array.from(atob(TILE_ENGINE_B64), (c) => c.charCodeAt(0)),
            cart,
          );
          status.textContent =
            "2/2 書き出しました（" + rom.length / 1024 + " KiB）";
          download(
            new Blob([rom], { type: "application/octet-stream" }),
            (project.title.replace(/[\\/:*?"<>|]/g, "_") || "tile-atelier") +
              (cart ? "-GBA.gba" : ".gba"),
          );
        } catch (e) {
          status.textContent = "書き出しエラー：" + e.message;
        } finally {
          el.disabled = false;
        }
      }, 20),
    );
  }
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (b && !b.disabled) clicked(b);
});
document.addEventListener("keydown", (e) => {
  if (e.target.dataset.keyBind) {
    e.preventDefault();
    keys = { ...keys, [e.target.dataset.keyBind]: e.key };
    e.target.value = e.key;
    try {
      localStorage.setItem("tile-atelier:keys", JSON.stringify(keys));
    } catch {}
    return;
  }
  if (modal.open || /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return;
  if (e.target.tagName === "BUTTON" && ["Enter", " "].includes(e.key)) return;
  if (screen === "play") {
    const k = Object.keys(keys).find((k) => keys[k] === e.key);
    if (k) {
      e.preventDefault();
      command(k);
    }
    return;
  }
  if (screen === "edit") {
    if(tab==="pixel"&&animMode&&p.art[art].clip&&!e.ctrlKey&&!e.metaKey&&["ArrowLeft","ArrowRight"].includes(e.key)){
      e.preventDefault();
      cel=Math.max(0,Math.min(p.art[art].clip.cells.length-1,cel+(e.key==="ArrowLeft"?-1:1)));
      previewing=false;editor();
    }else if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="y"){
      e.preventDefault();$("[data-redo]")?.click();
    }else if (e.key === "F2") {
      e.preventDefault();
      goPlay(p);
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
      e.preventDefault();
      (e.shiftKey ? $("[data-redo]") : $("[data-undo]"))?.click();
    } else if (
      !e.ctrlKey &&
      !e.metaKey &&
      !e.altKey &&
      ["p", "e", "i"].includes(e.key)
    ) {
      const t = { p: "pen", e: "erase", i: "pick" }[e.key];
      if (tab === "pixel") pixelTool = t;
      else if (tab === "map") tool = t;
      editor();
    }
  }
});
render();
