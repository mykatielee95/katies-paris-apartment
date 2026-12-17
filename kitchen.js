// One ceramic tile, repeated in world units on the existing kitchen floor.
function ceramicTile(){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=512
 const c=canvas.getContext('2d')
 c.fillStyle='#aaa59d';c.fillRect(0,0,512,512)
 c.fillStyle='#eeeae1';c.fillRect(3,3,506,506)
 c.translate(256,256);c.lineJoin='round'
 function motif(d,fill,stroke,w=4){
  const path=new Path2D(d)
  if(fill){c.fillStyle=fill;c.fill(path)}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke(path)}
 }
 const slate='#676b6a',bone='#f5f2e9',gray='#aaa9a2'
 for(let j=0;j<4;j++){
  c.rotate(Math.PI/2)
  motif('M-250 -250 L-122 -250 A128 128 0 0 1 -250 -122Z',slate)
  motif('M-250 -250 L-142 -250 A108 108 0 0 1 -250 -142Z',bone)
  motif('M-239 -239 Q-161 -247 -181 -181 Q-247 -161 -239 -239',gray,slate)
  motif('M0 -48 C-85 -126 -89 -213 0 -238 C89 -213 85 -126 0 -48Z',slate)
  motif('M0 -77 Q-88 -206 0 -207 Q88 -206 0 -77Z',bone)
  motif('M0 -110 Q-40 -177 0 -192 Q40 -177 0 -110Z',gray)
  motif('M-40 -40 C-110 -32 -175 -94 -125 -133 C-95 -155 -62 -113 -95 -98 C-113 -94 -116 -112 -109 -117 C-141 -89 -84 -46 -40 -61Z',slate)
  motif('M-151 -151 Q-127 -200 -93 -215 Q-95 -168 -151 -151 M-151 -151 Q-200 -127 -215 -93 Q-168 -95 -151 -151',gray)
  motif('M-25 -25 L-89 -88',null,slate,8)
 }
 for(const [r,col] of [[57,slate],[42,bone],[27,gray],[14,slate]]){
  c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.fillStyle=col;c.fill()
 }
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping
 map.repeat.set(14,15);map.anisotropy=Math.min(12,gl.capabilities.getMaxAnisotropy())
 return map
}
const hobShift=.435
const potCenter=new V(-3.28866+hobShift,1.068,-.7906)
function simmer(){
 const bubbles=new T.InstancedMesh(new T.SphereGeometry(1,12,8),new T.MeshStandardMaterial({color:0xffb45c,roughness:.24}),24)
 const ring=new T.InstancedMesh(new T.TorusGeometry(1,.052,5,22).rotateX(Math.PI/2),new T.MeshBasicMaterial({color:0xffce82,transparent:true,opacity:.64}),24)
 const temp=new T.Object3D(),surface=new T.Group()
 surface.position.copy(potCenter);surface.add(bubbles,ring);scene.add(surface)
 const mist=document.createElement('canvas');mist.width=mist.height=128
 const ctx=mist.getContext('2d'),gradient=ctx.createRadialGradient(64,64,0,64,64,63)
 gradient.addColorStop(0,'rgba(255,249,236,.95)');gradient.addColorStop(.45,'rgba(255,249,236,.4)');gradient.addColorStop(1,'rgba(255,249,236,0)')
 ctx.fillStyle=gradient;ctx.fillRect(0,0,128,128)
 const map=new T.CanvasTexture(mist)
 const wisps=Array.from({length:30},()=>{
  const sprite=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false}))
  surface.add(sprite);return sprite
 })
 const view=new V()
 let last=-1
 // The first render can be a distant view or a mirror pass.
 paint(0)
 return t=>{
  if(room<0||!paper.hidden||cam.position.distanceToSquared(potCenter)>36||t-last<.033)return false
  view.copy(potCenter).project(cam)
  if(view.z>1||Math.abs(view.x)>1.2||Math.abs(view.y)>1.6)return false
  paint(t);return true
 }
 function paint(t){
  last=t
  for(let i=0;i<24;i++){
   const u=(t*(.84+i%7*.085)+i*.618)%1,r=.035+.080*((i*.719)%1),a=i*2.4+t*.25
   temp.position.set(r*Math.sin(a),0,r*Math.cos(a))
   const size=.016*Math.max(0,Math.sin(Math.PI*Math.min(1,u/.64)))
   temp.scale.set(size,.78*size,size);temp.updateMatrix();bubbles.setMatrixAt(i,temp.matrix)
   const fade=Math.max(0,(u-.55)/.45),radius=.009+.012*fade
   temp.position.y=.001
   temp.scale.set(radius,.012*(1-fade),radius)
   if(!fade)temp.scale.setScalar(0)
   temp.updateMatrix();ring.setMatrixAt(i,temp.matrix)
  }
  bubbles.instanceMatrix.needsUpdate=ring.instanceMatrix.needsUpdate=true
  wisps.forEach((s,i)=>{
   const a=(i%3)*2.094, u=(t*(.55+.055*(i%3))+Math.floor(i/3)*.1+a)%1
   s.position.set(.073*Math.cos(a)+.044*Math.sin(a+u*7-t*1.6),.025+.40*u,.07*Math.sin(a)+.026*Math.cos(t*1.4+a-6*u))
   s.scale.set(.062+.095*u,.11+.14*u,1);s.material.opacity=.64*Math.sin(Math.PI*u)*(1-u*.62)
  })
 }
}

