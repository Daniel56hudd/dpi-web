'use strict';
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)), mix=(a,b,t)=>a+(b-a)*t,
  ease=x=>(x=clamp(x),x*x*(3-2*x)), PI=Math.PI, TAU=2*PI, {cos,sin,abs,sqrt}=Math,
  add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]], sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],
  mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k], dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],
  norm=a=>mul(a,1/(Math.hypot(...a)||1)), cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],
  lerp=(a,b,k)=>a.map((n,i)=>mix(n,b[i],k));
function span(rows,t) {
  let l=0,r=rows.length-1;
  while(l+1<r){const m=(l+r)>>1;if(rows[m][0]<=t)l=m;else r=m}
  return [l,clamp((t-rows[l][0])/(rows[r][0]-rows[l][0]))];
}
function sample(rows,t){const [i,k]=span(rows,t);return lerp(rows[i],rows[i+1],k)}
function forceAt(s,t){
  const [i,u]=span(s.force,t),a=s.force[i],b=s.force[i+1],h=b[0]-a[0];
  return [0,1].map(j=>mix(a[j+1],b[j+1],ease(u))+u*(1-u)*h*((1-u)*s.slopes[i][j]-u*s.slopes[i+1][j]));
}
function flightAt(s,t) {
  const [i,u]=span(s.flight,t);
  return lerp(s.flight[i],s.flight[i+1],i===s.flight.length-2?u*(2-u):u).slice(1);
}
const DPI=(()=>{
  let cache=new Map();
  async function unpack(key,meta,str) {
    const raw=atob(str),b=new Uint8Array(raw.length);
    for(let j=0;j<b.length;j++)b[j]=raw.charCodeAt(j);
    const stream=new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'));
    const buffer=await new Response(stream).arrayBuffer();
    if(key.startsWith('cad')){
      let ptr=0;
      for(const p of meta){
        p.v=new Float32Array(buffer,ptr,p.nv*3);ptr+=p.nv*12;
        p.f=new Uint32Array(buffer,ptr,p.nf*3);ptr+=p.nf*12;
        p.geom=new Geometry(p.v,p.f);p.geom.normals();
      }
    }else{
      const m=meta, stride=m.nv*3;
      m.f=new Uint16Array(buffer,0,m.nf*3);
      m.d=new Int16Array(buffer,m.nf*6);
      for(let j=stride;j<m.d.length;j++)m.d[j]+=m.d[j-stride];
      // Transport an illustrative toe direction from impact without flips at horizontal shafts.
      const impact=span(m.club,m.flight[0][0])[0];
      m.toe=[];const axis=j=>norm(sub(m.club[j].slice(4,7),m.club[j].slice(1,4)));
      m.toe[impact]=norm(cross(axis(impact),[1,0,0]));
      for(const di of [-1,1])for(let j=impact+di;j>=0&&j<m.club.length;j+=di){
        const shaft=axis(j),prior=m.toe[j-di];
        m.toe[j]=norm(sub(prior,mul(shaft,dot(shaft,prior))));
      }
      m.body=new Geometry(new Float32Array(stride),m.f);
      m.pose=t=>{
        const f=clamp((t-m.times[0])/(m.times.at(-1)-m.times[0]))*(m.nt-1);
        const a=Math.min(m.nt-2,Math.floor(f)),k=f-a,p=a*stride,V=m.body.v;
        for(let j=0;j<stride;j++)V[j]=mix(m.d[p+j],m.d[p+stride+j],k)*.0001;
        m.body.normals();
        return m.body;
      }
      // Vertex identity is stable through the take. Shade a compression suit using
      // the high-hands reference pose so the moving arms do not enter the leg mask.
      const ref=m.pose(2.16).v, fabric=m.body.fabric=new Float32Array(m.nv);
      for(let i=0;i<m.nv;i++){
        const y=ref[3*i+1];
        fabric[i]=ease((1.065-y)*33)*ease((y-.108)*23);
      }
    }
    return meta;
  }
  return {register(key,meta,data){const rec=cache.get(key);unpack(key,meta,data).then(rec.resolve,rec.reject)},
    load(key){
      if(!cache.has(key)){
        let resolve,reject;
        const done=new Promise((r,j)=>{resolve=r;reject=j});
        cache.set(key,{done,resolve,reject});
        const el=document.createElement('script');el.src='assets/'+key+'.js';
        el.onerror=()=>reject(new Error('Missing '+el.src));el.onload=()=>el.remove();document.head.appendChild(el);
      }
      return cache.get(key).done;
    }};
})();
class Camera {
  constructor(w,h,az,el,center,unit,distance,cx=w*.5,cy=h*.5){
    this.w=w;this.h=h;this.cx=cx;this.cy=cy;this.az=az;this.el=el;
    this.right=[cos(az),0,-sin(az)];this.up=[-sin(az)*sin(el),cos(el),-cos(az)*sin(el)];
    this.out=[sin(az)*cos(el),sin(el),cos(az)*cos(el)];
    this.target=center;this.unit=unit;this.dist=distance;
  }
  project(p){
    let d=sub(p,this.target),z=dot(d,this.out),s=this.unit*this.dist/Math.max(.03,this.dist-z);
    return [this.cx+s*dot(d,this.right),this.cy-s*dot(d,this.up),z,s];
  }
}
class Geometry {
  constructor(v,f){this.v=v;this.f=f;this.n=new Float32Array(v.length);this.q=new Float32Array(v.length*2)}
  normals(){
    const {n,v,f}=this;n.fill(0);
    for(let i=0;i<f.length;i+=3){
      const a=f[i]*3,b=f[i+1]*3,c=f[i+2]*3;
      const x=v[b]-v[a],y=v[b+1]-v[a+1],z=v[b+2]-v[a+2],X=v[c]-v[a],Y=v[c+1]-v[a+1],Z=v[c+2]-v[a+2];
      const nx=y*Z-z*Y,ny=z*X-x*Z,nz=x*Y-y*X;
      n[a]+=nx;n[a+1]+=ny;n[a+2]+=nz;n[b]+=nx;n[b+1]+=ny;n[b+2]+=nz;n[c]+=nx;n[c+1]+=ny;n[c+2]+=nz;
    }
    for(let i=0;i<n.length;i+=3){const s=1/(sqrt(n[i]**2+n[i+1]**2+n[i+2]**2)||1);n[i]*=s;n[i+1]*=s;n[i+2]*=s}
  }
}
// A CPU depth buffer keeps the same shading available on stage laptops with WebGL disabled.
class StudioRenderer {
  constructor(){
    this.canvas=document.createElement('canvas');this.ctx=this.canvas.getContext('2d');
  }
  begin(cam,ratio,left=0,top=0,width=cam.w,height=cam.h) {
    this.cam=cam;this.ratio=ratio;this.left=left;this.top=top;
    const w=Math.ceil(width*ratio),h=Math.ceil(height*ratio);
    if(w!==this.w||h!==this.h){
      this.canvas.width=this.w=w;this.canvas.height=this.h=h;this.image=this.ctx.createImageData(w,h);
      this.pixels=new Uint32Array(this.image.data.buffer);this.z=new Float32Array(w*h);
    }
    this.pixels.fill(0);this.z.fill(-1e6);
  }
  draw(geom,material,offset=[0,0,0],wire=0){
    const {cam,ratio,w,h,pixels,z:depth}=this,{v,n,f,q}=geom;
    const U=cam.up,R=cam.right,D=cam.out,T=sub(cam.target,offset),ux=(cam.cx-this.left)*ratio,uy=(cam.cy-this.top)*ratio;
    const body=material==='body',metal=material==='metal',flat=!body&&!metal;
    for(let i=0,j=0;i<v.length;i+=3,j+=6) {
      const x=v[i]-T[0],y=v[i+1]-T[1],z=v[i+2]-T[2];
      const d=x*D[0]+y*D[1]+z*D[2],scale=cam.unit*ratio*cam.dist/Math.max(.01,cam.dist-d);
      q[j]=ux+scale*(x*R[0]+y*R[1]+z*R[2]);q[j+1]=uy-scale*(x*U[0]+y*U[1]+z*U[2]);q[j+2]=d*cam.dist/(cam.dist-d);
      if(flat)continue;
      const nx=n[i]*R[0]+n[i+1]*R[1]+n[i+2]*R[2],ny=n[i]*U[0]+n[i+1]*U[1]+n[i+2]*U[2],nz=n[i]*D[0]+n[i+1]*D[1]+n[i+2]*D[2];
      const l=clamp(-.51*nx+.72*ny+.47*nz),side=clamp(nx*.9+ny*.4-nz*.21),fres=(1-clamp(nz))**3;
      if(body) {
        const base=27+138*l+23*clamp(ny)+18*clamp(nz),spec=clamp(-nx*.32+ny*.43+nz*.845)**22*56;
        const blue=clamp(-nx*.94+ny*.22-nz*.25)**3, warm=side**3;
        q[j+3]=base*.94+spec+blue*31+warm*187+fres*49;
        q[j+4]=base*1.04+spec+blue*146+warm*123+fres*71+4;
        q[j+5]=base*1.13+spec+blue*199+warm*64+fres*101+10;
        const fabric=geom.fabric[i/3];
        q[j+3]*=1.09-.61*fabric;q[j+4]*=1.065-.53*fabric;q[j+5]*=1.045-.43*fabric;
      }else{
        const metalLight=52+93*l+145*fres+112*side**4+100*clamp(1-abs(ny-.42)*3);
        q[j+3]=metalLight*.94;q[j+4]=metalLight;q[j+5]=metalLight*1.08;
      }
    }
    const wirePx=ratio*.45*wire;
    for(let i=0;i<f.length;i+=3){
      const a=f[i]*6,b=f[i+1]*6,c=f[i+2]*6;
      const ax=q[a],ay=q[a+1],bx=q[b],by=q[b+1],cx=q[c],cy=q[c+1];
      const abx=bx-ax,aby=by-ay,acx=cx-ax,acy=cy-ay,det=abx*acy-aby*acx;
      if(det>=-.0001)continue;
      const x0=Math.max(0,Math.ceil(Math.min(ax,bx,cx))),x1=Math.min(w-1,Math.floor(Math.max(ax,bx,cx)));
      const y0=Math.max(0,Math.ceil(Math.min(ay,by,cy))),y1=Math.min(h-1,Math.floor(Math.max(ay,by,cy)));
      if(x0>x1||y0>y1)continue;
      let color=0;
      if(flat&&material.pod){
        const j=a/2;
        color=(material.pod<<24)|((128+127*n[j+2])<<16)|((128+127*n[j+1])<<8)|(128+127*n[j])|0;
      }else if(flat){
        const dz1=(q[b+2]-q[a+2])*cam.unit*ratio,dz2=(q[c+2]-q[a+2])*cam.unit*ratio;
        let nx=dz1*acy-aby*dz2,ny=dz1*acx-abx*dz2,nz=-det;
        const inv=1/(sqrt(nx*nx+ny*ny+nz*nz)||1);nx*=inv;ny*=inv;nz*=inv;
        const l=.36+.48*clamp(ny*.85-nx*.46+nz*.42)+.33*clamp(nx*.8+ny*.3+nz*.5)+.16*nz;
        const hi=32*clamp(1-nz)**3+41*clamp(-.28*nx+.43*ny+.86*nz)**30;
        color=0xff000000|(Math.min(255,material[2]*l+hi*1.15+7)<<16)|(Math.min(255,material[1]*l+hi+3)<<8)|Math.min(255,material[0]*l+hi);
      }
      const inv=1/det,dxu=acy*inv,dxv=-aby*inv,dyu=-acx*inv,dyv=abx*inv;
      const f1=wirePx*sqrt(dxu*dxu+dyu*dyu),f2=wirePx*sqrt(dxv*dxv+dyv*dyv),f3=wirePx*sqrt((dxu+dxv)**2+(dyu+dyv)**2);
      const za=q[a+2],zb=q[b+2]-za,zc=q[c+2]-za;
      for(let y=y0;y<=y1;y++){
        let u=(x0-ax)*dxu+(y-ay)*dyu,vv=(x0-ax)*dxv+(y-ay)*dyv;
        let ptr=y*w+x0;
        for(let x=x0;x<=x1;x++,ptr++,u+=dxu,vv+=dxv){
          let k=1-u-vv;if(u<-.000001||vv<-.000001||k<-.000001)continue;
          const z=za+zb*u+zc*vv;if(depth[ptr]>=z)continue;
          depth[ptr]=z;
          if(flat){pixels[ptr]=color;continue}
          let r=k*q[a+3]+u*q[b+3]+vv*q[c+3],g=k*q[a+4]+u*q[b+4]+vv*q[c+4],bl=k*q[a+5]+u*q[b+5]+vv*q[c+5];
          if(wirePx>0&&(u<f1||vv<f2||k<f3)){r=r*.8+42;g=g*.8+47;bl=bl*.8+53}
          pixels[ptr]=0xff000000|(Math.min(255,bl)<<16)|(Math.min(255,g)<<8)|Math.min(255,r);
        }
      }
    }
  }
  finish(ctx,ao=true) {
    const {w,h,pixels,z,ratio,cam}=this;
    if(ao){
      const r=Math.max(2,Math.round(cam.unit*ratio*.012)),rr=r*3,steps=[-r,r,-w*r,w*r,rr+rr*w,rr-rr*w,-rr+rr*w,-rr-rr*w];
      const a=this.image.data;
      for(let i=0;i<pixels.length;i++){
        if(!pixels[i])continue;
        let occ=0;
        for(let j=0;j<8;j++){const dz=z[i+steps[j]]-z[i];if(dz>.006&&dz<.24)occ+=Math.min(1,dz*40)*(1-dz*3.8)}
        const m=1-.075*occ;a[4*i]*=m;a[4*i+1]*=m;a[4*i+2]*=m;
      }
    }
    this.ctx.putImageData(this.image,0,0);
    ctx.drawImage(this.canvas,this.left,this.top,w/ratio,h/ratio);
  }
}
function clubParts(g,h,guide){
  const axis=norm(sub(h,g)),len=Math.hypot(...sub(h,g));
  const toe=norm(sub(guide,mul(axis,dot(axis,guide)))),face=norm(cross(toe,axis));
  const at=(dist,x,z)=>add(add(add(g,mul(axis,dist)),mul(face,x)),mul(toe,z));
  function lathe(profile,mat){
    const v=[],f=[],N=14;
    for(let j=0;j<profile.length;j++){
      const [y,r]=profile[j];
      for(let k=0;k<N;k++){
        const t=k*TAU/N;v.push(...at(y,r*cos(t),r*sin(t)));
        if(j){let a=(j-1)*N+k,b=(j-1)*N+(k+1)%N;f.push(a,b,a+N,b,b+N,a+N)}
      }
    }
    let geo=new Geometry(v,f);geo.normals();return [geo,mat];
  }
  const v=[],f=[];
  // Rounded, tapered iron. The face orientation is illustrative as only two points are tracked.
  const outline=[[-.022,-.015],[-.015,-.025],[.036,-.038],[.053,-.034],[.061,-.022],[.061,.002],[.048,.012],[-.009,.012],[-.022,.005]];
  const N=outline.length;
  for(const [x,k] of [[-.014,.78],[-.009,1],[.006,1],[.012,.89]]){
    for(let [u,y] of outline)v.push(...at(len+y*k,x+y*.25,u*k));
  }
  for(let j=0;j<3;j++)for(let i=0;i<N;i++){
    const a=j*N+i,b=j*N+(i+1)%N; f.push(a,b,a+N,b,b+N,a+N);
  }
  for(let i=1;i<N-1;i++)f.push(0,i+1,i,3*N,3*N+i,3*N+i+1);
  const geo=new Geometry(v,f);geo.normals();
  return [lathe([[-.048,0],[-.047,.016],[.19,.012],[.2,.011],[.202,0]],[31,39,48]),
    lathe([[.185,.013],[.198,.013]],[241,181,85]),lathe([[.197,.0078],[len-.055,.0052],[len-.01,.008]],'metal'),
    lathe([[len-.067,.0065],[len-.047,.0075]],[35,43,56]),[geo,'metal']];
}
