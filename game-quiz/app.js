(() => {
"use strict";
const $=id=>document.getElementById(id), views=["start","play","result"];
const cats={"歴史":"機種の歴史","作品":"作品と遊び方","仕組み":"ゲームの仕組み"};
const level=n=>["入門","ふつう","深掘り"][n-1];
const bank=window.QUESTIONS||[];
let list=[],history=[],step=0,answered=false,lastConfig=null;
const shuffle=arr=>{const out=[...arr];for(let i=out.length-1;i>0;i--){const j=(Math.random()*(i+1))|0;[out[i],out[j]]=[out[j],out[i]]}return out};
const show=(name)=>{for(const k of views)$(k+"-view").hidden=k!==name;};
const setupData=()=>new FormData($("setup"));
const filter=(f=setupData())=>bank.filter(q=>(f.get("platform")==="全部"||f.get("platform")===q.platform)&&(f.get("cat")==="全部"||f.get("cat")===q.category));
function availability(){
 const f=setupData(),p=f.get("platform");
 const availableForPlatform=bank.filter(q=>p==="全部"||p===q.platform);
 const radios=[...$("setup").elements.cat];
 const chosen=radios.find(x=>x.checked);
 const countBy=key=>availableForPlatform.filter(q=>q.category===key).length;
 if(chosen?.value!=="全部"&&!countBy(chosen?.value))radios.find(x=>x.value==="全部").checked=true;
 for(const c of radios)c.disabled=c.value!=="全部"&&!countBy(c.value);
 const n=filter().length, current=f.get("length");
 $("available").textContent=n===0?"このジャンルの問題はありません。":n+"問の中から出題します。"+(Number(current)>n?" 選んだ問題数より少ないため、全問を出します。":"");
 $("setup").querySelector('[type="submit"]').disabled=!n;
}
function start(event){
 event.preventDefault(); const f=new FormData($("setup")), n=f.get("length"), data=filter();
 list=shuffle(data).slice(0,n==="all"?data.length:Number(n));if(!list.length)return;
 lastConfig={platform:f.get("platform"),category:f.get("cat"),length:n};history=[];step=0;show("play");render(true);
}
function render(scroll=false){
 const q=list[step];answered=false;
 $("cat").textContent=q.platform+" · "+cats[q.category]+" · "+level(q.level);
 $("count").textContent=(step+1)+" / "+list.length+" 問";
 $("bar").max=list.length;$("bar").value=step;
 $("question").textContent=q.question;$("feedback").hidden=true;$("next").hidden=true;
 $("options").replaceChildren();shuffle(q.options.map((text,idx)=>({text,idx}))).forEach(({text,idx},index)=>{
  const b=document.createElement("button"), badge=document.createElement("span"), label=document.createElement("span");
  b.type="button";b.className="answer";b.dataset.index=idx;b.dataset.key=index+1;
  badge.className="key";badge.setAttribute("aria-hidden","true");badge.textContent=index+1;
  label.textContent=text;b.append(badge,label);b.onclick=()=>answer(idx);$("options").append(b);
 });
 if(scroll)$("quiz").scrollIntoView({block:"start"});
 $("question").focus({preventScroll:true});
}
function setSource(a,source){a.hidden=!source;a.textContent=source?.title??"";if(source)a.href=source.url;else a.removeAttribute("href");}
function answer(index){
 if(answered)return;
 answered=true;const q=list[step], correct=index===q.answer;history.push({id:q.id,pick:index,right:correct});
 for(const b of $("options").querySelectorAll("button")){
  b.disabled=true;const i=Number(b.dataset.index);
  if(i===q.answer||i===index){ b.dataset.result=i===q.answer?"right":"wrong";const s=document.createElement("span");s.className="mark";s.textContent=i===q.answer?"正解":"あなたの回答";b.append(s) }
 }
 $("verdict").textContent=correct?"正解！":"正解は「"+q.options[q.answer]+"」";
 $("explanation").textContent=q.explanation;setSource($("source"),q.source);$("locator").textContent=q.source?"確認する箇所："+q.source.locator:"";
 $("feedback").hidden=false;$("bar").value=step+1;
 $("next").textContent=step===list.length-1?"結果を見る":"次の問題";$("next").hidden=false;
 $("verdict").focus();
}
function finish(){
 show("result");$("score").textContent=history.filter(x=>x.right).length+" / "+list.length+" 問正解";
 $("review").replaceChildren();history.forEach((h,i)=>{
  const q=list[i], li=document.createElement("li"), detail=document.createElement("details"), summary=document.createElement("summary"), expl=document.createElement("p"), link=document.createElement("a");
  li.className="review-item";summary.textContent=(h.right?"正解：":"不正解：")+q.question;
  expl.textContent="正解：「"+q.options[q.answer]+"」"+(h.right?"":"（あなたの回答：「"+q.options[h.pick]+"」）")+"。"+q.explanation;
  link.textContent=q.source?"この問題の解説と出典":"この問題の解説";link.href="./library.html#"+q.id;detail.append(summary,expl,link);li.append(detail);$("review").append(li);
 });
 $("result-title").focus();
}
$("setup").addEventListener("change",availability);$("setup").addEventListener("submit",start);
$("next").onclick=()=>{if(!answered)return;if(++step===list.length)finish();else render(true);};
function reset(){ show("start");if(lastConfig){[...$("setup").elements.cat].find(x=>x.value===lastConfig.category).checked=true;[...$("setup").elements.platform].find(x=>x.value===lastConfig.platform).checked=true;}availability();$("setup").querySelector("button").focus(); }
$("home").onclick=reset;$("reselect").onclick=reset;
document.addEventListener("keydown",e=>{if($("play-view").hidden||e.altKey||e.ctrlKey||e.metaKey||e.repeat)return;if(!answered&&/^[1-4]$/.test(e.key)){const b=$("options").querySelector('[data-key="'+e.key+'"]');if(b){e.preventDefault();b.click();}}});
availability();
})();
