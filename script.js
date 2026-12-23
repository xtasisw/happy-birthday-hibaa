const $=s=>document.querySelector(s), slides=[...document.querySelectorAll('.slide')], stage=$('#stage');
let busy=false, i=0, scale=1, stream, ctx, raf, out=false;
let turned=false;
function fit(){const w=innerWidth,h=innerHeight;turned=h>w;
  scale=Math.min((turned?h:w)/1366,(turned?w:h)/768)*.97;
  stage.style.transform=`translate(-50%,-50%) rotate(${turned?90:0}deg) scale(${scale})`;
  document.body.classList.toggle('phone',scale<.75)}
function next(){if(busy||i>=slides.length-1||(slides[i].id==='game'&&!out))return;
  busy=true;stopSong();const old=slides[i];old.classList.add('flip');slides[++i].classList.add('on');
  setTimeout(()=>{old.classList.remove('on','flip');busy=false},1200)}
document.querySelectorAll('[data-next]').forEach(b=>b.onclick=next);$('#scrollNext').onclick=next;
addEventListener('resize',fit);fit();
function confetti(box){for(let n=0;n<60;n++){const b=document.createElement('span');b.className='bit';b.textContent='★♡✦'[n%3];
  b.style.cssText=`left:${Math.random()*1340}px;color:${['#ee7fb0','#f7c948','#fff'][n%3]};animation-delay:${Math.random()*1.5}s`;box.append(b);setTimeout(()=>b.remove(),5500)}}
$('#finish').onclick=()=>{confetti($('#end'));setTimeout(()=>window.close(),5000)};

// candles: [colour, left, top] as in the original design
const spots=[['red',536,262],['pink',601,122],['yellow',640,54],['red',553,512],['yellow',602,424],['yellow',1151,34],['pink',1245,0],['red',1321,60],['pink',1219,229]];
const CX=932,CY=305,RX=168,RY=72;let placed=0;
spots.forEach(([c,x,y])=>{
  const el=document.createElement('div');el.className='candle decor';
  el.innerHTML=`<img class="s" src="images/stick-${c}.png" alt="${c} candle"><img class="f" src="images/flame-${c}.png" alt="">`;
  const put=(l,t)=>{el.style.left=l+'px';el.style.top=t+'px'};put(x,y);$('#candles').append(el);
  let d;
  el.onpointerdown=e=>{if(!el.classList.contains('decor')||out||placed===9)return;e.preventDefault();el.setPointerCapture(e.pointerId);
    d={x:e.clientX,y:e.clientY,l:el.offsetLeft,t:el.offsetTop};el.classList.add('drag');el.style.zIndex=999};
  el.onpointermove=e=>{if(!d)return;const x=(e.clientX-d.x)/scale,y=(e.clientY-d.y)/scale;
    put(d.l+(turned?y:x),d.t+(turned?-x:y))};
  el.onpointerup=el.onpointercancel=()=>{if(!d)return;d=null;el.classList.remove('drag');
    let bx=el.offsetLeft+12,by=el.offsetTop+250;const k=Math.hypot((bx-CX)/RX,(by-CY)/RY);
    if(k<1.7){if(k>1){bx=CX+(bx-CX)/k;by=CY+(by-CY)/k}
      if(!el.classList.contains('placed')){placed++;el.classList.add('placed')}
      put(bx-12,by-250);el.style.zIndex=Math.round(by);play('candles')}
    else{if(el.classList.contains('placed')){placed--;el.classList.remove('placed')}put(x,y);el.style.zIndex=''}
    $('#msg').textContent=`${placed} of 9 candles on the cake`;
    if(placed===9)light()};
});
function light(){document.querySelectorAll('.candle').forEach(c=>c.classList.replace('decor','lit'));
  $('#msg').textContent='Make a wish and blow out your candles!';$('#mic').hidden=false}
