const COLORS=['#007f82','#5c7192'], KEYS=['online','stores'];
const names=['ไปรษณีย์ / อินเทอร์เน็ต','ห้าง / ร้านค้าทั่วไป'];
const f=(v,d=1)=>v.toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});
const avg=a=>a.reduce((s,v)=>s+v,0)/a.length;
const sd=a=>{let m=avg(a);return Math.sqrt(avg(a.map(v=>(v-m)**2)))};
const text=(x,y,t,size=15,fill='#526879',anchor='start')=>`<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" text-anchor="${anchor}">${t}</text>`;
const line=(x1,y1,x2,y2,col='#e3e8ec',w=1)=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${col}" stroke-width="${w}"/>`;
const svg=(w,h,s)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" role="img" font-family="Tahoma, Arial, sans-serif">${s}</svg>`;
function bars(vals,unit,max){
  const w=620,h=188,x=205,r=510;
  const min=Math.min(0,Math.floor(Math.min(...vals)/25)*25);
  const scale=v=>x+(v-min)/(max-min)*(r-x);
  const zero=scale(0);
  let s='';
  const ticks=min<0?[min,0,max/2,max]:[0,max/2,max];
  ticks.forEach(v=>{
    const xx=scale(v);
    s+=line(xx,15,xx,142,v===0?'#9aaab4':'#e3e8ec');
    s+=text(xx,168,f(v,max<20?1:0),12,'#687984','middle');
  });
  vals.forEach((v,i)=>{
    const y=35+i*66,end=scale(v);
    s+=text(0,y+21,names[i],15);
    s+=`<rect x="${Math.min(zero,end)}" y="${y}" width="${Math.abs(end-zero)}" height="28" rx="2" fill="${COLORS[i]}"/>`;
    s+=text(Math.max(zero,end)+9,y+21,f(v,unit==='%'?1:2)+unit,18,COLORS[i]);
  });
  return svg(w,h,s);
}
function trend(rows){let w=1280,h=235,x=60,r=1110,y=22,b=190,max=Math.ceil(Math.max(...rows.flatMap(d=>KEYS.map(k=>d[k])))/500)*500,s='';for(let v=0;v<=max;v+=max/4){let yy=b-v/max*(b-y);s+=line(x,yy,r,yy);s+=text(x-10,yy+4,f(v,0),12,'#687984','end')}rows.forEach((d,i)=>{if(d.date.slice(5,7)==='01'){let xx=x+i/(rows.length-1)*(r-x);s+=text(xx,b+24,d.date.slice(0,4),12,'#687984','middle')}});KEYS.forEach((k,j)=>{let pts=rows.map((d,i)=>[x+i/(rows.length-1)*(r-x),b-d[k]/max*(b-y)]);s+=`<polyline points="${pts.map(p=>p.join(',')).join(' ')}" fill="none" stroke="${COLORS[j]}" stroke-width="3"/>`;let [xx,yy]=pts.at(-1);s+=`<circle cx="${xx}" cy="${yy}" r="4" fill="${COLORS[j]}"/>`;s+=text(xx+12,yy+5,f(rows.at(-1)[k],2),16,COLORS[j]);});return svg(w,h,s)}
function advanced(rows){let w=1040,h=440,s='';KEYS.forEach((k,j)=>{let x=70,r=1000,top=35+j*215,b=top+155;const yy=v=>b-(v+50)/100*(b-top);s+=text(x,top-12,names[j],17,COLORS[j]);[-50,-25,0,25,50].forEach(v=>{s+=line(x,yy(v),r,yy(v),v===0?'#9aaab4':'#e3e8ec');s+=text(x-12,yy(v)+4,v+'%',12,'#687984','end')});let mom=rows.slice(1).map((d,i)=>(d[k]/rows[i][k]-1)*100);let pts=mom.map((v,i)=>[x+i/(mom.length-1)*(r-x),yy(v)]);s+=`<polyline points="${pts.map(p=>p.join(',')).join(' ')}" fill="none" stroke="${COLORS[j]}" stroke-width="2"/>`;rows.slice(1).forEach((d,i)=>{if(d.date.slice(5,7)==='01'){let xx=x+i/(mom.length-1)*(r-x);s+=text(xx,b+21,d.date.slice(0,4),12,'#687984','middle')}})});return svg(w,h,s)}
const sel=document.querySelector('#end'); DATA.filter((d,i)=>i>=23).forEach(d=>sel.add(new Option(d.date.slice(0,7)+(d.date==='2026-08-01'?' (estimate)':''),d.date)));sel.value=DATA.at(-1).date;
function update(){const rows=DATA.filter(d=>d.date<=sel.value),last=rows.slice(-12),base=DATA.filter(d=>d.date.startsWith('2019'));const growth=KEYS.map(k=>(avg(last.map(d=>d[k]))/avg(base.map(d=>d[k]))-1)*100);const volatility=KEYS.map(k=>sd(rows.slice(1).map((d,i)=>(d[k]/rows[i][k]-1)*100)));
document.querySelector('#period').textContent=`แสดง ${rows.length} เดือน ตั้งแต่ ม.ค. 2019`;
document.querySelector('#trendTitle').textContent=`ดัชนี${rows.at(-1).online>rows.at(-1).stores?'ออนไลน์':'ห้างและร้านทั่วไป'}สูงกว่าเมื่อเทียบกับฐานปี 2019 ของแต่ละหมวด`;
document.querySelector('#growthTitle').textContent=`ค่าเฉลี่ยออนไลน์เพิ่ม ${f(growth[0])}% จากปีฐาน`;
document.querySelector('#volTitle').textContent=`ออนไลน์${volatility[0]>volatility[1]?'ผันผวนมากกว่า':'ผันผวนน้อยกว่า'}ในช่วงที่เลือก`;
document.querySelector('#growthPeriod').textContent=`ค่าเฉลี่ย 12 เดือน ${last[0].date.slice(0,7)} ถึง ${last.at(-1).date.slice(0,7)} เทียบปี 2019`;
document.querySelector('#volPeriod').textContent=`SD ของ MoM ก.พ. 2019 ถึง ${rows.at(-1).date.slice(0,7)} (${rows.length-1} ค่า)`;
document.querySelector('#trend').innerHTML=trend(rows);document.querySelector('#growth').innerHTML=bars(growth,'%',Math.ceil(Math.max(...growth)/500)*500);document.querySelector('#vol').innerHTML=bars(volatility,'',Math.ceil(Math.max(...volatility)/5)*5);
document.querySelector('#advanced').innerHTML=advanced(DATA);window.currentMetrics={end:sel.value,growth,volatility,rows:rows.length};}
sel.addEventListener('change',update);update();
let only=new URLSearchParams(location.search).get('view');if(only){document.body.classList.add('solo');let panel=document.querySelector('#'+only+'Panel');panel.style.display='block';panel.classList.add('active')}