// Both courtyard windows use the same ironwork as the living room.
// Fit the bedroom assembly to the kitchen sill, preserving its depth.
function* courtyardWindows(parts){
 // Replace the original fridge, shelves, pantry and counter props in the exported scene.
 for(const [index,part] of parts.entries()){
  if((index>=293&&index<=304)||(index>=320&&index<=395)||(index>=447&&index<=485)||(index>=491&&index<=493))continue
  if(index>=500&&index<=520)continue // rebuilt radiator and pedal bin
  const [parent,id,m,spec,t]=part
  // Move hood, induction glass, rings and controls as one unit.
  if((index>=305&&index<=319)||(index>=396&&index<=405)){
   const moved=t.slice();moved[12]+=hobShift
   yield [parent,id,m,spec,moved];continue
  }
  // Replace the solid sink cabinet, slab and flat sink inserts.
  if(index===253||index===269||index===291||(index>=440&&index<=442))continue
  if(index>=443&&index<=446){
   const moved=t.slice()
   moved[12]=-3.915
   moved[14]=-.406-(t[14]+.8673)
   for(const axis of [0,2,4,6,8,10])moved[axis]*=-1
   yield [parent,id,m,spec,moved];continue
  }
  if(index>=486&&index<=490){const moved=t.slice();moved[12]+=.53;moved[13]+=.024;yield [parent,id,m,spec,moved];continue}
  if(m===34&&Math.abs(t[12]+5.0386)<.001&&t[14]>-3)continue
  yield part
  if(m>=34&&m<=38&&m!==35&&t[12]<-4.8&&t[12]>-5.2&&Math.abs(t[14]+6.0947)<1.1){
   const copy=t.slice(),ratio=1.44/1.56
   for(const axis of [2,6,10])copy[axis]*=ratio
   copy[13]+=.40
   copy[14]=(t[14]+6.0947)*ratio-2.0827
   yield [parent,id,m,spec,copy]
  }
 }
}

