const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {bangkokDay,summarize,renderSummary}=require('./admin-dashboard.cjs');
assert.equal(bangkokDay('2026-12-14T16:59:59Z'),'2026-12-14');
assert.equal(bangkokDay('2026-12-14T17:00:00Z'),'2026-12-15');
const stats=summarize([{createdAt:'2026-12-14T17:01:00Z'},{createdAt:'2026-12-14T16:00:00Z'}],[{pathname:'analytics/visitors/2026-12-15/'+'a'.repeat(64)+'.json'}],Date.parse('2026-12-14T18:00:00Z'));
assert.equal(stats.totalOrders,2);assert.equal(stats.todayOrders,1);assert.equal(stats.todayVisitors,1);assert.equal(stats.days.length,30);assert.equal(stats.days[1].visitors,0);assert.ok(renderSummary(stats).includes('ออเดอร์ทั้งหมด'));
const storage=new Map(),moduleMock={exports:{}};
vm.runInNewContext(fs.readFileSync(require.resolve('../api/cloud.js'),'utf8'),{module:moduleMock,require:name=>name==='@vercel/blob'?{
 put:async(path,value)=>storage.set(path,value),
 list:async({prefix})=>({blobs:[...storage.keys()].filter(p=>p.startsWith(prefix)).map(pathname=>({pathname})),hasMore:false}),
 get:async path=>({stream:new ReadableStream({start(c){c.enqueue(new TextEncoder().encode(storage.get(path)));c.close()}})})
}:name==='@vercel/blob/client'?{}:name==='../scripts/admin-dashboard.cjs'?require('./admin-dashboard.cjs'):require(name),URL,URLSearchParams,Buffer,Response,process:{env:{ADMIN_PASSWORD:'test-only'}}});
async function call(path,method='GET',body,headers={}){let status,data;const res={setHeader(){},status(n){status=n;return this},json(v){data=v},end(v){data=v}};await moduleMock.exports({url:path,method,body,headers},res);return {status,data}}
(async()=>{
 assert.equal((await call('/admin-orders.html')).status,401);
 const headers={origin:'https://example.test',host:'example.test'};
 assert.equal((await call('/api/visit','POST',{visitor:'not-valid'},headers)).status,400);
 assert.equal((await call('/api/visit','POST',{visitor:'a'.repeat(36)},{...headers,origin:'https://other.test'})).status,403);
 for(let i=0;i<2;i++)assert.equal((await call('/api/visit','POST',{visitor:'a'.repeat(36)},headers)).status,200);
 assert.equal(storage.size,1,'same daily browser must not be counted twice');
 await call('/api/visit','POST',{visitor:'b'.repeat(36)},headers);assert.equal(storage.size,2);
 const auth={authorization:'Basic '+Buffer.from('admin:test-only').toString('base64')};
 const dashboard=await call('/admin-orders.html','GET',undefined,auth);assert.ok(dashboard.data.includes('ผู้เข้าชมวันนี้'));assert.ok(dashboard.data.includes('รายการคำสั่งซื้อ'));
 assert.equal((await call('/api/orders','GET',undefined,auth)).data.length,0);
 const order={id:'TWS-test-status',createdAt:new Date().toISOString(),status:'payment_submitted',fields:{customer:'Test'},files:[],tokenHash:'unchanged'};
 storage.set('orders/'+order.id+'.json',JSON.stringify(order));
 const updateHeaders={...auth,...headers,'content-type':'application/x-www-form-urlencoded'};
 assert.equal((await call('/api/admin/order-status','POST',{orderId:order.id,fulfillmentStatus:'completed'},headers)).status,401);
 assert.equal((await call('/api/admin/order-status','POST',{orderId:order.id,fulfillmentStatus:'completed'},{...updateHeaders,origin:'https://other.test'})).status,403);
 assert.equal((await call('/api/admin/order-status','POST',{orderId:order.id,fulfillmentStatus:'unknown'},updateHeaders)).status,400);
 for(const status of ['pending','in_production','completed']){
  assert.equal((await call('/api/admin/order-status','POST','orderId='+order.id+'&fulfillmentStatus='+status,updateHeaders)).status,303);
  const saved=JSON.parse(storage.get('orders/'+order.id+'.json'));assert.equal(saved.fulfillmentStatus,status);assert.equal(saved.status,'payment_submitted');assert.equal(saved.tokenHash,'unchanged');assert.ok(saved.fulfillmentUpdatedAt);
 }
 const updatedDashboard=await call('/admin-orders.html','GET',undefined,auth);assert.ok(updatedDashboard.data.includes(' selected>เสร็จสิ้น</option>'));assert.ok(updatedDashboard.data.includes('บันทึกสถานะ'));assert.ok(updatedDashboard.data.includes('แนบสลิปแล้ว'));
 assert.equal(JSON.parse(storage.get('orders/'+order.id+'.json')).paymentReviewStatus,undefined,'completing work must not verify payment');
 assert.equal((await call('/api/admin/order-status','POST',{orderId:order.id,action:'verify-payment'},updateHeaders)).status,400);
 const withSlip=JSON.parse(storage.get('orders/'+order.id+'.json'));withSlip.files=[{field:'slip',filename:'slip.png',pathname:'uploads/slip.png'}];storage.set('orders/'+order.id+'.json',JSON.stringify(withSlip));
 assert.equal((await call('/api/admin/order-status','POST',{orderId:order.id,action:'verify-payment'},updateHeaders)).status,303);
 const verified=JSON.parse(storage.get('orders/'+order.id+'.json'));assert.equal(verified.paymentReviewStatus,'verified');assert.equal(verified.fulfillmentStatus,'completed');assert.ok(verified.paymentReviewedAt);
 const paidDashboard=await call('/admin-orders.html','GET',undefined,auth);assert.ok(paidDashboard.data.includes('ตรวจสอบยอดโอนแล้ว'));assert.ok(!paidDashboard.data.includes('รอร้านตรวจสอบยอดโอน'));for(const color of ['#ffe477','#85caff','#87dfa0'])assert.ok(paidDashboard.data.includes(color));
 console.log('PASS: authenticated status changes persist for all three states, reject invalid/cross-origin requests, retain payment and render selected status');
 console.log('PASS: Thai day boundary, order totals, daily deduplication, origin validation, admin authentication and dashboard rendering (mock storage only)');
})().catch(e=>{console.error(e);process.exitCode=1});
