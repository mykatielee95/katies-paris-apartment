const rooms=[0,1,5,2], roomNames=['Entry','Living','Dining','Kitchen']
const labels=['Bike','Bread','Soup','Laptop','Book','Cat','Music','Letter']
const order=[0,1,4,3,2,5], views=[6,1,2,5,5,6]
const seen=new Set(), progress=document.querySelector('#stories'), nextButton=document.querySelector('#step')
let guided=-1
try{for(const i of JSON.parse(localStorage.getItem('katie.stories')||'[]'))if(order.includes(i))seen.add(i)}catch{}
function refreshStories(){
 progress.textContent='Stories '+seen.size+'/6'
 const next=order.find(i=>!seen.has(i))
 nextButton.textContent=next==null?'All six stories ✓':'Next: '+labels[next]+' →'
 nextButton.onclick=next==null?showStories:()=>guide(next)
}
function readStory(i){
 guided=-1
 if(!order.includes(i))return
 seen.add(i)
 try{localStorage.setItem('katie.stories',JSON.stringify([...seen]))}catch{}
 refreshStories()
}
function showStories(){
 photo=-1;paper.className='stories'
 noteBody.innerHTML='<h2>Things to discover</h2>'
 for(const i of order){
  const b=document.createElement('button')
  b.textContent=(seen.has(i)?'✓  ':'○  ')+notes[i][0]
  b.onclick=()=>guide(i)
  noteBody.append(b)
 }
 paper.hidden=false;noteBody.scrollTop=0;draw()
}
progress.onclick=showStories
refreshStories()
function lookAtItem([x,y,z]){
 const dx=x-cam.position.x,dz=z-cam.position.z
 yaw=target=Math.atan2(dx,-dz)
 pitch=tilt=Math.atan2(cam.position.y-y,Math.hypot(dx,dz))
}
function catView(){
 const point=new V(...items[5])
 let best=-1,score=Infinity
 for(const id of destinations){
  const origin=new V(pos[id][0],1.61,pos[id][1]), distance=origin.distanceTo(point)
  ray.set(origin,point.clone().sub(origin).normalize());ray.far=distance-.12
  if(ray.intersectObjects(pick,false).some(h=>h.object.userData.item!==5&&h.distance<distance-.32))continue
  const cost=Math.abs(distance-2.3)
  if(cost<score){best=id;score=cost}
 }
 if(best>=0)return best
 // No public line of sight (e.g. behind the bedroom wall).
 cat.position.set(-.566,0,-5.487);cat.rotation.set(0,0,0)
 trip=[];spot=null;setCatAction('sit',2);updateCat(0)
 return 6
}
function guide(i){
 go(i===5?catView():views[i])
 guided=i;lookAtItem(items[i]);draw()
}
const destinations=[0,1,5,2,6,8]
const livingThreshold=1.45
function drawNavigation(){
 const hide=room<0||!!choice||!paper.hidden
 for(const el of [nav,progress,nextButton])if(el.hidden!==hide)el.hidden=hide
 for(const el of markers.children)el.classList.toggle('guided',+el.dataset.id===guided)
}

