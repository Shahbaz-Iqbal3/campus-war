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
   const house=pts=>{fill(pts.map(([x,y])=>[x,y-.000025]),'#7a4b3a');fill(pts,'#d98a6a');line(pts,'#5b3b2e',1)};
   g.lineJoin=g.lineCap='round';g.fillStyle='#a9c77a';g.fillRect(0,0,this.w,this.h);
   fill(ring,'#bcd96c');
   for(let i=0;i<3000;i++){g.fillStyle='#96b956';g.fillRect(rnd()*this.w|0,rnd()*this.h|0,1,2)}
   const ways=osm.filter(w=>w.geometry).map(w=>({t:w.tags||{},pts:w.geometry.map(n=>[n.lon,n.lat])}));
   ways.forEach(w=>{if(w.t.leisure||w.t.landuse==='grass')fill(w.pts,'#cfe58a');else if(w.t.natural==='water')fill(w.pts,'#7fcfd6')});
   const roads=ways.filter(w=>w.t.highway),wide=t=>/foot|path|service|steps|pedestrian/.test(t)?4:9;
   roads.forEach(w=>line(w.pts,'#b98f5c',wide(w.t.highway)+2));
   roads.forEach(w=>line(w.pts,'#efd7a2',wide(w.t.highway)));
   mine.filter(m=>!m.area).forEach(m=>line(m.pts,'#efd7a2',4));
   ways.filter(w=>w.t.building).forEach(w=>house(w.pts));
   mine.filter(m=>m.area).forEach(m=>house(m.pts));
   line([...ring,ring[0]],'#7a5236',3);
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
