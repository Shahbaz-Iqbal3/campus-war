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
    if(d)this.zoom(this.k*n/d);d=n},{passive:false});el.addEventListener('touchend',()=>d=0);
  }
  px([x,y]){return[(x-this.x0)*95000+PAD,(this.y1-y)*111000+PAD]}
  size(){this.art.style.width=this.world.style.width=this.w*this.k+'px';this.art.style.height=this.world.style.height=this.h*this.k+'px';this.marks.forEach(m=>m.place())}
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
    mine=[...x.querySelectorAll('LineString coordinates, Polygon coordinates')].map(c=>({area:!!c.closest('Polygon'),pts:c.textContent.trim().split(/\s+/).map(v=>v.split(',').map(Number))})).slice(1)}catch(e){}
   const out=[];
   const d=pts=>pts.map((p,i)=>(i?'L':'M')+this.px(p).map(v=>v.toFixed(2))).join('');
   const fill=(pts,c,extra='')=>out.push(`<path d="${d(pts)}Z" fill="${c}" ${extra}/>`);
   const line=(pts,c,w,extra='')=>out.push(`<path d="${d(pts)}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`);
   const tree=(x,y,r)=>out.push(`<circle cx="${x+.8}" cy="${y+1}" r="${r}" fill="#0003"/><circle cx="${x}" cy="${y}" r="${r}" fill="#4f8a4c"/><circle cx="${x-r*.25}" cy="${y-r*.3}" r="${r*.6}" fill="#74ad55"/>`);
   const house=(pts,roof='#d98a6a')=>{fill(pts,'#0003','transform="translate(1.6 2)"');fill(pts,'#8a5744');
    fill(pts,roof,'transform="translate(-.5 -1.2)" stroke="#5b3b2e" stroke-width=".5" stroke-linejoin="round"');fill(pts,'url(#tiles)','transform="translate(-.5 -1.2)"')};
   out.push(`<defs><pattern id="tiles" width="3" height="2" patternUnits="userSpaceOnUse"><path d="M0 2H3M1.5 0V2" stroke="#0002" stroke-width=".3" fill="none"/></pattern><pattern id="grass" width="17" height="13" patternUnits="userSpaceOnUse"><path d="M2 4l.6-1.6.6 1.6M11 10l.6-1.6.6 1.6" stroke="#7fa845" stroke-width=".4" fill="none"/></pattern></defs><rect width="${this.w}" height="${this.h}" fill="#bcd96c"/><rect width="${this.w}" height="${this.h}" fill="url(#grass)"/>`);
   const geo=a=>a.map(n=>[n.lon,n.lat]),ways=[],trees=[];
   osm.forEach(e=>{const t=e.tags||{};
    if(e.type==='node'){if(t.natural==='tree')trees.push([e.lon,e.lat])}
    else if(e.geometry)ways.push({t,pts:geo(e.geometry)});
    else(e.members||[]).forEach(m=>{if(m.geometry&&m.role!=='inner')ways.push({t,pts:geo(m.geometry)})})});
   const has=(f,c)=>ways.filter(w=>f(w.t)).forEach(c);
   has(t=>(t.landuse||t.amenity)&&!t.building,w=>fill(w.pts,/grass|forest|meadow|recreation/.test(w.t.landuse)?'#c4df72':w.t.amenity==='parking'?'#c9c3b4':'#c8d589'));
   has(t=>/park|garden|playground/.test(t.leisure)||/grass|wood|scrub/.test(t.natural),w=>fill(w.pts,'#8fc25a'));
   has(t=>/pitch|track|stadium|sports/.test(t.leisure),w=>fill(w.pts,'#e3d08f','stroke="#fff" stroke-width=".8"'));
   has(t=>t.natural==='water'||t.leisure==='swimming_pool',w=>fill(w.pts,'#7fcfd6','stroke="#e8fbf4" stroke-width="1"'));
   has(t=>t.waterway,w=>line(w.pts,'#7fcfd6',5));
   const wide=t=>/foot|path|service|steps|pedestrian|cycle|track/.test(t)?4:9;
   const roads=ways.filter(w=>w.t.highway);
   roads.forEach(w=>line(w.pts,'#b98f5c',wide(w.t.highway)+1.2));
   roads.forEach(w=>line(w.pts,'#efd7a2',wide(w.t.highway)));
   roads.filter(w=>wide(w.t.highway)>4).forEach(w=>line(w.pts,'#fff8',.4,'stroke-dasharray="3 3"'));
   mine.filter(m=>!m.area).forEach(m=>line(m.pts,'#efd7a2',4));
   has(t=>t.railway,w=>line(w.pts,'#6b6b6b',3));
   has(t=>t.barrier,w=>line(w.pts,'#8d6e53',.8));
   more.forEach(p=>house(p));
   if(!more.length)has(t=>t.building,w=>house(w.pts));
   mine.filter(m=>m.area).forEach(m=>house(m.pts));
   trees.forEach(p=>tree(...this.px(p),3.5));
   // fog over everything outside the college
   const edge=d(ring)+'Z';
   out.push(`<path d="M0 0H${this.w}V${this.h}H0Z${edge}" fill-rule="evenodd" fill="#cfd8e6" opacity=".78"/>`);
   [[22,.18],[14,.22],[7,.3]].forEach(([w,o])=>out.push(`<path d="${edge}" fill="none" stroke="#eef3fa" stroke-width="${w}" opacity="${o}" stroke-linejoin="round"/>`));
   line([...ring,ring[0]],'#7a5236',1.8);
   this.art.innerHTML=out.join('');
   ways.filter(w=>w.t.name&&!w.t.highway).forEach(w=>{const at=[0,1].map(k=>w.pts.reduce((s,p)=>s+p[k],0)/w.pts.length);if(!inside(at))return;
    const e=document.createElement('div');e.className='place';e.textContent=w.t.name;new Marker({element:e}).setLngLat(at).addTo(this)});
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