const hint=document.querySelector('#walkHint')
let hinted=false,walk=null
function showWalkHint(){
 if(hinted)return
 hinted=true
 const touch=matchMedia('(pointer:coarse)').matches
 hint.textContent=(touch?'Tap':'Click')+' to move closer. Drag to look around.'
 hint.hidden=false
}
function stopWalking(){
 walk=null
 hint.hidden=true
}
// Capture control clicks before their handlers so closing the host note
// doesn't also dismiss the hint it has just revealed.
document.addEventListener('click',e=>{
 if(!tour.contains(e.target))stopWalking()
},true)
function safe(x,z){
 return z<-.2&&!(x<-.94&&z<-3.95)&&(grid[cell(x,z)]&1)
}
// Only steer through the doorway when the clicked surface is inside the living room.
// A waypoint just inside the jamb keeps the second leg clear of the sofa.
function enterLiving(p,hit){
 if(!hit||Math.abs(p.x)>1.1||p.z< -5.1||p.z> -2.7||hit.point.x<livingThreshold)return false
 const endX=Math.min(pos[1][0],hit.point.x-(hit.point.y<.12?0:.55))
 if(endX<livingThreshold)return false
 return passage(p,[[.92,-3.94],[endX,pos[1][1]]])
}
// Keep the route inside the public walkable area, even at the two offset jambs.
function clearWalk(a,b){
 const n=Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/(unit*.25))
 for(let j=0;j<=n;j++){
  const t=j/(n||1)
  if(!safe(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t))return false
 }
 return true
}
function passage(p,waypoints){
 const points=[new T.Vector2(p.x,p.z)]
 for(const [x,z] of waypoints){
  const from=points.at(-1),to=new T.Vector2(x,z)
  if(from.distanceTo(to)<.01)continue
  if(!clearWalk(from,to))return false
  points.push(to)
 }
 // Round the bends only where the complete curve stays clear of furniture.
 const line=[points[0]]
 for(let j=1;j<points.length-1;j++){
  const a=points[j-1],b=points[j],c=points[j+1]
  const r=Math.min(.78,a.distanceTo(b)*.45,b.distanceTo(c)*.45)
  const turn=new T.QuadraticBezierCurve(b.clone().lerp(a,r/b.distanceTo(a)),b,b.clone().lerp(c,r/b.distanceTo(c))).getPoints(12)
  if(turn.every((v,k)=>!k||clearWalk(turn[k-1],v)))line.push(...turn)
  else line.push(b)
 }
 line.push(points.at(-1))
 const route=[]
 let total=0
 for(let j=1;j<line.length;j++){
  const a=line[j-1],b=line[j],len=a.distanceTo(b)
  if(!len)continue
  route.push({x:a.x,z:a.y,dx:(b.x-a.x)/len,dz:(b.y-a.y)/len,start:total})
  total+=len
 }
 if(total<.06)return false
 guided=-1
 walk={route,distance:total,time:0,duration:Math.max(.35,total/1.65)}
 return true
}
function crossRooms(p,hit,dx,dz){
 const q=hit?.point
 const kitchen=p.x< -1.1&&p.z> -3.1
 const living=p.x>1.1
 const hall=[.17,-3.57],kitchenDoor=[-.42,-2.13],livingDoor=[1.64,-3.76]
 const throughKitchen=dx<-.08&&p.x>-.95&&Math.abs(p.z+(-.98-p.x)*dz/dx+2.04)<.76
 const jamb=q&&q.x>=-1.1&&q.x<-.72&&q.z> -2.99&&q.z< -1.17
 const intoKitchen=q?(q.x< -1.1&&q.z> -3.16&&q.z<.2)||(throughKitchen&&q.x< -1.1)||jamb:throughKitchen
 if(!kitchen&&intoKitchen){
  const x=q&&q.y<.12?T.MathUtils.clamp(q.x,-3.55,-1.21):-2.14
  const end=[x,q&&q.y<.12?T.MathUtils.clamp(q.z,-2.65,-1.49):-2.04]
  if(p.x>livingDoor[0]&&passage(p,[livingDoor,hall,kitchenDoor,end]))return true
  return passage(p,[end])||passage(p,[kitchenDoor,end])||passage(p,[hall,kitchenDoor,end])
 }
 if(kitchen&&((q&&q.x>-.8)||(!q&&dx>.45))){
  const toLiving=q?q.x>livingThreshold:dz<-.24
  const end=toLiving?[livingDoor,pos[1]]:[[.12,-2.27]]
  return passage(p,[kitchenDoor,...(toLiving?[hall]:[]),...end])||passage(p,[kitchenDoor,[.12,-2.27]])
 }
 // A click on the near edge of the living room opening means step into
 // the hall. It should not send the visitor all the way through a hidden room.
 if(living&&q&&dx<-.45&&q.x>=.94&&q.x<1.79&&q.z> -2.95&&q.z< -2.44&&q.y>.12){
  return passage(p,[hall])||passage(p,[livingDoor,hall])
 }
 if(living&&q&&q.x<.94&&q.z<-.3&&q.z> -5.85&&q.x> -1.1){
  const end=[.22,T.MathUtils.clamp(q.z,-4.6,-1.65)]
  return passage(p,[end])||passage(p,[livingDoor,hall,end])
 }
 return false
}
function walkToward(hit){
 const p=cam.position,v=ray.ray.direction
 const horizontal=Math.hypot(v.x,v.z)
 if(horizontal<.06)return
 const dx=v.x/horizontal,dz=v.z/horizontal
 const floor=hit&&hit.point.y<.12
 if(crossRooms(p,hit,dx,dz)||enterLiving(p,hit))return
 let limit=Math.min(4.5,hit?hit.distance*horizontal-(floor?0:.61):2.4)
 // Keep the first approach to the end wall level with the living-room doorway.
 // A deliberate second click can move in for a closer look.
 if(Math.abs(p.x)<1.1&&dz<-.5&&hit&&hit.point.z< -5.5&&Math.abs(hit.point.x)<1.12){
  const stop=p.z> -4.35?-4.64:-5.95
  limit=Math.min(limit,(stop-p.z)/dz)
 }
 // Trace in small increments. Never route behind the object or around a wall.
 let distance=0
 for(let d=unit/2;d<=limit;d+=unit/2){
  const x=p.x+dx*d,z=p.z+dz*d
  if(!safe(x,z)||!safe(x+dx*.24,z+dz*.24))break
  distance=d
 }
 if(distance<.06)return
 // Ease from half steps in close quarters to full reach across open space.
 distance*=.5+.5*smooth((distance-.75)/1.25)
 guided=-1
 walk={x:p.x,z:p.z,dx,dz,distance,time:0,duration:Math.max(.35,distance/1.55)}
}
function tickWalk(dt){
 const w=walk
 w.time+=dt
 const t=Math.min(1,w.time/w.duration)
 // Short acceleration and braking ramps with a steady walking speed between.
 const u=t<.16?t*t/.32:t>.84?.84-(1-t)**2/.32:t-.08
 const d=w.distance*u/.84
 const leg=w.route?w.route.findLast(segment=>segment.start<=d):w
 const along=d-(leg.start||0)
 cam.position.x=leg.x+leg.dx*along;cam.position.z=leg.z+leg.dz*along
 if(t===1)walk=null
}
