(() => {
  'use strict';
  let boot=null,active=null,libraryReady=false;
  function enabled(){
    const cfg=globalThis.LanternAdsConfig;
    return !!cfg&&/^ca-pub-\d{16}$/.test(cfg.client)&&/^https?:$/.test(location.protocol);
  }
  function initialize(){
    if(boot)return boot;
    boot=new Promise((ok,fail)=>{
      const cfg=globalThis.LanternAdsConfig;
      const tag=document.createElement('script');tag.async=true;tag.crossOrigin='anonymous';
      tag.src='https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client='+encodeURIComponent(cfg.client);
      tag.dataset.adClient=cfg.client;
      if(cfg.test)tag.dataset.adbreakTest='on';
      const send=opts=>(window.adsbygoogle=window.adsbygoogle||[]).push(opts);
      if(libraryReady){ok(send);return;}
      const timer=setTimeout(()=>fail(Error('unavailable')),8000);
      tag.onerror=()=>{clearTimeout(timer);tag.remove();fail(Error('unavailable'));};
      send({preloadAdBreaks:'on',onReady:()=>{clearTimeout(timer);libraryReady=true;ok(send);}});
      document.head.append(tag);
    }).catch(e=>{boot=null;throw e;});
    return boot;
  }
  // Only the portal's explicit confirmation may execute Google's one-shot showAdFn.
  function request(hooks){
    if(!enabled()||active)return null;
    const ticket={cancelled:false,shown:false,credited:false,dismissed:false,done:false,timer:0};
    active=ticket;
    const valid=()=>active===ticket&&!ticket.done&&!ticket.cancelled;
    function finish(reason){
      if(ticket.done)return;ticket.done=true;clearTimeout(ticket.timer);
      if(active===ticket)active=null;
      if(ticket.shown)hooks.mute(false);
      if(!ticket.cancelled)hooks.end(reason,ticket.credited);
    }
    initialize().then(send=>{
      if(!valid())return;
      ticket.timer=setTimeout(()=>finish('unavailable'),6500);
      send({type:'reward',name:'guardian-vault-second-pick',
        beforeReward(show){
          if(!valid())return;clearTimeout(ticket.timer);
          hooks.ready(()=>{
            if(!valid()||ticket.shown)return;
            ticket.shown=true;clearTimeout(ticket.timer);
            try{show();}catch{finish('unavailable');}
          });
        },
        beforeAd(){if(valid())hooks.mute(true);},
        adViewed(){if(valid()&&ticket.shown&&!ticket.dismissed&&!ticket.credited){ticket.credited=true;hooks.grant();}},
        adDismissed(){ticket.dismissed=true;},
        afterAd(){if(ticket.shown)hooks.mute(false);},
        adBreakDone(info){finish(ticket.dismissed?'dismissed':info?.breakStatus||'unavailable');}
      });
    }).catch(()=>finish('unavailable'));
    return ()=>{if(!ticket.shown&&!ticket.done){ticket.cancelled=true;finish('cancelled');}};
  }
  globalThis.LanternRewardAd={enabled,request};
})();
