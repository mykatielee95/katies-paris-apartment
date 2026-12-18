// The Sites gateway authenticates requests and injects the visitor ID.
// This handler must not be exposed on an origin that accepts spoofed IDs.
const json=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'private, no-store'}})
const actions=new Set(['status','checkout','portal','pet','play','pics'])
async function membership(req,env,url){
 const action=url.pathname.slice('/api/cat/'.length)
 if(!actions.has(action))return json({},404)
 if(req.method!=='POST'||req.headers.get('origin')!==url.origin||
    req.headers.get('content-type')!=='application/json')return json({},403)
 const {STRIPE_SECRET_KEY:key,CAT_CLUB_MODE:mode,DB}=env
 const test=mode==='test'
 const prices={1:env.STRIPE_PRICE_ID,5:env.STRIPE_PLAY_PRICE_ID,9:env.STRIPE_PICS_PRICE_ID}
 const photos=(env.CAT_PAW_PHOTOS||'').split(',').map(s=>s.trim()).filter(s=>/^https:\/\//.test(s))
 const available=[1,5,9].filter(n=>/^price_[a-zA-Z0-9]+$/.test(prices[n])&&(n!==9||photos.length))
 if(!DB||!['live','test'].includes(mode)||!key?.startsWith('sk_'+mode+'_')||!available.length||
    new Set(available.map(n=>prices[n])).size!==available.length)return json({enabled:false})
 let tier=1
 if(action==='checkout'){
  tier=(await req.json()).tier
  if(!available.includes(tier))return json({},400)
 }
 const price=prices[tier]
 const visitor=req.headers.get('oai-authenticated-user-id')
 const state={enabled:true,test,available,signedIn:!!visitor}
 if(!visitor)return json(state)
 const stripe=async(path,fields,idempotency)=>{
  const headers={Authorization:'Bearer '+key,'Stripe-Version':'2025-03-31.basil'}
  if(idempotency)headers['Idempotency-Key']=idempotency
  const response=await fetch('https://api.stripe.com/v1/'+path,{
   headers,method:fields?'POST':'GET',body:fields?new URLSearchParams(fields):undefined
  })
  if(!response.ok)throw Error('Stripe request failed')
  return response.json()
 }
 const lookup=()=>DB.prepare('SELECT customer FROM cat_members WHERE visitor=? AND mode=?').bind(visitor,mode).first('customer')
 let customer=await lookup()
 if(!customer&&action!=='checkout')return json(state)
 if(!customer){
  const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(url.origin+':'+visitor))
  const id=Array.from(new Uint8Array(hash),v=>v.toString(16).padStart(2,'0')).join('')
  const created=await stripe('customers',{},'cat-'+id)
  await DB.prepare('INSERT OR IGNORE INTO cat_members (visitor,mode,customer) VALUES (?,?,?)').bind(visitor,mode,created.id).run()
  customer=await lookup()
  if(!customer)throw Error('No customer')
 }
 const back=url.origin+'/?cat=return'
 if(action==='portal'){
  const portal=await stripe('billing_portal/sessions',{customer,return_url:back})
  return json({url:portal.url})
 }
 // Read Stripe on every protected action. Redirects never grant privileges.
 const subs=await stripe('subscriptions?status=all&limit=100&customer='+encodeURIComponent(customer))
 const current=subs.data.filter(s=>!['canceled','incomplete_expired'].includes(s.status))
 state.manage=current.length>0
 state.level=Math.max(0,...available.filter(n=>current.some(s=>s.status==='active'&&s.items.data.some(i=>i.price.id===prices[n]))))
 state.active=state.level>0
 if(action==='status')return json(state)
 if(action==='pics')return json(state.level===9?{photos}:state)
 if(action==='play'||action==='pet'){
  if(!state.active||(action==='play'&&state.level<5))return json(state)
  return json({motion:{type:action,duration:action==='pet'?2300:3400}})
 }
 if(state.manage||subs.has_more)return json(state)
 const plan=await stripe('prices/'+price)
 if(!plan.active||plan.currency!=='usd'||plan.unit_amount!==100*tier||plan.recurring?.interval!=='month'||
    plan.recurring.interval_count!==1||plan.recurring.usage_type!=='licensed'||plan.livemode===test)
  throw Error('Invalid monthly price')
 const open=await stripe('checkout/sessions?status=open&limit=1&customer='+encodeURIComponent(customer))
 if(open.data.length){
  const session=open.data[0]
  if(session.metadata?.plan===price)return json({url:session.url})
  await stripe('checkout/sessions/'+session.id+'/expire',{})
 }
 const checkout=await stripe('checkout/sessions',{
  mode:'subscription',customer,'line_items[0][price]':price,'line_items[0][quantity]':'1',
  'metadata[plan]':price,success_url:back,cancel_url:back
 },'club-'+customer+'-'+(open.data[0]?.id||'new')+'-'+Math.floor(Date.now()/600000))
 return json({url:checkout.url})
}
export default {
 async fetch(req,env){
  const url=new URL(req.url)
  if(!url.pathname.startsWith('/api/cat/'))return env.ASSETS.fetch(req)
  try{return await membership(req,env,url)}
  catch{return json({error:'Membership unavailable'},503)}
 }
}
