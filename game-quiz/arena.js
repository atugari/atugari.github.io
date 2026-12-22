(() => {
"use strict";
const sound=window.QuizSound??{play(){},setScene(){},unlock(){}};
const SQ=window.SoloQuiz,$=s=>document.getElementById(s),letters=["A","B","C","D"],qt=Array.isArray(window.QUESTIONS)?window.QUESTIONS:[];
const ROUND_COUNT=10;
let engine=null,poll=0,records=[],lastPaint="",warningKey="";
const quitDialog=$("quit-dialog");
let pausedAt=null, pausedTime=0;
const quizTime=()=> (pausedAt ?? performance.now())-pausedTime;
function pauseClock(){
 if(pausedAt!==null||!engine||engine.state.phase!=="playing")return;
 pausedAt=performance.now();
 cap(engine.tick());
}
function askToQuit(){
 if(!engine||quitDialog.open||engine.state.phase==="finished")return;
 pauseClock();
 quitDialog.showModal();
}
function resumeClock(){
 if(pausedAt===null||document.querySelector("dialog[open]"))return;
 pausedTime+=performance.now()-pausedAt;
 pausedAt=null;
}
$("quit").addEventListener("click",askToQuit);
$("recap-quit").addEventListener("click",askToQuit);
$("resume-quiz").addEventListener("click",()=>quitDialog.close());
quitDialog.addEventListener("close",resumeClock);
$("return-menu").addEventListener("click",()=>{
 quitDialog.close();
 reset();
});
for(const link of document.querySelectorAll("[data-portal]")){
 link.addEventListener("click",e=>{
  if(engine&&engine.state.phase!=="finished"&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey){
   e.preventDefault();askToQuit();
  }
 });
}
const qmap=new Map(qt.map(q=>[q.id,q]));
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
 $("desktop-count").textContent=n;$("mobile-count").textContent=n?"クイズ中":"待機中";
 $("desk-status-note").textContent=n===0?"この端末では遊んでいません":"この端末でクイズ中";
}
function btnChoices(q,preview=false){
 $("answer-options").replaceChildren();
 (q?.choices??q?.options??[]).forEach((text,i)=>{
  const b=only("button",undefined,"choice");b.type="button";b.dataset.choice=i;b.disabled=preview;
  b.append(only("span",letters[i]+"."),only("span",text));b.addEventListener("click",()=>respond(i));$("answer-options").append(b);
 });
}
function showPreview(){
 document.body.dataset.quizStage="menu";
 $("quit").hidden=true;
 $("portal-link").hidden=false;
 sound.setScene("home");
 $("results").hidden=true;$("round-view").hidden=false;
 $("feedback").hidden=true;
 const pool=selectQ(),q=pool[0];
 const ready=!!SQ&&pool.length>=ROUND_COUNT;
 $("question").textContent=ready?"Q. "+q.question:"クイズを読み込めませんでした。";
 $("quiz-recovery").hidden=ready;
 $("round-label").textContent="問題の見本";
 btnChoices(q,true);clock(SQ?.LIMIT_MS??10000);displayPeople(0);
 $("available").textContent=ready?"全"+pool.length.toLocaleString("ja-JP")+"問から出題":"通信状態を確認して再読み込みしてください。";
 $("start").disabled=!ready;
 $("start").hidden=!ready;
 $("start").lastChild.textContent=" クイズスタート！";
}
function showSources(question){
 const area=$("quiz-sources");
 area.replaceChildren();
 if(!question?.source)return;
 [question.source,...(question.additionalSources||[])].forEach((ref,index)=>{
  const box=only("div",undefined,"cit");
  const label=index?"補足資料":"出典";
  const link=only(ref.paused?"strong":"a",ref.title);
  if(!index)link.id="source";
  if(!ref.paused){
   link.href=ref.url;link.target="_blank";link.rel="noopener noreferrer";
  }
  const locator=only("span","確認する箇所："+ref.locator);
  if(!index)locator.id="locator";
  box.append(only("b",label+"："),link,locator);
  if(ref.linkInfo)box.append(only("span",ref.linkInfo,"link-info"));
  const report=only("a","リンク切れを報告","report-source");
  report.href="/contact.html#quiz="+encodeURIComponent(question.id)+"&ref="+(index+1);
  report.setAttribute("aria-label",label+"のリンク切れを報告（別タブ）");
  report.target="_blank";report.rel="noopener noreferrer";
  box.append(report);
  area.append(box);
 });
}
function cap(s,force=false){
 const phase=s.phase, question=s.question,q=qmap.get(question.id);
 const key=phase+":"+s.roundNumber;
 const phaseChanged=force||key!==lastPaint;
 if(phase==="playing"&&s.remainingMs>0&&s.remainingMs<=3000&&warningKey!==key){warningKey=key;sound.play("warn");}
 lastPaint=key;
 $("round-label").textContent=s.roundNumber+" / "+s.roundCount+" 問 · "+(q?.platform??"ビデオゲーム");
 if(phase==="playing")clock(s.remainingMs);
 else if(phase==="recap")clock(s.limitMs-s.reveal.answers[0].elapsedMs);
 if(!phaseChanged)return;
 document.body.dataset.quizStage=phase;
 if(phase==="finished"){finish(s);return;}
 displayPeople(1);
 $("question").textContent="Q. "+question.text;
 if(phase==="playing"){$("quit").hidden=false;btnChoices(question);}
 $("feedback").hidden=phase!=="recap";
 if(phase==="recap"){
  $("quit").hidden=true;
  const rev=s.reveal,ans=rev.answers[0];
  sound.play(ans.correct?"correct":"wrong");
  for(const b of $("answer-options").querySelectorAll("button")){
   const i=+b.dataset.choice;
   b.disabled=true;
   if(i===rev.correctIndex){b.dataset.result="correct";b.lastElementChild.append(only("small","正解"));}
   else if(i===ans.choice){b.dataset.result="wrong";b.lastElementChild.append(only("small","選んだ答え"));}
  }
  $("verdict").textContent=ans.timeout?"時間切れ。正解："+question.choices[rev.correctIndex]
   :ans.correct?"正解！":"不正解。正解："+question.choices[rev.correctIndex];
  $("why").textContent=q?.explanation??rev.explanation;
  showSources(q);
  $("opponent-feedback").textContent="あなた："+(ans.timeout?"時間切れ":ans.correct?"正解":"不正解")+"（"+ans.points+"点）";
  $("next").textContent=s.roundNumber===s.roundCount?"結果を見る":"次の問題";
  records[s.roundIndex]={id:question.id,options:question.choices,reveal:rev};
  $("verdict").focus({preventScroll:true});
  const nextRect=$("next").getBoundingClientRect();
  if(nextRect.bottom>innerHeight||$("verdict").getBoundingClientRect().top<0){
   $("feedback").scrollIntoView({block:"start",behavior:"instant"});
  }
 }else if(phase==="playing")$("question").focus({preventScroll:true});
}
function respond(index){
 if(!engine||engine.state.phase!=="playing")return;
 engine.answer(index);
 cap(engine.state);
}
function begin(){
 if(engine&&engine.state.phase!=="finished")return;
 const pool=selectQ();if(!pool.length||!SQ)return;
 sound.unlock();sound.setScene("battle");sound.play("start");
 pausedAt=null;pausedTime=0;
 $("quit").hidden=false;
 $("portal-link").hidden=true;
 engine=SQ.create(pool.map(shuffleChoices),{count:ROUND_COUNT,now:quizTime});
 records=[];lastPaint="";warningKey="";
 $("results").hidden=true;$("round-view").hidden=false;
 $("start").disabled=true;$("start").lastChild.textContent=" クイズ中";
 cap(engine.startRound(),true);
 alignRound();
 clearInterval(poll);poll=setInterval(()=>{if(engine&&pausedAt===null)cap(engine.tick());},45);
}
function alignRound(){
 // The common site navigation can change height when a round opens.
 requestAnimationFrame(()=>{
  if(engine?.state.phase==="playing")$("round-view").scrollIntoView({block:"start",behavior:"instant"});
 });
}
function next(){
 if(!engine||engine.state.phase!=="recap")return;
 let s=engine.next();
 if(s.phase==="ready"){
  s=engine.startRound();
  sound.play("ready");
 }
 cap(s,true);
 if(s.phase==="playing")alignRound();
}
function finish(s){
 sound.setScene("result");sound.play("win");
 clearInterval(poll);poll=0;displayPeople(0);
 $("round-view").hidden=true;$("results").hidden=false;
 const [score]=s.scores;
 $("result-title").textContent="結果発表";
 $("result-scores").textContent="あなた "+score.points+" 点";
 $("result-totals").textContent="正解数 "+score.correct+" / "+s.roundCount+" 問";
 $("recap-list").replaceChildren();
 for(const row of records){
  const q=qmap.get(row.id);if(!q)continue;
  const li=only("li"),d=only("details"),summary=only("summary",q.question),p=only("p","正解："+row.options[row.reveal.correctIndex]+"。"+q.explanation);
  const link=only("a",q.source?"この問題の解説と出典":"この問題の解説");link.href="./library.html#"+q.id;d.append(summary,p,link);li.append(d);$("recap-list").append(li);
 }
 $("start").disabled=false;$("start").lastChild.textContent=" もう一度クイズ！";
 $("result-title").focus({preventScroll:true});
 $("results").scrollIntoView({block:"start",behavior:"instant"});
}
function reset(){
 clearInterval(poll);poll=0;engine=null;records=[];
 pausedAt=null;pausedTime=0;
 showPreview();
 $("start").focus({preventScroll:true});
 window.scrollTo({top:0,behavior:"instant"});
}
$("start").addEventListener("click",()=>{if(engine?.state.phase==="finished")reset();begin();});
$("next").addEventListener("click",next);$("back-home").addEventListener("click",reset);
for(const button of document.querySelectorAll("[data-dialog]")){
 button.addEventListener("click",()=>{
  const dialog=$(button.dataset.dialog);
  if(!dialog||dialog.open)return;
  dialog.showModal();
  pauseClock();
 });
}
$("help-dialog").addEventListener("close",resumeClock);
document.addEventListener("keydown",e=>{
 if(e.repeat||e.ctrlKey||e.altKey||e.metaKey||!engine||document.querySelector("dialog[open]")||engine.state.phase!=="playing")return;
 const i="abcd".indexOf(e.key.toLowerCase()),n=/^[1-4]$/.test(e.key)?Number(e.key)-1:-1;
 if(e.key.length===1&&(i>=0||n>=0)){e.preventDefault();respond(i>=0?i:n);}
});
showPreview();

})();
