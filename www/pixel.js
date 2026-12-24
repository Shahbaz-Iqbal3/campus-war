// Vector campus map drawn from real GPS positions
const Pixel=(()=>{
 const PAD=110;
 class Map{
  constructor({center}){
   const el=this.el=document.getElementById('map');this.k=3;this.marks=[];this.hand={};
   const xs=ring.map(p=>p[0]),ys=ring.map(p=>p[1]);this.x0=Math.min(...xs);this.y1=Math.max(...ys);
   this.w=Math.ceil((Math.max(...xs)-this.x0)*95000)+PAD*2;this.h=Math.ceil((this.y1-Math.min(...ys))*111000)+PAD*2;
   this.world=el.appendChild(document.createElement('div'));this.world.style.position='relative';
   this.art=this.world.appendChild(document.createElementNS('http://www.w3.org/2000/svg','svg'));this.art.setAttribute('viewBox',`0 0 ${this.w} ${this.h}`);this.art.style.display='block';
   this.size();this.easeTo({center});
   el.addEventListener('click',()=>this.hand.click?.());
   let d=0;el.addEventListener('touchmove',e=>{if(e.touches.length!==2)return;e.preventDefault();const[a,b]=e.touches,n=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);
    if(d){this.want=(this.want||this.k)*n/d;this.raf=this.raf||requestAnimationFrame(()=>{this.zoom(this.want);this.want=this.raf=0})}d=n},{passive:false});el.addEventListener('touchend',()=>d=0);
  }
  px([x,y]){return[(x-this.x0)*95000+PAD,(this.y1-y)*111000+PAD]}
  size(){if(this.bg){this.bg.style.width=this.w*this.k+'px';this.bg.style.height=this.h*this.k+'px'}this.art.style.width=this.world.style.width=this.w*this.k+'px';this.art.style.height=this.world.style.height=this.h*this.k+'px';this.marks.forEach(m=>m.place())}
  zoom(k){const e=this.el,cx=(e.scrollLeft+e.clientWidth/2)/this.k,cy=(e.scrollTop+e.clientHeight/2)/this.k;
   this.k=Math.max(1.5,Math.min(14,k));this.size();e.scrollLeft=cx*this.k-e.clientWidth/2;e.scrollTop=cy*this.k-e.clientHeight/2;this.hand.zoom?.()}
  easeTo({center,zoom}){if(zoom)this.zoom(5);const[x,y]=this.px(center);this.el.scrollTo(x*this.k-this.el.clientWidth/2,y*this.k-this.el.clientHeight/2)}
  getZoom(){return this.k>=5?18:17}
  on(n,f){this.hand[n]=f}
  async paint(){
   const load=async f=>{try{return await(await fetch(f)).json()}catch(e){return null}};
   const osm=(await load('osm.json'))?.elements||[],more=[];
   (await load('buildings.geojson'))?.features.forEach(f=>{const c=f.geometry.coordinates;(f.geometry.type==='Polygon'?[c]:c).forEach(q=>more.push(q[0]))});
   let mine=[];try{const x=new DOMParser().parseFromString(await(await fetch('campus.kml')).text(),'text/xml');
    mine=[...x.querySelectorAll('LineString coordinates, Polygon coordinates')].map(c=>({name:c.closest('Placemark').querySelector('name')?.textContent.trim()||'',area:!!c.closest('Polygon'),pts:c.textContent.trim().split(/\s+/).map(v=>v.split(',').map(Number))})).slice(1)}catch(e){}
   const out=[],Q=.3,bg=this.bg=this.world.insertBefore(document.createElement('canvas'),this.art);
   bg.width=this.w*Q;bg.height=this.h*Q;bg.style.cssText='position:absolute;left:0;top:0';this.art.style.position='relative';
   const g=bg.getContext('2d');g.scale(Q,Q);g.fillStyle='#b7c9a4';g.fillRect(0,0,this.w,this.h);
   const rough=(pts,close)=>{g.beginPath();pts.forEach((p,i)=>g[i?'lineTo':'moveTo'](...this.px(p)));if(close)g.closePath()};
   osm.filter(e=>e.tags?.highway&&e.geometry).forEach(e=>{rough(e.geometry.map(n=>[n.lon,n.lat]));g.strokeStyle='#e8e0c8';g.lineWidth=7;g.stroke()});
   more.forEach(q=>{rough(q,1);g.fillStyle='#c2a597';g.fill()});
   g.fillStyle='#dfe6f099';g.fillRect(0,0,this.w,this.h);
   const touches=pts=>pts.some(inside);
   const d=pts=>pts.map((p,i)=>(i?'L':'M')+this.px(p).map(v=>v.toFixed(2))).join('');
   const fill=(pts,c,extra='')=>out.push(`<path d="${d(pts)}Z" fill="${c}" ${extra}/>`);
   const line=(pts,c,w,extra='')=>out.push(`<path d="${d(pts)}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`);
   const tree=(x,y,r)=>out.push(`<circle cx="${x+.8}" cy="${y+1}" r="${r}" fill="#0003"/><circle cx="${x}" cy="${y}" r="${r}" fill="#4f8a4c"/><circle cx="${x-r*.25}" cy="${y-r*.3}" r="${r*.6}" fill="#74ad55"/>`);
   const line2=(a,b,c,e)=>out.push(`<path d="M${a} ${b}L${c} ${e}" stroke="#fff" stroke-width=".6"/>`);
   const house=(pts,roof='#d98a6a')=>{fill(pts,'#0003','transform="translate(1.6 2)"');fill(pts,'#8a5744');
    fill(pts,roof,'transform="translate(-.5 -1.2)" stroke="#5b3b2e" stroke-width=".5" stroke-linejoin="round"');0};
   out.push(`<defs><clipPath id="campus"><path d="${d(ring)}Z"/></clipPath></defs><g clip-path="url(#campus)"><rect width="${this.w}" height="${this.h}" fill="#bcd96c"/>`);
   const geo=a=>a.map(n=>[n.lon,n.lat]),ways=[],trees=[];
   osm.forEach(e=>{const t=e.tags||{};
    if(e.type==='node'){if(t.natural==='tree')trees.push([e.lon,e.lat])}
    else if(e.geometry)ways.push({t,pts:geo(e.geometry)});
    else(e.members||[]).forEach(m=>{if(m.geometry&&m.role!=='inner')ways.push({t,pts:geo(m.geometry)})})});
   const has=(f,c)=>ways.filter(w=>f(w.t)&&touches(w.pts)).forEach(c);
   has(t=>(t.landuse||t.amenity)&&!t.building,w=>fill(w.pts,/grass|forest|meadow|recreation/.test(w.t.landuse)?'#c4df72':w.t.amenity==='parking'?'#c9c3b4':'#c8d589'));
   has(t=>/park|garden|playground/.test(t.leisure)||/grass|wood|scrub/.test(t.natural),w=>fill(w.pts,'#8fc25a'));
   has(t=>/pitch|track|stadium|sports/.test(t.leisure),w=>fill(w.pts,'#e3d08f','stroke="#fff" stroke-width=".8"'));
   has(t=>t.natural==='water'||t.leisure==='swimming_pool',w=>fill(w.pts,'#7fcfd6','stroke="#e8fbf4" stroke-width="1"'));
   has(t=>t.waterway,w=>line(w.pts,'#7fcfd6',5));
   const wide=t=>/foot|path|service|steps|pedestrian|cycle|track/.test(t)?4:9;
   const roads=ways.filter(w=>w.t.highway&&touches(w.pts));
   roads.forEach(w=>line(w.pts,'#b98f5c',wide(w.t.highway)+1.2));
   roads.forEach(w=>line(w.pts,'#efd7a2',wide(w.t.highway)));
   roads.filter(w=>wide(w.t.highway)>4).forEach(w=>line(w.pts,'#fff8',.4,'stroke-dasharray="3 3"'));
   mine.filter(m=>!m.area).forEach(m=>line(m.pts,'#efd7a2',4));
   has(t=>t.railway,w=>line(w.pts,'#6b6b6b',3));
   has(t=>t.barrier,w=>line(w.pts,'#8d6e53',.8));
   // grounds, lawns and parking at the college's own marked spots
   const spots=deps.map(p=>({n:p[0],at:this.px([p[1],p[2]])}));
   const rect=(x,y,w,h,c,extra='')=>out.push(`<rect x="${x-w/2}" y="${y-h/2}" width="${w}" height="${h}" rx="2" fill="${c}" ${extra}/>`);
   const areas=mine.filter(m=>m.area),mid=a=>{const q=a.map(p=>this.px(p));return[q.reduce((s,p)=>s+p[0],0)/q.length,q.reduce((s,p)=>s+p[1],0)/q.length]};
   areas.forEach(({name:n,pts})=>{
    if(/ground|court|ball|ring|hockey/i.test(n))fill(pts,/ring/i.test(n)?'#d9b98a':'#7fb84e','stroke="#fff" stroke-width=".9"');
    else if(/lawn|garden/i.test(n)){fill(pts,'#a4d65e','stroke="#6f9d3f" stroke-width=".8"');const[x,y]=mid(pts);for(let k=0;k<9;k++)out.push(`<circle cx="${x-5+(k%3)*5}" cy="${y-4+(k/3|0)*4}" r=".9" fill="${['#f2a7b8','#fff7d6','#f6c945'][k%3]}"/>`)}
    else fill(pts,/parking|bus/i.test(n)?'#b9bec7':'#e6d3ae','stroke="#8d6e53" stroke-width=".6"')});
   spots.forEach(({n,at:[x,y]})=>{if(areas.some(a=>{const m=mid(a.pts);return Math.hypot(m[0]-x,m[1]-y)<30}))return;
    if(/ground|court|ball|ring|hockey/i.test(n)){const big=/cricket|hockey|foot/i.test(n),w=big?34:18,h=big?24:12;
     rect(x,y,w,h,'#8fc25a','stroke="#fff" stroke-width=".8"');
     if(/cricket/i.test(n)){out.push(`<ellipse cx="${x}" cy="${y}" rx="15" ry="10" fill="none" stroke="#fff" stroke-width=".6"/>`);rect(x,y,3,10,'#e3d08f')}
     else{line2(x,y-h/2,x,y+h/2);out.push(`<circle cx="${x}" cy="${y}" r="${h/6}" fill="none" stroke="#fff" stroke-width=".6"/>`)}}
    else if(/lawn|garden/i.test(n)){rect(x,y,20,14,'#a4d65e');for(let k=0;k<14;k++)out.push(`<circle cx="${x-8+(k%5)*4}" cy="${y-4+(k%3)*4}" r=".9" fill="${['#f2a7b8','#fff7d6','#f6c945'][k%3]}"/>`)}
    else if(/parking/i.test(n)){rect(x,y,16,11,'#b9bec7');for(let k=-6;k<=6;k+=4)line2(x+k,y-5,x+k,y)}});
   const homes=more.filter(touches);if(!homes.length)has(t=>t.building,w=>homes.push(w.pts));
   homes.forEach(p=>house(p));
   trees.filter(inside).forEach(p=>tree(...this.px(p),3.5));
   // decorative trees and bushes, only in open space
   let seed=11;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
   const solid=[...homes,...areas.map(a=>a.pts)].map(h=>h.map(p=>this.px(p))),roadPts=roads.flatMap(w=>w.pts.flatMap((p,i)=>{if(!i)return[];const a=this.px(w.pts[i-1]),b=this.px(p),n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/4)||1;return Array.from({length:n+1},(_,k)=>[a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n])}));
   const within=(x,y,q)=>q.reduce((c,[x1,y1],i)=>{const[x2,y2]=q[(i+1)%q.length];return(y1>y)!==(y2>y)&&x<(x2-x1)*(y-y1)/(y2-y1)+x1?!c:c},false);
   for(let k=0,n=0;k<3000&&n<260;k++){const x=rnd()*this.w,y=rnd()*this.h,at=[this.x0+(x-PAD)/95000,this.y1-(y-PAD)/111000];
    if(!inside(at)||spots.some(p=>Math.hypot(p.at[0]-x,p.at[1]-y)<13)||roadPts.some(p=>Math.hypot(p[0]-x,p[1]-y)<8)||solid.some(q=>[[0,0],[5,0],[-5,0],[0,5],[0,-5]].some(([i,j])=>within(x+i,y+j,q))))continue;
    n++;if(n%4)tree(x,y,2.5+rnd()*2);else out.push(`<circle cx="${x}" cy="${y}" r="1.6" fill="#74ad55"/><circle cx="${x+2}" cy="${y+.6}" r="1.2" fill="#5c9a4a"/>`)}
   out.push('</g>');
   line([...ring,ring[0]],'#7a5236',1.8);
   const main=ways.length&&osm.filter(e=>e.geometry&&/wahdat road/i.test(e.tags?.name||'')).map(e=>geo(e.geometry))||[];
   main.forEach(p=>line(p,'#fff',17));main.forEach(p=>line(p,'#5d6470',14));main.forEach(p=>line(p,'#ffd84d',.8,'stroke-dasharray="6 5"'));
   this.art.innerHTML=out.join('');
   // label the main road near the campus
   const near=main.flat().sort((a,b)=>Math.hypot(a[0]-center[0],a[1]-center[1])-Math.hypot(b[0]-center[0],b[1]-center[1]))[0];
   if(near){const e=document.createElement('div');e.className='road';e.textContent='Wahdat Road';new Marker({element:e}).setLngLat(near).addTo(this)}
   ways.filter(w=>w.t.name&&!w.t.highway).forEach(w=>{const at=[0,1].map(k=>w.pts.reduce((s,p)=>s+p[k],0)/w.pts.length);if(!inside(at))return;
    const e=document.createElement('div');e.className='place';e.textContent=w.t.name;new Marker({element:e}).setLngLat(at).addTo(this)});
   this.size();
  }
 }
 class Marker{
  constructor({element}){this.e=element;Object.assign(element.style,{position:'absolute',translate:'-50% -50%'})}
  setLngLat(p){this.p=p;this.place();return this}
  addTo(map){this.m=map;map.marks.push(this);map.world.appendChild(this.e);this.place();return this}
  place(){if(!this.m)return;const[x,y]=this.m.px(this.p);this.e.style.left=x*this.m.k+'px';this.e.style.top=y*this.m.k+'px'}
 }
 return{Map,Marker};
})();
