// Assign by surface and dimensions. The original wood and stone maps are shared
// by unrelated props (including the wardrobe and the kitchen cutting board).
function finishFor(file,shape,matrix){
 const [kind,width,height,depth]=shape
 if(file==='t432.jpg')return 'rug'
 if(file==='t433.jpg')return 'velvet'
 if(file==='t42.jpg')return matrix.elements[12]<0?'splash':'marble'
 if(file==='t77.jpg'&&depth>2)return 'walnut'
 if(kind==='b'&&Math.abs(height-.73)<.001&&Math.abs(width-.063)<.001&&matrix.elements[12]>3&&matrix.elements[12]<5.4)return 'walnut'
 return file
}
function finishMaterial(file,map){
 const settings={map,side:T.DoubleSide}
 if(file==='velvet'){
  const velvet=new T.MeshPhysicalMaterial({...settings,roughness:.9,sheen:.76,sheenColor:0x649688,sheenRoughness:.61,specularIntensity:.36})
  // Velvet catches the window light most strongly at grazing angles.
  velvet.onBeforeCompile=shader=>{
   shader.vertexShader='varying vec3 upholstery;\n'+shader.vertexShader.replace('#include <project_vertex>',`
    #include <project_vertex>
    upholstery=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;`)
   shader.fragmentShader='varying vec3 upholstery;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 nWorld=inverseTransformDirection(normal,viewMatrix);
    float edge=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.);
    float sky=clamp(.45+.45*nWorld.y+.23*nWorld.z,.08,1.);
    float hollow=smoothstep(.29,.35,upholstery.y)*(1.-smoothstep(.35,.42,upholstery.y));
    float back=smoothstep(.45,.55,upholstery.y)*(1.-smoothstep(.55,.85,upholstery.y));
    float seam=abs(fract((upholstery.z+5.8587)/.9322)-.5);
    float shade=(.56+.44*smoothstep(.02,.52,upholstery.y))*(1.-.46*hollow)*(1.-.36*back)
       *(1.-.45*exp(-seam*26.)*smoothstep(.28,.39,upholstery.y));
    vec2 napUV=upholstery.xz*.66+upholstery.yy*.36;
    float brushed=texture2D(map,napUV).g;
    float pile=texture2D(map,napUV*2.7).g;
    vec3 corner=vec3(1.87,.55,upholstery.z < -6. ? -6.7555 : -5.1035);
    vec3 gap=(upholstery-corner)*vec3(6.,7.,4.5);
    shade*=1.-.56*exp(-dot(gap,gap));
    shade*=.96+pile*.48;
    outgoingLight=shade*(outgoingLight*(.79+brushed*3.5)+
      vec3(.046,.124,.11)*sky*(.16+.9*edge+.24*max(0.,nWorld.y)));
    #include <opaque_fragment>`)
  }
  return velvet
 }
 const roughness={marble:.33,walnut:.52,rug:.99,splash:.4}[file]
 return new T.MeshStandardMaterial({...settings,roughness})
}
// Thin piping follows the same superellipse as the upholstered seat and back.
function piping(geometry,matrix){
 geometry.computeBoundingBox()
 const span=geometry.boundingBox.getSize(new V()).multiplyScalar(.5)
 const seat=span.z>span.y,points=[],power=2/4.25
 const signed=v=>Math.sign(v)*Math.pow(Math.abs(v),power)
 for(let i=0;i<96;i++){
  const angle=i*Math.PI/48,x=span.x*signed(Math.cos(angle)),edge=signed(Math.sin(angle))
  points.push(seat?new V(x,.013,span.z*edge):new V(x,span.y*edge,.016))
 }
 const cord=new T.TubeGeometry(new T.CatmullRomCurve3(points,true),128,.004,6,true)
 const welt=new T.Mesh(cord,new T.MeshStandardMaterial({color:0x397c6c,roughness:.94}))
 welt.applyMatrix4(matrix);scene.add(welt)
}
function apron(){
 const wood=finishMaterial('walnut',texture('walnut'))
 wood.color.set(0xc7b1a4)
 for(const side of [-1,1]){
  for(const [x,z,w,d] of [[4.189,-1.457+side*.592,2.23,.04],[4.189+side*1.10,-1.457,.04,1.18]]){
   const g=new RoundedBoxGeometry(w,.085,d,1,.005)
   const uv=g.attributes.uv
   for(let j=0;j<uv.count;j++)uv.setXY(j,uv.getY(j)*.07,uv.getX(j))
   const beam=new T.Mesh(g,wood);beam.position.set(x,.648,z);beam.receiveShadow=true;beam.castShadow=true;scene.add(beam)
  }
 }
}

// Mitered gilded moulding around the existing hall print. Offsets are
// measured from the aperture, depth from the face of the canvas.
function hallPortrait(){
 // Fit the supplied poster at its original aspect ratio. Leave the viewer
 // controls outside the printed title and artwork regions.
 const map=loader.load('photos/matisse-flowers.png',()=>dirty=true)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
 const paper=new T.MeshBasicMaterial({map})
 paper.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   if(vMapUv.x>710./812. && vMapUv.y<202./1172.)
    diffuseColor=texture2D(map,vec2(0.982,0.65));
  `)
 }
 const poster=new T.Mesh(new T.PlaneGeometry(.974,1.406),paper)
 poster.position.set(0,1.66,-8.07)
 scene.add(poster);pick.push(poster)

 const profile=[
  [0,-.009,0x654124],[0,.013,0x875a2c],[.005,.018,0xe9bc76],
  [.012,.018,0xb88442],[.016,.011,0x72502f],[.021,.011,0xa87941],
  [.037,.027,0xc29250],[.041,.034,0xe7b76b],[.048,.037,0xf2ca87],
  [.055,.034,0xbd8844],[.06,.025,0x82552e],[.06,-.05,0x74492a],
  [.052,-.052,0x74492a],[.052,-.061,0x74492a]
 ]
 const vertices=[],colors=[]
 function corner(i,j){
  const [offset,z]=profile[i]
  return [(j===0||j===3?-1:1)*(.482+offset),(j<2?-1:1)*(.698+offset),z]
 }
 for(let i=0;i<profile.length-1;i++){
  const color=new T.Color(profile[i][2])
  for(let j=0;j<4;j++){
   const next=(j+1)%4
   const a=corner(i,j),b=corner(i+1,j),c=corner(i+1,next),d=corner(i,next)
   vertices.push(...a,...b,...c,...a,...c,...d)
   for(let k=0;k<6;k++)colors.push(color.r,color.g,color.b)
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.computeVertexNormals()
 const frame=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.48,metalness:.24,envMapIntensity:.26}))
 frame.position.set(0,1.66,-8.07)
 frame.castShadow=frame.receiveShadow=true
 scene.add(frame);pick.push(frame)
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=512
 const ctx=canvas.getContext('2d')
 ctx.filter='blur(10px)';ctx.fillStyle='rgba(54,33,17,.43)'
 ctx.fillRect(41,32,430,448)
 const shadow=new T.Mesh(new T.PlaneGeometry(1.29,1.73),new T.MeshBasicMaterial({map:new T.CanvasTexture(canvas),transparent:true,depthWrite:false}))
 shadow.position.set(-.015,1.638,-8.119)
 scene.add(shadow)
}
