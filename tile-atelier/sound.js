/* The same MIDI pitches, step grid and effect phrases drive both players. */
(function(root){
 let ctx,bus,music,fx,noise,echo,muted=false,current=0,timer,step,when;
 const hz=n=>440*2**((n-69)/12);
 const pulses=[];
 function start(){
   const AC=root.AudioContext||root.webkitAudioContext;
   if(!AC)return;
   if(!ctx){
     ctx=new AC();
     bus=ctx.createDynamicsCompressor();
     bus.threshold.value=-13;
     bus.ratio.value=4;
     bus.connect(ctx.destination);
     echo=ctx.createDelay();
     echo.delayTime.value=.195;
     const wet=ctx.createGain();
     wet.gain.value=.14;
     echo.connect(wet).connect(bus);
     noise=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.25),ctx.sampleRate);
     const samples=noise.getChannelData(0);
     for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
     for(const d of [.125,.25,.5,.75]){
       const a=new Float32Array(22),b=new Float32Array(22);
       for(let i=1;i<a.length;i++){
         a[i]=Math.sin(2*Math.PI*i*d)/i;
         b[i]=(1-Math.cos(2*Math.PI*i*d))/i;
       }
       pulses.push(ctx.createPeriodicWave(a,b));
     }
   }
   if(ctx.state==='suspended')ctx.resume().catch(()=>{});
   return ctx;
 }
 function fade(g){
   if(!g)return;
   g.gain.setTargetAtTime(0,ctx.currentTime,.006);
   setTimeout(()=>g.disconnect(),60);
 }
 function channel(){
   const g=ctx.createGain();
   g.connect(bus);
   return g;
 }
 function note(out,t,f,d,amp,wave,pan=0,bend=0){
   const hiss=wave==='noise';
   const source=hiss?ctx.createBufferSource():ctx.createOscillator();
   const env=ctx.createGain(),filter=ctx.createBiquadFilter(),st=ctx.createStereoPanner();
   st.pan.value=pan;
   if(hiss){
     source.buffer=noise;
     filter.type='highpass';
     filter.frequency.value=f;
   }else{
     if(typeof wave==='number')source.setPeriodicWave(pulses[wave]);
     else source.type=wave;
     source.frequency.setValueAtTime(f,t);
     if(bend)source.frequency.exponentialRampToValueAtTime(bend,t+d*.7);
     filter.frequency.value=Math.min(9200,f*5+900);
   }
   env.gain.setValueAtTime(.0001,t);
   env.gain.linearRampToValueAtTime(amp,t+.006);
   env.gain.exponentialRampToValueAtTime(amp*.55,t+d*.29);
   env.gain.exponentialRampToValueAtTime(.0001,t+d);
   source.connect(filter).connect(env).connect(st).connect(out);
   source.start(t);source.stop(t+d+.005);
 }
 function schedule(){
   if(!current||document.hidden)return;
   const a=TileAdventure.melodies[current-1],beat=a[0]/59.73,r=a[1];
   if(when<ctx.currentTime)when=ctx.currentTime+.008;
   while(when<ctx.currentTime+.15){
     const k=step%8,n=a[10+step],bass=a[2+(step>>3)],t=when;
     if(n){
       const length=beat*(k!==7&&!a[11+step]?2.6:1.45);
       note(music,t,hz(n),length,.096,[1,'triangle',2,0,3][r],-.12);
       note(music,t+.009,hz(n+12),length*.72,.021,'sine',.29);
     }
     if(!k||k===4||(r===2&&!(k&1))||(r===4&&k===3))
       note(music,t,hz(bass+(k===4?7:k?12:0)),beat*(r===2?2:3.8),.145,'triangle',.03);
     if(k===1||k===5||r===1&&k===3)
       note(music,t,hz(bass+(k===1?19:k===3?24:12)),beat*2.4,.042,1,.42);
     if([0x45,0x10,0xff,0x55,0xad][r]&(1<<k)){
       if(!k)note(music,t,147,.17,.16,'sine',0,44);
       else note(music,t,k===4?1100:5800,k===4?.17:.075,k===4?.058:.036,'noise',.18);
     }
     step=(step+1)%64;
     when+=beat*(r===4?(k%2?.85:1.15):1);
   }
 }
 function theme(n){
   if(n===current)return;
   clearInterval(timer);fade(music);music=null;current=0;
   if(!ctx||muted||!TileAdventure.melodies[n-1])return;
   current=n;step=0;when=ctx.currentTime+.012;
   music=channel();music.connect(echo);
   schedule();timer=setInterval(schedule,40);
 }
 function stop(){theme(0);fade(fx);fx=null;}
 function custom(o){
   if(!ctx||muted)return;
   fade(fx);fx=channel();
   note(fx,ctx.currentTime,o.hz,o.ms/1000,.15,o.wave);
 }
 function effect(n,style){
   const c=TileAdventure.clips[style]?.[n];
   if(!c||!ctx||muted||!style||style===3)return;
   fade(fx);fx=channel();
   const beat=c[1]/59.73,t=ctx.currentTime+.004;
   if(music){
     music.gain.cancelScheduledValues(t);music.gain.setTargetAtTime(.48,t,.012);
     music.gain.setTargetAtTime(1,t+c[2]*beat,.095);
   }
   for(let i=0;i<c[2];i++){
     const pitch=c[3+i];
     if(!pitch)continue;
     const d=i===c[2]-1?.29:beat*1.42;
     note(fx,t+i*beat,hz(pitch),d,.145,c[0]);
     note(fx,t+i*beat,hz(pitch-12),d,.053,'sine');
   }
   if(n===4||n===5)note(fx,t,450,.15,.105,'noise');
 }
 document.addEventListener('visibilitychange',()=>{
   if(!ctx)return;
   if(document.hidden)ctx.suspend().catch(()=>{});
   else if(current)start();
 });
 root.TileSound={start,stop,custom,theme,effect,mute(v){muted=v;if(v)stop();}};
})(globalThis);