function kitchenDetails(){
 forestDoors()
 const mint=0x93bda6,red=0xaf2126,steel=0xc7caca,brass=0xbd8840,oak=0xb77541,cream=0xffefd1,dark=0x29221e
 const batches=new Map()
 function add(g,c,x,y,z,rz=0,rx=0){
  const metal=c===steel||c===brass, finish=metal?'metal':c===mint||c===red?'enamel':'matte'
  if(!batches.has(finish))batches.set(finish,{position:[],normal:[],color:[]})
  const b=batches.get(finish),col=new T.Color(c)
  g.rotateX(rx).rotateZ(rz).translate(x,y,z)
  const {position:p,normal:n}=g.attributes
  for(let j=0;j<(g.index?.count||p.count);j++){
   const k=g.index?g.index.getX(j):j
   b.position.push(p.getX(k),p.getY(k),p.getZ(k));b.normal.push(n.getX(k),n.getY(k),n.getZ(k));b.color.push(col.r,col.g,col.b)
  }
  g.dispose()
 }
 const box=(c,x,y,z,w,h,d,r=0,a=0)=>add(r?new RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d),c,x,y,z,a)
 const cyl=(c,x,y,z,r,h,b=r,a=0)=>add(new T.CylinderGeometry(r,b,h,24),c,x,y,z,a)
 const dot=(c,x,y,z,r)=>add(new T.SphereGeometry(r,14,10),c,x,y,z)
 const loop=(c,x,y,z,r,t)=>add(new T.TorusGeometry(r,t,8,28),c,x,y,z)
 // The window wall faces +X. Keep the bin beside the sink, clear of the fins.
 const radiatorPaint=0xb6b3a9, binPaint=0x78848a
 const bx=-4.329,bz=-1.285,iron=0x333634
 box(iron,bx,.029,bz,.266,.055,.268,.022)
 box(binPaint,bx,.251,bz,.293,.435,.282,.052)
 box(iron,bx,.466,bz,.287,.022,.28,.011)
 box(steel,bx,.486,bz,.303,.031,.293,.015)
 box(binPaint,bx,.502,bz,.279,.013,.269,.006)
 box(iron,bx-.148,.466,bz,.034,.082,.132,.012)
 box(steel,bx+.154,.041,bz,.102,.023,.127,.009,-.11)
 for(let i=-2;i<=2;i++)box(iron,bx+.17,.052,bz+i*.019,.048,.005,.008)
 box(steel,bx+.146,.377,bz,.006,.02,.059,.003)
 const rx=-4.44,rz=-2.13
 for(const y of [.164,.631]){
  add(new T.CylinderGeometry(.035,.035,1.01,24),0x807c70,rx,y,rz,0,Math.PI/2)
 }
 for(let j=-7;j<=7;j++){
  const z=rz+j*.065
  box(0xa19a8d,rx-.031,.397,z,.094,.508,.054,.026)
  box(radiatorPaint,rx+.025,.397,z,.124,.554,.052,.026)
  box(radiatorPaint,rx+.086,.397,z,.012,.449,.017,.006)
 }
 for(const side of [-1,1]){
  const z=rz+side*.536
  cyl(brass,rx,.085,z,.013,.17)
  cyl(iron,rx,.01,z,.03,.018)
  cyl(brass,rx,.166,z,.023,.05)
  add(new T.CylinderGeometry(.014,.014,.07,16),brass,rx,.166,z-side*.033,0,Math.PI/2)
  cyl(iron,rx,.204,z,.025,.037)
  cyl(brass,rx,.225,z,.019,.006)
 }
 // Soft contact shadows anchor the metalwork without additional lights.
 const shadeCanvas=document.createElement('canvas')
 shadeCanvas.width=shadeCanvas.height=128
 const shadeCtx=shadeCanvas.getContext('2d'),fade=shadeCtx.createRadialGradient(64,64,0,64,64,64)
 fade.addColorStop(0,'#2b2118aa');fade.addColorStop(.52,'#2b211862');fade.addColorStop(1,'#2b211800')
 shadeCtx.fillStyle=fade;shadeCtx.fillRect(0,0,128,128)
 const shadow=new T.MeshBasicMaterial({map:new T.CanvasTexture(shadeCanvas),transparent:true,depthWrite:false})
 for(const [x,y,z,w,h] of [[bx,.003,bz,.54,.53],[rx,.003,rz,.4,1.43],[-4.582,.4,rz,1.62,.98]]){
  const plane=new T.Mesh(new T.PlaneGeometry(w,h),shadow)
  if(y>.1)plane.rotation.y=Math.PI/2
  else plane.rotation.x=-Math.PI/2
  plane.position.set(x,y,z);scene.add(plane)
 }
 // A through-cut in the stone and an open cabinet below the bowl.
 const sx=-3.90,sz=-.68
 const slab=new T.Shape()
 slab.moveTo(-4.2008,-1.0207).lineTo(-1.7818,-1.0207).lineTo(-1.7818,-.2773).lineTo(-4.2008,-.2773).closePath()
 const cut=new T.Path()
 cut.moveTo(sx-.231,sz-.21).lineTo(sx-.231,sz+.21).lineTo(sx+.231,sz+.21).lineTo(sx+.231,sz-.21).closePath()
 slab.holes.push(cut)
 // World-aligned stone on both runs, including the rolled front edge.
 const stone=new T.MeshStandardMaterial({map:texture('marble'),color:0xfffbf2,roughness:.63,envMapIntensity:.12})
 function worktop(shape,front){
  const g=new T.ExtrudeGeometry(shape,{depth:.054,bevelEnabled:true,bevelSegments:4,bevelSize:.004,bevelThickness:.005,curveSegments:8})
  const {position,uv}=g.attributes
  for(let i=0;i<position.count;i++)uv.setXY(i,(position.getX(i)+4.22)/2.5,(position.getY(i)+position.getZ(i)+4)/1.8)
  g.rotateX(Math.PI/2).translate(0,.916,0)
  const surface=new T.Mesh(g,stone)
  surface.receiveShadow=surface.castShadow=true;scene.add(surface);pick.push(surface)
  box(0x433a30,-2.991,.853,front,2.39,.009,.012,.002)
 }
 worktop(slab,-1.012)
 const opposite=new T.Shape()
 opposite.moveTo(-4.2008,-3.8645).lineTo(-1.7818,-3.8645).lineTo(-1.7818,-3.1211).lineTo(-4.2008,-3.1211).closePath()
 worktop(opposite,-3.13)
 for(const [x,z,w,d] of [
  [-1.921,-.585,.31,.3],[-2.18,-.76,.38,.28],[-2.232,-.42,.44,.17],[-2.073,-.488,.44,.17],
  [-2.576,-.45,.175,.17],[-2.462,-.45,.175,.17],[-2.348,-.45,.175,.17],
  [-3.44,-3.51,.68,.68],[-2.68,-3.49,.57,.4],[-4,-3.57,.31,.31]
 ]){
  const plane=new T.Mesh(new T.PlaneGeometry(w,d),shadow)
  plane.rotation.x=-Math.PI/2;plane.position.set(x+.012,.922,z-.009);scene.add(plane)
 }
 for(const x of [-3.5872,-2.9972,-2.4072]){
  box(0x0c1012,x,.467,-1.002,.009,.763,.004)
  box(0x514b42,x,.467,-3.139,.009,.763,.004)
 }
 box(0x222728,-3.882,.368,-.649,.583,.594,.661)
 for(const side of [-1,1])box(0x222728,-3.882+side*.28,.762,-.649,.023,.194,.661)
 box(0x222728,-3.882,.762,-.967,.583,.194,.024)
 // Sweep the lip, inner walls and sloped floor down to the strainer.
 const profile=[
  [.264,.242,.052,.921,0x687175],[.26,.238,.05,.93,0xe8ebea],
  [.232,.211,.05,.93,0xabb5b9],[.22,.20,.047,.919,0x89979d],
  [.216,.196,.046,.90,0xb3bfc2],[.205,.185,.045,.76,0x627078],
  [.20,.18,.043,.745,0x536167],[.19,.17,.04,.736,0x68767b],
  [.17,.15,.036,.731,0x96a1a4],[.05,.05,.05,.718,0x748084]
 ]
 const verts=[],shades=[]
 let last
 for(const [w,d,r,y,color] of profile){
  const ring=[]
  for(let q=0;q<4;q++)for(let j=0;j<=10;j++){
   const a=(q+j/10)*Math.PI/2
   ring.push([sx+(q===0||q===3?w-r:r-w)+r*Math.cos(a),y,sz+(q<2?d-r:r-d)+r*Math.sin(a)])
  }
  const rgb=new T.Color(color).toArray()
  if(last)for(let k=0;k<ring.length;k++){
   const n=(k+1)%ring.length
   for(const v of [last.ring[k],ring[k],ring[n],last.ring[k],ring[n],last.ring[n]]){
    verts.push(...v);shades.push(...(v===ring[k]||v===ring[n]?rgb:last.rgb))
   }
  }
  last={ring,rgb}
 }
 const bowl=new T.BufferGeometry()
 bowl.setAttribute('position',new T.Float32BufferAttribute(verts,3))
 bowl.setAttribute('color',new T.Float32BufferAttribute(shades,3))
 bowl.computeVertexNormals()
 const sink=new T.Mesh(bowl,new T.MeshStandardMaterial({vertexColors:true,roughness:.36,metalness:.32,side:T.DoubleSide}))
 sink.receiveShadow=true;scene.add(sink);pick.push(sink)
 cyl(steel,sx,.717,sz,.052,.005)
 cyl(0x29343a,sx,.720,sz,.039,.002)
 cyl(steel,sx,.722,sz,.032,.003)
 for(let j=0;j<10;j++){
  const angle=j*Math.PI/5
  cyl(0x1b2225,sx+.022*Math.cos(angle),.724,sz+.022*Math.sin(angle),.0045,.002)
 }
 cyl(0x414949,sx,.724,sz,.008,.003)
 cyl(steel,-3.915,.929,-.406,.029,.018)
 // Cabinet carcass, shadow gaps and four satin metal edge pulls.
 box(0x3b5141,-3.0255,2.185,-.522,2.472,1.12,.504,.005)
 box(0x16271e,-3.0255,2.185,-.777,2.47,1.114,.009)
 for(let j=0;j<4;j++)box(steel,-3.953+j*.61832,1.638,-.823,.29,.014,.021,.005)
 // Two-door enamel icebox, recessed gasket and chrome pulls.
 box(dark,-1.46,.06,-3.51,.61,.11,.59,.025)
 box(mint,-1.46,.914,-3.57,.696,1.70,.63,.067)
 box(0x36554b,-1.46,.91,-3.26,.65,1.61,.054,.02)
 for(const [y,h,pull] of [[.39,.64,.57],[1.244,1.026,1.42]]){
  box(mint,-1.46,y,-3.197,.692,h,.146,.068)
  for(const x of [-1.72,-1.505])dot(steel,x,pull,-3.12,.023)
  box(steel,-1.613,pull,-3.09,.26,.028,.038,.013)
 }
 box(brass,-1.32,1.596,-3.12,.135,.026,.012,.006)
 for(let j=0;j<4;j++)box(cream,-1.36+j*.025,1.596,-3.112,.012,.013,.003)
 function herb(x,y,z,s){
  cyl(0xb95d39,x,y+.076*s,z,.095*s,.152*s,.068*s)
  cyl(0xdf8456,x,y+.14*s,z,.103*s,.031*s)
  cyl(dark,x,y+.156*s,z,.09*s,.006)
  for(let i=0;i<15;i++){
   const a=i*2.4,l=(.09+.035*(i%4))*s
   const tip=new V(Math.cos(a)*.116*s,l,Math.sin(a)*.116*s)
   const stem=new T.CylinderGeometry(.002,.003,tip.length(),5)
   stem.applyQuaternion(new T.Quaternion().setFromUnitVectors(new V(0,1,0),tip.clone().normalize()))
   add(stem,0x49713c,x+tip.x/2,y+.15*s+l/2,z+tip.z/2)
   add(new T.SphereGeometry(1,10,7).scale(.044*s,.018*s,.084*s).rotateY(1.57-a),[0x65823d,0x406632,0x829b46][i%3],x+tip.x,y+.15*s+l,z+tip.z,.36*Math.cos(a))
  }
 }
 herb(-1.5,1.768,-3.43,1.23);herb(-4,.922,-3.57,.91)
 // Edge-grained oak and pantry jars.
 for(let k=0;k<2;k++){
  const y=1.52+k*.405
  box(oak,-3.04,y,-3.725,2.08,.052,.357,.008)
  for(let j=0;j<6;j++)box(j%2?0x9f6037:0xc28653,-3.04,y-.02+j*.008,-3.545,2.065,.004,.002)
  for(const x of [-3.85,-2.25])box(brass,x,y-.09,-3.78,.029,.20,.04,0,-.0)
  for(let i=0;i<9;i++){
   const x=-3.93+i*.218,h=.128+.024*(i%3)+k*.054,z=-3.69,r=.072
   cyl(0xdbc6a5,x,y+.03+h/2,z,r,h)
   cyl([0xd69520,0x9c381e,0x66723b,0xe3ce98,0x774222,0xe6b24e,0xf8edd5,0xa45c27,0x664933][(i+4*k)%9],x,y+.02+h*.5,z,r+.001,h*.81)
   cyl(i%3?0x774225:brass,x,y+.04+h,z,r+.003,.028)
   box(cream,x,y+.02+h*.48,z+.074,.082,.048,.003)
   box(0x5a4438,x,y+.02+h*.48,z+.076,.046,.006,.002)
   box(0xe2cca0,x-.047,y+.03+h*.48,z+.057,.004,h*.65,.002)
  }
 }
 // Ruby espresso machine with steam wand, pressure dial, portafilter and cups.
 const x=-3.44,z=-3.51
 box(red,x,1.132,z-.091,.408,.416,.23,.056)
 box(red,x,1.26,z+.015,.424,.19,.402,.044)
 box(steel,x,.956,z,.43,.066,.437,.022)
 for(let j=0;j<11;j++)box(dark,x-.16+j*.032,.99,z+.125,.011,.003,.13)
 box(steel,x,1.254,z+.217,.348,.118,.013,.006)
 loop(brass,x,1.254,z+.23,.044,.007)
 box(dark,x,1.26,z+.232,.003,.034,.004,0,-.62)
 for(const off of [-.132,.132])dot(dark,x+off,1.251,z+.23,.022)
 cyl(steel,x,1.144,z+.107,.052,.055)
 box(dark,x+.074,1.13,z+.158,.184,.024,.034,.01,-.05)
 cyl(steel,x-.154,1.083,z+.118,.008,.147,.008,-.19)
 for(const [dx,y,dz] of [[0,1.036,.11],[-.092,1.4,0],[.09,1.4,0]]){
  cyl(cream,x+dx,y,z+dz,.057,.084,.039)
  cyl(0x562711,x+dx,y+.043,z+dz,.049,.002)
  loop(cream,x+dx+.058,y,z+dz,.024,.006)
 }
 box(cream,-2.68,1.038,-3.49,.347,.23,.235,.045)
 for(let j of [-1,1])box(dark,-2.68,1.153,-3.49+j*.046,.248,.006,.039,.003)
 box(steel,-2.68,.948,-3.49,.35,.03,.24,.012)
 dot(brass,-2.57,1.03,-3.368,.024)
 // Bottles beside the hob, plus a pair of boards, knives and a crock.
 for(let i=0;i<3;i++){
  const x=-2.576+i*.114,h=[.24,.185,.155][i],c=[0x51521f,0x6e2d14,0xb04022][i]
  cyl(c,x,.92+h/2,-.45,.044,h,.048)
  cyl(c,x,.945+h,-.45,.018,.05,.044)
  cyl(c,x,.998+h,-.45,.018,.063)
  cyl(brass,x,1.032+h,-.45,.021,.025)
  box(cream,x,.92+h*.51,-.497,.064,.079,.004)
 }
 for(let i=0;i<2;i++){
  const x=-2.232+i*.159,y=1.14-i*.055,z=-.42-i*.068,c=i?0xb06a37:0xd89d5e
  box(c,x,y,z,.285,2*(y-.92),.044,.021)
  box(c,x,y*2-.866,z,.064,.15,.042,.02)
  dot(dark,x,y*2-.828,z-.021,.011)
 }
 box(oak,-2.18,1.008,-.76,.204,.17,.155,.014)
 for(let j=0;j<3;j++){
  const x=-2.24+j*.061
  box(steel,x,1.126,-.76,.031,.079,.013)
  box(dark,x,1.217,-.76,.027,.129,.021,.01)
  for(let h of [1.18,1.24])dot(steel,x,h,-.772,.004)
 }
 cyl(cream,-1.921,1.02,-.585,.101,.2,.091)
 for(let h of [.967,1.074])cyl(0x355849,-1.921,h,-.585,.103,.014)
 for(let i=-2;i<=2;i++){
  const c=i===1?dark:oak,a=i*.19
  cyl(c,-1.921-i*.029,1.164,-.585+.024*i,.009,.295,.009,a)
  add(new T.SphereGeometry(1,14,10).scale(.032,.055,.013),c,-1.921-i*.058,1.303-.012*i*i,-.585+.024*i,a)
 }
 for(const [finish,b] of batches){
  const g=new T.BufferGeometry()
  for(const key in b)g.setAttribute(key,new T.Float32BufferAttribute(b[key],3))
  const obj=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:finish==='matte'?.73:.29,metalness:finish==='metal'?.65:.04}))
  obj.castShadow=obj.receiveShadow=true;scene.add(obj);pick.push(obj)
 }
}

