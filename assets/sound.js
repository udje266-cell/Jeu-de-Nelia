/* Tous les sons sont fabriqués ici par le navigateur (Web Audio) : aucun fichier audio.
   Le son ne peut démarrer qu'après un premier toucher, c'est une règle des navigateurs. */
function createSound(){
  let ctx=null,out,noise,rain,wind,on=true,scene={night:false,rain:false,winter:false},timer=0;
  try{on=localStorage.getItem('nelia-son')!=='non'}catch{}
  function start(){
    if(ctx||!on)return;
    const C=window.AudioContext||window.webkitAudioContext;if(!C)return;
    ctx=new C();out=ctx.createGain();out.gain.value=.55;out.connect(ctx.destination);
    noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
    const loop=(type,f)=>{const s=ctx.createBufferSource(),q=ctx.createBiquadFilter(),g=ctx.createGain();s.buffer=noise;s.loop=true;q.type=type;q.frequency.value=f;g.gain.value=0;s.connect(q).connect(g).connect(out);s.start();return g};
    rain=loop('bandpass',2600);wind=loop('lowpass',320);
    timer=setInterval(ambient,900);ambience(scene);
  }
  function tone(f,at,len,{type='sine',vol=.2,to=f}={}){
    const t=ctx.currentTime+at,o=ctx.createOscillator(),g=ctx.createGain();o.type=type;
    o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(to,t+len);
    g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+Math.min(.02,len/4));g.gain.exponentialRampToValueAtTime(.0001,t+len);
    o.connect(g).connect(out);o.start(t);o.stop(t+len+.03);
  }
  function hiss(at,len,f,vol){
    const t=ctx.currentTime+at,s=ctx.createBufferSource(),q=ctx.createBiquadFilter(),g=ctx.createGain();s.buffer=noise;q.type='bandpass';q.frequency.value=f;
    g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+len);s.connect(q).connect(g).connect(out);s.start(t,Math.random());s.stop(t+len+.03);
  }
  const FX={
    check(){[523,659,784].forEach((f,i)=>tone(f,i*.07,.22,{type:'triangle',vol:.16}))},
    jump(){tone(240,.05,.28,{to:620,vol:.16});tone(300,.72,.12,{to:150,vol:.12})},
    laugh(){[0,.11,.22,.33].forEach((t,i)=>tone(760-i*45,t,.09,{to:960-i*45,type:'triangle',vol:.13}))},
    hello(){tone(520,0,.13,{to:760,type:'triangle',vol:.14});tone(700,.16,.2,{to:880,type:'triangle',vol:.14})},
    snore(){hiss(0,.7,260,.07);tone(620,.85,.4,{to:480,vol:.025})},
    coin(){tone(988,0,.08,{type:'square',vol:.045});tone(1319,.08,.3,{type:'square',vol:.045})},
    gift(){[523,659,784,1047,1319].forEach((f,i)=>tone(f,i*.08,.35,{type:'triangle',vol:.15}))},
    no(){tone(300,0,.12,{vol:.12});tone(240,.13,.18,{vol:.12})},
    eat(){[.55,1.05,1.55].forEach(t=>{hiss(t,.09,1700,.3);hiss(t+.13,.07,1200,.2)});tone(420,2,.16,{to:640,type:'triangle',vol:.12})},
    bop(){tone(330,0,.11,{to:190,type:'triangle',vol:.24})},
    crack(){[0,.35,.7,1.05,1.35].forEach(t=>hiss(t,.06,2300,.3));hiss(1.7,.22,1500,.45)},
    grow(){[523,659,784,1047].forEach((f,i)=>tone(f,1.7+i*.11,.4,{type:'triangle',vol:.17}))},
    lullaby(){[[392,0],[392,.35],[466,.7],[392,1.3],[392,1.65],[466,2]].forEach(([f,t])=>tone(f,t,.6,{vol:.11}))}
  };
  function ambient(){
    if(!ctx||ctx.state!=='running')return;
    if(scene.night){if(!scene.winter&&!scene.rain&&Math.random()<.75)for(let i=0;i<4;i++)tone(4300,i*.055,.04,{vol:.014})}
    else if(!scene.rain&&Math.random()<(scene.winter?.07:.24)){const f=2100+Math.random()*1300;for(let i=0,n=2+Math.floor(Math.random()*4);i<n;i++)tone(f,i*.12,.09,{to:f*(1.1+Math.random()*.3),vol:.03})}
  }
  function ambience(s){
    scene=s;if(!ctx)return;const t=ctx.currentTime;
    rain.gain.setTargetAtTime(s.rain?.07:0,t,.8);wind.gain.setTargetAtTime(s.winter?.07:.012,t,1.2);
  }
  for(const n of['pointerdown','pointerup','click','keydown'])addEventListener(n,()=>{start();if(on&&ctx?.state==='suspended'&&!document.hidden)ctx.resume()},true);
  document.addEventListener('visibilitychange',()=>{if(!ctx)return;document.hidden||!on?ctx.suspend():ctx.resume()});
  return {
    play(n){if(!on||!ctx||document.hidden)return;ctx.state==='running'?FX[n]():ctx.resume().then(()=>FX[n]())},
    ambience,get on(){return on},
    toggle(){on=!on;try{localStorage.setItem('nelia-son',on?'oui':'non')}catch{}if(on){start();ctx?.resume()}else ctx?.suspend();return on}
  };
}
