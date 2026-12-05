// Set ecard to true to restore the saved service page and links on the next build.
const services={ecard:false};
function hideEcard(html){
 if(services.ecard)return html;
 return html
  .replace(/<article\b[^>]*class="order-card"[^>]*>[\s\S]*?<\/article>/gi,card=>/e-?cards?/i.test(card)?'':card)
  .replace(/<a\b[^>]*href="\/?ecard(?:\.html)?(?:[?#][^"]*)?"[^>]*>[\s\S]*?<\/a>/gi,'')
  .replace(/<option\b[^>]*>[^<]*e-?cards?[^<]*<\/option>/gi,'')
  .replace('ไม่ว่าจะเป็นโลโก้ การ์ด หรือ E-card เราออกแบบให้ทุกจุดทำงานร่วมกันอย่างกลมกลืน','ไม่ว่าจะเป็นโลโก้หรือการ์ด เราออกแบบให้ทุกจุดทำงานร่วมกันอย่างกลมกลืน');
}
module.exports={services,hideEcard};
