import assert from 'node:assert/strict'
import worker from '../dist/server/index.js'
const origin='https://example.com'
let customer=null,subscriptions=[],plan=100,expected='price_cat'
const env={CAT_CLUB_MODE:'test',STRIPE_SECRET_KEY:'sk_test_fixture',STRIPE_PRICE_ID:'price_cat',STRIPE_PLAY_PRICE_ID:'price_play',STRIPE_PICS_PRICE_ID:'price_pics',CAT_PAW_PHOTOS:'https://example.com/paws.jpg',DB:{prepare(sql){
 return {bind(...values){return {first:async()=>customer,run:async()=>{customer=values[2]}}}}
}}}
const call=async(action,user='visitor',from=origin,bindings=env,tier=1)=>{
 const headers={'content-type':'application/json',origin:from}
 if(user)headers['oai-authenticated-user-id']=user
 const r=await worker.fetch(new Request(origin+'/api/cat/'+action,{method:'POST',headers,body:JSON.stringify({tier})}),bindings)
 return {status:r.status,...await r.json()}
}
globalThis.fetch=async(url,init)=>{
 const path=new URL(url).pathname.slice(4)
 if(path==='customers')return Response.json({id:'cus_example'})
 if(path==='prices/'+expected)return Response.json({active:true,currency:'usd',unit_amount:plan,livemode:false,recurring:{interval:'month',interval_count:1,usage_type:'licensed'}})
 if(path==='subscriptions')return Response.json({data:subscriptions})
 if(path==='checkout/sessions'&&init.method==='GET')return Response.json({data:[]})
 if(path==='checkout/sessions'){
  assert.equal(init.body.get('customer'),customer)
  assert.equal(init.body.get('mode'),'subscription')
  assert.equal(init.body.get('line_items[0][price]'),expected)
  return Response.json({url:'checkout'})
 }
 if(path==='billing_portal/sessions')return Response.json({url:'portal'})
 throw Error(path)
}
assert.equal((await call('status','visitor',origin,{})).enabled,false)
assert.equal((await call('play',null)).signedIn,false)
assert.equal((await call('checkout','visitor','https://other.example')).status,403)
assert.equal((await call('pet')).motion,undefined)
assert.equal((await call('checkout')).url,'checkout')
plan=200
assert.equal((await call('checkout')).status,503)
for(const [tier,id] of [[5,'price_play'],[9,'price_pics']]){
 expected=id
 plan=tier*100
 assert.equal((await call('checkout','visitor',origin,env,tier)).url,'checkout')
}
assert.equal((await call('checkout','visitor',origin,env,10)).status,400)
plan=1000
assert.equal((await call('checkout','visitor',origin,env,9)).status,503)
subscriptions=[{status:'active',items:{data:[{price:{id:'price_cat'}}]}}]
assert.equal((await call('checkout')).url,undefined)
assert.equal((await call('portal')).url,'portal')
assert.equal((await call('play')).motion,undefined)
assert.equal((await call('pet')).motion.type,'pet')
assert.equal((await call('pics')).photos,undefined)
subscriptions[0].items.data[0].price.id='price_play'
assert.equal((await call('pics')).photos,undefined)
assert.equal((await call('play')).motion.type,'play')
subscriptions[0].items.data[0].price.id='price_pics'
assert.equal((await call('pics')).photos.length,1)
assert.equal((await call('checkout','visitor',origin,env,2)).status,400)
assert.equal((await call('checkout','visitor',origin,{...env,CAT_PAW_PHOTOS:''},9)).status,400)
for(const action of ['play','pet'])assert.equal((await call(action)).motion.type,action)
for(const status of ['past_due','canceled','unpaid','incomplete']){
 subscriptions[0].status=status
 assert.equal((await call('play')).motion,undefined)
}
console.log('Membership checks passed with simulated Stripe responses')
