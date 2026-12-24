// Pixel-art campus drawn from real GPS positions
const Pixel=(()=>{
 const PAD=110;
 class Map{
  constructor({center}){
   const el=this.el=document.getElementById('map');this.k=3;this.marks=[];this.hand={};
   const xs=ring.map(p=>p[0]),ys=ring.map(p=>p[1]);this.x0=Math.min(...xs);this.y1=Math.max(...ys);
   this.w=Math.ceil((Math.max(...xs)-this.x0)*95000)+PAD*2;this.h=Math.ceil((this.y1-Math.min(...ys))*111000)+PAD*2;
   this.world=el.appendChild(document.createElement('div'));this.world.style.position='relative';
   this.art=this.world.appendChild(document.createElement('canvas'));this.art.width=this.w;this.art.height=this.h;this.art.style.imageRendering='pixelated';
   this.size();this.easeTo({center});
   el.addEventListener('click',()=>this.hand.click?.());
   let d=0;el.addEventListener('touchmove',e=>{if(e.touches.length!==2)return;e.preventDefault();const[a,b]=e.touches,n=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);
    if(d)this.zoom(this.k*n/d);d=n},{passive:false});el.addEventListener('touchend',()=>d=0);
  }
  px([x,y]){return[(x-this.x0)*95000+PAD,(this.y1-y)*111000+PAD]}
  size(){this.art.style.width=this.world.style.width=this.w*this.k+'px';this.art.style.height=this.world.style.height=this.h*this.k+'px';this.marks.forEach(m=>m.place())}
  zoom(k){const e=this.el,cx=(e.scrollLeft+e.clientWidth/2)/this.k,cy=(e.scrollTop+e.clientHeight/2)/this.k;
   this.k=Math.max(1.5,Math.min(8,k));this.size();e.scrollLeft=cx*this.k-e.clientWidth/2;e.scrollTop=cy*this.k-e.clientHeight/2;this.hand.zoom?.()}
  easeTo({center,zoom}){if(zoom)this.zoom(5);const[x,y]=this.px(center);this.el.scrollTo(x*this.k-this.el.clientWidth/2,y*this.k-this.el.clientHeight/2)}
  getZoom(){return this.k>=5?18:17}
  on(n,f){this.hand[n]=f}
  async paint(){
   const g=this.art.getContext('2d');let seed=7;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
   let osm=[],mine=[];
   try{osm=(await(await fetch('osm.json')).json()).elements}catch(e){}
   try{const x=new DOMParser().parseFromString(await(await fetch('campus.kml')).text(),'text/xml');
    mine=[...x.querySelectorAll('LineString coordinates, Polygon coordinates')].map(c=>({area:!!c.closest('Polygon'),pts:c.textContent.trim().split(/\s+/).map(v=>v.split(',').map(Number))})).slice(1)}catch(e){}
   const path=pts=>{g.beginPath();pts.forEach((p,i)=>g[i?'lineTo':'moveTo'](...this.px(p)))};
   const line=(pts,c,w)=>{path(pts);g.strokeStyle=c;g.lineWidth=w;g.stroke()};
   const fill=(pts,c)=>{path(pts);g.fillStyle=c;g.fill()};
   const house=(pts,roof='#d98a6a')=>{fill(pts.map(([x,y])=>[x,y-.000025]),'#7a4b3a');fill(pts,roof);line(pts,'#5b3b2e',1)};
   g.lineJoin=g.lineCap='round';g.fillStyle='#a9c77a';g.fillRect(0,0,this.w,this.h);
   fill(ring,'#bcd96c');
   for(let i=0;i<3000;i++){g.fillStyle='#96b956';g.fillRect(rnd()*this.w|0,rnd()*this.h|0,1,2)}
   const geo=a=>a.map(n=>[n.lon,n.lat]);
   const ways=[],trees=[];
   osm.forEach(e=>{const t=e.tags||{};
    if(e.type==='node'){if(t.natural==='tree')trees.push([e.lon,e.lat])}
    else if(e.geometry)ways.push({t,pts:geo(e.geometry)});
    else(e.members||[]).forEach(m=>{if(m.geometry&&m.role!=='inner')ways.push({t,pts:geo(m.geometry)})})});
   const has=(f,c)=>ways.filter(w=>f(w.t)).forEach(c);
   has(t=>t.landuse||t.amenity,w=>{if(!w.t.building)fill(w.pts,/grass|forest|meadow|recreation/.test(w.t.landuse)?'#c4df72':w.t.amenity==='parking'?'#c9c3b4':'#c8d589')});
   has(t=>/park|garden|playground/.test(t.leisure)||/grass|wood|scrub/.test(t.natural),w=>fill(w.pts,'#8fc25a'));
   has(t=>/pitch|track|stadium|sports/.test(t.leisure),w=>{fill(w.pts,'#e3d08f');line(w.pts,'#fff',1)});
   has(t=>t.natural==='water'||t.leisure==='swimming_pool',w=>fill(w.pts,'#7fcfd6'));
   has(t=>t.waterway,w=>line(w.pts,'#7fcfd6',5));
   const wide=t=>/foot|path|service|steps|pedestrian|cycle|track/.test(t)?4:9;
   const roads=ways.filter(w=>w.t.highway);
   roads.forEach(w=>line(w.pts,'#b98f5c',wide(w.t.highway)+2));
   roads.forEach(w=>line(w.pts,'#efd7a2',wide(w.t.highway)));
   has(t=>t.railway,w=>line(w.pts,'#6b6b6b',3));
   mine.filter(m=>!m.area).forEach(m=>line(m.pts,'#efd7a2',4));
   has(t=>t.barrier,w=>line(w.pts,'#8d6e53',1));
   let more=[];try{(await(await fetch('buildings.geojson')).json()).features.forEach(f=>{const c=f.geometry.coordinates;
    (f.geometry.type==='Polygon'?[c]:c).forEach(q=>more.push(q[0]))})}catch(e){}
   more.forEach(pts=>house(pts));
   if(!more.length)has(t=>t.building,w=>house(w.pts,w.t.amenity==='place_of_worship'||/mosque/.test(w.t.building)?'#4f9d69':'#d98a6a'));
   mine.filter(m=>m.area).forEach(m=>house(m.pts));
   trees.forEach(p=>{const[x,y]=this.px(p);g.fillStyle='#7a5236';g.fillRect(x-1,y+1,2,4);g.fillStyle='#4f8a4c';g.fillRect(x-4,y-5,8,7)});
   line([...ring,ring[0]],'#7a5236',3);
   ways.filter(w=>w.t.name&&!w.t.highway).forEach(w=>{const e=document.createElement('div');e.className='place';e.textContent=w.t.name;
    new Marker({element:e}).setLngLat([0,1].map(k=>w.pts.reduce((s,p)=>s+p[k],0)/w.pts.length)).addTo(this)});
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