function fallback(t){stop();resume();$('#msg').textContent=t;$('#mic').hidden=true;$('#blow').hidden=false}
function stop(){cancelAnimationFrame(raf);stream?.getTracks().forEach(t=>t.stop());stream=null;if(ctx&&ctx.state!=='closed')ctx.close()}
$('#blow').onclick=extinguish;
$('#mic').onclick=async()=>{
  theme.pause();$('#mic').hidden=true;$('#blow').hidden=false;$('#msg').textContent='Allow the microphone, then wait a second…';
  try{
    ctx=new(window.AudioContext||window.webkitAudioContext)();ctx.resume();
    const s=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}});
    if(out){s.getTracks().forEach(t=>t.stop());return}
    stream=s;const an=ctx.createAnalyser();an.fftSize=2048;an.smoothingTimeConstant=.3;ctx.createMediaStreamSource(s).connect(an);
    const wave=new Float32Array(an.fftSize),freq=new Uint8Array(an.frequencyBinCount),hz=ctx.sampleRate/an.fftSize;
    const avg=(a,b)=>{let t=0,n=0;for(let j=Math.ceil(a/hz);j<b/hz;j++,n++)t+=freq[j];return t/n};
    const start=performance.now();let last=start,held=0,floor=0,n=0;
    (function listen(now){
      an.getFloatTimeDomainData(wave);an.getByteFrequencyData(freq);
      const rms=Math.sqrt(wave.reduce((t,v)=>t+v*v,0)/wave.length),dt=Math.min(now-last,100);last=now;
      if(now-start<700){floor+=rms;n++}
      else{$('#msg').textContent='Now blow gently and keep going!';
        const low=avg(20,400),high=avg(2000,6000);
        const blowing=rms>Math.max(.08,Math.min(floor/(n||1)*3,.2))&&low>130&&low>high*1.1;
        held=blowing?held+dt:Math.max(0,held-dt*2);
        if(held>450)return extinguish()}
      raf=requestAnimationFrame(listen)})(start);
  }catch(e){fallback('The microphone isn’t available. Use the button instead.')}
};
function extinguish(){if(out)return;out=true;stop();theme.pause();yay.currentTime=0;yay.play().catch(resume);$('#mic').hidden=$('#blow').hidden=true;
  document.querySelectorAll('.candle').forEach((c,n)=>setTimeout(()=>{c.classList.replace('lit','out');c.insertAdjacentHTML('beforeend','<span class="smoke"></span>')},n*90));
  setTimeout(()=>{$('#msg').textContent='Yay! Happy birthday, Biba! I hope your wish comes true ♡';$('#cakeNext').hidden=false;
    confetti($('#game'))},1000)}

const audio=n=>new Audio(`sounds/${n}.mp3`), theme=audio('theme'), yay=audio('yay');
theme.loop=true;theme.volume=.45;yay.onended=resume;
let song=null,cover=null,unlocked=false;
function resume(){if(!song)theme.play().catch(()=>{})}
function play(n){audio(n).play().catch(()=>{})}
function stopSong(){if(!song)return;song.pause();cover.classList.remove('playing');song=cover=null;resume()}
resume();
addEventListener('click',e=>{
  if(!unlocked){unlocked=true;yay.muted=true;yay.play().then(()=>{yay.pause();yay.currentTime=0;yay.muted=false}).catch(()=>{yay.muted=false});resume()}
  if(e.target.closest('[data-next],#scrollNext,#finish'))play('click')},true);
document.querySelectorAll('.song').forEach((el,n)=>{
  el.tabIndex=0;el.setAttribute('role','button');
  el.onclick=()=>{const same=cover===el;stopSong();if(same)return;
    theme.pause();cover=el;song=audio(['human-nature','nasty','sienna'][n]);el.classList.add('playing');song.onended=stopSong;song.play().catch(stopSong)};
  el.onkeydown=e=>{if(e.key==='Enter')el.click()}});
document.querySelectorAll('.card').forEach(c=>c.onclick=()=>c.classList.toggle('turned'));
