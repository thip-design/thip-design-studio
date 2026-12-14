const bangkokDay=(value=Date.now())=>new Date(new Date(value).getTime()+7*60*60*1000).toISOString().slice(0,10);
function summarize(orders,visits,now=Date.now()){
  const today=bangkokDay(now),counts=new Map();
  for(const visit of visits){const match=visit.pathname.match(/^analytics\/visitors\/(\d{4}-\d{2}-\d{2})\/[a-f0-9]{64}\.json$/);if(match)counts.set(match[1],(counts.get(match[1])||0)+1)}
  const days=Array.from({length:30},(_,i)=>{const date=bangkokDay(new Date(now).getTime()-i*86400000);return {date,visitors:counts.get(date)||0}});
  return {totalOrders:orders.length,todayOrders:orders.filter(o=>bangkokDay(o.createdAt)===today).length,todayVisitors:counts.get(today)||0,days};
}
function renderSummary(stats){
  const number=n=>n.toLocaleString('th-TH');
  return `<style>.dashboard-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:16px;margin:24px 0}.dashboard-stat{padding:24px;background:#fbf8f5;border:1px solid #e9e2de;border-radius:8px}.dashboard-stat strong{display:block;font-size:36px}.dashboard-table{width:100%;border-collapse:collapse}.dashboard-table th,.dashboard-table td{text-align:left;padding:10px;border-bottom:1px solid #e9e2de}.dashboard-table td:last-child{text-align:right}@media(max-width:640px){.dashboard-stats{grid-template-columns:1fr}}</style>
  <h1>แดชบอร์ดร้าน</h1><p>ข้อมูลตามเวลาไทย (Asia/Bangkok) · <a href="/admin-orders.html">รีเฟรชข้อมูล</a></p>
  <div class="dashboard-stats"><section class="dashboard-stat">ออเดอร์ทั้งหมด<strong>${number(stats.totalOrders)}</strong>รายการสั่งพิมพ์ออนไลน์</section><section class="dashboard-stat">ออเดอร์วันนี้<strong>${number(stats.todayOrders)}</strong>รายการที่สร้างวันนี้</section><section class="dashboard-stat">ผู้เข้าชมวันนี้<strong>${number(stats.todayVisitors)}</strong>เบราว์เซอร์ไม่ซ้ำวันนี้</section></div>
  <p>ออเดอร์รวมรายการที่ยังไม่แนบสลิป ไม่รวมงานที่ส่งผ่าน Google Forms</p>
  <details open><summary>จำนวนผู้เข้าชมรายวัน · 30 วันล่าสุด</summary><p>เริ่มเก็บหลังเปิดใช้แดชบอร์ด วันที่ก่อนหน้านั้นหรือวันที่ไม่มีข้อมูลจะแสดง 0 นับเบราว์เซอร์เดิมวันละหนึ่งครั้ง การเปลี่ยนเครื่อง เบราว์เซอร์ หรือล้างข้อมูลอาจนับเพิ่ม ไม่ระบุชื่อผู้เข้าชม</p><table class="dashboard-table"><thead><tr><th>วันที่ (ปี ค.ศ.)</th><th>ผู้เข้าชม</th></tr></thead><tbody>${stats.days.map(d=>`<tr><td>${d.date}</td><td>${number(d.visitors)}</td></tr>`).join('')}</tbody></table></details><h2 style="margin-top:40px">รายการคำสั่งซื้อ</h2>`;
}
const fulfillmentStatuses={pending:'รอ',in_production:'กำลังผลิต',completed:'เสร็จสิ้น'};
function renderOrderStatus(order){
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const status=Object.hasOwn(fulfillmentStatuses,order.fulfillmentStatus)?order.fulfillmentStatus:'pending';
  const colors={pending:'#fff3c4',in_production:'#dceeff',completed:'#d9f2df'};
  const paid=order.paymentReviewStatus==='verified';
  const hasSlip=order.files?.some(f=>f.field==='slip');
  const payment=paid?'ตรวจสอบยอดโอนแล้ว':hasSlip||order.status==='payment_submitted'?'แนบสลิปแล้ว — รอร้านตรวจสอบยอดโอน':'รอแนบสลิป';
  return `<p><strong style="display:inline-block;padding:8px 14px;border-radius:8px;background:${colors[status]}">สถานะงาน: ${fulfillmentStatuses[status]}</strong></p>
  <p>การชำระเงิน: <strong>${payment}</strong></p>
  ${!paid&&hasSlip?`<p style="font-size:13px;color:#756c68">ตรวจสอบยอดเงินจริงในบัญชีธนาคารก่อนกดยืนยัน การบันทึกงานเป็นเสร็จสิ้นจะไม่ยืนยันยอดเงินอัตโนมัติ</p><form action="/api/admin/order-status" method="post"><input type="hidden" name="orderId" value="${esc(order.id)}"><button name="action" value="verify-payment" type="submit" style="padding:10px 16px;background:#d9f2df;border:1px solid #88b994;border-radius:6px;cursor:pointer;font:inherit">ยืนยันตรวจสอบยอดโอนแล้ว</button></form>`:''}
  ${paid&&order.paymentReviewedAt?`<p>ตรวจสอบยอดโอนเมื่อ: ${esc(new Date(order.paymentReviewedAt).toLocaleString('th-TH',{timeZone:'Asia/Bangkok'}))}</p>`:''}
  <form action="/api/admin/order-status" method="post" style="margin:16px 0"><input type="hidden" name="orderId" value="${esc(order.id)}"><fieldset style="border:0;padding:0;margin:0"><legend>เปลี่ยนสถานะงาน</legend><div style="display:flex;gap:12px;flex-wrap:wrap;margin:12px 0">${Object.entries(fulfillmentStatuses).map(([value,label])=>`<label style="display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:10px 16px;border-radius:8px;cursor:pointer;background:${colors[value]};border:2px solid ${value===status?'#292727':'transparent'}"><input type="radio" name="fulfillmentStatus" value="${value}"${value===status?' checked':''} required>${label}</label>`).join('')}</div></fieldset><button type="submit" style="padding:10px 18px;cursor:pointer;font:inherit">บันทึกสถานะ</button></form>${order.fulfillmentUpdatedAt?`<p>อัปเดตสถานะงานล่าสุด: ${esc(new Date(order.fulfillmentUpdatedAt).toLocaleString('th-TH',{timeZone:'Asia/Bangkok'}))}</p>`:''}`;
}
module.exports={bangkokDay,summarize,renderSummary,fulfillmentStatuses,renderOrderStatus};
