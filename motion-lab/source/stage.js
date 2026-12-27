'use strict';
const lead='#ffb547',trail='#4cc9f0',gold='#ffda69',white='#f4f7fb';
const raster=new StudioRenderer();
function path(c,points,stroke,width=1,fill=null,closed=false){
  if(points.length<2)return;
  c.beginPath();c.moveTo(points[0][0],points[0][1]);
  for(let i=1;i<points.length;i++)c.lineTo(points[i][0],points[i][1]);
  if(closed)c.closePath();if(fill){c.fillStyle=fill;c.fill()}
  if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke()}
}
function dot2(c,p,r,fill,edge,width=1){
  c.beginPath();c.arc(p[0],p[1],r,0,TAU);if(fill){c.fillStyle=fill;c.fill()}
  if(edge){c.lineWidth=width;c.strokeStyle=edge;c.stroke()}
}
function haze(c,x,y,w,h,col){
  if(w<=0||h<=0)return;
  c.save();c.translate(x,y);c.scale(w,h);let g=c.createRadialGradient(0,0,0,0,0,1);
  g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
}
function txt(c,str,x,y,size,color,align='left',weight=500,mono=false){
  c.textAlign=align;c.fillStyle=color;c.font=weight+' '+size+'px '+(mono?'Menlo, monospace':'-apple-system, BlinkMacSystemFont, Helvetica, Arial, sans-serif');c.fillText(str,x,y);
}
function backdrop(c,w,h,cx=w*.51,cy=h*.51) {
  c.fillStyle='#080b10';c.fillRect(0,0,w,h);
  haze(c,cx,cy,w*.63,h*.85,'#273548cc');haze(c,cx,cy*.76,w*.45,h*.58,'#2a394877');
  haze(c,cx,cy*1.3,w*.38,h*.36,'#060a1288');
}
function ring(cam,r,y=0,from=0,to=TAU,n=128,center=[0,0,0]){
  const pts=[];
  for(let i=0;i<=n;i++){const a=mix(from,to,i/n);pts.push(cam.project([r*cos(a)+center[0],y,r*sin(a)+center[2]]))}
  return pts;
}
function studioFloor(c,cam){
  const p=(x,z,y=0)=>cam.project([x,y,z]),o=p(0,0),s=cam.unit;
  c.save();c.lineWidth=1;
  haze(c,o[0],o[1],s*2.6,s*(.48+cam.el*.75),'#48607747');
  // Fade the projected lattice by world distance rather than cutting it at the horizon.
  for(let i=-16;i<=16;i++){
    const v=i*.25;
    for(const [a,b] of [[p(v,-4),p(v,4)],[p(-4,v),p(4,v)]]){
      const g=c.createLinearGradient(a[0],a[1],b[0],b[1]);

      const mid=clamp(.5+(a[2]-b[2])/(4*cam.dist),.15,.85);
      g.addColorStop(0,'#a5c8ed00');g.addColorStop(mid,'rgba(165,200,237,'+(.15*(1-Math.abs(v)/4))+')');g.addColorStop(1,'#a5c8ed00');
      path(c,[a,b],g,.82);
    }
  }
  for(const [r,a] of [[.77,'16'],[1.02,'35'],[1.06,'21'],[1.54,'14'],[2.2,'0c']])path(c,ring(cam,r),'#a8c6e9'+a,.85);
  c.beginPath();
  for(let i=0;i<120;i++){
    const t=i*TAU/120,r=i%10===0?.951:i%5===0?.978:.997;
    const a=p(r*cos(t),r*sin(t)),b=p(1.02*cos(t),1.02*sin(t));
    c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);
  }
  c.strokeStyle='#9ab9d95c';c.stroke();
  const a=p(-1.45,.81),b=p(1.55,.81);
  c.setLineDash([4,6]);path(c,[a,b],'#d7e7ff4f');c.setLineDash([]);
  for(let i=0;i<3;i++){
    const x=1.51+i*.04;path(c,[p(x-.02,.78),p(x,.81),p(x-.02,.84)],'#d7e7ff73',1.15);
  }
  c.restore();
}
function deck(c,cam,force,joints){
  const p=(x,y,z)=>cam.project([x,y,z]),s=cam.unit;
  const o=p(0,0,0);haze(c,o[0],o[1],s*.86,s*(.09+.31*sin(cam.el)),'#01050bed');
  for(let i of [0,1]){
    const x=i?-.3048:.3048,col=i?trail:lead,k=clamp(force[i]/220),size=.1778;
    const tile=(y,r=size)=>[p(x-r,y,-r),p(x+r,y,-r),p(x+r,y,r),p(x-r,y,r)];
    const top=tile(.0334),base=tile(0);
    const mid=p(x,.0334,0);haze(c,mid[0],mid[1],.49*s,(.11+.28*sin(cam.el))*s,col+Math.round(25+66*k).toString(16));
    for(let j=0;j<4;j++){
      const a=(j+1)%4;path(c,[base[j],base[a],top[a],top[j]],'#465062',.7,'#10161e',true);
    }
    path(c,top,col,1.4,'#172130',true);
    c.save();c.clip();c.globalAlpha=.08+.16*k;c.fillStyle=col;c.fillRect(0,0,cam.w,cam.h);c.globalAlpha=.35;
    for(let j=-6;j<=6;j++)for(let m=-6;m<=6;m++)dot2(c,p(x+j*.024,.0335,m*.024),.65,col);
    c.restore();
    c.save();c.shadowBlur=11;c.shadowColor=col;path(c,tile(.035,.175),col,1+.75*k,null,true);c.restore();
    let ankle=joints.slice(1+(15+i)*3,4+(15+i)*3);
    const under=p(ankle[0],.035,ankle[2]+.03);
    haze(c,under[0],under[1],s*.15,s*(.038+.18*sin(cam.el)),'#00020bf5');
  }
}
function forceLabels(c,cam,force,wide,film){
  if(!wide)return;
  const s=cam.unit;
  for(let i of [0,1]){
    const col=i?trail:lead, p=cam.project([i?-.473:.473,.03,.15]);
    let dir=(cos(cam.az)>.28?1:cos(cam.az)<-.28?-1:1)*(i?-1:1);
    const x=cam.cx+dir*Math.min(1.17*s+18,cam.w*.265),y=clamp(cam.project([0,0,0])[1]-.16*s,72,cam.h-45);
    let x1=x+dir*86;
    const pct=Math.round(force[i]/(force[0]+force[1])*100);
    path(c,[p,[x-dir*24,y+6],[x1,y+6]],col+'8c',1);dot2(c,p,2.65,col);dot2(c,p,5,null,col+'66');
    const anchor=dir<0?'left':'right',x0=x1;
    c.save();
    if(film){c.translate(x0,y+6);c.scale(1.32,1.32);c.translate(-x0,-y-6)}
    txt(c,i?'T R A I L':'L E A D',x0,y-28,10,col,anchor,650);
    txt(c,Math.round(force[i])+' lb',x0,y-3,21,white,anchor,550);
    txt(c,pct+'%',x0,y+25,12,col,anchor,600,true);c.restore();
  }
}
function trace(c,cam,s,ev,t,intensity=1){
  c.save();c.lineCap='round';c.lineJoin='round';
  const projected=(a,b,step=.003)=>{
    const pts=[];
    for(let i=0,n=Math.ceil((b-a)/step);i<=n;i++)pts.push(cam.project(sample(s.club,mix(a,b,i/n)).slice(4,7)));
    return pts;
  };
  const back=projected(ev.takeaway-.24,ev.top,.006);
  c.globalAlpha=intensity*.55;c.setLineDash([3,5]);path(c,back,'#d5e6fc93',1);c.setLineDash([]);
  const start=ev.top,end=Math.max(ev.impact+.145,Math.min(t,ev.impact+.26));
  const arc=projected(start,end,.0016);
  c.globalAlpha=intensity*.74;path(c,arc,'#f3cc7475',1.4);
  const solid=projected(start,clamp(t,start+.001,end),.0016);
  c.globalAlpha=intensity;
  for(let [w,color] of [[14,'#ffb94108'],[7,'#ffb94119'],[3.5,'#ffd77a66'],[1.6,'#ffe8a5']])path(c,solid,color,w);
  const tail=projected(clamp(t-.082,ev.takeaway-.2,end),clamp(t,ev.takeaway-.2+.0001,end),.002);
  if(t<=end&&t>ev.takeaway-.2){
    for(let i=1;i<tail.length;i++){
      let u=i/tail.length;
      path(c,[tail[i-1],tail[i]],'rgba(255,199,73,'+(u*.36)+')',2+u*7);
      path(c,[tail[i-1],tail[i]],'rgba(255,247,205,'+u+')',1+u*1.7);
    }
  }
  for(let time=ev.top+.08;time<end;time+=.01667){
    const q=cam.project(sample(s.club,time).slice(4,7));dot2(c,q,1.35,time<t?'#fff0ba':'#f9da9094');
  }
  c.restore();
}
function jointLayer(c,cam,j) {
  let pts=[];for(let i=0;i<25;i++)pts.push(cam.project(j.slice(1+i*3,4+i*3)));
  for(let a of [[5,6,12,11,5],[5,7,9,23],[6,8,10,24],[11,13,15,17],[12,14,16,20]]){
    const chain=a.map(i=>pts[i]);path(c,chain,'#09131c99',4);path(c,chain,'#eff7ffd6',1.35);
    for(let v of a)dot2(c,pts[v],3.2,v<17?(v%2?lead:trail):white,'#06111c',1.2);
  }
}
function ballMark(c,p,rad,glow=false){
  const [x,y]=p;
  if(glow)haze(c,x,y,rad*5,rad*5,'#ffdf8685');
  let grad=c.createRadialGradient(x-rad*.25,y-rad*.4,0,x,y,rad);grad.addColorStop(0,'#ffffff');grad.addColorStop(.55,'#f0f5f6');grad.addColorStop(1,'#8494a7');dot2(c,p,rad,grad);
}
function swingScene(c,w,h,state){
  const {s,shot,t,az,el,zoom,layers,film}=state,e=shot.events_s;
  const narrow=w<=740&&!film;
  let unit=Math.min(h/(el>.95?3.04:2.91),w/(narrow?3.24:4.42))*zoom;
  const cam=new Camera(w,h,az,el,[0,1.163-.87*ease((el-.47)/1.08),.09],unit,7.8,w*(film?.544:narrow?.5:.517),h*(narrow?.52:film?.488:.504));
  backdrop(c,w,h,cam.cx,h*.45);studioFloor(c,cam);
  const j=sample(s.joints,t),f=forceAt(s,t),p=sample(s.club,t),g=p.slice(1,4),head=p.slice(4,7);
  deck(c,cam,f,j);
  if(layers.path)trace(c,cam,s,e,t,state.traceOpacity??1);
  const pos=flightAt(s,t),bp=cam.project(pos);
  if(t<=e.impact+.1){
    const shade=cam.project([pos[0],.002,pos[2]]);haze(c,shade[0],shade[1],unit*.047,unit*.013,'#000000ed');
  }
  const width=Math.min(w,Math.ceil(unit*3.8)),x=clamp(Math.round(cam.cx-width/2),0,w-width);
  raster.begin(cam,state.quality||Math.min(2.1,Math.max(1.25,1550/h)),x,0,width,h);
  const geom=s.pose(t);
  raster.draw(geom,'body',[0,0,0],layers.mesh?1:0);
  const [idx,weight]=span(s.club,t);
  const parts=clubParts(g,head,lerp(s.toe[idx],s.toe[idx+1],weight));
  for(let [geo,mat] of parts)raster.draw(geo,mat);
  raster.finish(c);
  if(layers.joints)jointLayer(c,cam,j);
  if(t<e.impact+.11&&bp[2]<cam.dist-.25){
    if(t>e.impact){
      const a=cam.project(flightAt(s,Math.max(e.impact,t-.041)));
      const grad=c.createLinearGradient(...a.slice(0,2),...bp.slice(0,2));
      grad.addColorStop(0,'#ffcf5300');grad.addColorStop(1,'#ffedac');path(c,[a,bp],grad,2.3);
    }
    ballMark(c,bp,Math.max(3,bp[3]*.02135),t>=e.impact);
  }
  if(layers.forces)forceLabels(c,cam,f,!narrow&&zoom<1.34,film);
  return f;
}
function flightScene(c,w,h,state){
  const {s,t,shot,az,el,zoom,film}=state;
  const lm=shot.launch_monitor, a=lm.ball_start_xyz_m, rows=s.flight,end=rows.at(-1),land=rows.at(-2),range=end[1]-a[0];
  const narrow=w<=740&&!film;
  const verticalFit=film?Infinity:h*.558/(range*(.12+abs(sin(az)*sin(el))*.57));
  const scale=Math.min((narrow?.82:.645)*w/range,h*.72/(lm.apex_yd*.9144+range*.24),verticalFit)*zoom;
  const cam=new Camera(w,h,az,el,[a[0]+range*.5,0,a[2]],scale,range*2.7,w*(narrow?.5:.55),h*(narrow?.665:film?.657:.657-.135*abs(sin(el)*sin(az))));
  const p=v=>cam.project(v), ground=(x,z)=>p([x+a[0],0,z+a[2]]);
  backdrop(c,w,h,w*.55,h*.46);
  const o=ground(range*.5,0);
  haze(c,...o.slice(0,2),range*scale*.84,scale*range*.27,'#375f706b');
  c.save();c.lineCap='round';c.lineJoin='round';
  for(let i=-10;i<=10;i++){
    const z=i*5*.9144;
    path(c,[ground(-.12*range,z),ground(range*1.14,z)],i?'#b2ddff15':'#b2ddff45',i?1:1.5);
  }
  for(let i=0;i<=lm.total_yd+10;i+=5){
    const x=i*.9144;
    path(c,[ground(x,-43),ground(x,43)],i%25===0?'#b2ddff2e':'#b2ddff12');
    if(i%(narrow?50:25)===0){
      const at=ground(x,11);
      txt(c,i?' '+i:'0 yd',at[0],at[1]+16,narrow?9:11,'#a0b4c8','center',500,true);
    }
  }
  const projected=rows.slice(0,-1).map(r=>p(r.slice(1)));
  const shadow=rows.slice(0,-1).map(r=>p([r[1],0,r[3]]));
  const k=span(rows,t)[0],ball=flightAt(s,t),bp=p(ball);
  c.setLineDash([3,6]);path(c,projected,'#fff0be91',1.5);path(c,[projected.at(-1),p(end.slice(1))],'#ebedf691',1.35);c.setLineDash([]);
  const lit=projected.slice(0,k+1).concat([bp]);
  for(let j=0;j<lit.length-1;j++){
    const st=shadow[Math.min(j,shadow.length-1)],en=shadow[Math.min(j+1,shadow.length-1)];
    const g=c.createLinearGradient(0,lit[j][1],0,st[1]+.01);
    g.addColorStop(0,'#ffd75b23');g.addColorStop(1,'#ffcd3900');
    path(c,[lit[j],lit[j+1],en,st],null,0,g,true);
  }
  path(c,shadow,'#e6ad4c66',1.2);
  for(const [w,col] of [[21,'#ffc1400c'],[10,'#ffc1401e'],[5,'#ffd05648'],[2.35,'#ffe086']])path(c,lit,col,w);
  const apexI=rows.reduce((m,row,i)=>row[2]>rows[m][2]?i:m,0);
  const apex=projected[apexI],lp=projected.at(-1);
  c.setLineDash([3,5]);path(c,[apex,shadow[apexI]],'#eaf5ff55');c.setLineDash([]);
  for(const [pos,key,val] of [[apex,'APEX',lm.apex_yd.toFixed(1)+' yd'],[lp,'CARRY',lm.carry_yd.toFixed(1)+' yd']]){
    const tight=abs(apex[0]-lp[0])<116,dir=apex[0]>lp[0]?-1:1;
    const dx=tight?(key==='CARRY'?73:-73)*dir:key==='CARRY'?18:0;
    const X=clamp(pos[0]+dx,52,w-52),Y=clamp(pos[1]-(key==='CARRY'?52:26),45,h-24);
    dot2(c,pos,4,gold);dot2(c,pos,8,null,'#ffdf7788');
    if(key==='CARRY'||tight)path(c,[[X,Y+7],[X,Y+18],pos],'#ffe49580');
    txt(c,key,X,Y-19,narrow?9:10,'#c4ced8','center',600,true);txt(c,val,X,Y,narrow?14:19,white,'center',600);
  }
  c.setLineDash([2,4]);path(c,[bp,p([ball[0],0,ball[2]])],'#ffeab577',1);c.setLineDash([]);
  ballMark(c,bp,6,true);c.restore();
  return [(ball[0]-a[0])/.9144,ball[1]/.9144];
}
function cadScene(c,w,h,state){
  const {cad,model,explode,zoom,az,el,film}=state,narrow=w<=740&&!film;
  const s=Math.min(w*(narrow?.78:.54),h*(model?.93:1.14))*zoom;
  const cam=new Camera(w,h,az,el,[0,model?.018+explode*.04:.013,0],s,2.5,w*(narrow?.5:film?.625:.56),h*(narrow?.57:.51));
  backdrop(c,w,h,cam.cx,h*.46);
  const o=cam.project([0,-.11,0]);
  haze(c,o[0],o[1],s*.88,s*.44,'#50648041');
  c.save();
  for(let i=0;i<3;i++)path(c,ring(cam,.68+i*.065,el<0?.145:-.145),'#8aafcf22',.85);
  c.restore();
  raster.begin(cam,state.quality||Math.min(2.3,Math.max(1.25,1800/w)),0,0,w,h);
  for(let part of cad){
    if(state.open&&/service_panel|steel_top/.test(part.name))continue;
    const rgb=part.rgb;
    raster.draw(part.geom,rgb,[0,part.move*explode,0]);
  }
  raster.finish(c,false);
}
