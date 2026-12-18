// Local coordinates in metres, facing +Z. Keep the skull and trunk rigid.
function makeShorthair(){
 const ball=new T.SphereGeometry(1,32,22)
 const grain=document.createElement('canvas')
 grain.width=grain.height=256
 const ctx=grain.getContext('2d')
 ctx.fillStyle='#eaeaea';ctx.fillRect(0,0,256,256)
 for(let i=0;i<29000;i++){
  ctx.fillStyle=Math.random()<.5?'#ffffff92':'#68686832'
  ctx.fillRect(Math.random()*256,Math.random()*256,.8,2+Math.random()*4)
 }
 const coat=new T.CanvasTexture(grain)
 coat.wrapS=coat.wrapT=T.RepeatWrapping;coat.repeat.set(3,1.5)
 const velvet=color=>new T.MeshStandardMaterial({color,map:coat,roughness:1})
 const blue=velvet(0x40434b),silver=velvet(0x50535b),light=velvet(0x757881),pink=velvet(0xb87f82)
 const solid=color=>new T.MeshBasicMaterial({color})
 const dark=solid(0x231a21)
 // Paint both pupils on the same shallow corneal surface to avoid parallax.
 const iris=document.createElement('canvas')
 iris.width=iris.height=192
 const pen=iris.getContext('2d'),honey=pen.createLinearGradient(0,0,0,192)
 honey.addColorStop(0,'#6b3517');honey.addColorStop(.65,'#e69737');honey.addColorStop(1,'#ffd783')
 function dot(x,y,w,h,fill){
  pen.fillStyle=fill;pen.beginPath();pen.ellipse(x,y,w,h,0,0,Math.PI*2);pen.fill()
 }
 pen.fillStyle='#241923';pen.fillRect(0,0,192,192)
 dot(96,98,87,86,honey);dot(96,93,51,64,'#211820')
 dot(71,50,16,16,'#fffaf3');dot(128,121,5,5,'#ffefcc')
 const eyeMap=new T.CanvasTexture(iris);eyeMap.colorSpace=T.SRGBColorSpace
 const eyePaint=new T.MeshBasicMaterial({map:eyeMap})
 const lens=new T.CircleGeometry(1,48)
 function add(parent,obj,x,y,z){
  parent.add(obj);obj.position.set(x,y,z)
  return obj
 }
 const group=(p,x=0,y=0,z=0)=>add(p,new T.Group(),x,y,z)
 function oval(p,m,x,y,z,w,h,d,geometry=ball){
  const obj=add(p,new T.Mesh(geometry,m),x,y,z)
  obj.scale.set(w,h,d)
  return obj
 }
 function line(p,m,r,...pts){
  const curve=new T.CatmullRomCurve3(pts.map(a=>new V(...a)))
  return oval(p,m,0,0,0,1,1,1,new T.TubeGeometry(curve,10,r,5,false))
 }
 const root=group(cat),body=group(root),head=group(root)
 oval(body,blue,0,0,0,.149,.145,.237)

 const skull=ball.clone(),points=skull.attributes.position
 // Widen the lower face continuously instead of attaching two cheek balls.
 for(let i=0;i<points.count;i++){
  const y=points.getY(i)
  points.setX(i,points.getX(i)*(1+.115*Math.exp(-10*(y+.35)**2)))
 }
 skull.computeVertexNormals()
 oval(head,blue,0,0,0,.147,.126,.126,skull)
 const ears=[],eyes=[],legs=[]
 for(const side of [-1,1]){
  const ear=group(head,side*.091,.074,.001)
  ears.push(ear)
  // Rounded, tapered pinnae with a recessed rose lining.
  const shape=new T.LatheGeometry([[0,-.036],[.055,-.01],[.049,.019],[.027,.062],[.012,.081],[0,.085]].map(a=>new T.Vector2(...a)),24)
  oval(ear,blue,0,0,0,1,1,.68,shape)
  oval(ear,pink,0,.004,.014,.69,.81,.51,shape)

  const eye=group(head,.058*side,.012,.113)
  eyes.push(eye);eye.rotation.y=side*.12
  oval(eye,dark,0,0,0,.031,.032,.009)
  oval(eye,eyePaint,0,0,.0092,.031,.032,1,lens)
  oval(head,light,side*.022,-.037,.114,.036,.029,.024)
  line(head,dark,.0015,[0,-.034,.142],[side*.012,-.044,.14],[side*.023,-.042,.14])
  for(let n=0;n<3;n++)line(head,light,.00085,[.042*side,-.03-n*.007,.137],[.102*side,-.025-n*.013,.143],[.18*side,-.022-n*.023,.12])
  for(const front of [true,false]){
   // One deformable surface from shoulder through ankle and toes.
   const limb=oval(root,blue,0,0,0,1,1,1,new T.SphereGeometry(1,20,24))
   legs.push({side,front,limb})
  }
 }
 oval(head,pink,0,-.023,.143,.018,.012,.01)

 // A continuous swept tube avoids visible rings when the tail bends.
 const tailPath=new T.CatmullRomCurve3(Array.from({length:6},(_,i)=>new V(0,i*.08,0)))
 const tail=oval(root,blue,0,0,0,1,1,1,new T.TubeGeometry(tailPath,24,.04,12,false))
 const tip=oval(root,blue,0,0,0,.04,.04,.04)
 const tangent=new V(),normal=new V(),binormal=new V(),center=new V(),radial=new V()
 function curveTail(){
  const g=tail.geometry,{position,normal:n}=g.attributes
  normal.set(1,0,0)
  for(let i=0;i<=24;i++){
   tailPath.getPoint(i/24,center);tailPath.getTangent(i/24,tangent)
   binormal.crossVectors(tangent,normal).normalize()
   normal.crossVectors(binormal,tangent).normalize()
   for(let j=0;j<=12;j++){
    const a=-j*PI/6,k=13*i+j
    radial.copy(normal).multiplyScalar(cos(a)).addScaledVector(binormal,sin(a))
    n.setXYZ(k,radial.x,radial.y,radial.z)
    radial.multiplyScalar(.04+.005*sin(i*PI/24)).add(center)
    position.setXYZ(k,radial.x,radial.y,radial.z)
   }
  }
  tip.position.copy(center)
  position.needsUpdate=n.needsUpdate=true;g.computeBoundingSphere()
 }
 root.traverse(o=>{if(o.isMesh){o.userData.item=5;pick.push(o)}})
 const yarn=group(root)
 oval(yarn,solid(0xb54436),0,0,0,.049,.049,.049)
 for(let i=0;i<5;i++){
  const strand=add(yarn,new T.Mesh(new T.TorusGeometry(.049,.002,6,32),solid(0xf69675)),0,0,0)
  strand.rotation.set(i*.54,i*.92,0)
 }
 yarn.visible=false
 let clock=0,sit=1,stride=0,attention=0,curiosity=0,watch=0
 function legShape(limb,hip,knee,paw,front){
  const g=limb.geometry,pos=g.attributes.position
  const top=hip.y+(front?.049:.064),bottom=paw.y-.03
  for(let i=0;i<=24;i++){
   const t=i/24,u=(1-Math.cos(Math.PI*t))/2
   const y=top+(bottom-top)*u
   const bend=T.MathUtils.clamp((hip.y-y)/Math.max(.05,hip.y-paw.y),0,1)
   const toe=Math.exp(-((y-paw.y)**2)/.00068)
   const z=(1-bend)**2*hip.z+2*bend*(1-bend)*knee.z+bend*bend*paw.z+.014*toe
   const r=(.034+(front?.018:.042)*(1-u)+.005*toe)*
    Math.sqrt(Math.max(0,1-Math.max(0,1-(top-y)/.055,1-(y-bottom)/.03)**2))
   for(let j=0;j<=20;j++){
    const a=j*Math.PI/10
    pos.setXYZ(i*21+j,hip.x-r*Math.cos(a),y,z+r*(1+.3*toe)*Math.sin(a))
   }
  }
  pos.needsUpdate=true;g.computeVertexNormals();g.computeBoundingSphere()
 }
 const {sin,cos,PI}=Math
 return function pose(dt){
  clock+=dt
  const blend=dt?1-Math.exp(-dt*(catReading?7:11)):1
  const phaseTime=playMotion?(performance.now()-playMotion.start)/playMotion.duration:1
  const pulse=phaseTime<1?sin(PI*phaseTime)**2:0
  const pet=playMotion?.type==='pet'?pulse:0
  const chase=playMotion?.type==='play'?pulse:0
  yarn.visible=chase>0
  const swing=sin(phaseTime*PI*4)
  if(yarn.visible){
   yarn.position.set(.17*swing,.05+.045*Math.abs(swing),.265)
   yarn.rotation.z=-3*swing;yarn.scale.setScalar(Math.min(1,chase*10))
  }
  const walking=action==='walk'&&guided!==5&&!choice&&paper.hidden
  sit+=(Number(action==='sit'||action==='perched')-sit)*blend
  stride+=(Number(walking)-stride)*blend
  const air=action==='up'||action==='down'
  const flight=air?sin(PI*T.MathUtils.clamp(timer/(spot.height>.6?.74:.59),0,1)):0
  const bend=action==='prepare'||action==='turn'?Math.max(0,1-timer/.22):action==='land'||action==='floor'?sin(PI*timer/.22):0
  const bounce=.007*stride*cos(steps*2)+.003*sin(clock*3)
  body.position.set(.008*stride*sin(steps),.202+bounce-.055*bend,-.033*sit)
  body.rotation.x=-.61*sit
  head.position.set(body.position.x,.284+.091*sit+bounce*.55-.055*bend,.196-.099*sit)
  const look=Math.atan2(cam.position.x-cat.position.x,cam.position.z-cat.position.z)-cat.rotation.y
  attention+=((1-stride)*T.MathUtils.clamp(Math.atan2(sin(look),cos(look)),-.68,.68)-attention)*blend
  const engaged=catReading&&!air
  watch+=(Number(engaged)-watch)*blend
  curiosity=engaged?curiosity+dt:0
  const distance=Math.hypot(cam.position.x-cat.position.x,cam.position.z-cat.position.z)
  const gaze=Math.atan2(cam.position.y-cat.position.y-head.position.y,Math.max(.1,distance-head.position.z))
  const tipPhase=curiosity%5.6
  const cock=tipPhase>1.8&&tipPhase<3.7?sin(PI*(tipPhase-1.8)/1.9)**2:0
  const roll=reduced.matches?0:.245*(Math.floor(curiosity/5.6)%2?-1:1)*cock
  head.rotation.set(T.MathUtils.lerp(-.15-.16*sit, -Math.min(1.12,gaze),watch)+.022*sin(clock*2.3),
   attention+.09*sin(clock*1.8)*(1-watch),T.MathUtils.lerp(.045*sin(clock*1.5),roll,watch),'YXZ')
  head.rotation.x+=.42*chase-.17*pet
  head.rotation.z+=.26*pet*sin(phaseTime*PI*3)
  head.rotation.y+=.55*chase*swing
  for(let i=0;i<2;i++){
   eyes[i].scale.y=1-.97*Math.pow(Math.max(0,cos(clock*1.59+.28*sin(clock*.95))),74)
   eyes[i].scale.y*=1-.96*Math.min(1,pet*3)
   ears[i].rotation.z=(i?1:-1)*(-.36+.23*Math.pow(Math.max(0,cos(clock*2+i)),32))
  }
  for(const {side,front,limb} of legs){
   const phase=steps+(side===1?PI:0)+(front?0:1.38)
   const x=side*(front?.056:.075),z=front?.133-.033*sit:-.136
   const hip=new V(x,.202+bounce-.05*bend-(front?0:.09*sit),z)
   const paw=new V(x,.031+.047*stride*Math.max(0,sin(phase))+.07*flight,z+.084*stride*cos(phase)+(front?.095:-.105)*flight+(front?.008:.102)*sit)
   if(front&&chase&&side*swing>=0){
    const reach=chase*Math.abs(swing)
    paw.y+=.092*reach;paw.z+=.12*reach;paw.x+=side*.066*reach
   }
   const joint=new V(x,(hip.y+paw.y)*.5,hip.z+(front?-.02:.049)*(1+bend)+.28*(paw.z-z))
   legShape(limb,hip,joint,paw,front)
  }
  const sway=sin(clock*2)*.09
  const [a,b,c,d,e,f]=tailPath.points
  a.set(0,.225-.115*sit-.05*bend,-.171)
  b.set(.015+.072*sit,.292-.217*sit,-.259)
  c.set(.02+.16*sit,.389-.335*sit,-.301+.091*sit)
  d.set(sway*.55+.19*sit,.481-.43*sit,-.315+.195*sit)
  e.set(sway+.191*sit,.535-.484*sit,-.283+.265*sit)
  f.set(sway+.171*sit,.526-.475*sit,-.225+.29*sit)
  curveTail()
 }
}
