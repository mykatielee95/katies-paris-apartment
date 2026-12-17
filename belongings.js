function addBelongings(){
 const root=new T.Group();scene.add(root)
 const base='#faf3df',accent='#345b48',second='#b73427'
 function add(p,g,m,x,y,z){
  const o=new T.Mesh(g,typeof m==='string'?new T.MeshStandardMaterial({color:m,roughness:.78,envMapIntensity:.15}):m)
  o.position.set(x,y,z);p.add(o);return o
 }
 function box(p,m,x,y,z,w,h,d,r=.003){return add(p,new RoundedBoxGeometry(w,h,d,3,r),m,x,y,z)}
 function cord(p,m,r,...pts){return add(p,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(a=>new V(...a))),12,r,6,false),m,0,0,0)}
 const c=document.createElement('canvas');c.width=128;c.height=128
 const ctx=c.getContext('2d');ctx.filter='blur(6px)';ctx.fillStyle='#311608a0';ctx.fillRect(12,14,104,100)
 function shade(p,w,d,y){
 const sh=add(p,new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({transparent:true,map:new T.CanvasTexture(c),depthWrite:false}),0,y,0);sh.rotation.x=-Math.PI/2
 }
 const count=2
 for(let j=0;j<count;j++)for(let side of [-1,1]){
  const shoe=new T.Group();root.add(shoe)
  const paint=j?second:base,trim=j?'#f1e7d2':accent
  shoe.position.set(.776-(j===1?.084:0)+side*.014,.002,-.36-.355*j+side*.069)
  shoe.rotation.y=-Math.PI/2+[.22,-.25,.34][j]+side*.1
  shade(shoe,.155,.35,0)
  const sole='#f3ebdb'
  box(shoe,sole,0,.013,0,.111,.025,.281,.012)
  box(shoe,'#fff7e9',0,.026,0,.109,.013,.277,.006)
  const sections=[[-.136,.024,.084],[-.12,.048,.098],[-.09,.051,.095],[-.044,.049,.096],[-.018,.047,.11],[.025,.05,.082],[.07,.055,.061],[.11,.05,.055],[.132,.033,.044],[.136,.012,.034]]
  const pts=[],idx=[]
  sections.forEach(([z,r,h],a)=>{
   for(let k=0;k<=16;k++){
    const t=Math.PI*k/16
    pts.push(r*Math.cos(t),.028+(h-.028)*Math.sin(t)**.6,z)
    const b=a*17+k
    if(k&&a)idx.push(b-18,b-17,b,b-18,b,b-1)
   }
  })
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setIndex(idx);g.computeVertexNormals()
  const upper=add(shoe,g,paint,0,0,0);upper.material.side=T.DoubleSide
  box(shoe,trim,0,.064,-.126,.078,.068,.023,.01)
  const collar=add(shoe,new T.TorusGeometry(.032,.009,10,32),paint,0,.097,-.078)
  collar.rotation.x=Math.PI/2;collar.scale.y=1.39
  const hole=add(shoe,new T.SphereGeometry(1,24,14),'#362d29',0,.095,-.078);hole.scale.set(.029,.006,.041)
  box(shoe,trim,0,.102,-.024,.043,.009,.029).rotation.x=.49
  for(let k=0;k<5;k++){
   const z=-.008+k*.014,y=.103-k*.008
   cord(shoe,'#fff7e8',.0027,[-.027,y-.009,z],[0,y+.003,z+.003],[.027,y-.009,z+.007])
  }
  for(let s of [-1,1])for(let k=0;k<2;k++)cord(shoe,trim,.004,[s*.05,.036,.02+k*.022],[s*.049,.051,k*.022],[s*.04,.069,-.022+k*.022])
 }
 const stack=new T.Group()
 root.add(stack);stack.position.set(4.53,.771,-1.73)
 shade(stack,.313,.394,0)
 const titles=[
  ['#883129','A ROOM','OF ONE’S OWN','VIRGINIA WOOLF',-.12],
  ['#e5c89e','PRIDE AND','PREJUDICE','JANE AUSTEN',.08],
  ['#336152','THE SECRET','GARDEN','F. H. BURNETT',-.19]
 ]
 titles.forEach(([cover,l1,l2,author,angle],i)=>{
 const book=new T.Group();stack.add(book)
 book.position.set(i===1?.012:0,i*.04,i===1?-.01:0);book.rotation.y=Math.PI+angle
 book.scale.set(1.19-i*.065,1,1.15-i*.055)
 box(book,cover,0,.003,0,.184,.005,.257)
 box(book,'#f6e6c9',0,.02,0,.179,.031,.249)
 box(book,cover,-.089,.02,0,.009,.039,.257)
 box(book,cover,0,.038,0,.184,.005,.257)
 box(book,'#9c4333',.056,.022,.13,.011,.001,.036)
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=720
 const pen=canvas.getContext('2d'),ink=i===1?'#392b21':'#f9e2ac'
 pen.fillStyle=cover;pen.fillRect(0,0,512,720);pen.strokeStyle=pen.fillStyle=ink
 pen.lineWidth=3;pen.strokeRect(27,26,458,668);pen.lineWidth=1;pen.strokeRect(36,35,440,650)
 pen.textAlign='center';pen.font='bold 47px Georgia';pen.fillText(l1,256,177);pen.fillText(l2,256,237)
 pen.font='32px Georgia';pen.fillText(author,256,618)
 pen.translate(256,416)
 for(let k=0;k<18;k++){pen.beginPath();pen.ellipse(0,-57,19+i*3,64,0,0,Math.PI*2);pen.stroke();pen.rotate(Math.PI/9)}
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
 add(book,new T.PlaneGeometry(.181,.253),new T.MeshBasicMaterial({map}),0,.0407,0).rotation.x=-Math.PI/2
 book.traverse(o=>{if(o.isMesh){o.userData.item=4;pick.push(o)}})
 })
}
