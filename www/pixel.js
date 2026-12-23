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
  paint(places){
   const g=this.art.getContext('2d');let seed=7;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
   const R=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),w,h)};
   const shape=()=>{g.beginPath();ring.forEach((p,i)=>g[i?'lineTo':'moveTo'](...this.px(p)));g.closePath()};
   R('#8fd3c8',0,0,this.w,this.h);for(let i=0;i<700;i++)R('#b8e8df',rnd()*this.w,rnd()*this.h,4,1);
   g.lineJoin='round';shape();g.strokeStyle='#e8fbf4';g.lineWidth=14;g.stroke();g.strokeStyle='#c9a26b';g.lineWidth=8;g.stroke();g.fillStyle='#bcd96c';g.fill();
   g.save();shape();g.clip();
   for(let i=0;i<2600;i++){const x=rnd()*this.w,y=rnd()*this.h;R('#98bf52',x,y,1,2);R('#98bf52',x+2,y+1,1,1)}
   const pts=places.map(p=>this.px([p[1],p[2]]));
   g.strokeStyle='#e9cf98';g.lineWidth=4;
   pts.forEach((p,i)=>{if(!i)return;const q=pts.slice(0,i).sort((a,b)=>Math.hypot(a[0]-p[0],a[1]-p[1])-Math.hypot(b[0]-p[0],b[1]-p[1]))[0];
    g.beginPath();g.moveTo(...p);g.lineTo(p[0],q[1]);g.lineTo(...q);g.stroke()});
   const tree=(x,y)=>{R('#7a5236',x-1,y+2,2,4);R('#4f8a4c',x-4,y-4,8,7);R('#4f8a4c',x-3,y-5,6,9);R('#74ad55',x-3,y-4,5,4)};
   for(let i=0;i<420;i++){const x=rnd()*this.w,y=rnd()*this.h;if(pts.every(p=>Math.hypot(p[0]-x,p[1]-y)>11))i%3?tree(x,y):(R('#fff7d6',x,y,2,2),R('#f2a7b8',x+4,y+2,2,2))}
   places.forEach((p,i)=>{const[x,y]=pts[i],n=p[0];
    if(/ground|ring/i.test(n)){R('#e9cf98',x-9,y-7,18,14);g.strokeStyle='#fff';g.lineWidth=1;g.strokeRect(x-7,y-5,14,10);R('#fff',x,y-5,1,10)}
    else if(/garden|lawn/i.test(n))for(let k=0;k<12;k++)R(['#f2a7b8','#fff7d6','#f6c945'][k%3],x-8+(k%4)*5,y-5+(k/4|0)*4,2,2);
    else if(/water/i.test(n)){R('#c9a26b',x-4,y-4,8,8);R('#5cc4d6',x-3,y-3,6,6)}
    else{R('#5b3b2e',x-7,y-3,14,10);R('#e8b98a',x-6,y-2,12,8);R(/masjid/i.test(n)?'#4f9d69':'#b9604f',x-8,y-7,16,5);R('#d98a6a',x-6,y-8,12,2);R('#7a5236',x-1,y+2,3,4);R('#9fdcea',x-5,y,3,3);R('#9fdcea',x+3,y,3,3)}});
   g.restore();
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
