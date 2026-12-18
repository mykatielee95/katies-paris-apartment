const $=s=>document.querySelector(s), tour=$('#tour'),cube=$('#cube'),nav=$('nav'),markers=$('#markers'),paper=$('#paper'),promptBox=$('#prompt'),music=$('#music')
const pos=[[.047,-2.91],[2.183,-3.894],[-1.546,-1.947],[-1.593,-5.039],[3.398,-5.387],[4.897,-3.168],[-.118,-4.661],[4.543,-3.959],[.047,-1.711]]
const items=[[.684,.81,-6.93],[4.622,.709,-5.686],[potCenter.x,1.119,potCenter.z],[3.635,1.061,-1.548],[4.53,.898,-1.73],[-.547,.33,-5.409],[deckCenter.x,deckCenter.y+.15,deckCenter.z],[-.973,1.61,-4.11]]
const angles=[-.97,1.54,-1.68,-1.10,2.05,3.46,.33,1.54,-.15],pitches=[.247,.22,.26,.23,.55,.24,.48,.32,.22]
const covers=[null,null,'i-had-it-so-i-made-it.png',null,'photos/pisellino.jpg','neighbor-cat.png']
let room=-1,yaw=0,pitch=0,target=0,tilt=0,drag=null,choice=null,playing=false,player,phase=0,photo=-1
const musicQuestion='Would you like some music while you explore?'
let inviting=false,starting=false,startTimer
const reduced=matchMedia('(prefers-reduced-motion: reduce)')

