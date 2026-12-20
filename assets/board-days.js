// Local practice boards and move review. No network access or match mutations.
window.PareTable = (() => {
  'use strict';
  const book = {"reversi":["h311wg363dcycqy8ixpv","nqanqd4uqnd9wwqpmm5n","cuylpg33d7pi9v4ph0jb","pm0vch1rwngr86hpmjld","h0cxpd8wz7fth8ze4s4h","bdzxhd9yuh5l7sylpkj4","e8ihzdx4gzdvq6pe21eo","h2vs4fzt1ce6qzznolxq","gxf6nfzt6hh2ld8e8hpv","8jcwyh1rwzds2t8plzpv","pmldhbe0cqcx4a4ctbj6","jvrqnpld85p9hshd92j5","bv7vdp6w14pm26mpmm7u","pkt8mgn9xhdacv4gxe0g","e8dhzgrf6pokf3dcyvhy","lafgwmgafhltxogd9rv4","pmms6mnp24mr4eyonvs4","d128ngytszgzanw8eewn","izfnnpif6eltia5ldh5t","cv726lpqddpm2t4p6uqz","cc2mglielpon28vpmfxp","ctbswfrsfqfoek8g28zg","pm2sdp9slme2vzv79epv","l6w28mryomo7g1dpm2t4","pmc3hlebpzoik6dok3xp","ozaomle1lpmrjlmonwmh","pmjnnp6vs4mo6jhod2hw","e888xcyy44e6tpzgmn28","7ldhzp7e1we7yb7ctb7v","e7nz8ldds8li4hqms4hy","pmmwn86ecne3gohcyds4","p5lunlsnzwmgb18pmmsl","ctgs5h2o3e83xnqpmn13","pemfelcynnmchpzpmkj4","erhxqfzsnwe4plqpmjld","8j4hzpb8xep5memcxemh","h2uagoblxgd6efpdabt7","lhexqmcsm7p9f4do7g7v","ld718mf63qldhcqmn28z","p4s1hobsnqcxbj58huxq","8jc4gdac4cfp488cyy4h","cte27liek7oob8p4qsfo","pmcnypl3d5mmfodd9rud","plqzze8db4e4kqyltqj7","cxtjhdx4z5drnlngy13q","h17umgmg7y8ixhp84b8z","pmlqwmgb14pkt84p633d","ctj4hfof3qfpohqe4as2","pmms6e3gb8mrzdgpmhws","h23udoiuadocxqzdgnwn","pmmmeok785gnu4hcuv88","2dhyvmqa3mmcd8vmryvg","plq8zdx4hzd6joqcv525","jx1onok8wnobduegm5pw","lcxqzp5bt8lif4djvrj4","cu64dfz8z5foez8h2zzz","kqaeqlppt8okj1donw1m","kewm8plcv8obdyz831en","pmmzxok3xggnam4ctbj6","p5uxqfnkjecxogze8j4h","747v5g4g24fp4eqh33dh","drhueobt5zp65zzmll3g","cn4sw5kt6hoizfqpm0a4","h31odgnaene78wzg42mc","pl2syp9opyls3pvphfpv","grnmgfrnd4gxdfm74cxq","pkrk8e8ixnfrs3ne6tiu","cyy4hmfgme4dplnp66nt","pmg24847nyoobt7pioxp","gfjonoknwwpm7a4o7gb7","pmmsvmb0cegqduqcxok2","h2r5mh2m8qg126hh30vh","8dx5nobsz8fpoj8glqzz","h33dhpmejddrhs4mq9vv","plrt8lpqfhgyooed4unm","h33ddpm2s4lcxjvpajyv","h32t6ldh5xo99gzltijv","5oguhmgpt8mcxohp7dez","49z5qo8uueph5cems1z3","ctccdpkt1dmgl6opldhx","cte25obt5xmqu6nlia4h","nq8yzcuqfeg36j88333d","847s4gymfegxyshftj4h","ctj4go8ooglpzqypmgv4","pmjlhoklxhe4pv7cyt8x","plnfqo97sed64fmdsqez","49xp4gptpvpl85yp5mgv","h33dho7laeph5jw74cx7","cv5j8g0mungm66hbdz5z","p5jyvcyy1elhaekpb8zx","h2zcqo7g8vokj17pmk1v","8fp17g0nlhg14hn4pivh","pmhwmpldgzobt6hcpds4","h2t5monzfed5ah5e6tzz","pmlcq8j2q5g0ndhpmkj2","cuayz7h5jepidaze8ib7","ik71he78t8dtbjhcyy0n","h30vhcyy1ed4zzzdac5h","pmefppl3cppb3nzlep15","d9jeqmcwwqe313edaemf","49ynqmganmli4ewplb8e","pmmywok8qmg0ih4h2yld","p5madp61fqooeezdx33b","pitj8lq4s8ltvshgvgb6","e8j4ho8m8nfzsnqct8zz","cr7sdg363hgz8dhe4s0z","4ffnwp9z8qmqt1zdtbj8","gto6noog18lq5d8picno","o1ivdphfpvmb33mltyb6","iif6lo80a8phk7zobe27","cxzfjpb3ogmmhxdpm2t4","ld7opocigyphcave80jv","plblhgrnchg4unzh0cnl","5o6oppi9hmmqa27o947v","d7sywdvupwon6oqpiud6","cnkt8h1rwngm5wwe8hpw","jxlxfpi9cmlh4t4mmunn","oy4b8e8j4efrs3ectfqw","2ugvhgnfk8dx4agcydsd","pmmv5gm65ngxzd5pmdhy"],"gomoku-osego":["anhi000ipj683xuikyfr","0ms4i0ms9r0f6u000ik9","1wmi003tef92j600053u","0y66s5r58s0izfu0000o","8tpvi1l49r1h5mo8bybr","4o1pr000ix66m00kvs4i","jxly9ccipo3dx8r0ms6r","hoyb99k95i0izfr0dxcs","01b9rnewrr3didi00000","3rkdi0y6c22t90iicukr","01pbk0a4o60izh94quy0","0f7b901au02rlkf8uxvk","0000rafwl08gm4j09ai0","03xr000v3f66vji00029","0a66s003ir3q0or0beiu","0bji05wq1o0ljs05p159","00i4i40zm0hm44pn9zhx","0bo8j23xx62qq900btbf","00000003wk3di002uik9","0014i1xm3368vif00170","h3dp90057i681694r533","03w29000590izfr23zgi","00000000daerk90003di","3l3sj5rz7r0j30ih3dia","h33f03sp9r1h90000f6r","2uiqb5vs9r0izmi005ai","00uxr000590j9ki0001r","000000ms9r685p90be29","0004i0ms9rhm3dj00009","06k91c19qx93rdr01a9l","5p1mk02liuik92i019kb","4fk936uxxi0uxvi00006","afwfu2jel33djor0jbai","c8g5rh9lk00izg49jb2e","7lf6t8r5sj9fror003if","h5mi94gvgr0jfr0h6wmn","h33y28uxu33g1i06pqk9","0004i0ym300izg92uiox","8jor6000593di0000vi0","00k90019xi0j9k9003do","5p4i3pc060ndn4i2uxr9","8jjpi0msnj0izfr5p14o","0000003vnb92j4i0004i","7nwmi0yi6p0ghnc019or","023xr0qq2392kt90uemi","002000y6c12qr501wj4i","n6i08j7c3s0j1bd22o6r","0a67i2057i0izfrf6r0i","07llr00059680k90qpw9","8jyvr6n7fk2qr698ncdi","1wcdr1xws00j2tf12ar0","brkdi2uipr0j292015o1","000062ybe9hp1q900000","10qgf8kfwi0gjorh33u9","0004i60pechm2t9019mi","0000gh33ir0iztr0r08r","0wwmo014n94bo6r633di","0000s2uj30hm67a6flyi","be3i98ndn90ja5007ldi","1x8l00mxc00j14r01aot","0y7b90057i0izmo5p1br","0y6700a4o90j3001wft9","0000000059hm690n3sos","0ygb907ljr0izh0001q9","8jjor5p19s2qqhr00uds","8ne2d6bwrr6489r00429","00000001u02qq91001ot","0ber0019pihjkt9000di","003di00aa32r52900000","0ylrm000pi0izyf7ldi9","afwml019qrjtt930014i","2uly332jo00ui4j0y6k9","0y66r00fc00izh907lxt","c1p6s00au00j0mt10pbr","0052920ke90wwr027qfr","0msor002yi1h5mi00uir","0000r0z0pi0izg900uk9","5qaos5p19u0izt96gvi0","001p909ju6hm3di07ldn","00f6rh6wrr0izn2eb3yf","i6btf5x0k13owaji5avi","03sr0000591jp4ih766r","h33di001u05lik900529","2ujorh37193dn90i2udi","jygdk6pqyi3a6rr6pr0o","01yvl5t43093e2r5ph1i","8vdd16q9611tfkf07li0","003g9afxw90izg00004i","h5ror020da0izfs023za","hbktr510pna12tt0052j","04sh98jz0s68gxy8xkrl","6cnt92uzyi0izfr8jjq9","07xdj114s90hrmb0rf8z","0zgwb27vgj0udjk0yovr","27r1i08x590izfs08uxx","00fr1kvsnf2qt905p1i0","ms4i000fpl3dx6r92jnf","07qfu0006k0gsr0042y0","16r032uz2066spi1wcef","206kr1wd300jz919hqfr","019r00019r0jg4i00w29","3l3rs0mvna0izmr5rkb1","27qfsi1jvf3owr09ht90","07lou00uja68fr6hb16r","000kr02jn9jih290cnmi","00003a4ju0680kfhqaor","0000o019pj0jemi02j4i","003di000590izi00ca50","0d14o8jk7t68603h5n4r","0000003su03di798fr79","5sv001ws3092j4o00b29","2j4ox0bo9y0izg903svr","000000480xjtt9306btu","3wlxu003wi6ji1k03nvi","0y66r000590haor0y9lr","8nrkj000590fa5b08fvi","19k900n2e90izfr04n29","00f7007ljo0izfr00f79","01i6r04p9r681p6005kc","000001wcix0hvji0mtt9"],"morris":["04x77000p2","bs0md003up","n71sk0045e","2l9dm001x2","lq6wj004xv","bml6l004r1","miudm004y1","anwoj000ol","jvk0e003xy","nfw54001gj","4rl1p002tr","adcyt003e7","0zv0b001mo","2s1m000092","80ytj000c5","di246001xf","an3mb001wc","6azrr003h6","i2p4o000er","btrf6001qh","isypn000bl","0quk9004eb","2p9ru001nk","h8c0t001bh","2xhzb0024j","my20i0047g","9midj004ji","ed89n000rt","c0xvn002dg","aimo80022d","m3hnx000er","hu8x9002b6","boak4003kj","920ov004w7","b9g5t001fv","fudsn0014w","gnwo9003ea","c9z530016j","bf37d003im","6se4o004ki","a7z4k000vt","0qs8s004iz","ie8br002uo","1ab3b00021","21t97000n3","lnier0001u","5gbaq001wv","h3z9r001ss","89jq3002na","mgbdm002xa","nkdcp000ml","a0pbq0022f","n6408003o9","0ebc800479","9iflx001qa","8ddg800093","7qfy20049i","hgtyc003g0","2ex9j003lk","j5lli001x8","5x3zq00453","2bj4w003se","kdb1q003ha","24o6v000ai","10qgt00164","ikuiw004bk","04gth0000s","bn8u5003zv","2ysf8003sx","mtffz00015","8fy04000zb","73e2o001jf","1lz1s002ub","kbahv0022f","jfrdx0045v","g4zsi001t9","dloor0010v","8b7vo001zj","6q6sl000pi","9usiw000iw","kpx98000dg","hktkr0001c","1xngr00098","k7rzp001ra","0aurg00003","637vp000n3","isltn0043r","99rfj0021d","5zo90002aj","32wpc002e0","i6cr000155","kft4o003e0","7t78a000aw","eb3zl0042a","a8hvb002zl","a9egb0030t","5wrxg003yi","4v4o8002o3","6f2g7000xj","f2m6c000fy","ktuee003xx","oi9ni002za","2w6wa001r8","gmsr8001ga","nm51j000nl","i2dg7000h1","29lir004da","0ykzd0010e","g7bjz002aj","9fw33003s9","nr8fv0004u","kxr0z000ja","2ys570038w","ly8j9004vo","h9uqu0024i","bc97d000hb","bwmx4003hy","k58nr004dw","h8l5x001x8","01gt4004n1"]};
  const titles = {reversi:'オセロ', 'gomoku-osego':'五目オセ碁',morris:'モリス'};
  const day = () => Math.floor((Date.now()+32400000)/86400000);
  const dateLabel = d => { const t=new Date(d*86400000);return (t.getUTCMonth()+1)+'月'+t.getUTCDate()+'日' };
  function read(key,fallback){try{return JSON.parse(localStorage.getItem('pare-table-'+key))??fallback}catch{return fallback}}
  function save(key,value){try{localStorage.setItem('pare-table-'+key,JSON.stringify(value));return true}catch{return false}}
  const sq = i => 'ABCDEFGH'[i%8]+(1+(i>>3));
  const tally = b => [1,2].map(p=>b.filter(v=>v===p).length);
  function node(tag,cls,text){
    const el=document.createElement(tag);el.className=cls;
    if(text!=null)el.textContent=text;return el;
  }
  function button(cls,text,fn){
    const b=node('button',cls,text);b.type='button';b.onclick=fn;return b;
  }
  function panel(title,kicker){
    const el=node('dialog','pt-dialog');
    el.setAttribute('aria-label',title);
    const head=node('div','pt-head'),label=node('div','');
    label.append(node('small','',kicker),node('h2','',title));
    head.append(label,button('pt-close','閉じる',()=>el.close()));el.append(head);
    el.addEventListener('close',()=>el.remove(),{once:true});
    document.body.append(el);
    return el;
  }
  // Four base-36 blocks encode a square board. The last Morris block contains 8 points.
  function unpack(game,d,pos){
    const list=book[game],raw=list[d%list.length].match(/.{5}/g).map((v,i)=>
      parseInt(v,36).toString(3).padStart(pos&&i===1?8:16,'0')).join('').split('').map(Number);
    const spin=Math.floor(d/list.length)%8,edge=pos?6:7;
    return raw.map((_,i)=>{
      let [x,y]=pos?pos[i]:[i%8,i>>3];
      if(spin&1)x=edge-x;if(spin&2)y=edge-y;if(spin&4)[x,y]=[y,x];
      return raw[pos?pos.findIndex(c=>c[0]===x&&c[1]===y):8*y+x];
    });
  }
  function draw(root,game,b,marks=[],pick,info={}){
    const pos=info.pos;
    root.className='pt-board pt-'+game;
    root.replaceChildren();
    if(pos){
      const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
      svg.setAttribute('viewBox','-0.6 -0.6 7.2 7.2');
      svg.setAttribute('aria-hidden','true');
      for(const m of info.lines){
        let ln=document.createElementNS(svg.namespaceURI,'polyline');
        ln.setAttribute('points',m.map(i=>pos[i].join(',')).join(' '));
        if(m.every(v=>marks.includes(v)))ln.setAttribute('class','pt-lit');
        svg.append(ln);
      }
      root.append(svg);
    }
    b.forEach((v,i)=>{
      const on=pick&&!v&&(!info.legal||info.legal.includes(i));
      const cell=on?button('pt-square','',()=>pick(i)):node('span','pt-square');
      if(pos){
        const [x,y]=pos[i];cell.style.left=(x+.6)/7.2*100+'%';cell.style.top=(y+.6)/7.2*100+'%';
      }
      if(marks.includes(i))cell.classList.add('pt-marked');
      if(i===info.last)cell.classList.add('pt-last');
      if(v)cell.append(node('i',v===1?'pt-stone pt-b':'pt-stone pt-w'));
      cell.setAttribute('aria-label',(pos?'ABCDEFG'[pos[i][0]]+(7-pos[i][1]):sq(i))+' '+(['空き','黒','白'][v]));
      root.append(cell);
    });
  }
  function review(game,frames,opts={}){
    let n=frames.length-1,i=n;
    const el=panel('一手ずつ振り返る',titles[game]+'　／　全'+n+'手');
    const root=node('div',''),label=node('p','pt-msg'),slide=node('input','pt-range');
    label.setAttribute('aria-live','polite');slide.type='range';slide.min=0;slide.max=n;
    slide.setAttribute('aria-label','手数');slide.oninput=()=>jump(+slide.value);
    const buttons=node('div','pt-step');
    const keys=[['初手前',()=>0],['前の手',()=>i-1],['次の手',()=>i+1],['最後',()=>n]]
      .map(([name,go])=>button('pt-nav',name,()=>jump(go())));
    function jump(k){
      i=Math.max(0,Math.min(n,k));const frame=frames[i];slide.value=i;
      draw(root,game,frame.b,frame.marks,undefined,{...opts,last:frame.last});
      label.textContent=i?i+'手目　'+frame.text:'対局開始';
      keys.forEach((key,j)=>key.disabled=j<2?i===0:i===n);
    }
    buttons.append(...keys);el.append(root,label,slide,buttons);
    jump(n);el.showModal();
  }
  function today(game,solve,opts={}){
    const btn=document.querySelector('[data-today]');
    const solved=g=>read('days-'+g,[]);
    function refresh(){
      const days=solved(game),done=days.includes(day());
      (btn.querySelector('[data-day-label]')||btn).textContent=done?'今日の一手　✓':'今日の一手';
      btn.classList.toggle('pt-done',done);
    }
    refresh();window.addEventListener('pageshow',refresh);
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
    btn.addEventListener('click',()=>{
      const d=day(),board=unpack(game,d,opts.pos),question=solve(board);
      const el=panel('今日の一手',dateLabel(d)+'　／　'+titles[game]);
      const root=node('div',''),msg=node('p','pt-msg'),row=node('div','pt-tools'),days=solved(game);
      const note=node('p','pt-note'),win=question.answers.findIndex(a=>a?.ok);
      const replay=button('pt-nav','もう一度',reset),hint=button('pt-nav','ヒント',()=>msg.textContent=question.hint);
      const next=button('pt-main',opts.backLabel||(game==='morris'?'戻る':'対局に戻る'),()=>el.close());
      msg.setAttribute('aria-live','polite');
      function progress(){
        const count=Object.keys(titles).filter(g=>g===game?days.includes(d):solved(g).includes(d)).length;
        note.textContent=(days.includes(d)?'本日クリア　·　':'')+'今日の3作　'+count+' / 3　·　午前0時に更新';
      }
      function reset(){
        draw(root,game,board,[],choose,{...opts,legal:question.answers.map((a,i)=>a?i:-1)});
        msg.textContent=question.tip;row.replaceChildren(hint,next);progress();
      }
      function choose(i){
        const a=question.answers[i];if(!a)return;
        draw(root,game,a.b,a.marks,undefined,{...opts,last:i});
        msg.textContent=(a.ok?'正解！　':'惜しい！　')+a.text;
        if(a.ok&&!days.includes(d)){
          days.push(d);save('days-'+game,days.slice(-365));refresh();
        }
        progress();row.replaceChildren(replay);
        if(!a.ok){
          row.append(button('pt-nav','答えを見る',()=>{
            const answer=question.answers[win];draw(root,game,answer.b,answer.marks,undefined,{...opts,last:win});
            msg.textContent='正解の手　'+answer.text;row.replaceChildren(replay,next);replay.focus();
          }));
        }else{
          const other=Object.keys(titles).find(g=>g!==game&&!solved(g).includes(d));
          if(other&&opts.canLeave?.()!==false){
            const link=node('a','pt-nav',titles[other]+'へ');link.href='/'+other+'/#today';row.append(link);
          }
        }
        row.append(next);(a.ok?next:replay).focus();
      }
      el.append(node('p','pt-task',question.task),root,msg,row,note);reset();el.showModal();
    });
    if(location.hash==='#today')setTimeout(()=>{if(btn.offsetWidth)btn.click()},0);
  }
  return {today,review,read,save,sq,tally};
})();
