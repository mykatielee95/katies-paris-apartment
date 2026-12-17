// A continuous grain across the rails and the mitred panel mouldings.
// Bake the warm hall light into the timber so turning the door doesn't recolour it.
function timber(){
 const canvas=document.createElement('canvas')
 canvas.width=1024;canvas.height=1536
 const ctx=canvas.getContext('2d')
 let seed=538
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const wash=ctx.createRadialGradient(460,305,10,470,540,1170)
 ;['#cc8854','#af6338','#804126'].forEach((color,i)=>wash.addColorStop(i/2,color))
 ctx.fillStyle=wash;ctx.fillRect(0,0,1024,1536)
 for(let i=0;i<6600;i++){
  const x=rand()*1024,y=rand()*2048-1024
  const offset=v=>x+5*Math.sin(x*.035+v*.004)+2*Math.cos(x*.085+v*.009)
  ctx.beginPath();ctx.moveTo(offset(y),y)
  const len=rand()*1450
  for(let j=1;j<=12;j++){const v=y+j*len/12;ctx.lineTo(offset(v)+rand()*.8,v)}
  ctx.strokeStyle=rand()<.55?'#482210':'#f9cc8d'
  ctx.globalAlpha=.014+rand()*.07;ctx.lineWidth=i<420?rand()*23:.3+rand()*1.45;ctx.stroke()
 }
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
 return map
}
function entrance(){
 const hinge=parent('door'),map=timber()
 hinge.scale.setScalar(1)
 const timberMat=new T.MeshBasicMaterial({map,vertexColors:true,side:T.DoubleSide})
 const brass=new T.MeshStandardMaterial({color:0xf5bd61,metalness:.42,roughness:.26})
 const bronze=new T.MeshStandardMaterial({color:0x864618,metalness:.32,roughness:.37})
 const recess=new T.MeshBasicMaterial({color:0x35190e})
 function part(g,m,x,y,z,parent=hinge){
  const o=new T.Mesh(g,m);o.position.set(x,y,z);parent.add(o);o.userData.item=-1;pick.push(o);return o
 }
 function box(x,y,z,w,h,d,mat,parent){
  return part(new RoundedBoxGeometry(w,h,d,2,Math.min(.006,d/4)),mat,x,y,z,parent)
 }
 const center=.6313
 box(center,1.16,0,1.257,2.30,.092,new T.MeshBasicMaterial({map,color:0xdebcaa}))
 // Each pair in the moulding profile gives inset and height in millimetres.
 const positions=[],uv=[],colors=[]
 function face(points,light){
  for(const i of [0,1,2,0,2,3]){
   const [x,y,z]=points[i]
   positions.push(x,y,z);uv.push(x/1.263,y/2.32);colors.push(light,light,light)
  }
 }
 function panel(x,y,w,h,profile,tones){
  let last
  profile.forEach(([inset,z],i)=>{
   const a=w/2-inset/1000,b=h/2-inset/1000
   const ring=[[-a,b],[a,b],[a,-b],[-a,-b]].map(([dx,dy])=>[x+dx,y+dy,z/1000])
   if(last)for(let j=0;j<4;j++){
    const k=(j+1)%4
    face([last[j],last[k],ring[k],ring[j]],tones[i-1][j])
   }
   last=ring
  })
  face(last,1.08)
 }
 const mould=[[0,46.5],[8,47],[22,63],[29,63],[33,59],[39,60],[53,49],[58,49],[69,55]]
 const light=[[.32,.22,.14,.36],[1.72,.56,.34,1.24],[1.05,.93,.75,1.1],[.38,1.05,1.65,.5],[.85,.63,.62,1.06],[.31,.94,1.43,.54],[.53,.52,.5,.5],[1.43,.72,.48,1.25]]
 for(const x of [center-.254,center+.254]){
  for(const [y,h] of [[1.982,.35],[1.37,.54],[.476,.684]])panel(x,y,.415,h,mould,light)
 }
 const g=new T.BufferGeometry()
 for(const [id,values,n] of [['position',positions,3],['color',colors,3],['uv',uv,2]])g.setAttribute(id,new T.Float32BufferAttribute(values,n))
 part(g,timberMat,0,0,0)
 const jamb=new T.MeshBasicMaterial({map,color:0xbba18f})
 for(const x of [-.684,.684]){
  box(x,1.16,.024,.175,2.32,.27,jamb,scene)
  box(x,1.17,.16,.17,2.34,.064,jamb,scene)
  box(x,1.17,.196,.035,2.34,.02,jamb,scene)
 }
 box(0,2.32,.024,1.52,.092,.27,jamb,scene)
 box(0,2.35,.16,1.529,.17,.064,jamb,scene)
 box(0,2.35,.196,1.42,.034,.02,jamb,scene)
 function disc(x,y,z,r,d,m){
  const o=part(new T.CylinderGeometry(r,r,d,40),m,x,y,z)
  o.rotation.x=Math.PI/2
 }
 // Peephole, letter slot and turned knob.
 disc(center,1.67,.05,.023,.012,bronze);disc(center,1.67,.058,.019,.008,brass);disc(center,1.67,.063,.009,.004,recess)
 box(center,.957,.056,.322,.105,.018,bronze)
 box(center,.957,.066,.313,.096,.01,brass)
 box(center,.957,.073,.263,.057,.006,recess)
 box(center,.962,.078,.251,.045,.008,brass)
 for(const dx of [-.143,.143])disc(center+dx,.955,.073,.005,.004,bronze)
 for(const side of [1,-1]){
  const x=1.145
  disc(x,.973,.055*side,.061,.021,bronze);disc(x,.973,.068*side,.055,.012,brass)
  disc(x,.973,.088*side,.024,.038,bronze)
  part(new T.SphereGeometry(.048,36,24),brass,x,.973,.127*side)
 }
}