const glint=$('#glint')
function ask(msg,yes,no=()=>{},placement='bottom'){
 promptBox.dataset.placement=placement
 choice=b=>{
  delete promptBox.dataset.placement;inviting=false;glint.hidden=true;paperGlow.visible=false
  choice=null;promptBox.replaceChildren();(b?yes:no)();draw()
 }
 const lines=msg.split('<br>')
 lines.forEach((text,i)=>{
  const line=document.createElement('div');line.textContent=text
  line.style.animationDelay=i*215+'ms';promptBox.append(line)
 })
 const answers=document.createElement('div')
 answers.style.animationDelay=lines.length*215+'ms'
 for(const label of ['Yes','No']){
  const button=document.createElement('button');button.textContent=label
  button.onclick=()=>choice(label==='Yes');answers.append(button)
 }
 promptBox.append(answers)
}
const wait=t=>new Promise(r=>setTimeout(r,t))
roomNames.forEach((name,i)=>{let b=document.createElement('button');b.textContent=i+1+' '+name;b.onclick=()=>go(rooms[i]);nav.append(b)})
const noteBody=$('#noteBody')
// Keep the last ruled line and perforation whole as images and fonts load.
new ResizeObserver(()=>{
 if(paper.hidden)return
 const row=parseFloat(getComputedStyle(paper).lineHeight)
 const rows=Math.ceil(noteBody.getBoundingClientRect().height/row)
 paper.style.height=rows*row+'px'
}).observe(noteBody)
let album=7, albumScroll=0
let visit
function focusStory(id){
 stopWalking();keys.clear();target=yaw;tilt=pitch
 const panel=paper
 const focus=new V(...items[id])
 const point=focus.clone().project(cam)
 const portrait=innerWidth<=760&&innerHeight>=innerWidth
 const dx=focus.x-cam.position.x,dz=focus.z-cam.position.z
 const bearing=Math.atan2(dx,-dz)-yaw
 const elevation=Math.atan2(cam.position.y-focus.y,Math.hypot(dx,dz))-pitch
 // Only pan as far as necessary to leave room for the note.
 const rail=Math.max(.07,Math.min(.28,innerWidth/innerHeight*.16))
 const margin=Math.atan(rail*Math.tan(cam.fov*Math.PI/360)*cam.aspect)
 const pan=portrait?Math.atan2(Math.sin(bearing),Math.cos(bearing))*.7:
  point.x<-.38?-.055:Math.max(.04,Math.atan2(Math.sin(bearing),Math.cos(bearing))+margin)
 const nod=portrait?elevation+.31:T.MathUtils.clamp(elevation-.035,-.09,.09)
 visit={id,yaw,pitch,time:0,pan,nod,panel,ready:true}
 panel.classList.add('itemVisit')
 panel.style.opacity='0'
 centerNote()
}
// Use the settled view so the paper stays still while the camera eases in.
function centerNote(){
 if(!visit?.ready||innerWidth<=760&&innerHeight>=innerWidth)return
 const {id,yaw,pitch,pan,nod}=visit
 const lens=cam.clone(false)
 lens.rotation.set(-pitch-nod,-yaw-pan,0,'YXZ')
 lens.updateMatrixWorld()
 const [x,y,z]=id===5?[cat.position.x,cat.position.y+.3,cat.position.z]:items[id]
 const [w,h,d]=extents[id]
 const left=paper.classList.contains('onLeft')
 let edge=0
 for(const a of [-w,w])for(const b of [-h,h])for(const c of [-d,d]){
  const p=new V(x+a,y+b,z+c).project(lens)
  if(p.z<1)edge=Math.max(edge,(1+(left?-p.x:p.x))/2)
 }
 const center=Math.min((1+edge)/2,.96-paper.offsetWidth/(2*innerWidth))
 paper.style.setProperty('--paper-x',(left?1-center:center)*100+'%')
}
function frameStory(dt){
 const v=visit
 v.time+=dt
 const u=reduced.matches?1:smooth(v.time/(.62+Math.min(.55,Math.abs(v.pan)*.5)))
 yaw=target=v.yaw+v.pan*u
 pitch=tilt=v.pitch+v.nod*u
 v.panel.style.opacity=String(reduced.matches?1:smooth((u-.28)/.72))
 dirty=true
}
function finishVisit(){
 if(!visit)return
 visit.panel?.classList.remove('itemVisit')
 visit.panel?.style.removeProperty('opacity')
 if(catReading)endPlay()
 catReading=false
 target=visit.yaw;tilt=visit.pitch
 visit=null
 paper.style.removeProperty('opacity')
 if(album===5&&(action==='sit'||action==='perched'))timer=.3
}
function frameCat(dt){
 if(action==='up'||action==='down')return
 if(!visit.ready){
  // Leave the camera at the click position. Fit the note around the cat.
  const c=cat.position,dx=c.x-cam.position.x,dz=c.z-cam.position.z
  const point=new V(c.x,c.y+.35,c.z).project(cam)
  const side=point.x>.045?1:-1,vertical=point.y<-.035?-1:1
  paper.classList.toggle('onLeft',side>0)
  paper.classList.toggle('above',vertical<0)
  const portrait=innerWidth<=760&&innerHeight>=innerWidth
  const bearing=Math.atan2(dx,-dz)-yaw
  const elevation=Math.atan2(cam.position.y-c.y-.35,Math.hypot(dx,dz))-pitch
  visit.pan=T.MathUtils.clamp(Math.atan2(Math.sin(bearing),Math.cos(bearing))-side*(portrait?0:.24),-.085,.085)
  visit.nod=T.MathUtils.clamp(elevation+vertical*(portrait?.29:0),-.07,.07)
  visit.ready=true
  centerNote()
 }
 visit.time+=dt
 const u=reduced.matches?0:smooth((visit.time-.08)/.68)
 yaw=target=visit.yaw+visit.pan*u
 pitch=tilt=visit.pitch+visit.nod*u
 paper.style.opacity=reduced.matches?'1':String(smooth((visit.time-.18)/.44))
}
function closeNote(){if(photo>=0){const old=visit;note(album);visit=old;paper.style.opacity="1";noteBody.scrollTop=albumScroll;return};finishVisit();paper.hidden=true;if(paper.classList.contains("big"))showWalkHint();draw()}
const photos=['Living room','Dining room','Kitchen','Bedroom'],src=i=>'photos/IMG_'+[2156,2159,2160,2161][i]+'.jpg'
const workouts=['On the way to a workout','At the studio','Central Park','Kyoto morning run','Rome morning run']
const workoutSrc=i=>'photos/'+['walk.jpg','studio.jpg','runners.jpg','kyoto.png','rome.png'][i]
function gallery(i){
 if(photo<0)albumScroll=noteBody.scrollTop
 const titles=album===0?workouts:photos, file=album===0?workoutSrc:src
 photo=(i+titles.length)%titles.length;noteBody.innerHTML='<img class="photo" src="'+file(photo)+'" alt="'+titles[photo]+'"><div class="row"><button aria-label="Previous" onclick="gallery(photo-1)">←</button>'+titles[photo]+'<button aria-label="Next" onclick="gallery(photo+1)">→</button></div>';noteBody.scrollTop=0}
