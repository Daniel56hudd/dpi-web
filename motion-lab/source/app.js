'use strict';
const $=id=>document.getElementById(id);
const icons={
 compare:'<circle cx="9" cy="12" r="7"/><circle cx="15" cy="12" r="7"/>',
 bag:'<path d="M2 19Q12 -9 22 19M2 19Q9 0 17 19M2 19Q7 7 12 19M2 20h20"/>',
 axes:'<path d="M5 19V4m0 15L18 4M7 10q4 0 5 3"/><circle cx="5" cy="19" r="2"/>',

 data:'<path d="M3 3v18h18M8 16v-5m5 5V5m5 11V8"/>',
 swing:'<path d="M4 16C1 9 7 2 14 3s9 11 4 15S7 20 5 17l5-5"/><circle cx="12" cy="10" r="2"/>',
 flight:'<path d="M3 19C7 2 15 1 20 14M3 21h18"/><circle cx="20" cy="15" r="1.7"/>',
 plates:'<path d="m2 9 10-5 10 5-10 5zM2 13l10 5 10-5M2 17l10 5 10-5M7 6.5l10 5"/>',
 present:'<rect x="2" y="4" width="20" height="16" rx="3"/><path d="m10 9 5 3-5 3z" fill="currentColor"/>',
 full:'<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>',
 chevron:'<path d="m6 9 6 6 6-6"/>',camera:'<rect x="2" y="6" width="14" height="12" rx="2.5"/><path d="m16 10 6-3v10l-6-3"/>',
 orbit:'<ellipse cx="12" cy="12" rx="10" ry="4.6" transform="rotate(-33 12 12)"/><path d="M5 11a7 7 0 0 1 12-4m2 6a7 7 0 0 1-12 4"/><circle cx="12" cy="12" r="1.2"/>',
 front:'<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="12" cy="9" r="2"/><path d="M7 17a5 5 0 0 1 10 0"/>',
 side:'<path d="m12 3 9 5v9l-9 5-9-5V8zM3 8l9 5 9-5m-9 5v9"/><path d="m12 13 9-5v9l-9 5Z" fill="currentColor" opacity=".4"/>',
 overhead:'<circle cx="12" cy="12" r="8"/><path d="M12 2v5m0 10v5M2 12h5m10 0h5"/><circle cx="12" cy="12" r="1.5"/>',
 path:'<path d="M3 17C3 5 18 1 19 9c1 7-14 3-10 9 2 3 6 2 9 0"/><circle cx="20" cy="17" r="2"/>',
 mesh:'<path d="m12 2 9 6-2 11-10 3-7-8 2-8zM4 6l5 16L21 8 4 6m15 13L12 2 2 14l17 5"/>',
 joints:'<circle cx="12" cy="4" r="2"/><path d="m4 9 8 2 8-2m-8-3v8l-5 7m5-7 5 7"/><circle cx="4" cy="9" r="1"/><circle cx="20" cy="9" r="1"/>',
 forces:'<path d="M2 13h5l3-9 4 16 3-11 2 4h3"/>',
 play:'<path d="M7 4.8a1 1 0 0 1 1.5-.86l12 7.2a1 1 0 0 1 0 1.72l-12 7.2a1 1 0 0 1-1.5-.86z" fill="currentColor" stroke="none"/>',
 pause:'<path d="M6 4h4v16H6zm8 0h4v16h-4z" fill="currentColor" stroke="none"/>',
 back:'<path d="M5 5v14M19 5 9 12l10 7z" fill="currentColor"/>',next:'<path d="M19 5v14M5 5l10 7-10 7z" fill="currentColor"/>',
 loop:'<path d="M3 11V8a3 3 0 0 1 3-3h13m-3-3 3 3-3 3M21 13v3a3 3 0 0 1-3 3H5m3 3-3-3 3-3"/>',
 close:'<path d="m6 6 12 12M6 18 18 6"/>',reset:'<path d="M3 12a9 9 0 1 0 3-7L3 8m0-6v6h6"/>'
};
const icon=k=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[k]+'</svg>';
document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));
const state={mode:'swing',model:2,index:0,t:2.48,s:null,shot:shots[0],az:-.32,el:.15,zoom:1,view:0,layers:{path:true,mesh:true,joints:false,forces:true},open:false,explode:.89};
const views={
 compare:[['orbit','Three-quarter',-.92,.12],['front','Face-on',0,.028],['side','Down the line',-PI/2,.065],['overhead','Overhead',0,1.54]],
 bag:[['orbit','Orbit',-.48,.315],['front','Side view',0,.08],['side','Target line',-1.5,.31],['overhead','Overhead',0,PI/2]],
 swing:[['orbit','Orbit',-.32,.15],['front','Face-on',0,.028],['side','Down the line',-PI/2,.08],['overhead','Overhead',0,1.54]],
 flight:[['orbit','Orbit',-.51,.32],['front','Side view',0,.13],['side','Target line',-1.48,.37],['overhead','Overhead',0,1.54]],
 hardware:[['orbit','Orbit',-.35,-.85],['front','Front',0,.1],['side','Underside',0,-1.54],['overhead','Overhead',0,1.54]]
};
let running=false,loop=true,speed=.25,turning=false,renderNeeded=true,busy=true,start=.3,stop=3.24,marks=[],last=0,panning=false;
const stage=$('stage'),wave=$('wave'),ctx=stage.getContext('2d',{alpha:false}),graph=wave.getContext('2d');
let W,H,gw,gh,readyId=0;
function size(){
  const dpr=Math.min(devicePixelRatio||1,2);
  W=stage.clientWidth;H=stage.clientHeight;gw=wave.clientWidth;gh=wave.clientHeight;
  for(const [canvas,c,w,h] of [[stage,ctx,W,H],[wave,graph,gw,gh]]){
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);c.setTransform(dpr,0,0,dpr,0,0);
  }
  renderNeeded=true;
}
const number=x=>x.toLocaleString('en-US',{maximumFractionDigits:1});
function setPlay(v){running=v;$('play').innerHTML=icon(v?'pause':'play');$('play').setAttribute('aria-label',v?'Pause':'Play');renderNeeded=true;last=performance.now()}
function playToggle(){if(busy||state.mode==='hardware')return;if(state.mode==='bag'){Lab.launch();return}if(state.t>=stop-.00001)state.t=start;setPlay(!running)}
function setSpeed(x){speed=x;$('speed').innerHTML=x+'×'+icon('chevron');$('rates').hidden=true}
function move(t){if(busy)return;setPlay(false);state.t=clamp(t,start,stop);renderNeeded=true}
function step(dir){
  if(busy||state.mode==='hardware')return;
  if(state.mode==='bag'){Lab.cycle(dir);return}
  if(state.mode==='compare'){move(state.t+dir/60);return}
  const times=state.mode==='swing'?state.s.times:state.s.flight.map(r=>r[0]);
  move(dir>0?(times.find(x=>x>state.t+.000001)??stop):(times.findLast(x=>x<state.t-.000001)??start));
}
function view(i){
  const [key,label,az,el]=views[state.mode][i];
  state.az=az;state.el=state.mode==='hardware'&&state.model&&i===0?(state.model===2?.235:.57):el;state.zoom=1;state.view=i;
  $('angle').textContent=label;
  if(state.mode==='bag')Lab.camera(i);
  Array.from($('views').children).forEach((el,j)=>el.setAttribute('aria-pressed',String(i===j)));renderNeeded=true;
}
function tool(parent,key,label,active,cb){
  const btn=document.createElement('button');btn.innerHTML=icon(key);btn.setAttribute('aria-label',label);btn.setAttribute('aria-pressed',String(active));
  btn.onclick=()=>cb(btn);$(parent).appendChild(btn);
}
function controls(){
  const {mode,index,model,shot,s}=state,hw=mode==='hardware',swing=mode==='swing';
  const lm=shot.launch_monitor,e=shot.events_s;
  const compare=mode==='compare',bagMode=mode==='bag',pod=hw&&model===2;
  const models=['Prototype R1','Steel V2','V3-C'];
  $('bagControls').hidden=!bagMode;
  $('explode').disabled=$('open').disabled=false;
  $('labPanel').hidden=!(compare||pod||bagMode);
  $('labPanel').replaceChildren();
  $('choose').disabled=compare||bagMode;
  $('choose').querySelector('i').hidden=compare||bagMode;
  document.body.dataset.pod=String(pod);
  $('key').children[0].textContent=compare?'Dec 21':'Trail';
  $('key').children[1].textContent=compare?'Dec 24':'Lead';
  $('present').title=compare?'Present posture comparison':bagMode?'Present full bag':pod?'Present V3-C assembly':'Present swing reel';
  $('smalltitle').textContent=hw?(model?'UNBUILT DESIGN':'CAPTURE HARDWARE'):'SHOT  0'+(index+1)+'  /  04';
  $('choose').querySelector('strong').textContent=hw?models[model]:shot.name;
  $('shots').replaceChildren();
  const selectItems=hw?models:shots.map(x=>x.name);
  selectItems.forEach((name,i)=>{
    const b=document.createElement('button');b.innerHTML='<span>0'+(i+1)+'</span>'+name+'<em>'+(hw?(['Plywood','Steel','Aluminum'][i]):shots[i].launch_monitor.carry_yd.toFixed(1)+' yd')+'</em>';
    if(i===(hw?model:index))b.className='active';
    b.onclick=()=>{closePopovers();if(hw){state.model=i;state.open=!i;state.explode=i===2?.89:.48}else state.index=i;loadMode(mode,true)};
    $('shots').appendChild(b);
  });
  const metrics=hw?[['Deck size',model?'16 × 14':'14 × 14','in'],['Load cells',8,''],[model?'Stance range':'Span',model?'21–30':'38','in']]:
    swing?[['Carry',lm.carry_yd.toFixed(1),'yd'],['Ball speed',lm.ball_speed_mph.toFixed(1),'mph'],['Club speed',lm.club_speed_mph.toFixed(1),'mph'],['Spin',number(lm.spin_rpm),'rpm']]:
    [['Ball speed',lm.ball_speed_mph.toFixed(1),'mph'],['Launch angle',lm.launch_angle_deg+'°',''],['Spin',number(lm.spin_rpm),'rpm'],['Total',lm.total_yd.toFixed(1),'yd']];
  $('metrics').innerHTML=metrics.map(([label,val,unit])=>'<div class="metric"><label>'+label+'</label><b>'+val+'<span>'+unit+'</span></b></div>').join('');
  $('more').hidden=hw||compare||bagMode;
  $('graph').hidden=$('transport').hidden=hw||bagMode;$('hardwareControls').hidden=!hw;
  $('key').hidden=!swing&&!compare;
  $('layers').replaceChildren();$('views').replaceChildren();
  views[mode].forEach(([key,name],i)=>tool('views',key,name,i===0,()=>view(i)));
  if(swing)for(const [key,label] of [['path','Club path'],['forces','Foot forces'],['mesh','Surface mesh'],['joints','Joint overlay']]){
    tool('layers',key,label,state.layers[key],b=>{state.layers[key]=!state.layers[key];b.setAttribute('aria-pressed',String(state.layers[key]));renderNeeded=true});
  }
  if(!hw&&!bagMode){
    const rows=s?.flight;
    if(compare){
      const events=state.demo[1].e;
      start=Math.min(...state.demo.map(row=>row.e.address-row.e.impact));
      stop=Math.min(...state.demo.map(row=>row.e.finish-row.e.impact));
      marks=[['Address',start],['Takeaway',events.takeaway-events.impact],['Top',events.top-events.impact],['Impact',0],['Finish',stop]];
    }else if(swing){marks=Object.entries(e).map(([k,t])=>[k[0].toUpperCase()+k.slice(1),t]);start=e.address;stop=e.finish}
    else{marks=[['Launch',e.impact],['Apex',rows.reduce((a,b)=>b[2]>a[2]?b:a)[0]],['Landing',rows.at(-2)[0]],['Rest',rows.at(-1)[0]]];start=e.impact;stop=rows.at(-1)[0]}
    $('events').replaceChildren();
    marks.forEach(([name,time])=>{
      const b=document.createElement('button');b.textContent=name;b.style.left=(time-start)/(stop-start)*100+'%';
      b.onclick=()=>move(time);$('events').appendChild(b);
    });
    $('duration').textContent='/ '+(swing?stop:stop-start).toFixed(3)+' s';
  }
  $('phaseNote').textContent=hw?(model?'Steel sandwich · Design only':'Plywood · Reference dimensions include estimates'):'';
  if(compare||pod||bagMode)Lab.mount(mode);
  updateParts();view(0);size();
}
function updateParts(){
  $('open').textContent=state.model===2?(state.open?'Show top disc':'Hide top disc'):(state.open?'Show ':'Hide ')+(state.model?'top plates':'service cover');
  $('explode').value=Math.round(state.explode*100);$('explode').nextElementSibling.textContent=$('explode').value+'%';
  $('rotate').setAttribute('aria-pressed',String(turning));renderNeeded=true;
}
async function loadMode(mode,switchShot=false){
  const id=++readyId,oldmode=state.mode,before=state.t;
  Lab.stop();closePopovers();
  setPlay(false);turning=false;busy=true;state.mode=mode;$('loading').hidden=false;
  document.body.dataset.mode=mode;document.body.dataset.ready=0;
  document.querySelectorAll('[data-mode]').forEach(b=>{if(b.tagName==='BUTTON'){b.classList.toggle('active',b.dataset.mode===mode);b.setAttribute('aria-pressed',String(b.dataset.mode===mode))}});
  try{
    const special=Lab.kind(state);
    const data=special?await Lab.load(special):await DPI.load(mode==='hardware'?'cad'+state.model:'shot'+state.index);
    if(id!==readyId)return;
    state.shot=shots[state.index];
    if(special){
      state.demo=data;
      if(mode==='compare'){state.t=0;setSpeed(.25)}
    }else if(mode==='hardware')state.cad=data;
    else {
      state.s=data;
      if(mode==='swing')state.t=state.shot.events_s.impact-.06;
      else state.t=state.shot.events_s.impact+(oldmode==='swing'&&!switchShot?clamp(before-state.shot.events_s.impact,0,.7):0);
      setSpeed(mode==='swing'?.25:1);
    }
    controls();busy=false;$('loading').hidden=true;
    if(mode==='flight')setPlay(true);
    renderNeeded=true;
  }catch(e){$('loading').textContent='Could not load the capture. Keep the assets folder beside index.html and use a current browser.';console.error(e)}
}
function phase(){
  const {t,mode,shot}=state,e=shot.events_s;
  if(mode==='compare')return t<marks[1][1]-.025?'Address':t<marks[2][1]-.022?'Backswing':t<marks[2][1]+.022?'Top':t<-.005?'Downswing':t<=.005?'Impact':t<stop-.04?'Follow-through':'Finish';
  if(mode==='flight')return t>=stop-.001?'At rest':t>=marks[2][1]?'Roll':t>=marks[1][1]?'Descent':'Ascent';
  return t<e.takeaway-.29?'Address':t<e.top-.024?'Backswing':t<e.top+.024?'Top':t<e.impact-.009?'Downswing':t<=e.impact+.009?'Impact':t<e.finish-.19?'Follow-through':'Finish';
}
function timeline(){
  const {s,t,mode}=state,swing=mode==='swing',u=clamp((t-start)/(stop-start)),x=clamp(gw*u,1,gw-1),c=graph;
  c.clearRect(0,0,gw,gh);const bottom=gh-6,chartH=gh-15;
  for(let j=0;j<marks.length;j++){
    const p=gw*(marks[j][1]-start)/(stop-start);
    c.setLineDash([2,4]);path(c,[[p,1],[p,bottom]],'#adbed240',1);c.setLineDash([]);
    $('events').children[j].classList.toggle('active',abs(marks[j][1]-t)<.004);
  }
  const n=Math.ceil(gw/3),lines=swing||mode==='compare'?[[],[]]:[[]],cols=mode==='compare'?['#59d9fa','#ffd274']:swing?[lead,trail]:[gold];
  for(let j=0;j<=n;j++){
    const time=mix(start,stop,j/n),values=mode==='compare'?Lab.tiltAt(time):swing?forceAt(s,time).map(f=>f/240):[flightAt(s,time)[1]/(state.shot.launch_monitor.apex_yd*.9144)];
    values.forEach((v,i)=>lines[i].push([gw*j/n,bottom-2-chartH*v]));
  }
  for(let i=0;i<lines.length;i++){
    const line=lines[i],col=cols[i],g=c.createLinearGradient(0,0,0,bottom);
    g.addColorStop(0,col+'26');g.addColorStop(1,col+'01');
    path(c,[[0,bottom],...line,[gw,bottom]],null,0,g,true);
    path(c,line,col+'9b',1.5);c.save();c.beginPath();c.rect(0,0,x,gh);c.clip();path(c,line,col,1.9);c.restore();
    dot2(c,[x,line[Math.round(n*u)][1]],3.5,col,'#0b0e13',1.2);
  }
  path(c,[[0,bottom],[gw,bottom]],'#ffffff27',1.3);
  path(c,[[0,bottom],[x,bottom]],gold,2);path(c,[[x,2],[x,bottom]],gold,1.5);dot2(c,[x,bottom],4.5,gold);
  path(c,[[x-4,0],[x+4,0],[x,5]],null,0,gold,true);
  $('scrub').value=u*10000;$('phase').textContent=phase();
  $('now').textContent=mode==='compare'?(t>0?'+':'')+Math.round(t*1000)+' ms':(swing?t:t-start).toFixed(3)+' s';
  $('duration').textContent=mode==='compare'?'from impact':'/ '+(swing?stop:stop-start).toFixed(3)+' s';
  $('scrub').setAttribute('aria-valuetext',phase()+' '+$('now').textContent);
}
function paint(){
  const {mode}=state;
  state.quality=running||turning||panning?Math.min(1.5,1120/H):Math.min(2.5,2000/H);
  if(mode==='swing'){
    const f=swingScene(ctx,W,H,state);
    const confidence=sample(state.s.club,state.t)[7];
    $('phaseNote').innerHTML=W<=740?(state.layers.forces?'<span>Trail '+Math.round(f[1])+' lb</span><span>Lead '+Math.round(f[0])+' lb</span>':''):(confidence<=.3001?'Club position estimated':'');
    $('key').children[0].textContent=W<740?Math.round(f[1])+' lb':'Trail';$('key').children[1].textContent=W<740?Math.round(f[0])+' lb':'Lead';
  }else if(mode==='flight'){
    const [x,y]=flightScene(ctx,W,H,state);
    $('phaseNote').textContent=x.toFixed(1)+' yd downrange  ·  '+y.toFixed(1)+' yd high'+(state.t>=marks[2][1]?'  ·  Estimated roll':'');
  }else if(Lab.kind(state))Lab.paint();else cadScene(ctx,W,H,state);
  if(mode!=='hardware'&&mode!=='bag')timeline();
  document.body.dataset.ready=1;renderNeeded=false;
}
function frame(ms){
  const dt=Math.min(.12,Math.max(0,(ms-last)/1000));last=ms;
  if(!busy&&!document.hidden&&$('show').hidden){
    if(state.mode==='bag')Lab.tick(dt);
    if(running){
      state.t+=dt*speed;
      if(state.t>=stop){if(loop)state.t=start+(state.t-stop);else {state.t=stop;setPlay(false)}}
      renderNeeded=true;
    }
    if(turning){state.az+=dt*.38;renderNeeded=true}
    if(renderNeeded)paint();
  }
  requestAnimationFrame(frame);
}
function closePopovers(){$('shots').hidden=$('rates').hidden=true;$('choose').setAttribute('aria-expanded','false')}
$('choose').onclick=()=>{const open=$('shots').hidden;closePopovers();$('shots').hidden=!open;$('choose').setAttribute('aria-expanded',String(open))};
$('speed').onclick=()=>{const open=$('rates').hidden;closePopovers();$('rates').hidden=!open;for(let b of $('rates').children)b.classList.toggle('active',Number.parseFloat(b.textContent)===speed)};
for(let x of [.1,.25,.5,1,2]){let b=document.createElement('button');b.textContent=x+'×';b.onclick=()=>setSpeed(x);$('rates').appendChild(b)}
document.addEventListener('pointerdown',e=>{if(!e.target.closest('.popover,#choose,#speed'))closePopovers()});
$('modes').onclick=e=>{const m=e.target.closest('button')?.dataset.mode;if(m&&m!==state.mode)loadMode(m)};
$('play').onclick=playToggle;$('back').onclick=()=>step(-1);$('next').onclick=()=>step(1);
$('loop').setAttribute('aria-pressed','true');$('loop').onclick=()=>{$('loop').setAttribute('aria-pressed',String(loop=!loop))};
$('scrub').oninput=e=>move(mix(start,stop,e.target.value/10000));
$('open').onclick=()=>{state.open=!state.open;updateParts()};
$('explode').oninput=e=>{state.explode=e.target.value/100;updateParts()};
$('rotate').onclick=()=>{turning=!turning;updateParts()};
$('full').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen?.().catch(()=>{})};
if(!document.fullscreenEnabled)$('full').hidden=true;
const pointers=new Map();
let dragStart=null,pinchStart=null;
const separation=()=>{const [a,b]=pointers.values();return Math.hypot(a[0]-b[0],a[1]-b[1])};
function setZoom(value){
 state.zoom=clamp(value,.57,state.mode==='hardware'?3.8:2.2);renderNeeded=true;
}
stage.onpointerdown=e=>{
 if(pointers.size>=2)return;
 pointers.set(e.pointerId,[e.clientX,e.clientY]);stage.setPointerCapture(e.pointerId);
 if(pointers.size===2)pinchStart=[Math.max(1,separation()),state.zoom];
 else dragStart=[e.clientX,e.clientY,state.az,state.el];
 panning=true;turning=false;updateParts();
};
stage.onpointermove=e=>{
 if(!pointers.has(e.pointerId))return;
 pointers.set(e.pointerId,[e.clientX,e.clientY]);
 if(pointers.size===2){setZoom(pinchStart[1]*separation()/pinchStart[0]);return}
 const [x,y,az,el]=dragStart;
 if(Math.hypot(x-e.clientX,y-e.clientY)<2)return;
 state.az=az-(e.clientX-x)*.008;
 state.el=clamp(el+(e.clientY-y)*.007,state.mode==='hardware'?-1.55:.015,1.55);
 if(state.mode==='bag')Lab.freeOrbit();
 $('angle').textContent='Orbit';Array.from($('views').children).forEach((el,i)=>el.setAttribute('aria-pressed',String(i===0)));renderNeeded=true;
};
stage.onlostpointercapture=stage.onpointercancel=stage.onpointerup=e=>{
 if(!pointers.delete(e.pointerId))return;
 panning=pointers.size>0;pinchStart=null;
 dragStart=panning?[...pointers.values().next().value,state.az,state.el]:null;renderNeeded=true;
};
stage.onwheel=e=>{e.preventDefault();setZoom(state.zoom*Math.exp(-e.deltaY*.0015))};
$('explode').onchange=()=>{renderNeeded=true};
stage.ondblclick=()=>view(0);
$('details').onclick=()=>{
  setPlay(false);
  const {shot,s,mode,t}=state,m=shot.launch_monitor;
  $('metricTitle').textContent='0'+(state.index+1)+'  /  '+shot.name;
  const data=[['Carry',m.carry_yd.toFixed(1)+' yd'],['Total',m.total_yd.toFixed(1)+' yd'],['Ball speed',m.ball_speed_mph+' mph'],['Club speed',m.club_speed_mph+' mph'],['Launch angle',m.launch_angle_deg+'°'],['Launch direction',m.launch_direction_deg+'°'],['Spin',number(m.spin_rpm)+' rpm'],['Spin axis',m.spin_axis_deg+'°'],['Club path',m.club_path_deg+'°'],['Attack angle',m.attack_angle_deg+'°'],['Apex',m.apex_yd+' yd'],['Descent',m.descent_deg+'°'],['Side',m.side_yd+' yd'],['Smash factor',m.smash.toFixed(2)]];
  $('measurements').innerHTML=data.map(([label,value])=>'<div><span>'+label+'</span><b>'+value+'</b></div>').join('');
  const time=mode==='swing'?t:shot.events_s.impact,[l,r]=forceAt(s,time),club=sample(s.club,time);
  $('forceDetail').innerHTML='<span>Force at '+(mode==='swing'?time.toFixed(3)+' s':'impact')+'</span><b>Trail '+r.toFixed(1)+' lb</b><b>Lead '+l.toFixed(1)+' lb</b>';
  $('quality').textContent=mode==='flight'?'The trace follows the launch monitor flight file. Landing and roll are interpolated up to the recorded resting point.':(club[7]<=.3001?'The club position is estimated here. ':'')+'The club face is illustrative. Foot loads are interpolated between force-plate samples.';
  $('numbers').showModal();
};
$('closeData').onclick=()=>$('numbers').close();
function strikeAt(i){i=clamp(i,0,17);$('strikeScrub').value=i;$('still').src='assets/strike'+state.index+'/'+i+'.jpg';document.querySelector('.dragger span').textContent=String(i+1).padStart(2,'0')+' / 18'}
$('strike').onclick=()=>{setPlay(false);strikeAt(9);$('camera').showModal()};
$('strikeScrub').oninput=e=>strikeAt(+e.target.value);$('prevImg').onclick=()=>strikeAt(+$('strikeScrub').value-1);$('nextImg').onclick=()=>strikeAt(+$('strikeScrub').value+1);
$('close').onclick=()=>$('camera').close();
document.onkeydown=e=>{
 if(e.metaKey||e.ctrlKey||e.altKey)return;
 if($('camera').open||$('numbers').open)return;
 if(!$('show').hidden){if(e.key==='Escape')endFilm();if(e.code==='Space'){e.preventDefault();toggleFilm()}return}
 if(e.key==='Escape')closePopovers();
 if(e.key.toLowerCase()==='f')$('full').click();
 if(e.key==='0')view(0);
 if(state.mode==='hardware'||e.target.tagName==='SELECT'||e.target.id==='opacity')return;
 if(e.code==='Space'){e.preventDefault();playToggle()}
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();step(e.key==='ArrowLeft'?-1:1)}
};
window.addEventListener('resize',size);new ResizeObserver(size).observe(stage);
$('present').onclick=()=>{setPlay(false);turning=false;updateParts();startFilm(state.index)};
$('pauseFilm').onclick=()=>toggleFilm();$('endFilm').onclick=()=>endFilm();
loadMode('swing');requestAnimationFrame(frame);