// One continuous run of painted wood, with recessed panels and bevelled rails.
function forestDoors(){
 const grain=document.createElement('canvas')
 grain.width=512;grain.height=512
 const ctx=grain.getContext('2d')
 ctx.fillStyle='#f6f6f6';ctx.fillRect(0,0,512,512)
 for(let i=0;i<950;i++){
  const x=i*512/950
  ctx.strokeStyle=i%3?'rgba(74,72,61,.075)':'rgba(255,255,248,.48)'
  ctx.lineWidth=.3+.65*Math.sin(i*8.3)**2
  ctx.beginPath()
  for(let y=0;y<=512;y+=8)ctx.lineTo(x+Math.sin(x*.13+y*.018)*1.5+Math.sin(x*.73+y*.008),y)
  ctx.stroke()
 }
 const map=new T.CanvasTexture(grain)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=Math.min(8,gl.capabilities.getMaxAnisotropy())
 const pos=[],colors=[],uv=[]
 function vertex([x,y,z],color){
  pos.push(x,y,z);colors.push(...new T.Color(color).toArray())
  uv.push((-x-1.79)/2.48,(y-1.62)/1.14)
 }
 const profile=[
  [0,.775,0x1f3027],[0,.808,0x364d3c],[.005,.815,0x607961],
  [.009,.817,0x4a6451],[.055,.817,0x607961],[.059,.816,0x3a5142],
  [.067,.805,0x253d30],[.071,.803,0x354d3b],[.085,.803,0x49624e]
 ]
 for(let k=0;k<4;k++){
  const cx=-3.953+k*.61832
  function corners([inset,depth]){
   return [[1,-1],[-1,-1],[-1,1],[1,1]].map(([sx,sy])=>[cx+sx*(.302-inset),2.185+sy*(.553-inset),-depth])
  }
  for(let j=1;j<profile.length;j++){
   const a=corners(profile[j-1]),b=corners(profile[j])
   for(let i=0;i<4;i++){
    const n=(i+1)%4
    for(const v of [a[i],a[n],b[n],a[i],b[n],b[i]])vertex(v,j===8&&b.includes(v)?0x49624e:profile[j-1][2])
   }
  }
  const panel=corners(profile.at(-1))
  for(const i of [0,1,2,0,2,3])vertex(panel[i],0x49624e)
 }
 const g=new T.BufferGeometry()
 for(const [name,data,size] of [['position',pos,3],['color',colors,3],['uv',uv,2]])g.setAttribute(name,new T.Float32BufferAttribute(data,size))
 g.computeVertexNormals()
 const doors=new T.Mesh(g,new T.MeshStandardMaterial({map,vertexColors:true,roughness:.68,side:T.DoubleSide}))
 doors.castShadow=doors.receiveShadow=true;scene.add(doors);pick.push(doors)
}
