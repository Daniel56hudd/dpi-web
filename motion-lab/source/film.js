'use strict';
const filmLength=19;
let reel,presentation,quietTimer;
async function prepareFilm(index){
  const [s,cad]=await Promise.all([DPI.load('shot'+index),DPI.load('cad0')]);
  const seal=document.querySelector('.brand img');await seal.decode();
  return {s,cad,shot:shots[index],index,seal};
}
// Monotone Hermite time map keeps the change to slow motion continuous at impact.
function track(keys,t){
  let [i,u]=span(keys,t);
  const slope=j=>(keys[j+1][1]-keys[j][1])/(keys[j+1][0]-keys[j][0]);
  function deriv(j){
    if(j<=0||j>=keys.length-1)return 0;
    const a=slope(j-1),b=slope(j);return a*b<=0?0:2*a*b/(a+b);
  }
  const a=keys[i],b=keys[i+1];
  return mix(a[1],b[1],ease(u))+(b[0]-a[0])*u*(1-u)*((1-u)*deriv(i)-u*deriv(i+1));
}
function filmFrame(c,r,sec,quality=1.15,clean=false){
  const w=1920,h=1080,{s,cad,shot,index,seal}=r,e=shot.events_s,lm=shot.launch_monitor;
  const v={s,cad,shot,model:0,open:true,quality,film:true,layers:{mesh:true,forces:!clean,path:true,joints:false}};
  let chapter,title,subtitle,detail,phaseTime=0,fade=1;
  c.save();c.scale(c.canvas.width/w,c.canvas.height/h);
  if(sec<3.8){
    const u=sec/3.8;
    Object.assign(v,{az:mix(-.72,-.18,u),el:mix(-.57,-1.01,ease(u)),zoom:1.025+.064*u,explode:mix(.93,.02,ease((u-.25)/.72))});
    cadScene(c,w,h,v);
    chapter=1;title='Ground force';subtitle='Prototype R1';detail='Dual 14-inch plates';
    fade=ease(sec/.35)*ease((3.8-sec)/.32);phaseTime=sec;
  }else if(sec<13){
    const a=sec-3.8,u=a/9.2;
    const t=track([[0,e.address],[.58,e.takeaway-.39],[2,e.takeaway],[119/30,e.top],[5,e.impact-.105],[5.94,e.impact-.027],[196/30,e.impact],[7.15,e.impact+.036],[8.07,e.impact+.19],[9.2,e.finish]],a);
    Object.assign(v,{t,az:track([[0,-.69],[119/30,-1.11],[6.5,-.24],[9.2,.62]],a),el:.115+.1*cos(u*PI)**2,zoom:track([[0,.976],[3.95,.987],[6.45,1],[8,.933],[9.2,.915]],a),traceOpacity:ease((a-.68)/1.08)});
    const f=swingScene(c,w,h,v);
    chapter=2;title=shot.name;subtitle=lm.club_speed_mph.toFixed(1)+' mph';detail='Club speed';phaseTime=a;
    fade=ease(a/.33)*ease((13-sec)/.36);
    if(!clean){
      const x=91,y=770,p=clamp((t-e.address)/(e.finish-e.address)),width=324;
      txt(c,'VERTICAL FORCE',x,y-105,15,'#a0afc1','left',550,true);
      for(let j=0;j<2;j++){
        const pts=[];
        for(let k=0;k<=140;k++)pts.push([x+k/140*width,y-forceAt(s,mix(e.address,e.finish,k/140))[j]*.355]);
        path(c,pts,j?trail:lead,2.4);
      }
      path(c,[[x,y],[x+width,y]],'#dee8ff4d');path(c,[[x+width*p,y-87],[x+width*p,y]],gold,1.6);
      txt(c,'Trail',x,y+39,20,trail);txt(c,'Lead',x+76,y+39,20,lead);txt(c,v.t.toFixed(3)+' s',x+width,y+39,17,'#afbecc','right',500,true);
    }
  }else{
    const u=(sec-13)/6,t=mix(e.impact,s.flight.at(-1)[0],clamp(u*1.105));
    Object.assign(v,{t,az:mix(-.96,-.24,ease(u)),el:mix(.37,.22,ease(u)),zoom:1.06});
    flightScene(c,w,h,v);
    chapter=3;title=lm.carry_yd.toFixed(1)+' yd';subtitle=lm.ball_speed_mph.toFixed(1)+' mph';detail='Ball speed';
    phaseTime=sec-13;fade=ease(phaseTime/.31)*ease((filmLength-sec)/.47);
  }
  if(!clean){
    const x=91;
    c.drawImage(seal,x,62,64,64);txt(c,'DPI',x+80,105,34,'#ffffff','left',720);
    path(c,[[x+156,78],[x+156,109]],'#e9f2ff55',1);
    txt(c,'Motion Lab',x+179,103,26,'#c7d2dd','left',450);
    txt(c,'0'+chapter+'   /   03',w-x,102,18,'#afbecc','right',500,true);
    c.save();c.translate(0,17*(1-ease(phaseTime/.86)));
    const label=chapter===1?'FORCE PLATES':chapter===2?'SWING CAPTURE':'CARRY DISTANCE';
    txt(c,label.split('').join(' '),x,270,17,gold,'left',600);
    txt(c,title,x,356,76,white,'left',580);
    txt(c,detail,x,441,22,'#a0adbd');
    txt(c,subtitle,x,492,40,white,'left',510);
    if(chapter===1){
      txt(c,'8 load cells',x,573,30,white);txt(c,'4 HX711 modules',x,620,30,white);txt(c,'1 ESP32',x,667,30,white);
    }else if(chapter===3){
      txt(c,'Launch angle',x,560,22,'#a0adbd');txt(c,lm.launch_angle_deg.toFixed(1)+'°',x,610,40,white,'left',510);
      txt(c,'Spin',x,677,22,'#a0adbd');txt(c,lm.spin_rpm.toLocaleString('en-US')+' rpm',x,727,40,white,'left',510);
    }
    c.restore();
    const bottom=chapter===1?'SENSOR ASSEMBLY':chapter===2?(v.t<e.takeaway-.25?'ADDRESS':v.t<e.top-.028?'BACKSWING':v.t<e.top+.03?'TOP':v.t<e.impact-.012?'DOWNSWING':v.t<e.impact+.012?'IMPACT':v.t<e.finish-.1?'FOLLOW-THROUGH':'FINISH'):v.t<s.flight.at(-2)[0]?'BALL FLIGHT':'ESTIMATED ROLL';
    txt(c,bottom,x,993,19,'#d1dce8','left',500,true);txt(c,'SHOT  0'+(index+1),w-x,993,19,'#a4b2c4','right',500,true);
    path(c,[[x,1021],[x+300,1021]],'#c8dcf23b',1);path(c,[[x,1021],[x+300*sec/filmLength,1021]],gold,2);
    if(fade<1){c.fillStyle='rgba(8,11,16,'+(1-fade)+')';c.fillRect(0,0,w,h)}
  }
  c.restore();
}
function wake(){
  $('show').classList.remove('quiet');clearTimeout(quietTimer);
  quietTimer=setTimeout(()=>{if(presentation?.playing)$('show').classList.add('quiet')},1800);
}
async function startFilm(i){
  const feature=Lab.presentationFor(state);
  const movie=$('movie');movie.width=1920;movie.height=1080;
  $('show').hidden=false;
  const active=presentation={playing:true,t:0,last:0};
  $('pauseFilm').innerHTML=icon('pause');$('show').onpointermove=wake;wake();
  const data=feature?null:await prepareFilm(i);
  function animate(ms){
    if(presentation!==active)return;
    if(active.playing){
      if(active.last)active.t=(active.t+Math.min(.13,(ms-active.last)/1000))%(feature?.length||filmLength);
      if(feature)feature.render(movie.getContext('2d'),active.t);
      else filmFrame(movie.getContext('2d'),data,active.t,1.05);
    }
    active.last=ms;requestAnimationFrame(animate);
  }
  requestAnimationFrame(animate);
}
function toggleFilm(){
  if(!presentation)return;
  const play=presentation.playing=!presentation.playing;
  $('pauseFilm').innerHTML=icon(play?'pause':'play');$('pauseFilm').setAttribute('aria-label',play?'Pause presentation':'Resume presentation');wake();
}
function endFilm(){presentation=null;$('show').hidden=true;renderNeeded=true}
