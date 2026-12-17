let dirty=true,settling=true
const T=THREE, V=T.Vector3, scene=new T.Scene(), cam=new T.PerspectiveCamera(68,1,.018,65)
const gl=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'})
function pixelRatio(){
 return Math.min(devicePixelRatio,2,Math.max(1,Math.sqrt(3300000/(innerWidth*innerHeight))))
}
gl.setPixelRatio(pixelRatio())
gl.shadowMap.enabled=true
gl.shadowMap.type=T.PCFShadowMap
scene.add(cam)
scene.background=new T.Color(0x96c3f7)
scene.fog=new T.FogExp2(0xdceafb,.012)
const light=new T.DirectionalLight(0xfff0d5,2.93)
light.position.set(19,8.9,-7.2);light.target.position.set(1,0,-3)
light.castShadow=true
Object.assign(light.shadow.camera,{left:-9,right:9,top:8,bottom:-8,near:.2,far:37})
light.shadow.radius=3.2;light.shadow.mapSize.set(2048,2048);light.shadow.bias=-.00014;light.shadow.normalBias=.012
scene.add(light,light.target,new T.HemisphereLight(0xf3f8ff,0xffefdf,2.50))
for(let [x,z,p] of [[6,-5,9],[6,-2,7],[-4,-6,8],[0,-2,2],[0,1,1]]){
 let lamp=new T.PointLight(0xfff6df,p*.27,7,1.6);lamp.position.set(x,2.5,z);scene.add(lamp)
}
const groups={},cat=new T.Group(),mirrors=[],blockers=[],pick=[],tex={},loader=new T.TextureLoader(),stock=new Map()
// Cycles sky and bounced light. Keep the direct sun and moving actors live.
const bounce=loader.load('model/bounce.webp',()=>dirty=true)
bounce.anisotropy=4
function floorLight(material){
 material.onBeforeCompile=shader=>{
  shader.uniforms.bakedSky={value:bounce}
  shader.vertexShader='varying vec2 floorUV;\n'+shader.vertexShader.replace('#include <project_vertex>',`
    vec3 floorPos=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
    floorUV=(vec2(floorPos.x,-floorPos.z)+vec2(5.,2.))/vec2(13.,11.);
    #include <project_vertex>`)
  shader.fragmentShader='uniform sampler2D bakedSky; varying vec2 floorUV;\n'+shader.fragmentShader.replace('#include <lights_fragment_end>',`
    #include <lights_fragment_end>
    vec3 diffuseSky=texture2D(bakedSky,floorUV).rgb;
    reflectedLight.indirectDiffuse*=.64+diffuseSky*.68+diffuseSky*diffuseSky*.44;
    // Project the courtyard opening onto the floor, softening distant shadows.
    vec2 world=floorUV*vec2(13.,11.)-vec2(5.,2.);
    float run=world.x+4.67;
    float pane=world.y-2.083-.17*run;
    float h=1.06*run;
    float penumbra=.024*max(run,0.)+.012;
    float edge=min(.79-abs(pane),min(h-1.04,2.54-h));
    float sunPatch=smoothstep(-penumbra,penumbra,edge);
    sunPatch*=.26+.74*smoothstep(.0,penumbra+.036,abs(pane));
    sunPatch*=.42+.58*smoothstep(.0,penumbra,abs(h-1.85));
    reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(.86,.73,.49)*sunPatch;`)
 }
}
async function morningSky(){
 const img=await createImageBitmap(await (await fetch('model/morning.png')).blob(),{premultiplyAlpha:'none',colorSpaceConversion:'none'})
 const c=document.createElement('canvas');c.width=img.width;c.height=img.height
 const ctx=c.getContext('2d');ctx.drawImage(img,0,0);img.close()
 const rgbm=ctx.getImageData(0,0,c.width,c.height).data,half=new Uint16Array(rgbm.length)
 for(let i=0;i<half.length;i+=4){
  for(let j=0;j<3;j++)half[i+j]=T.DataUtils.toHalfFloat(rgbm[i+j]*rgbm[i+3]*10/65025)
  half[i+3]=T.DataUtils.toHalfFloat(1)
 }
 const sky=new T.DataTexture(half,c.width,c.height,T.RGBAFormat,T.HalfFloatType)
 sky.flipY=true;sky.mapping=T.EquirectangularReflectionMapping;sky.needsUpdate=true
 const pmrem=new T.PMREMGenerator(gl)
 scene.environment=pmrem.fromEquirectangular(sky).texture
 sky.dispose();pmrem.dispose();dirty=true
}
scene.add(cat)
function texture(file){
 if(file==='t14.jpg')return tex[file]??=ceramicTile()
 if(!tex[file]){
  const map=loader.load(finishes[file]||surfaces[file],()=>dirty=true);map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=8;tex[file]=map
 }
 return tex[file]
}
function parent(part){
 if(!part)return scene
 if(!groups[part]){
  let g=groups[part]=new T.Group()
  ;(part==='hand'?cam:part.startsWith('Cat_')?cat:scene).add(g)
  if(apt.anchor[part]){g.position.fromArray(apt.anchor[part]);g.scale.set(1.18,1,1.18);if(part!=='door')g.rotation.y=-Math.PI/2}
 }
 return groups[part]
}
// Local millimetres, before the hand is rotated into camera space.
function shadeHand(g){
 const pos=g.attributes.position,colors=new Float32Array(pos.count*3)
 const bell=x=>Math.exp(-x*x)
 for(let i=0;i<pos.count;i++){
  const x=1000*pos.getX(i),y=1000*pos.getZ(i),z=-1000*pos.getY(i)
  const cuff=T.MathUtils.smoothstep(z-y,116,169)
  const folds=(bell((x+21)/2.8)+bell((x-1)/2.8)+bell((x-23)/2.8))*T.MathUtils.smoothstep(y,39,67)
  const thumb=bell((x+43+.13*y)/2.7)*bell((y-28)/19)
  const blush=bell((y-54)/18)
  const light=1-.40*cuff-.32*folds-.19*thumb
  colors.set([light*(1+.12*blush),light*(1-.085*blush),light*(1-.09*blush)],i*3)
 }
 g.setAttribute('color',new T.BufferAttribute(colors,3))
}
function geometry([type,a,b,c,d],buf){
 switch(type){
 case 'b':return d>.01?new RoundedBoxGeometry(a,b,c,2,d):new T.BoxGeometry(a,b,c)
 case 'c':return new T.CylinderGeometry(a,b,c,12,1,!!d)
 case 't':return new T.TorusGeometry(a,b,7,32).rotateX(Math.PI/2)
 case 'p':return new T.PlaneGeometry(a,b)
 case 's':return new T.SphereGeometry(a,Math.min(40,b),Math.min(22,b/2))
 default:{
 let g=new T.BufferGeometry(),data=new T.InterleavedBuffer(new Float32Array(b*8),8)
 a.forEach(([offset,lo,step],j)=>{
  const values=new Uint16Array(buf,offset,b)
  for(let i=0;i<b;i++)data.array[i*8+j]=lo+step*values[i]
 })
 for(let [name,size,start] of [['position',3,0],['normal',3,3],['uv',2,6]])g.setAttribute(name,new T.InterleavedBufferAttribute(data,size,start))
 if(d)g.setIndex(new T.BufferAttribute(new Uint16Array(buf,c,d),1))
 return g
 }}
}
// Carry the platter, tonearm, indicator and case together in their original coordinates.
const deckCenter=new V(-.765,.961,-3.61),letter=new T.Group()
function recordCabinet(){
 const wood=new T.MeshStandardMaterial({map:texture('walnut'),roughness:.54})
 const brass=new T.MeshStandardMaterial({color:0xc08e50,metalness:.32,roughness:.45})
 const back=new T.MeshStandardMaterial({color:0x361e15})
 function mount(obj){
  obj.castShadow=obj.receiveShadow=true
  obj.userData.item=6;scene.add(obj);pick.push(obj)
 }
 function panel(w,h,d,x,y,z,mat=wood){
  const g=new RoundedBoxGeometry(w,h,d,2,.004)
  if(h>d&&h>w){
   const uv=g.attributes.uv
   for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getY(i),1-uv.getX(i))
  }
  const obj=new T.Mesh(g,mat)
  obj.position.set(x,y,z);mount(obj)
 }
 panel(.535,.046,.91,-.782,.912,-3.61)
 panel(.49,.035,.88,-.79,.1325,-3.61)
 panel(.49,.028,.828,-.79,.52,-3.61)
 panel(.018,.739,.83,-1.026,.5195,-3.61,back)
 for(const z of [-4.037,-3.61,-3.183])panel(.49,.739,.026,-.79,.5195,z)
 for(const z of [-3.99,-3.23])for(const x of [-.96,-.61]){
  const foot=new T.Mesh(new T.CylinderGeometry(.031,.021,.115,16),wood)
  foot.position.set(x,.0575,z);mount(foot)
  const cap=new T.Mesh(new T.CylinderGeometry(.023,.022,.018,16),brass)
  cap.position.set(x,.009,z);mount(cap)
 }
 // Batch the jackets, spine printing and catalogue bands into a single draw.
 const palette=[0x232127,0xe3d9c5,0xb74931,0x1c353d,0x393131,0xe6c380,0x263549,0xeee4d3,0x5f2526,0x252326,0x62776b,0xc7b8a3]
 let seed=612
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 const parts=[]
 for(const floor of [.15,.534])for(const start of [-4.024,-3.597]){
  let z=start+.004
  while(z<start+.389){
   const thick=.005+rand()*.006,h=.313+.009*rand(),front=-.561-rand()*.017
   const color=palette[Math.floor(rand()*palette.length)]
   const ink=color>0x888888?0x43332b:0xe2d9bb
   parts.push([front-.158,floor+h/2,z+thick/2,.316,h,thick-.00055,color])
   for(const [y,len] of [[.021,.012],[.077+rand()*.06,.04+rand()*.078],[.292,.006]]){
    parts.push([front+.0004,floor+y,z+thick/2,.001,len,thick*(y<.03?.88:.30),ink])
   }
   z+=thick
  }
 }
 const sleeves=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial({roughness:.78}),parts.length)
 parts.forEach(([x,y,z,w,h,d,color],i)=>{
  sleeves.setMatrixAt(i,new T.Matrix4().makeScale(w,h,d).setPosition(x,y,z))
  sleeves.setColorAt(i,new T.Color(color))
 })
 mount(sleeves)
}
function detailDeck(origin){
 const lp=parent('lp')
 origin.add(lp,groups.arm,groups.led)
 const black=0x19191e,silver=0xb7b6af
 function part(root,g,color,x,y,z,metalness=.22){
  const o=new T.Mesh(g,new T.MeshStandardMaterial({color,metalness,roughness:.34}))
  o.position.set(x,y,z);o.userData.item=6;root.add(o);pick.push(o)
  return o
 }
 const disc=(root,r,h,c,x,y,z)=>part(root,new T.CylinderGeometry(r,r,h,128),c,x,y,z)
 // Print the grooves and paper label into a mipmapped surface to avoid moiré.
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=1024
 const ctx=canvas.getContext('2d')
 ctx.translate(512,512)
 function ring(r,color,width=0){
  ctx.beginPath();ctx.arc(0,0,r,0,2*Math.PI)
  if(width){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()}
  else{ctx.fillStyle=color;ctx.fill()}
 }
 ring(512,'#131318')
 for(let r=193;r<502;r+=3.5)ring(r,'#393940',1.6)
 for(const r of [205,285,354,421,490])ring(r,'#121217',5)
 const shine=ctx.createConicGradient(.45,0,0)
 for(let i=0;i<=8;i++)shine.addColorStop(i/8,i%4===1?'#bccee34a':'#27263300')
 ring(508,shine);ring(508,'#575761',2)
 ring(159,'#edd4a0');ring(149,'#8e3628',3);ring(84,'#bc5035')
 ctx.fillStyle='#30221c';ctx.textAlign='center'
 ctx.font='bold 38px Georgia';ctx.fillText('PARIS',0,-91)
 ctx.font='bold 17px Georgia';ctx.fillText('SIDE A    •    33 ⅓',0,112)
 ctx.fillStyle='#fff1d4';ctx.font='italic 30px Georgia';ctx.fillText('chez Katie',0,52)
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 const face=part(lp,new T.CircleGeometry(.144,160).rotateX(-Math.PI/2),0xffffff,0,.003,0,0)
 face.material.map=map
 disc(lp,.144,.004,black,0,.0005,0)
 disc(lp,.003,.011,silver,0,.008,0)
 const hub=[6.74252,-3.72054]
 for(const [r,y,c,h] of [[.175,.799,black,.004],[.175,.807,0x55565b,.002],[.174,.813,black,.003]])
  disc(origin,r,h,c,hub[0],y,hub[1])
 // Counterweight, pivot cap and cartridge follow the existing playback arm.
 const arm=groups.arm
 arm.position.y=.838
 part(arm,new T.CylinderGeometry(.013,.013,.036,36).rotateX(Math.PI/2),black,0,0,-.024)
 disc(arm,.024,.01,black,0,.001,0)
 disc(arm,.016,.006,silver,0,.008,0)
 part(arm,new RoundedBoxGeometry(.015,.007,.018,2,.002),0xc44927,-.015,-.016,.205)
 for(const z of [-3.47,-3.41]){
  disc(origin,.021,.006,black,6.61,.797,z)
  disc(origin,.017,.009,silver,6.61,.804,z)
  disc(origin,.013,.002,0x363639,6.61,.8095,z)
  part(origin,new T.BoxGeometry(.009,.001,.002),silver,6.604,.811,z)
 }
}
function furnishEntry(){
 const rig=new T.Group(),origin=new T.Group()
 scene.add(rig);rig.add(origin);rig.position.copy(deckCenter);rig.rotation.y=Math.PI
 origin.position.set(-6.7555,-.768,3.6403)
 detailDeck(origin)
 // Include the transparent lid, which is absent from the picking list.
 for(const obj of [...scene.children])if(obj.userData.item===6)origin.add(obj)
 recordCabinet()
 for(let j=0;j<grid.length;j++){
  const [x,z]=point(j)
  if(x<-.34&&x>-1.05&&Math.abs(z+3.61)<.61)grid[j]&=~3
 }
 entrance();roadBike();hallTrim();foldLetter()
}
function build(buf){
 hallPortrait();addBelongings()
 for(let [part,id,m,spec,mat] of courtyardWindows(apt.parts)){
  if(m===20&&Math.abs(mat[14]+8.08064)<.001)continue // replaced by portrait print
  if(m===19&&mat[14]<-8.05&&mat[14]>-8.12&&Math.abs(mat[12])<.61)continue // old hall frame
  if(id===4)id=-1 // Only the books on the dining table open the reading note.
  const oldCasing=!part&&m===15&&Math.abs(mat[14])<.15&&Math.abs(mat[12])<1&&mat[13]<3
  // Replace both skirting boards at the dining return with one continuous
  // footprint. The old end cap shared the wall plane at x=1.6402.
  if(m===16&&Math.abs(mat[13]-.07)<.001&&Math.abs(spec[3]-.18)<.001){
   if(Math.abs(mat[12]-1.6402)<.001&&Math.abs(mat[14]+.8024)<.001)continue
   if(Math.abs(mat[12]-1.3806)<.001&&Math.abs(mat[14]+2.4839)<.001){
    const outline=new T.Shape([ [1.121,2.5901],[1.7464,2.5901],[1.7464,-.8791],
     [1.534,-.8791],[1.534,2.3777],[1.121,2.3777] ].map(([x,z])=>new T.Vector2(x,z)))
    const trim=new T.ExtrudeGeometry(outline,{depth:.14,bevelEnabled:false}).rotateX(-Math.PI/2)
    const paint=new T.Color().setRGB(...apt.mats[m].slice(0,3),T.SRGBColorSpace)
    const mesh=new T.Mesh(trim,new T.MeshStandardMaterial({color:paint,roughness:.82,envMapIntensity:.18}))
    mesh.receiveShadow=mesh.castShadow=true
    scene.add(mesh);pick.push(mesh);blockers.push(mesh)
    continue
   }
  }
  if(part==='lp'||id===0||oldCasing||part==='door'||(id===7&&m>=22&&m<=27))continue
  let [r,g,b,alpha,file]=apt.mats[m],matrix=new T.Matrix4().fromArray(mat)
  // Replace the baked steam cards and bubbles with animated, transparent geometry.
  if(m===75 || (id===2 && m===74))continue
  if(id===3){
   // Undo the exported horizontal stretch around the centre of the laptop
   // base. Use one uniform size for the hinge, display and keyboard.
   const scale=.9,flat=scale/1.18,e=matrix.elements
   for(const j of [0,4,8]){e[j]*=flat;e[j+1]*=scale;e[j+2]*=flat}
   e[12]=3.575+(e[12]-3.575)*flat
   e[13]=.772+(e[13]-.772)*scale
   e[14]=-1.705+(e[14]+1.705)*flat
  }
  if(id===2){
   matrix.elements[14]=potCenter.z+(mat[14]+.52746)*.90
   matrix.elements[12]=potCenter.x+(mat[12]+3.28866)*.90
   matrix.elements[13]-=.017
   matrix.scale(new V(.90,1,.90))
  }
  if(part.startsWith('mirror')){
   // Slightly attenuate reflected light in linear space.
   const resolution=innerWidth<760?768:1024
   // Keep the frame backing behind the reflection plane at oblique angles.
   let mirror=new Reflector(geometry(spec,buf),{fitGlass:true,textureWidth:resolution,textureHeight:resolution,clipBias:-.0001,color:0xf2f2f2,multisample:0})
   mirror.applyMatrix4(matrix);scene.add(mirror);mirrors.push(mirror)
   // A separate, smaller render target for each opposing mirror keeps
   // nested views out of the primary mirror cache. Stop after one bounce.
   if(part!=='mirror-glass-0'){
    const size=innerWidth<760?256:384
    const secondary=new Reflector(mirror.geometry,{fitGlass:true,baseCamera:cam,textureWidth:size,textureHeight:size,clipBias:-.0001,color:0xf2f2f2,multisample:0})
    secondary.material.fragmentShader=secondary.material.fragmentShader.replace('#include <tonemapping_fragment>',
     'gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.597,.687,.708),.54);\n#include <tonemapping_fragment>')
    const backing=new T.Mesh(mirror.geometry,new T.MeshBasicMaterial({color:0xb5c3c6}))
    for(const layer of [secondary,backing]){
     layer.applyMatrix4(matrix);layer.visible=false;scene.add(layer)
    }
    backing.translateZ(-.001)
    mirror.secondary=secondary;mirror.backing=backing
   }
   const reflect=mirror.onBeforeRender,pose=new T.Matrix4(),projection=new T.Matrix4()
   let last=-Infinity
   mirror.onBeforeRender=function(renderer,world,camera,...rest){
    if(camera!==cam)return
    // Never reuse a different viewpoint, even on the first distant frame.
    const now=performance.now()
    if(!settling&&now-last<50&&pose.equals(cam.matrixWorld)&&projection.equals(cam.projectionMatrix))return
    const visible=mirrors.filter(m=>m!==mirror&&m.visible)
    visible.forEach(m=>{
     m.visible=false
     if(m.secondary&&mirror.secondary)m.secondary.visible=true
    })
    if(mirror.backing)mirror.backing.visible=true
    try{
     reflect.call(this,renderer,world,camera,...rest)
     pose.copy(cam.matrixWorld);projection.copy(cam.projectionMatrix);last=now
    }finally{
     if(mirror.backing)mirror.backing.visible=false
     visible.forEach(m=>{m.visible=true;if(m.secondary)m.secondary.visible=false})
    }
   }
   continue
  }
  let color=new T.Color().setRGB(r,g,b,T.SRGBColorSpace)
  file=finishFor(file,spec,matrix)
  if(finishes[file])color.set(0xffffff)
  if(part?.startsWith('Cat_'))continue
  if(part==='led')color.set(0xff4711)
  const [kind,w,h,l,bevel]=spec
  const wall=!part&&id<0&&kind==='b'&&Math.max(w,h,l)>.4
  if(kind==='s'){matrix.scale(new V(w,w,w));spec=['s',1,h>14?(w<.06?14:24):10]}
  if(kind==='c'&&w===h){matrix.scale(new V(w,l,w));spec=['c',1,1,1,bevel]}
  if(kind==='b'&&bevel<=.01){matrix.scale(new V(w,h,l));spec=['b',1,1,1,0]}
  const floor=!part&&mat[13]<.03&&(m<=14||(m>=146&&m<=166)||m===432)
  const tile=[Math.floor(matrix.elements[12]/4),Math.floor(matrix.elements[14]/4)]
  // Only the inward (+Z local) face of the shared partitions belongs to the hall.
  const hall=m===16&&kind==='b'&&Math.abs(l-.145)<.001&&Math.abs(mat[12])<1.13&&mat[14]<.05
  const tree=m>=482&&m<=499
  const key=[part,id,file,alpha,wall,hall,floor,tree,...tile,...spec].join('/')
  if(!stock.has(key))stock.set(key,{part,id,spec,file,alpha,wall,hall,floor,tree,skin:part==="hand"&&m===532,list:[]})
  stock.get(key).list.push([matrix,color])
 }
 for(let {part,id,spec,file,alpha,wall,hall,floor,tree,skin,list} of stock.values()){
  const g=id===6&&spec[0]==='c'?new T.CylinderGeometry(1,1,1,128):id===2&&spec[0]==='c'?new T.CylinderGeometry(spec[1],spec[2],spec[3],48,1,!!spec[4]):geometry(spec,buf),m=finishes[file]?finishMaterial(file,texture(file)):new T.MeshStandardMaterial({roughness:.82,side:T.DoubleSide,map:file?texture(file):null,transparent:alpha<.99,opacity:alpha,depthWrite:alpha>=.99})
  if(part==="hand"&&spec[0]==="mesh"){g.deleteAttribute("normal");g.computeVertexNormals()}
  if(hall){
   const paint=new T.Color().setRGB(...apt.mats[168].slice(0,3),T.SRGBColorSpace)
   const normals=g.attributes.normal,colors=new Float32Array(normals.count*3)
   for(let j=0;j<normals.count;j++)(normals.getZ(j)>.5?paint:list[0][1]).toArray(colors,3*j)
   g.setAttribute('color',new T.BufferAttribute(colors,3));m.vertexColors=true
   for(const [,c] of list)c.set(0xffffff)
  }
  if(floor)floorLight(m)
  if(skin){shadeHand(g);m.vertexColors=true;for(const [,color] of list)color.set(0xffc5ab)}
  const obj=new T.InstancedMesh(g,m,list.length)
  list.forEach(([matrix,col],i)=>{obj.setMatrixAt(i,matrix);obj.setColorAt(i,col)})
  if(file==='velvet'&&spec[0]==='mesh')for(const [matrix] of list)piping(g,matrix)
  obj.userData.item=id
  m.envMapIntensity=.18
  obj.castShadow=alpha>.99 && !part && (tree||!list.every(([a])=>a.elements[13]>3.62||Math.abs(a.elements[12])>9))
  obj.matrixAutoUpdate=false;obj.receiveShadow=true;parent(part).add(obj)
  if(part!=='hand'&&alpha>.5){
   pick.push(obj)
   if(wall)blockers.push(obj)
  }
 }
 stock.clear();kitchenDetails();furnishEntry();groups.hand.visible=false;initCat();apron()
 scene.updateMatrixWorld(true)
 gl.shadowMap.autoUpdate=false;gl.shadowMap.needsUpdate=true
}
const grid=Uint8Array.from(atob(apt.grid),c=>c.charCodeAt(0)),unit=.059
function cell(x,z){return Math.round(x/unit+80)+240*Math.round(z/unit+160)}
function point(i){return [(i%240-80)*unit,(Math.floor(i/240)-160)*unit]}
function path(start,end,bit){
 let from=cell(...start),goal=cell(...end)
 if(!(grid[from]&bit)||!(grid[goal]&bit))return []
 let prev=new Int32Array(grid.length).fill(-1),q=[from];prev[from]=from
 for(let j=0;j<q.length&&prev[goal]<0;j++){
  let a=q[j]
  for(let x=-1;x<=1;x++)for(let z=-240;z<=240;z+=240){
   let b=a+x+z
   if(prev[b]===-1&&(grid[b]&bit)&&(grid[a+x]&bit)&&(grid[a+z]&bit)){prev[b]=a;q.push(b)}
  }
 }
 if(prev[goal]<0)return []
 let result=[]
 for(let i=goal;i!==from;i=prev[i])result.push(point(i))
 return result
}
function advance(p,route,speed){
 while(route.length&&speed>0){
  let [x,z]=route.at(-1),dx=x-p.x,dz=z-p.z,len=Math.hypot(dx,dz)
  if(len<=speed){p.x=x;p.z=z;speed-=len;route.pop()}
  else {p.x+=speed*dx/len;p.z+=speed*dz/len;return}
 }
}
cat.position.set(-.566,0,-5.487)
// Use a clear strip beside each piece of furniture for both takeoff and return.
const perches=[
 {name:'sofa',base:[3.2,-5.95],top:[2.19,-5.95],height:.47},
 {name:'coffee',base:[4.8,-4.01],top:[4.79,-5.00],height:.43},
 {name:'shelf',base:[5.91,-3.61],top:[6.72,-3.72],height:.742},
 {name:'dining',base:[4.32,-3.46],top:[4.32,-1.19],height:.77},
 {name:'tableEnd',base:[5.21,-3.46],top:[5.11,-1.54],height:.77}
]
const floorSpots=[
 [.33,-3.98],[-.35,-5.5],[.28,-2.13],[-.31,-1.18],[.05,-4.83],
 [1.84,-3.43],[3.3,-5.73],[3.22,-6.32],[4.48,-3.68],[5.87,-3.21],[6.1,-2],
 [-1.48,-2.13],[-2.66,-1.5],[-3.24,-2.52],[-2.31,-2.61],[-3.58,-1.86]
].map(base=>({base}))
const catStops=[...floorSpots,...perches]
let contact,trip=[],steps=0,action='sit',timer=1.8,spot=null,poseCat
let lastPerch=null,notice=0,pace=0,visitorX=0,visitorZ=0
function catArea(x){return x>=livingThreshold?'living':x< -1.1?'kitchen':'hall'}
function initCat(){
 poseCat=makeShorthair()
 poseCat(0)
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=96
 const c=canvas.getContext('2d'),shade=c.createRadialGradient(48,48,0,48,48,48)
 shade.addColorStop(0,'rgba(0,0,0,.52)');shade.addColorStop(1,'rgba(0,0,0,0)')
 c.fillStyle=shade;c.fillRect(0,0,96,96)
 contact=new T.Mesh(new T.PlaneGeometry(.51,.73),new T.MeshBasicMaterial({map:new T.CanvasTexture(canvas),transparent:true,depthWrite:false}))
 contact.rotation.x=-Math.PI/2;cat.add(contact)
}
function setCatAction(next,seconds=0){action=next;timer=seconds}
function catTurn(x,z,dt){
 const diff=Math.atan2(x-cat.position.x,z-cat.position.z)-cat.rotation.y
 cat.rotation.y+=T.MathUtils.clamp(Math.atan2(Math.sin(diff),Math.cos(diff)),-8*dt,8*dt)
}
function planCat(){
 const {x,z}=cam.position,area=catArea(x)
 const here=[cat.position.x,cat.position.z]
 const returning=catArea(here[0])!==area||Math.hypot(x-here[0],z-here[1])>3.8
 // Prefer a place in front or to one side, not the visitor's exact position.
 // Pick once per excursion so turning the camera never steers a walking cat.
 const candidates=[]
 for(const target of catStops){
  const [a,b]=target.top||target.base
  if(target===spot||catArea(a)!==area)continue
  const d=Math.hypot(a-x,b-z)
  if(d<.82||Math.hypot(a-here[0],b-here[1])<.55)continue
  const ahead=((a-x)*Math.sin(yaw)-(b-z)*Math.cos(yaw))/d
  let weight=(.8+Math.max(0,ahead)*2)/(1+(d-1.85)**2*.65)
  if((target.name==='dining'||target.name==='tableEnd')&&x>2.6&&z>-3.7)weight*=1.65
  if(target.top)weight*=target===lastPerch?.18:1.6
  if(returning)weight/=1+Math.hypot(target.base[0]-here[0],target.base[1]-here[1])*.55
  candidates.push({target,rank:-Math.log(1-Math.random())/weight})
 }
 for(const {target} of candidates.sort((a,b)=>a.rank-b.rank)){
  const route=path(here,target.base,2)
  if(!route.length)continue
  trip=route;spot=target;pace=returning?1.15:.56+Math.random()*.27
  visitorX=x;visitorZ=z
  notice=0;setCatAction('walk');return
 }
 setCatAction('idle',1)
}
function noticeVisitor(dt){
 // Keep a landing or jump intact. Brief visits and small steps don't interrupt a nap.
 if(!spot||!['walk','idle','sit','perched'].includes(action))return
 const {x,z}=cam.position,[a,b]=spot.top||spot.base
 const away=catArea(a)!==catArea(x)||(Math.hypot(x-visitorX,z-visitorZ)>1.7&&Math.hypot(x-a,z-b)>4.6)
 if(!away){notice=0;return}
 if(!notice)notice=.95+Math.random()*1.55
 notice-=dt
 if(notice>0)return
 notice=0
 if(action==='perched')setCatAction('turn',.65)
 else planCat()
}
function rugHeight(x,z){
 const inset=Math.min(1.463-Math.abs(x-4.2952),1.6815-Math.abs(z+5.4929))
 return .0245*T.MathUtils.smoothstep(inset,-.06,.06)
}
function catMotion(dt){
 noticeVisitor(dt)
 timer-=dt
 if(action==='settle'){
  if(spot.name==='dining'&&timer>.35)catTurn(cat.position.x+1,cat.position.z,dt*.58)
  else catTurn(...spot.base,dt*.58)
 }
 if(action==='walk'){
  const [x,z]=trip[Math.max(0,trip.length-4)]
  catTurn(x,z,dt)
  const speed=Math.min(pace,.23+trip.length*.065)
  advance(cat.position,trip,dt*speed);steps+=dt*speed*18.7
  cat.position.y=rugHeight(cat.position.x,cat.position.z)
  if(!trip.length){
   if(spot.top)setCatAction('prepare',.48)
   else setCatAction(Math.random()<.58?'sit':'idle',2+Math.random()*4)
  }
 }else if(action==='prepare'||action==='turn'){
  const up=action==='prepare'
  catTurn(...(up?spot.top:spot.base),dt)
  if(timer<=0)setCatAction(up?'up':'down',spot.height>.6?.74:.59)
 }else if(action==='up'||action==='down'){
  const up=action==='up',duration=spot.height>.6?.74:.59
  const u=T.MathUtils.clamp(timer/duration,0,1),v=up?1-u:u
  // Reverse the same arc on the way down, clearing the edge before descending.
  const [x,z]=point(cell(...spot.base))
  cat.position.set(T.MathUtils.lerp(x,spot.top[0],v),(1-v)*rugHeight(x,z)+v*spot.height+4*v*(1-v)*(.32+spot.height*.38),T.MathUtils.lerp(z,spot.top[1],v))
  cat.rotation.x=(up?-.38:.38)*Math.sin(Math.PI*v)

  if(timer<=0)setCatAction(up?'land':'floor',.22)
 }else if(timer<=0){
  if(action==='land'){lastPerch=spot;setCatAction('settle',.74)}
  else if(action==='settle')setCatAction('perched',3+Math.random()*4)
  else if(action==='perched')setCatAction('turn',.65)
  else planCat()
 }
}
let catReading=false
function waitForReader(dt){
 // Complete a committed jump before sitting. Never leave a suspended pose.
 if(action==='up'||action==='down')catMotion(dt)
 if(action==='up'||action==='down')return
 if(action!=='perched'&&action!=='sit'){
  const onTop=['turn','land','settle'].includes(action)
  if(onTop)lastPerch=spot
  trip=[];notice=0
  setCatAction(onTop?'perched':'sit')
 }
 catTurn(cam.position.x,cam.position.z,dt)
}
function updateCat(dt){
 if(catReading){
  waitForReader(dt)
  dirty=true
 }else if(room>=0&&!choice&&paper.hidden&&guided!==5)catMotion(dt)
 contact.visible=action!=='up'&&action!=='down'
 contact.position.y=spot?.name==='sofa'&&cat.position.y>.4?.012:.003
 poseCat(dt)
 if(room>=0&&!choice&&paper.hidden)dirty=true
 items[5]=[cat.position.x,cat.position.y+.27,cat.position.z]
}
