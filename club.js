let clubPanel,playMotion=null,clubState
const tiers=[[1,'Unlimited Pets'],[5,'Unlimited Pets + Playtime'],[9,'Unlimited Pets + Playtime + Paw Pics']]
const plans=document.createElement('dialog')
plans.id='plans'
plans.setAttribute('aria-labelledby','planTitle')
document.body.append(plans)
async function clubRequest(action,tier){
 const r=await fetch('/api/cat/'+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({tier}),cache:'no-store'})
 if(!r.ok)throw Error('Unavailable')
 return r.json()
}
function endPlay(){
 playMotion=null
 if(plans.open)plans.close()
 clubPanel?.remove()
 clubPanel=clubState=null
}
function petAt(e){
 if(!clubPanel)return false
 ray.setFromCamera({x:e.clientX*2/innerWidth-1,y:1-e.clientY*2/innerHeight},cam)
 ray.far=12
 if(ray.intersectObjects(pick,false)[0]?.object.userData.item!==5)return false
 if(clubState?.active)clubAction('pet')
 else clubPanel.hidden=false
 return true
}
function positionBubble(){
 if(!clubPanel||!visit?.ready||visit.time<.72||clubPanel.hidden)return
 const layout=[innerWidth,innerHeight,clubPanel.offsetWidth,clubPanel.offsetHeight].join()
 if(clubPanel.dataset.layout===layout)return
 clubPanel.dataset.layout=layout
 const portrait=innerWidth<=760&&innerHeight>=innerWidth
 const pt=new V(cat.position.x,cat.position.y+.55,cat.position.z).project(cam)
 const px=(pt.x+1)*innerWidth/2,py=(1-pt.y)*innerHeight/2
 const right=paper.classList.contains('onLeft')
 const w=clubPanel.offsetWidth,h=clubPanel.offsetHeight
 const bounds=paper.getBoundingClientRect()
 const low=portrait?12:right?bounds.right+12:12
 const high=(portrait?innerWidth:right?innerWidth:bounds.left)-w-12
 const x=T.MathUtils.clamp(px-w/2,low,high)
 const upper=portrait&&paper.classList.contains('above')?paper.getBoundingClientRect().bottom+12:12
 const lower=(portrait&&!paper.classList.contains('above')?paper.getBoundingClientRect().top:innerHeight)-h-16
 const below=py-h-22<upper
 const foot=cat.position.clone().project(cam)
 const y=T.MathUtils.clamp(below?(1-foot.y)*innerHeight/2+22:py-h-22,upper,lower)
 clubPanel.style.cssText='left:'+x+'px;top:'+y+'px'
 clubPanel.classList.add('visible')
}
function showPlans(){
 plans.innerHTML='<button class="dismiss" aria-label="Close plans">×</button><h2 id="planTitle">OnlyFangs</h2><p>Choose a monthly membership</p>'+
 tiers.map(([n,title])=>'<button class="tier" data-price="'+n+'"><span>'+title+'</span><strong>$'+n+'<small> / mo</small></strong></button>').join('')+
 '<p class="addons"><strong>Add-ons:</strong> Chin&nbsp;Scratches · Belly&nbsp;Rub&nbsp;Roulette · Purr&nbsp;on&nbsp;Demand · Biscuit&nbsp;Cam · VIP&nbsp;Lap&nbsp;Time</p>'+
 '<p class="terms">USD · Renews monthly · Cancel anytime</p><div id="payInfo" role="status"></div>'
 plans.showModal()
 plans.querySelector('.dismiss').onclick=()=>plans.close()
 plans.querySelectorAll('.tier').forEach(b=>b.onclick=()=>{
  plans.querySelectorAll('.tier').forEach(c=>c.setAttribute('aria-pressed',String(b===c)))
  paymentOptions()
 })
 paymentOptions()
}
function paymentOptions(){
 if(!plans.open)return
 const s=clubState,info=plans.querySelector('#payInfo')
 const n=Number(plans.querySelector('[aria-pressed=true]')?.dataset.price)
 if(!s){info.textContent='Checking membership…';return}
 if(s.error){info.innerHTML='<button data-act="status">Retry connection</button>';return}
 if(!s.enabled){info.textContent='Checkout isn’t available yet.';return}
 if(s.manage){info.innerHTML='<button data-act="portal">Manage subscription</button>';return}
 if(!n){info.textContent='';return}
 if(!s.available.includes(n)){info.textContent='This plan isn’t available yet.';return}
 if(!s.signedIn){info.innerHTML='<a target="_top" href="/signin-with-chatgpt?return_to=%2F%3Fcat%3Dreturn">Sign in to continue</a>';return}
 info.innerHTML='<button data-act="checkout">'+(s.test?'Test checkout':'Continue to Stripe')+' · $'+n+'/mo</button>'
}
plans.onclick=e=>{if(e.target.dataset.act)clubAction(e.target.dataset.act,Number(plans.querySelector('[aria-pressed=true]')?.dataset.price))}
plans.onclose=()=>{if(clubPanel&&!clubState?.active)clubPanel.hidden=false}
function renderClub(s){
 clubState=s
 if(s.active||s.manage){
  clubPanel.innerHTML=(s.active?'<button data-act="pet">Pet me</button>':'')+(s.level>=5?'<button data-act="play">Play</button>':'')+(s.level===9?'<button data-act="pics">Paw Pics</button>':'')+'<button data-act="portal">Manage</button><div role="status"></div>'
  clubPanel.hidden=false
 }
 paymentOptions()
}
async function clubAction(action,tier){
 const box=clubPanel
 if(!box||box.dataset.busy)return
 box.dataset.busy='yes'
 try{
  const s=await clubRequest(action,tier)
  if(box!==clubPanel)return
  if(s.url){location.assign(s.url);return}
  if(s.motion){
   playMotion={...s.motion,start:performance.now()}
   box.querySelector('[role=status]').textContent=s.motion.type==='pet'?'Purrr…':'Got it!'
  }else if(s.photos){
   plans.innerHTML='<button class="dismiss" aria-label="Close gallery">×</button><h2 id="planTitle">Paw Pics</h2>'
   for(const src of s.photos){const img=new Image();img.src=src;img.alt='Cat paws';plans.append(img)}
   plans.querySelector('.dismiss').onclick=()=>plans.close()
   plans.showModal()
  }else renderClub(s)
 }catch{
  if(box===clubPanel){
   if(action==='status')renderClub({error:true})
   else (plans.open?plans:box).querySelector('[role=status]').textContent='Couldn’t connect. Please try again.'
  }
 }finally{delete box.dataset.busy}
}
function catClub(){
 const box=clubPanel=document.createElement('aside')
 box.id='catBubble'
 box.innerHTML='<div>Would you like to pet me?</div><div class="reply"><button>Yes</button><button>No</button></div>'
 box.onclick=e=>{
  if(e.target.dataset.act)clubAction(e.target.dataset.act)
  else if(e.target.textContent==='Yes')showPlans()
  else if(e.target.textContent==='No')box.hidden=true
 }
 document.body.append(box)
 clubAction('status')
}