function note(i,intro=false){if(choice)return;if(i===6){ask(music.hidden?musicQuestion:'Would you like to stop the music?',()=>music.hidden?play():stopMusic());draw();return}
readStory(i)
if(i===5){
 stopWalking();keys.clear();target=yaw;tilt=pitch
 visit={id:5,yaw,pitch,time:0,ready:false}
 catReading=true
 paper.style.opacity='0'
}
photo=-1;let big=i===7,[title,text,label,url,question,mapUrl]=notes[big?6:i],pic=covers[i]?'<img src="'+covers[i]+'" alt="'+title+'">':''
album=i
if(i===0||i===1){
 const food=i===1
 paper.className=food?'food':'workout'
 const media=food
  ? '<a class="seoul" href="'+mapUrl+'" target="_blank" rel="noopener"><img src="photos/seoul.jpg" alt="Explore my Seoul food map ↗"></a>'
  : '<div class="fitness">'+workouts.map((caption,j)=>'<button onclick="gallery('+j+')"><img src="'+workoutSrc(j)+'" alt="'+caption+'"></button>').join('')+'</div>'
 const link='<a href="'+url+'" target="_blank" rel="noopener"><strong>'+label+'</strong></a>'
 noteBody.innerHTML='<h2>'+title+'</h2>'+text.replaceAll('\n','<br>')+media+question+(food?'<div class="beli">'+link+' <small><em>(Mobile only)</em></small></div>':link)
 paper.hidden=false;noteBody.scrollTop=0;focusStory(i);draw();return
}
paper.className=big?'big':i===5?'catVisit':'';noteBody.innerHTML=(big?title.replaceAll('\n','<br>')+'<div class="gallery">'+photos.map((p,j)=>'<button onclick="gallery('+j+')"><img src="'+src(j)+'">'+p+'</button>').join('')+'</div>':'<h2>'+title+'</h2>'+text.replaceAll('\n','<br>')+(i===4?'<a class="reading" rel="noopener" target="_blank" href="'+url+'">'+pic+'</a>'+question:'')+'<br><br>'+(url?'<a rel="noopener" target="_blank" href="'+url+'">'+(i===3||i===4?'<strong>'+label+'</strong>':label)+ (i===4?'':pic)+'</a>':pic));paper.hidden=false;noteBody.scrollTop=0;if(i===5)catClub();else if(!intro)focusStory(i);draw()}
function warm(){if(window.YT||$('#api'))return;let s=document.createElement('script');s.id='api';s.src='https://www.youtube.com/iframe_api';document.head.append(s)}
window.onYouTubeIframeAPIReady=()=>{player=new YT.Player('player',{width:200,height:200,videoId:'dmblnzE5qik',playerVars:{origin:location.origin,playsinline:1,controls:1},events:{onReady:e=>{if(!music.hidden)e.target.playVideo()},onStateChange:e=>{
 playing=!music.hidden&&e.data===1
 if([0,1,2].includes(e.data)){starting=false;clearTimeout(startTimer)}
 if(playing){$('#player').hidden=false;$('#fallback')?.remove()}
 draw()
},onAutoplayBlocked:()=>{starting=false;draw()},onError:fallback}})}
function fallback(){clearTimeout(startTimer);starting=playing=false;draw();if(music.hidden)return;$('#player').hidden=true;let a=document.createElement('a');a.href='https://www.youtube.com/watch?v=dmblnzE5qik';a.target='_blank';a.rel='noopener';a.textContent='Open YouTube ↗';a.id='fallback';if(!$('#fallback'))music.append(a)}
function play(){
 music.hidden=false;starting=true;player?.playVideo?.();warm()
 $('#player').hidden=false;$('#fallback')?.remove()
 clearTimeout(startTimer)
 startTimer=setTimeout(()=>{starting=false;if((player?.getPlayerState?.()??-1)===-1)fallback();draw()},4000)
 draw()
}
function stopMusic(){clearTimeout(startTimer);music.hidden=true;starting=playing=false;player?.stopVideo?.();draw()}
$('#stop').onclick=stopMusic
let keys=new Set(),f=600,ready=false,prev=0,opened=0
const markerRay=new T.Raycaster(),ray=new T.Raycaster(),vec=new V()
function entryLens(amount){
 cam.fov=cam.aspect<1?84:68+amount*10
 cam.updateProjectionMatrix()
 f=innerHeight/2/Math.tan(cam.fov*Math.PI/360)
}
function resize(){dirty=true;gl.setPixelRatio(pixelRatio());cam.aspect=innerWidth/innerHeight;entryLens(room===0?1:0);gl.setSize(innerWidth,innerHeight);centerNote()}
onresize=resize
function entryYaw(){return cam.aspect<.75?-.95:angles[0]}
function go(i){
 if(choice||!ready||!destinations.includes(i))return
 finishVisit();stopWalking();guided=-1;drag=null;keys.clear();paper.hidden=true;photo=-1;room=i;entryLens(i===0?1:0);nav.hidden=false;opened=1
 cam.position.set(pos[i][0],1.61,pos[i][1]);yaw=target=i===0?entryYaw():cam.aspect<.75&&i===1?1.29:angles[i];pitch=tilt=pitches[i]
 if(cam.aspect<1&&i!==0)lookAtItem(i===1?items[1]:i===5?[4.12,1.08,-1.65]:i===2?items[2]:i===6?items[0]:items[6])
 if(!reduced.matches)tour.animate([{opacity:.65},{opacity:1}],{duration:240})
 Array.from(nav.children).forEach((el,k)=>el.classList.toggle('active',rooms[k]===([6,8].includes(i)?0:i)))
 draw()
}
for(let id of items.keys()){let b=document.createElement('button');b.className='mark';b.hidden=true;b.dataset.id=id;b.ariaLabel=notes[id]?.[0]?.slice(0,30)||'Host note';if(id===6)b.ariaLabel='Turntable';b.innerHTML=labels[id]+'<svg width="74" height="52" viewBox="0 0 74 52" fill="none" stroke="white" stroke-width="2"><path d="M2 46Q40 45 47 23M13 36L2 46 15 51"/><g transform="rotate(-25 55 15)"><rect x="46" y="2" width="18" height="26" rx="9"/><path d="M46 13H64M55 2V13"/></g></svg>';b.onclick=()=>note(id);markers.append(b)}
// Probe the centre first, then exposed portions at doorways and screen edges.
const extents=[[.09,.36,.53],[.21,.06,.12],[.125,.055,.125],[.18,.115,.14],[.09,.045,.11],[.105,.115,.105],[.15,.065,.23],[.01,.045,.075]]
const probes=[[0,0,0],[0,-1,0],[1,0,0],[-1,0,0],[0,0,1],[0,0,-1],[0,1,0]]
function exposedPoint(i){
 const [x,y,z]=items[i], [w,h,d]=extents[i]
 for(const [a,b,c] of probes){
  const p=vec.set(x+a*w,y+b*h,z+c*d)
  const dist=p.distanceTo(cam.position)
  p.project(cam)
  if(p.z>1||p.z<0||Math.abs(p.x)>1||Math.abs(p.y)>1)continue
  markerRay.setFromCamera(p,cam);markerRay.far=dist-.035
  if(!markerRay.intersectObjects(blockers,false).length)return p
 }
}
function draw(){
 dirty=true
 cam.rotation.set(-pitch,-yaw,0,'YXZ');cam.updateMatrixWorld()
 if(inviting){
  const corner=letter.localToWorld(vec.set(.118,.091,0)).project(cam)
  glint.style.left=(corner.x+1)*innerWidth/2+'px';glint.style.top=(1-corner.y)*innerHeight/2+'px'
  glint.hidden=false;paperGlow.visible=true
 }
 const placed=[]
 for(let el of markers.children){
  let i=+el.dataset.id
  const p=room>=0&&paper.hidden&&!choice&&exposedPoint(i)
  if(!p){el.hidden=true;continue}
  const screenX=(p.x+1)*innerWidth/2
  const markerY=(1-p.y)*innerHeight/2
  const neighbor=i===4?3:i===3?4:-1
  const preferLeft=neighbor>=0&&screenX<(vec.fromArray(items[neighbor]).project(cam).x+1)*innerWidth/2
  let best,score=Infinity
  for(const below of [false,true])for(const flip of [preferLeft,!preferLeft]){
   const x=flip?screenX-88:screenX-4,y=below?markerY-5:markerY-85
   const overflow=Math.max(0,-x-4,x+88-innerWidth,-y,y+90-innerHeight)
   const overlap=placed.reduce((sum,q)=>sum+Math.max(0,92-Math.abs(q.x-x))*Math.max(0,90-Math.abs(q.y-y)),0)
   const cost=overflow*100+overlap+(below?450:0)
   if(cost<score){score=cost;best={x,y,flip,below}}
  }
  placed.push(best)
  el.classList.toggle('pointRight',best.flip)
  el.classList.toggle('below',best.below)
  el.style.left=best.x+'px';el.style.top=best.y+'px';el.hidden=false
 }
 drawNavigation()
}
function tween(ms,fn){return new Promise(resolve=>{let start=performance.now();function frame(t){let x=Math.min(1,(t-start)/ms);fn(x);if(x<1)requestAnimationFrame(frame);else resolve()}requestAnimationFrame(frame)})}
const smooth=t=>(t=Math.max(0,Math.min(1,t)),t*t*(3-2*t))
$('#knock').onclick=async()=>{
 if(phase||!ready)return
 phase=1;$('#name').hidden=$('#knock').hidden=true
 let sound=new Audio('door-knock.wav'),hit=false,h=groups.hand
 await tween(1390,u=>{
  let t=u*1.39,reach=smooth((t-.22)/.39)*(1-smooth((t-1.03)/.26))
  if(!hit&&t>.59){sound.play().catch(()=>{});hit=true}
  cam.position.z=1.51-.72*smooth(t/.49)
  let tap=Math.max(...[.64,.94].map(a=>1-smooth(Math.abs(t-a)/.095)))
  h.visible=reach>.005;h.position.set(.28-.111*reach,-.54+.365*reach,-.36-.219*reach-.04*tap);h.rotation.set(-.13+.1*reach-.066*tap,.025,.43)
 })
 ask('Welcome to Katie’s apartment!<br>Would you like to come in?',async()=>{
  await tween(2620,u=>{
   opened=smooth(u*3.6)
   const stride=u+u*u-u*u*u,weight=Math.sin(Math.PI*u),step=12*Math.PI*stride
   cam.position.set(.047+.015*weight*Math.sin(step/2),1.61+.021*weight*Math.sin(step),.79+(pos[0][1]-.79)*stride)
   pitch=tilt=.2-.11*smooth(u*2)
  })
  const deckYaw=-.86,deckPitch=.62
  await tween(820,u=>{
   const v=smooth(u)
   cam.fov=cam.aspect<1?84:68-6*v
   cam.updateProjectionMatrix()
   cam.position.y=1.61-.21*v
   yaw=target=deckYaw*v
   pitch=tilt=.09+(deckPitch-.09)*v
   dirty=true
  })
  async function toLetter(listen){
   if(listen){play();await wait(1150)}
   const from=cam.fov
   await tween(reduced.matches?1:950,u=>{
    const v=smooth(u)
    cam.fov=from+((cam.aspect<1?84:78)-from)*v
    cam.updateProjectionMatrix()
    cam.position.y=1.40+.21*v
    yaw=target=deckYaw+(entryYaw()-deckYaw)*v
    pitch=tilt=deckPitch+(pitches[0]-deckPitch)*v
    dirty=true
   })
   inviting=true;draw()
   await wait(520)
   go(0)
   ask('Message from the host<br>Would you like to open it?',()=>note(7,true),showWalkHint,'host');draw()
  }
  ask(musicQuestion,()=>toLetter(true),()=>toLetter(false),'deck')
 },async()=>{await tween(420,u=>cam.position.z=.79+.72*smooth(u));phase=0;$('#name').hidden=$('#knock').hidden=false},"welcome")
}
tour.onpointerdown=e=>{
 if(!e.isPrimary||e.button!==0||choice||room<0)return
 walk=null
 tour.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,target,tilt,false]
}
tour.onpointermove=e=>{
 if(!e.isPrimary||!drag||choice||!paper.hidden)return
 if(!drag[4]&&Math.hypot(drag[0]-e.clientX,drag[1]-e.clientY)<7)return
 drag[4]=true;guided=-1
 target=drag[2]+(drag[0]-e.clientX)/f
 tilt=Math.max(-1.2,Math.min(1.35,drag[3]+(drag[1]-e.clientY)/f))
}
tour.onpointercancel=e=>{if(e.isPrimary)drag=null}
onkeydown=e=>{if(plans.open)return;let k=e.key.toLowerCase();if(choice){if(['enter','escape','y','n'].includes(k)){e.preventDefault();choice(k==='enter'||k==='y');draw()}return}
if(!paper.hidden){if(k==='escape')closeNote();else if(photo>=0&&k.startsWith('arrow'))gallery(photo+(k==='arrowleft'?-1:1));return}
 if(room<0)return
 if(k==='escape')stopMusic()
 if(/^[1-4]$/.test(k))go(rooms[+k-1])

 if(k.startsWith('arrow'))guided=-1
 keys.add(k)
}
onkeyup=e=>keys.delete(e.key.toLowerCase());onblur=()=>keys.clear()
tour.onpointerup=e=>{
 if(!e.isPrimary||!drag)return
 let tap=!drag[4]&&Math.hypot(e.clientX-drag[0],e.clientY-drag[1])<7;drag=null
 if(!tap||choice||room<0)return
 if(catReading&&petAt(e))return
 if(!paper.hidden)return closeNote()
 stopWalking()
 ray.setFromCamera({x:e.clientX*2/innerWidth-1,y:1-e.clientY*2/innerHeight},cam);ray.far=12
 let hit=ray.intersectObjects(pick.filter(o=>o.parent.visible),false)[0]

 let i=hit?.object.userData.item
 if(i>=0)return note(i)
 for(const el of markers.children){
  if(el.hidden)continue
  const p=exposedPoint(+el.dataset.id)
  if(!p)continue
  if(Math.hypot((p.x+1)*innerWidth/2-e.clientX,(1-p.y)*innerHeight/2-e.clientY)<32)return note(+el.dataset.id)
 }
 walkToward(hit)
}
// A small ink drawing anchored to the record, depth-tested against the room.
const melody=new T.Group()
melody.position.copy(deckCenter);scene.add(melody)
for(let i=0;i<3;i++){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=128
 const ctx=canvas.getContext('2d')
 ctx.shadowColor='#69401c';ctx.shadowBlur=9;ctx.fillStyle=ctx.strokeStyle='#fff6d4'
 ctx.lineWidth=6;ctx.lineCap='round'
 ctx.fill(new Path2D('M54 84 C38 79 15 99 25 109 C35 120 62 105 54 84'))
 ctx.stroke(new Path2D(i===1?'M54 93 L48 29 L98 15 L103 76':'M54 93 Q52 50 49 17 Q54 32 84 40'))
 if(i===1)ctx.fill(new Path2D('M102 67 C85 63 65 82 75 91 C89 102 110 83 102 67'))
 const sprite=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(canvas),transparent:true,depthWrite:false}))
 sprite.scale.setScalar(.082);melody.add(sprite)
}
const updateSoup=simmer()
let previousView="",lastHint=0,needsFinal=false
let lastSpinFrame=0
function tick(t){
 // Leave time for the embedded player to start decoding during the stationary shot.
 if(starting&&!playing&&room<0&&!dirty&&t-lastSpinFrame<42){requestAnimationFrame(tick);return}
 lastSpinFrame=t
 if(inviting&&!reduced.matches){
  for(const {material} of paperGlow.children)material.opacity=material.userData.strength*(.68+.32*Math.sin(t*.0038))
 }
 let dt=Math.min(.08,(t-prev)/1000);prev=t
 if(room>=0&&!choice&&paper.hidden){
  let down=k=>+keys.has(k)
  const forward=down('w')-down('s'),side=down('d')-down('a')
  if(forward||side){
   guided=-1
   const p=cam.position,d=dt*1.4/Math.hypot(forward,side)
   const dx=d*(forward*Math.sin(yaw)+side*Math.cos(yaw)),dz=d*(side*Math.sin(yaw)-forward*Math.cos(yaw))
   stopWalking()
   const steps=Math.ceil(d/unit)
   for(let j=0;j<steps;j++){
    if(safe(p.x+dx/steps,p.z))p.x+=dx/steps
    if(safe(p.x,p.z+dz/steps))p.z+=dz/steps
   }
  }else if(walk)tickWalk(dt)
  target+=dt*1.5*(down('arrowright')-down('arrowleft'));tilt=Math.max(-1.25,Math.min(1.35,tilt+dt*(down('arrowdown')-down('arrowup'))))
 }
 yaw+=(target-yaw)*(1-Math.exp(-14*dt));pitch+=(tilt-pitch)*(1-Math.exp(-14*dt))
 groups.door.rotation.y=opened*1.62
 const spinning=playing||starting
 if(spinning)groups.lp.rotation.y-=dt*3.49
 melody.visible=playing&&!reduced.matches
 if(melody.visible)melody.children.forEach((sprite,i)=>{
  const u=(t/2250+i/3)%1
  sprite.position.set(.06+.11*Math.sin(4*u+i*2),.14+u*.31,.12*Math.cos(i*2+u*2))
  sprite.material.opacity=Math.sin(Math.PI*u)
  sprite.material.rotation=.23*Math.sin(i*2+u*5)
 })
 groups.arm.rotation.y+=(-Math.PI/2-(spinning?.78:0)-groups.arm.rotation.y)*dt*7
 groups.led.visible=spinning
 updateCat(dt)
 if(catReading){frameCat(dt);positionBubble()}
 else if(visit)frameStory(dt)
 const view=[cam.position.x,cam.position.y,cam.position.z,yaw,pitch,opened,cat.position.x,cat.position.z,cat.position.y,cat.rotation.y,cat.scale.y,playing,groups.arm.rotation.y].map(v=>Math.round(v*100000)).join()
 const changed=(inviting&&!reduced.matches)||updateSoup(t/1000)||view!==previousView||spinning||groups.hand.visible
 settling=!changed
 if(changed||dirty||needsFinal){
  if(dirty||settling||t-lastHint>=50){draw();lastHint=t}
  cam.rotation.set(-pitch,-yaw,0,'YXZ')
  gl.render(scene,cam)
  previousView=view;dirty=false;needsFinal=changed
 }
 requestAnimationFrame(tick)
}
async function begin(){
 const environment=morningSky().catch(console.warn)
 let bytes
 if(Uint8Array.fromBase64)bytes=Uint8Array.fromBase64(packed)
 else{
  const data=atob(packed);bytes=new Uint8Array(data.length)
  for(let i=0;i<data.length;i++)bytes[i]=data.charCodeAt(i)
 }
 let stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
 build(await new Response(stream).arrayBuffer())
 await environment
 tour.replaceChildren(gl.domElement);resize();cam.position.set(.047,1.61,1.51);tilt=pitch=.2;draw()
 gl.render(scene,cam);ready=true;$('#name').hidden=false;$('#knock span').textContent='Knock';requestAnimationFrame(tick)
 if(new URLSearchParams(location.search).has('cat')){
  history.replaceState(null,'',location.pathname)
  $('#name').hidden=$('#knock').hidden=true
  go(6);guide(5);note(5)
 }
 warm()
}
begin().catch(e=>{$('#knock span').textContent='Please reload';console.error(e)})