// Paper silhouette and all folds use one local coordinate system.
const paperGlow=new T.Group()
function foldLetter(){
 scene.add(letter);letter.position.set(-.977,1.61,-4.09)
 letter.rotation.set(0,1.36,.07)
 const w=.244*1.07,h=.162*.9
 const pt=([x,y])=>new T.Vector2((x/600-.5)*w,(.5-y/400)*h)
 const contour=[[40,26],[235,26],[566,15],[578,343],[563,344],[563,363],[40,363]]
 const c=document.createElement('canvas');c.width=1200;c.height=800
 const ctx=c.getContext('2d');ctx.scale(2,2)
 function layer(path,angle=0){
  const shape=new Path2D(path)
  ctx.save()
  ctx.shadowColor='#42230b66';ctx.shadowBlur=20;ctx.shadowOffsetY=10
  ctx.fillStyle='#fffbef';ctx.fill(shape);ctx.shadowColor='transparent'
  ctx.strokeStyle='#cebc9e';ctx.lineWidth=2;ctx.stroke(shape)
  ctx.clip(shape);ctx.rotate(angle)
  ctx.fillStyle='#aebed6'
  for(let y=30;y<400;y+=46)ctx.fillRect(0,y-1,600,2)
  ctx.fillStyle='#dc9090';ctx.fillRect(154,0,2.6,400)
  const edge=ctx.createLinearGradient(0,0,585,0)
  edge.addColorStop(0,'#6c432066');edge.addColorStop(.26,'#94663500');edge.addColorStop(1,'#cebfa126')
  ctx.fillStyle=edge;ctx.fillRect(0,0,600,420)
  ctx.restore()
 }
 layer('M55 32L566 15L578 343L62 364Z',-.035)
 layer('M40 26H563V363H40Z')
 layer('M40 26H563L560 101Q354 115 40 98Z',.013)
 layer('M40 276Q330 295 562 281L563 363H40Z',-.015)
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
 function write(){
  ctx.fillStyle='#39312b';ctx.font='67px Diary, cursive';ctx.fillText('For you',214,206)
  ctx.font='39px Diary, cursive';ctx.fillText('Katie',393,339)
  map.needsUpdate=true;dirty=true
 }
 document.fonts.load('67px Diary').then(write,write)
 const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,alphaTest:.5,side:T.DoubleSide}))
 mesh.userData.item=7;letter.add(mesh);pick.push(mesh)
 // Draw the glow in the same depth buffer as the frame. Only exposed edges shine.
 const points=contour.map(pt)
 letter.add(paperGlow);paperGlow.visible=false
 for(const [width,opacity] of [[.004,1],[.009,.4],[.016,.17]]){
  const material=new T.MeshBasicMaterial({color:0xfff1a8,side:T.DoubleSide,transparent:true,depthWrite:false,opacity})
  material.userData.strength=opacity
  const lines=new T.InstancedMesh(new T.PlaneGeometry(),material,points.length)
  points.forEach((a,i)=>{
   const b=points[(i+1)%points.length],d=b.clone().sub(a)
   lines.setMatrixAt(i,new T.Matrix4().makeRotationZ(d.angle()).scale(new V(d.length()+width*.3,width,1)).setPosition((a.x+b.x)/2,(a.y+b.y)/2,.0024))
  })
  paperGlow.add(lines)
 }
}

