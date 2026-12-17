// Bordeaux road bike. Local X runs along the wheelbase.
function roadBike(){
 const g=new T.Group()
 scene.add(g);g.position.set(.684,.014,-6.79);g.rotation.y=-Math.PI/2
 const frame=0x8f2037,dark=0x202024,metal=0xb1b9bb,brass=0xd49e52,hide=0x592613,rubber=0x1e1c1c
 const pi=Math.PI
 const v=a=>new V(...a),mesh=(geo,c,pt=[0,0,0])=>{
 let o=new T.Mesh(geo,new T.MeshStandardMaterial({color:c,metalness:c===metal||c===brass?.58:.11,roughness:.43}));o.position.copy(v(pt));g.add(o);return o}
 const rod=(a,b,r,c)=>{let d=v(b).sub(v(a)),o=mesh(new T.CylinderGeometry(r,r,d.length(),12),c);o.position.lerpVectors(v(a),v(b),.5);o.quaternion.setFromUnitVectors(new V(0,1,0),d.normalize());return o}
 const curve=(p,r,c)=>mesh(new T.TubeGeometry(new T.CatmullRomCurve3(p.map(v)),36,r,9,false),c)
 const oval=(p,a,b,d,c)=>{let o=mesh(new T.SphereGeometry(1,26,14),c,p);o.scale.set(a,b,d);return o}
 const ring=(p,r,t,c,span=2*pi)=>mesh(new T.TorusGeometry(r,t,10,72,span),c,p)
 const box=(p,a,b,d,c)=>mesh(new T.BoxGeometry(a,b,d),c,p)
 const y=.346,L=.555,ax=[.087,.295,0],s=[.185,.788,0],h=[-.397,.81,0],j=[-.438,.636,0]
 for(let sign of [-1,1]){
 let x=L*sign,r=y-.019
 ring([x,y,0],r,.019,rubber)
 ring([x,y,0],r-.013,.014,0xd6a76c)
 ring([x,y,0],r-.028,.011,metal)
 rod([x,y,-.068],[x,y,.068],.026,metal)
 for(let z of [-.068,.068])rod([x,y,z],[x,y,z*1.16],.013,brass)
 for(let n=0;n<32;n++){
 let a=n*pi/16,u=a+(n%2?1:-1)*.82
 rod([x+.023*Math.cos(u),y+.023*Math.sin(u),n%2?.034:-.034],[x+(r-.035)*Math.cos(a),y+(r-.035)*Math.sin(a),0],.0014,0x78777a)}
 }
 for(let z of [-.05,.05]){
 rod([L,y,z],s,.012,frame);rod([L,y,z],ax,.014,frame)
 curve([j,[-.453,.58,z],[-.5,y+.065,z],[-L,y,z]],.016,frame)
 }
 rod(ax,s,.021,frame);rod(h,j,.028,frame);rod(s,[.214,.91,0],.014,metal)
 rod(ax,j,.023,frame);rod(h,s,.019,frame)
 for(let b of [s,h,j])rod([b[0]-.003,b[1]-.01,0],b,.028,brass)
 oval([.23,.928,0],.095,.035,.089,hide);oval([.146,.923,0],.092,.023,.045,hide)
 for(let z of [-.06,.06]){rod([.14,.898,z/3],[.28,.884,z],.005,metal);for(let k=0;k<4;k++)ring([.265,.885-.009*k,z],.019,.003,metal).rotation.x=pi/2}
 for(let z of [-1,1]){
 rod([.087,.295,z*.078],[.087+.115*z,.295-.111*z,z*.078],.014,metal)
 box([.087+.115*z,.295-.111*z,z*.116],.091,.019,.085,dark)
 box([.087+.115*z,.295-.111*z,z*.16],.059,.011,.005,brass)
 }
 ring([.087,.295,.065],.097,.009,metal);ring([L,y,.065],.043,.007,dark)
 for(let n=0;n<5;n++)rod([.087,.295,.065],[.087+.094*Math.sin(n*1.257),.295+.094*Math.cos(n*1.257),.065],.009,metal)
 for(let n of [-1,1])rod([.087,.295+n*.099,.068],[L,y+n*.043,.068],.005,dark)
 rod([.17,.29,.04],[.27,0,.228],.01,dark)
 const H=.936
 curve([h,[-.37,H-.034,0],[-.459,H,0]],.015,metal)
 for(let t of [-1,1]){
 curve([[-.459,H,0],[-.46,H,t*.162],[-.569,H,t*.187],[-.593,H-.082,t*.19],[-.544,H-.144,t*.193],[-.429,H-.145,t*.195]],.018,hide)
 rod([-.57,H,t*.19],[-.6,H+.046,t*.19],.019,dark)
 curve([[-.56,H,.19*t],[-.53,.885,t*.115],[-.48,.786,.053*t],[-.438,.636,.025*t]],.003,dark)
 }

 // Batch all static components by finish, including the 64 spokes.
 const batches=new Map()
 for(const part of [...g.children]){
  const key=part.material.metalness
  if(!batches.has(key))batches.set(key,{positions:[],normals:[],colors:[],indices:[]})
  const {positions,normals,colors,indices}=batches.get(key)
  part.updateMatrix()
  const geometry=part.geometry.applyMatrix4(part.matrix)
  const offset=positions.length/3
  const {position,normal}=geometry.attributes
  positions.push(...position.array);normals.push(...normal.array)
  for(let n=0;n<position.count;n++)part.material.color.toArray(colors,colors.length)
  for(const index of geometry.index.array)indices.push(index+offset)
  g.remove(part);geometry.dispose();part.material.dispose()
 }
 for(const [metalness,{positions,normals,colors,indices}] of batches){
  const geo=new T.BufferGeometry()
  for(const [attr,data] of [['position',positions],['normal',normals],['color',colors]])
   geo.setAttribute(attr,new T.Float32BufferAttribute(data,3))
  geo.setIndex(indices)
  const bike=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,metalness,roughness:.43}))
  bike.userData.item=0;g.add(bike);pick.push(bike)
 }
 for(let x of [-L,L]){
 let c=document.createElement('canvas');c.width=c.height=128;let b=c.getContext('2d'),l=b.createRadialGradient(64,64,0,64,64,64);l.addColorStop(0,'#1e0d08ac');l.addColorStop(1,'#1e0d0800');b.fillStyle=l;b.fillRect(0,0,128,128)
 let o=new T.Mesh(new T.PlaneGeometry(.53,.14),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false}));o.rotation.x=-pi/2;o.position.set(x,.001,0);g.add(o)
 }
}
