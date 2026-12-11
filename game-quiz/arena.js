(() => {
"use strict";
const sound=window.QuizSound??{play(){},setScene(){},unlock(){}};
const B=window.QuizBattle,$=s=>document.getElementById(s),letters=["A","B","C","D"],qt=Array.isArray(window.QUESTIONS)?window.QUESTIONS:[];
let mode="rank", engine=null,modeUsed=null,poll=0,picked=null,records=[],saved=false,lastPaint="",roundChoiceKey="",storage=null;
try{storage=window.localStorage}catch{}
const qmap=new Map(qt.map(q=>[q.id,q]));
const byMode={quick:"CPUと5問勝負。",rank:"強めのCPUと5問勝負。",friend:"ひとつの端末を渡しながら、2人が同じ問題に挑戦。"};
const selectQ=()=>qt.filter(q=>Array.isArray(q.options)&&q.options.length===4);
const only=(tag,text,className)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(className)e.className=className;return e};
function shuffleChoices(q){
 const arr=q.options.map((text,index)=>({text,index}));
 for(let i=arr.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[arr[i],arr[j]]=[arr[j],arr[i]]}
 return {...q,options:arr.map(z=>z.text),answer:arr.findIndex(z=>z.index===q.answer)};
}
function clock(ms){
 const s=Math.ceil(ms/1000),str=s+"秒";
 if($("seconds").textContent!==str)$("seconds").textContent=str;
 $("timebar").value=ms;
}
function displayPeople(n){
 $("desktop-count").textContent=n;$("mobile-count").textContent="対戦中 "+n+"人 参加中";
 $("desk-status-note").textContent=n===0?"この端末では対戦していません":"この端末で対戦中";
}
function avatars(s=null){
 const friend=(s?.mode??mode)==="friend";
 $("my-label").textContent=s?.labels?s.labels[0]:friend?"プレイヤー1":"あなた";
 $("rival-label").textContent=s?.labels?s.labels[1]:friend?"プレイヤー2":"相手のCPU";
 $("my-score").textContent=s?s.scores[0].points+" 点":"";
 $("rival-score").textContent=s?s.scores[1].points+" 点":"";
}
function toggleSettings(b){
 for(const button of document.querySelectorAll("[data-mode]"))button.disabled=b;
 const fc=$("friend-create"),fj=$("friend-join");if(fc)fc.disabled=b;if(fj)fj.disabled=b;
}
function btnChoices(q,preview=false){
 $("answer-options").replaceChildren();
 (q?.choices??q?.options??[]).forEach((text,i)=>{
  const b=only("button",undefined,"choice");b.type="button";b.dataset.choice=i;b.disabled=preview;
  b.append(only("span",letters[i]+"."),only("span",text));b.addEventListener("click",()=>respond(i));$("answer-options").append(b);
 });
}
function showPreview(){
 sound.setScene("home");
 $("results").hidden=true;$("round-view").hidden=false;
 $("feedback").hidden=true;$("turn-status").hidden=true;$("pass-panel").hidden=true;
 $("answer-options").hidden=false;
 const pool=selectQ(),q=pool[0];
 $("question").textContent=q?"Q. "+q.question:"この機種には出題できる問題がありません。";
 $("round-label").textContent="問題の見本";
 btnChoices(q,true);clock(10000);avatars();displayPeople(0);
 $("available").textContent=pool.length?"全"+pool.length+"問から出題":"出題できる問題がありません";
 $("start").disabled=!pool.length||!B;
 $("start").lastChild.textContent=" バトルスタート！";
 toggleSettings(false);
}
function cleanChoiceMarkers(){
 for(const b of $("answer-options").querySelectorAll("button")){
  b.removeAttribute("data-result");b.removeAttribute("data-selected");b.querySelector("small")?.remove();
 }
}
function cap(s,force=false){
 const phase=s.phase, question=s.question,q=qmap.get(question.id);
 const key=phase+":"+s.roundNumber+":"+s.activePlayer;
 const phaseChanged=force||key!==lastPaint;
 if(phase==="playing"&&s.remainingMs>0&&s.remainingMs<=3000&&warningKey!==key){warningKey=key;sound.play("warn");}
 lastPaint=key;
 $("round-label").textContent=s.roundNumber+" / "+s.roundCount+" 問 · "+(q?.platform??"ビデオゲーム");
 if(phase==="playing")clock(s.remainingMs);else if(phase==="waiting"&&window.performance)clock(stoppedAt);else if(phase==="pass")clock(10000);else if(phase==="recap"&&s.reveal)clock(Math.max(0,10000-s.reveal.answers[s.mode==="friend"?1:0].elapsedMs));
 if(!phaseChanged)return;
 if(phase==="finished"){finish(s);return;}
 avatars(s);displayPeople(s.mode==="friend"?2:1);
 const blocked=phase==="pass";
 $("pass-panel").hidden=!blocked;$("answer-options").hidden=blocked;
 $("question").textContent=blocked?"プレイヤー2へ交代":("Q. "+question.text);
 const resetChoice=roundChoiceKey!==question.id||phase==="playing";
 if(resetChoice){btnChoices(question);roundChoiceKey=question.id;}
 $("feedback").hidden=phase!=="recap";$("turn-status").hidden=!(phase==="waiting"||(phase==="playing"&&s.mode==="friend"));
 $("turn-status").textContent=phase==="waiting"?(s.waitingText||"CPUの回答を待っています。"):"プレイヤー"+(s.activePlayer+1)+"の番";
 for(const b of $("answer-options").querySelectorAll("button")){
  const i=+b.dataset.choice;
  b.disabled=phase!=="playing";
  if(phase==="waiting"&&i===picked)b.dataset.selected="true";else b.removeAttribute("data-selected");
 }
 if(phase==="recap"){
  cleanChoiceMarkers();const rev=s.reveal, player=s.mode==="friend"?1:0, ans=rev.answers[player];
  let cue=ans.correct?"correct":"wrong";
  if(s.mode==="friend"&&!engine.isOnline){
   const [first,second]=rev.answers;
   cue=first.correct&&second.correct?"correct":first.correct||second.correct?"mixed":"wrong";
  }
  sound.play(cue);
  for(const b of $("answer-options").querySelectorAll("button")){
   const i=+b.dataset.choice;
   if(i===rev.correctIndex){b.dataset.result="correct";b.lastElementChild.append(only("small","正解"));}
   else if(i===ans.choice){b.dataset.result="wrong";b.lastElementChild.append(only("small","選んだ答え"));}
  }
  $("verdict").textContent=s.mode==="friend"?"正解："+question.choices[rev.correctIndex]
   :ans.timeout?"時間切れ。正解："+question.choices[rev.correctIndex]
   :ans.correct?"正解！":"不正解。正解："+question.choices[rev.correctIndex];
  $("why").textContent=q?.explanation??rev.explanation;
  const source=$("source"), citation=q?.source;source.closest(".cit").hidden=!citation;
  source.textContent=citation?.title??"";if(citation)source.href=citation.url;else source.removeAttribute("href");
  $("locator").textContent=q?.source?.locator?"確認する箇所："+q.source.locator:"";
  $("opponent-feedback").textContent=rev.answers.map((a,i)=>(s.mode==="friend"?"プレイヤー"+(i+1):s.labels?s.labels[i]:i===0?"あなた":"相手のCPU")+"："+(a.timeout?"時間切れ":a.correct?"正解":"不正解")+"（"+a.points+"点）").join(" ／ ");
  $("next").textContent=s.roundNumber===s.roundCount?"結果を見る":"次の問題";
  records[s.roundIndex]={id:question.id,options:question.choices,reveal:rev};
  $("verdict").focus({preventScroll:true});
 }else if(phase==="pass")$("pass-go").focus({preventScroll:true});
 else if(phase==="playing")$("question").focus({preventScroll:true});
}
let stoppedAt=10000,warningKey="";
function respond(index){
 if(!engine||engine.state.phase!=="playing")return;
 const before=engine.tick();
 if(before.phase!=="playing"){cap(before);return;}
 stoppedAt=before.remainingMs;
 if(engine.answer(index)){picked=index;if(engine.state.phase!=="recap")sound.play("tap");cap(engine.state);}
 else cap(engine.state);
}
function startWithEngine(eng,usedMode){
 engine=eng;modeUsed=usedMode;
 picked=null;records=[];saved=false;lastPaint="";roundChoiceKey="";
 $("results").hidden=true;$("round-view").hidden=false;
 $("start").disabled=true;$("start").lastChild.textContent=" 対戦中";
 toggleSettings(true);
 $("quiz").scrollIntoView({block:"start",behavior:"instant"});cap(engine.startRound(),true);
 clearInterval(poll);poll=setInterval(()=>{if(engine)cap(engine.tick());},45);
}
function beginLocal(){
 if(engine&&engine.state.phase!=="finished")return;
 const pool=selectQ();if(!pool.length||!B)return;
 sound.unlock();sound.setScene("battle");sound.play("start");warningKey="";
 startWithEngine(B.create(pool.map(shuffleChoices),{mode,count:5}),mode);
}
const onlineCtx={
 name:()=>lastName()||"ゲスト",
 platform:()=>"all",
 status:(t)=>{const el=$("online-status");if(el)el.textContent=t;if(t)$("available").textContent=t;},
 startLocal:()=>beginLocal(),
 startWithEngine:(eng,usedMode)=>{sound.unlock();sound.setScene("battle");sound.play("start");warningKey="";startWithEngine(eng,usedMode);}
};
window.__quizOnlineCtx=onlineCtx;
function begin(){
 if(window.QuizOnline&&window.QuizOnline.handles(mode)){window.QuizOnline.begin(mode,onlineCtx);return;}
 if(window.QuizOnline)window.QuizOnline.abandonWaits();
 beginLocal();
}
function next(){
 if(!engine||engine.state.phase!=="recap")return;
 let s=engine.next();picked=null;stoppedAt=10000;
 if(s.phase==="ready"){s=engine.startRound();sound.play("ready");}
 cap(s,true);
}
function finish(s){
 sound.setScene("result");sound.play(s.winner!=="tie"&&(s.mode==="friend"||s.winner===0)?"win":"end");
 clearInterval(poll);poll=0;displayPeople(0);
 $("round-view").hidden=true;$("results").hidden=false;$("save-note").textContent="";
 avatars(s);const [a,b]=s.scores;
 $("result-title").textContent=s.winner==="tie"?"引き分け！":s.mode==="friend"?"プレイヤー"+(s.winner+1)+"の勝ち！":s.winner===0?"あなたの勝利！":s.labels?s.labels[1]+"の勝利！":"CPUの勝利";
 $("result-scores").textContent=(s.mode==="friend"?"プレイヤー1":s.labels?s.labels[0]:"あなた")+" "+a.points+" 点 : "+b.points+" 点 "+(s.mode==="friend"?"プレイヤー2":s.labels?s.labels[1]:"相手のCPU");
 $("result-totals").textContent="正解数 "+a.correct+" / "+s.roundCount+" 問 対 "+b.correct+" / "+s.roundCount+" 問";
 const isOnline=!!(engine&&engine.isOnline);
 $("rank-form").hidden=isOnline;
 if(isOnline)$("save-note").textContent="オンライン対戦の成績は、週間ランキングに自動で記録されました。";
 else{const rm=$("rank-form").querySelector('button[type="submit"]');rm.disabled=false;$("player-name").value=lastName();}
 $("recap-list").replaceChildren();
 for(const row of records){
  const q=qmap.get(row.id);if(!q)continue;
  const li=only("li"),d=only("details"),summary=only("summary",q.question),p=only("p","正解："+row.options[row.reveal.correctIndex]+"。"+q.explanation);
  const link=only("a",q.source?"この問題の解説と出典":"この問題の解説");link.href="./library.html#"+q.id;d.append(summary,p,link);li.append(d);$("recap-list").append(li);
 }
 $("start").disabled=false;$("start").lastChild.textContent=" もう一度バトル！";toggleSettings(false);
 $("result-title").focus({preventScroll:true});
}
function reset(){
 clearInterval(poll);poll=0;engine=null;modeUsed=null;picked=null;records=[];saved=false;
 showPreview();
}
function lastName(){try{return storage?.getItem("pare-quiz-nickname-v1")??""}catch{return ""}}
function rankRows(){
 function row(entry,i,container){
  const li=only("li"),rk=only("span",(i+1)+"位","place"),pic=only("img",undefined,"face"),name=only("span",entry?entry.name:"未登録","nickname"),pt=only("span",entry?entry.points.toLocaleString("ja-JP")+" 点":"－","points");
  pic.src="https://pare-quiz-online.puzzle-hub-4826.workers.dev/art/"+(i===1?"robot":"cat")+".png";pic.alt="";
  li.append(rk,pic,name,pt);container.append(li);
 }
 const render=(entries)=>{
  $("leader-top").replaceChildren();for(let i=0;i<3;i++)row(entries[i],i,$("leader-top"));
  $("leader-all").replaceChildren();
  if(entries.length)entries.forEach((e,i)=>row(e,i,$("leader-all")));else $("leader-all").append(only("li","今週の記録はまだありません。"));
  $("my-summary").textContent=entries.length?"今週のオンラインランキングは "+entries.length+" 件。最高 "+entries[0].points+" 点です。":"今週の対戦の記録はありません。";
 };
 if(window.QuizOnline&&window.QuizOnline.available){
  window.QuizOnline.fetchRanking().then(entries=>{if(entries)render(entries);});
 }else render([]);
}
$("rank-form").addEventListener("submit",e=>{
 e.preventDefault();if(!engine||engine.state.phase!=="finished"||saved)return;
 const name=$("player-name").value.trim();if(!name){$("save-note").textContent="名前を入力してください。";return;}
 saved=true;try{storage?.setItem("pare-quiz-nickname-v1",name)}catch{}
 $("rank-form").querySelector('button[type="submit"]').disabled=true;
 if(window.QuizOnline&&window.QuizOnline.available){
  const results=records.filter(Boolean).map(r=>{const ans=r.reveal.answers[0];return{id:r.id,choiceText:ans.choice===null?null:r.options[ans.choice],elapsedMs:ans.elapsedMs};});
  window.QuizOnline.submitScore(name,results).then(ok=>{
   $("save-note").textContent=ok?name+" の成績を、オンラインの週間ランキングに保存しました。":"オンラインに接続できなかったので、保存できませんでした。";
   rankRows();
  });
 }else{
  $("save-note").textContent="オンラインに接続できないため、保存できませんでした。";
 }
});
$("start").addEventListener("click",()=>{if(engine?.state.phase==="finished")reset();begin();});
$("next").addEventListener("click",next);$("back-home").addEventListener("click",reset);
$("pass-go").addEventListener("click",()=>{if(engine?.state.phase==="pass"){sound.play("ready");warningKey="";picked=null;cap(engine.startRound(),true);}});
for(const b of document.querySelectorAll("[data-mode]"))b.addEventListener("click",()=>{
 if(engine&&engine.state.phase!=="finished")return;
 sound.play("tap");mode=b.dataset.mode;for(const x of document.querySelectorAll("[data-mode]"))x.setAttribute("aria-pressed",String(x===b));
 $("mode-note").textContent=byMode[mode];if(engine) reset();else{avatars();showPreview();}
});
for(const x of document.querySelectorAll("[data-dialog]"))x.addEventListener("click",()=>{rankRows();$(x.dataset.dialog).showModal();});
document.addEventListener("keydown",e=>{
 if(e.repeat||e.ctrlKey||e.altKey||e.metaKey||!engine||document.querySelector("dialog[open]")||engine.state.phase!=="playing")return;
 const i="abcd".indexOf(e.key.toLowerCase()),n=/^[1-4]$/.test(e.key)?Number(e.key)-1:-1;
 if(e.key.length===1&&(i>=0||n>=0)){e.preventDefault();respond(i>=0?i:n);}
});
rankRows();showPreview();
if(!B)$("available").textContent="対戦処理を読み込めませんでした。";
})();