// Slim, muted ivory casing and soft contact shadows at the end of the hall.
function hallTrim(){
 const pieces=[],strip=document.createElement('canvas')
 strip.width=128;strip.height=2
 const ctx=strip.getContext('2d'),gradient=ctx.createLinearGradient(0,0,128,0)
 for(let j=0;j<=16;j++)gradient.addColorStop(j/16,'rgba(255,255,255,'+.34*(j/16)**3+')')
 ctx.fillStyle=gradient;ctx.fillRect(0,0,128,2)
 const shadow=new T.MeshBasicMaterial({color:0x331c0b,map:new T.CanvasTexture(strip),transparent:true,depthWrite:false})
 const plane=new T.PlaneGeometry(.44,3.49)
 for(const side of [-1,0,1]){
  const wall=new T.Matrix4().makeRotationY(-side*Math.PI/2).setPosition(side*1.03545,0,side?0:-8.12725)
  function box(x,y,z,w,h,d,color){
   pieces.push([new T.Matrix4().makeScale(w,h,d).setPosition(x,y,z).premultiply(wall),color])
  }
  for(const sign of side?[-side]:[-1,1]){
   const band=new T.Mesh(plane,shadow)
   band.position.set(sign*((side?8.127:1.035)-.22),1.89,.009)
   if(sign<0)band.rotation.z=Math.PI
   band.applyMatrix4(wall);band.renderOrder=2;scene.add(band)
  }
  if(!side){box(0,1.89,.003,2.07,3.5,.005,0xbfb389);continue}
  const [center,r,height]=side<0?[5.0209,.62,2.42]:[-3.9707,1.245,2.8]
  for(const [offset,width,depth,color] of [[.003,.106,.009,0xdacdb9],[-.04,.016,.024,0xeaddc8],[.046,.02,.018,0xae9f88]]){
   const x=r+offset,y=height+offset,z=.049+depth/2
   for(const sign of [-1,1])box(center+sign*x,y/2,z,width,y,depth,color)
   box(center,y,z,2*x+width,width,depth,color)
  }
 }
 // Kitchen walls, ordered clockwise. Reuse the hall corner falloff
 // and carry the stepped cornice around all four walls.
 const cx=-2.939,cz=-2.083,w=3.381,d=3.617
 for(const [x,z,angle,length] of [[cx,cz-d/2,0,w],[cx,cz+d/2,Math.PI,w],[cx-w/2,cz,Math.PI/2,d],[cx+w/2,cz,-Math.PI/2,d]]){
  const wall=new T.Matrix4().makeRotationY(angle).setPosition(x,0,z)
  function rail(u,y,v,width,height,depth,color){
   pieces.push([new T.Matrix4().makeScale(width,height,depth).setPosition(u,y,v).premultiply(wall),color])
  }
  for(const sign of [-1,1]){
   const band=new T.Mesh(plane,shadow)
   band.position.set(sign*(length/2-.22),1.89,.004)
   if(sign<0)band.rotation.z=Math.PI
   band.applyMatrix4(wall);band.renderOrder=2;scene.add(band)
  }
  for(const [y,h,depth,c] of [[3.627,.012,.016,0xb5a68f],[3.646,.027,.039,0xdacdb9],[3.665,.009,.044,0xbfae98],[3.684,.029,.059,0xeaddc8],[3.704,.012,.065,0xc7b79f],[3.726,.032,.081,0xeaddc8],[3.759,.034,.097,0xdacdb9]]){
   rail(0,y,depth/2,length,h,depth,c)
  }
  const doorway=angle===-Math.PI/2
  for(const [a,b] of doorway?[[-length/2,-.68],[.858,length/2]]:[[-length/2,length/2]]){
   rail((a+b)/2,.142,.017,b-a,.016,.034,0xeaddc8)
   rail((a+b)/2,.155,.009,b-a,.01,.018,0xb7a894)
  }
  if(doorway){
   for(const [offset,width,depth,color] of [[.003,.106,.009,0xdacdb9],[-.04,.016,.024,0xeaddc8],[.046,.02,.018,0xae9f88]]){
    const r=.696+offset,h=2.46+offset
    for(const sign of [-1,1])rail(.089+sign*r,h/2,.052+depth/2,width,h,depth,color)
    rail(.089,h,.052+depth/2,2*r+width,width,depth,color)
   }
  }
 }
 const trim=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial({roughness:.78}),pieces.length)
 pieces.forEach(([matrix,color],i)=>{trim.setMatrixAt(i,matrix);trim.setColorAt(i,new T.Color(color))})
 scene.add(trim)
}
