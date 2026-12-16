'use strict';
const CROPG={cer:['Cereals and legumes','Зерновые и бобовые'],veg:['Vegetables and berries','Овощи и ягоды'],tree:['Orchards and palms','Сады и пальмы'],ind:['Fodder and industrial','Кормовые и технические']};
// [English, Russian, hot-day threshold °C (assumption), water sensitivity, default revenue $/ha a year (editable), group]
const CROPS={wheat:['Wheat','Пшеница',34,.24,1800,'cer'],barley:['Barley','Ячмень',35,.18,1500,'cer'],rice:['Rice','Рис',37,.30,2200,'cer'],maize:['Forage maize','Кукуруза на корм',38,.25,2500,'cer'],sorghum:['Sorghum','Сорго',40,.15,1200,'cer'],chickpea:['Chickpea','Нут',35,.16,1400,'cer'],lentil:['Lentil','Чечевица',34,.16,1500,'cer'],faba:['Faba bean','Бобы фава',33,.20,2000,'cer'],
veg:['Greenhouse vegetables','Тепличные овощи',40,.18,45000,'veg'],tomato:['Tomato (open field)','Томаты (открытый грунт)',36,.22,12000,'veg'],potato:['Potato','Картофель',32,.24,9000,'veg'],onion:['Onion','Лук',36,.22,8000,'veg'],strawberry:['Strawberry','Клубника',34,.22,30000,'veg'],
palm:['Date palm','Финиковая пальма',46,.14,14000,'tree'],olive:['Olive','Олива',42,.14,5000,'tree'],grape:['Grape','Виноград',38,.18,9000,'tree'],citrus:['Citrus','Цитрусовые',40,.20,9000,'tree'],almond:['Almond','Миндаль',40,.17,5000,'tree'],pistachio:['Pistachio','Фисташки',44,.14,8000,'tree'],pomegranate:['Pomegranate','Гранат',44,.14,8000,'tree'],mango:['Mango','Манго',44,.20,9000,'tree'],banana:['Banana','Бананы',38,.26,12000,'tree'],
alfalfa:['Alfalfa','Люцерна',38,.27,3000,'ind'],cotton:['Cotton','Хлопок',38,.24,1800,'ind'],sugarcane:['Sugarcane','Сахарный тростник',40,.28,3500,'ind'],beet:['Sugar beet','Сахарная свёкла',32,.24,3000,'ind'],sunflower:['Sunflower','Подсолнечник',36,.18,1200,'ind'],sesame:['Sesame','Кунжут',40,.15,1200,'ind']};
const mean=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:NaN,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const median=a=>{const s=[...a].sort((x,y)=>x-y),n=s.length;return n?(n%2?s[(n-1)/2]:(s[n/2-1]+s[n/2])/2):NaN};
const quant=(a,q)=>{const s=[...a].sort((x,y)=>x-y);return s[Math.ceil(q*(s.length-1))]};
function ncdf(x){const a=Math.abs(x)/Math.SQRT2,t=1/(1+.3275911*a),y=1-(((((1.061405429*t-1.453152027)*t)+1.421413741)*t-.284496736)*t+.254829592)*t*Math.exp(-a*a);return .5*(1+(x<0?-y:y))}
// Theil-Sen trend and Mann-Kendall significance
function sen(ys,xs){const sl=[];for(let i=0;i<ys.length;i++)for(let j=i+1;j<ys.length;j++)if(xs[j]!==xs[i])sl.push((ys[j]-ys[i])/(xs[j]-xs[i]));const b=sl.length?median(sl):0;return{slope:b,icpt:median(ys.map((y,i)=>y-b*xs[i]))}}
function mk(ys){const n=ys.length;let s=0;for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)s+=Math.sign(ys[j]-ys[i]);const c={};ys.forEach(v=>c[v]=(c[v]||0)+1);let tie=0;for(const k in c){const q=c[k];tie+=q*(q-1)*(2*q+5)}
const v=(n*(n-1)*(2*n+5)-tie)/18,z=s===0||v<=0?0:(s-Math.sign(s))/Math.sqrt(v);return{s,z,p:2*(1-ncdf(Math.abs(z)))}}
// FAO-56 extraterrestrial radiation (mm/day) and Hargreaves-Samani ET0
function ra(lat,doy){const f=lat*Math.PI/180,dr=1+.033*Math.cos(2*Math.PI/365*doy),de=.409*Math.sin(2*Math.PI/365*doy-1.39),ws=Math.acos(clamp(-Math.tan(f)*Math.tan(de),-1,1));return .408*(24*60/Math.PI)*.082*dr*(ws*Math.sin(f)*Math.sin(de)+Math.cos(f)*Math.cos(de)*Math.sin(ws))}
function harg(tx,tn,lat,doy){return Math.max(0,.0023*ra(lat,doy)*((tx+tn)/2+17.8)*Math.sqrt(Math.max(tx-tn,0)))}
const doyOf=(y,m,d)=>Math.round((Date.UTC(y,m-1,d)-Date.UTC(y,0,0))/864e5);
function parsePower(j,lat,dT){dT=dT||0;const P=j&&j.properties&&j.properties.parameter;if(!P||!P.T2M_MAX)throw new Error('NASA POWER: unexpected response');
const Y={},SR={};let tot=0,miss=0;for(const d in P.T2M_MAX){tot++;const tx0=P.T2M_MAX[d],tn0=P.T2M_MIN[d],pr=P.PRECTOTCORR[d];if(![tx0,tn0,pr].every(v=>typeof v==='number'&&v>-990)){miss++;continue}const tx=tx0+dT,tn=tn0+dT;
const y=+d.slice(0,4),v=Y[y]||(Y[y]={y,t:[],et:0,rain:0});v.t.push(tx);v.et+=harg(tx,tn,lat,doyOf(y,+d.slice(4,6),+d.slice(6,8)));v.rain+=pr;const mo=+d.slice(4,6);if(mo>=10||mo<=3){const sy=mo>=10?y+1:y;SR[sy]=(SR[sy]||0)+pr}}
const years=Object.values(Y).filter(v=>v.t.length>=330).sort((a,b)=>a.y-b.y);years.forEach(v=>{v.sr=v.y>1981&&SR[v.y]!=null?SR[v.y]:null});if(!years.length)throw new Error('NASA POWER: no complete years');return{years,missing:tot?miss/tot:1}}
// height correction: plot vs mean height of the ~50 km grid cell (standard lapse 6.5 °C/km), only if the gap is 30 m or more, capped at ±4 °C
function lapse(plot,cell){if(!plot||!cell||plot.length<1||cell.length<4)return null;const p=mean(plot),m=mean(cell),dz=p-m;if(!isFinite(dz))return null;const dT=Math.abs(dz)>=30?Math.max(-4,Math.min(4,-.0065*dz)):0;return{plot:p,cell:m,dz,dT}}
// Open-Meteo daily arrays -> [{y,t[]}] (complete years only)
function parseDaily(j,key){const D=j&&j.daily;if(!D||!D.time)throw new Error('unexpected response');const k=Object.keys(D).find(x=>x.indexOf(key)===0);if(!k)throw new Error('no '+key);const Y={};D.time.forEach((d,i)=>{const v=D[k][i];if(typeof v!=='number')return;const y=+d.slice(0,4);(Y[y]||(Y[y]={y,t:[]})).t.push(v)});return Object.values(Y).filter(v=>v.t.length>=330).sort((a,b)=>a.y-b.y)}
// delta-method warming rate (hot days per year) from a climate-model daily series
function cmipRates(years){const r={};for(const k in CROPS){const th=CROPS[k][2],h=y=>y.t.filter(v=>v>=th).length,a=years.filter(y=>y.y>=1991&&y.y<=2020).map(h),b=years.filter(y=>y.y>=2036&&y.y<=2050).map(h);if(a.length<20||b.length<10)throw new Error('model series too short');r[k]=(mean(b)-mean(a))/37.5}return r}
function area(p){const k=Math.cos(mean(p.map(c=>c[1]))*Math.PI/180);let s=0;p.forEach((c,i)=>{const n=p[(i+1)%p.length];s+=(c[0]-p[0][0])*(n[1]-p[0][1])-(n[0]-p[0][0])*(c[1]-p[0][1])});return Math.abs(s)/2*111320*111132*k/1e4}
function inPoly(x,y,r){let v=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const a=r[i],b=r[j];if((a[1]>y)!=(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])v=!v}return v}
function parseCoords(s){s=s.trim();let m=s.match(/^(-?\d+(?:\.\d+)?)[\s,;]+(-?\d+(?:\.\d+)?)$/);if(m)return ok(+m[1],+m[2]);
const g=[...s.matchAll(/(\d+(?:\.\d+)?)\s*[°\s]\s*(?:(\d+(?:\.\d+)?)\s*['′]\s*)?(?:(\d+(?:\.\d+)?)\s*["″]\s*)?([NSEWnsew])/g)];if(g.length===2){const v=g.map(x=>({d:(+x[1]+(+x[2]||0)/60+(+x[3]||0)/3600)*(/[SWsw]/.test(x[4])?-1:1),h:x[4].toUpperCase()}));const la=v.find(x=>x.h=='N'||x.h=='S'),lo=v.find(x=>x.h=='E'||x.h=='W');if(la&&lo)return ok(la.d,lo.d)}return null;function ok(a,b){return Math.abs(a)<=90&&Math.abs(b)<=180?[a,b]:null}}
function arcgisUrl(base,field,val){return base.replace(/\/+$/,'').replace(/\/query$/,'')+'/query?where='+encodeURIComponent(field+"='"+String(val).replace(/'/g,"''")+"'")+'&outFields=*&returnGeometry=true&outSR=4326&f=geojson'}
function ringsOf(g){if(!g)return[];if(g.type=='Polygon')return[g.coordinates[0]];if(g.type=='MultiPolygon')return g.coordinates.map(p=>p[0]);return[]}
function osmRings(j){return(j.elements||[]).filter(e=>e.geometry&&e.geometry.length>=4).map(e=>({id:e.id,tags:e.tags||{},ring:e.geometry.map(g=>[g.lon,g.lat])}))}
function demoData(lat,lon){let r=Math.abs(Math.round(lat*1000+lon*7000))||1;const rnd=()=>(r=r*16807%2147483647)/2147483647,years=[],M=34.5-.4*Math.abs(lat-24),A=Math.max(6,9+.3*(lat-20));
for(let i=0;i<45;i++){const t=[];for(let d=0;d<365;d++)t.push(M+A*Math.cos((d-200)/365*2*Math.PI)+(rnd()-.5)*8+.04*(i-22));years.push({y:1981+i,t,et:2100-25*(lat-24)+(rnd()-.5)*150,rain:Math.max(20,100+15*Math.max(0,lat-28)+(rnd()-.5)*60)})}
return{demo:true,src:'synthetic',years,elev:Array.from({length:25},()=>10+rnd()*6),missing:0,pending:{},notes:{}}}
function model(d,o){const c=CROPS[o.crop],cur=d.years[d.years.length-1].y,hot=y=>y.t.filter(v=>v>=c[2]).length;
const ser=(d.ext||[]).map(e=>({y:e.y,h:e.t.filter(v=>v+(d.extBias||0)>=c[2]).length})).concat(d.years.map(y=>({y:y.y,h:hot(y)}))).sort((a,b)=>a.y-b.y);
const xs=ser.map(s=>s.y),ys=ser.map(s=>s.h),f=sen(ys,xs),m=mk(ys),level=yr=>Math.max(0,f.icpt+f.slope*yr);
const et=mean(d.years.map(y=>y.et)),rain=mean(d.years.map(y=>y.rain)),hasE=d.elev&&d.elev.length>3,lo=hasE?Math.min(...d.elev):0,drop=hasE?Math.max(...d.elev)-lo:0;
const low=drop>1?d.elev.filter(e=>e<=lo+.25*drop).length/d.elev.length:0,terr=1+.3*low*Math.min(drop/10,1);
const water=c[3]*clamp((et-rain-1200)/2000,0,1);const srs=d.years.map(y=>y.sr).filter(v=>v!=null),srm=srs.length>=20?median(srs):null,dro=srm>0&&!o.irr?d.years.filter(y=>y.sr!=null).map(y=>({y:y.y,v:Math.min(60,(o.crop==='wheat'?50:150*c[3])*Math.max(0,(srm-y.sr)/srm))})):[],dm=dro.length?mean(dro.map(x=>x.v)):0,loss=h=>Math.min(85,(.4*(1-Math.exp(-h/60))+water)*100*terr+dm);
const rate=d.cmip?d.cmip.rates[o.crop]:null,base=clamp(level(cur+o.hz),0,366);
const fast=clamp(Math.max(base,rate==null?base+Math.max(f.slope,0)*o.hz:level(cur)+Math.max(rate,0)*o.hz),0,366);
const stress=clamp(Math.max(quant(ys.slice(-20),.9)+Math.max(f.slope,0)*o.hz,fast),0,366);
const days={base,fast,stress},all={base:loss(base),fast:loss(fast),stress:loss(stress)},pct=all[o.sc],revenue=o.rev*o.ha*o.hz,lost=revenue*pct/100;
return{lossFn:loss,dro,dm,srm,pct,all,days:days[o.sc],dayz:days,hist:mean(ys.slice(-15)),et,rain,low,drop,hasE,revenue,lost,net:revenue-lost,rating:pct<12?'A':pct<22?'B':pct<35?'C':'D',o,ser,f,mk:m,cur,rate,cmipUsed:rate!=null}}
// numbers shared by the dashboard preview and the report
function repData(d,r,o){const c=r.cur,list=[['short',1],['short',3],['mid',Math.max(1,2030-c)],['mid',10],['long',Math.max(1,2050-c)]],seen={},hz=[];
list.forEach(([k,h])=>{if(seen[h])return;seen[h]=1;const x=model(d,{...o,hz:h});hz.push({k,h,yr:c+h,days:x.dayz,all:x.all,pct:x.pct,lost:x.revenue*x.pct/100})});hz.sort((a,b)=>a.h-b.h);
const dmap={};(r.dro||[]).forEach(x=>dmap[x.y]=x.v-r.dm);const yl=r.ser.map(s=>Math.min(85,Math.max(0,r.lossFn(s.h)+(dmap[s.y]||0)))),n=yl.length,aal=mean(yl);let s=12345;const rnd=()=>(s=(s*1664525+1013904223)%4294967296)/4294967296,bs=[];
for(let b=0;b<1000;b++){let m=0;for(let i=0;i<n;i++)m+=yl[Math.floor(rnd()*n)];bs.push(m/n)}
const di=(r.dro||[]).length?r.dro.reduce((b,x)=>x.v>b.v?x:b,{v:-1}):null,dry=di&&di.v>0?{y:di.y,pct:Math.min(85,Math.max(0,r.lossFn(r.ser.find(s=>s.y===di.y)?r.ser.find(s=>s.y===di.y).h:r.ser[r.ser.length-1].h)+(di.v-r.dm))),conc:null}:null;if(dry)dry.conc=aal>0?dry.pct/aal:null;
return{hz,yl,n,aal,dry,ci:[quant(bs,.05),quant(bs,.95)],p10:quant(yl,.9),p50:n>=50?quant(yl,.98):null,mx:Math.max(...yl),annRev:o.rev*o.ha,curve:[0,10,20,40,60,90,120,150,200,250].map(h=>[h,r.lossFn(h)])}}
// Portfolio: plots added from assessments; sums yearly losses over common years
function pfEntry(d,r,o,label){const R=repData(d,r,o),dv={},yv={};(r.dro||[]).forEach(x=>dv[x.y]=x.v);r.ser.forEach((s,i)=>yv[s.y]=R.yl[i]);return{label,crop:o.crop,irr:!!o.irr,ha:o.ha,rev:R.annRev,yv,dv,aal:R.aal}}
function portfolio(L){if(!L.length)return null;let ys=Object.keys(L[0].yv).map(Number).filter(y=>L.every(e=>e.yv[y]!=null));if(!ys.length)return null;const rev=L.reduce((a,e)=>a+e.rev,0);if(!(rev>0))return null;
const pc=ys.map(y=>L.reduce((a,e)=>a+e.rev*e.yv[y],0)/rev),dr=ys.map(y=>L.reduce((a,e)=>a+e.rev*(e.dv[y]||0),0)/rev),aal=mean(pc),mi=pc.indexOf(Math.max(...pc)),di=dr.indexOf(Math.max(...dr)),sumW=L.reduce((a,e)=>a+e.rev*Math.max(...ys.map(y=>e.yv[y])),0)/rev;
return{ser:ys.map((y,i)=>({y,pct:pc[i],dro:dr[i]})),n:L.length,years:ys.length,rev,aal,p10:quant(pc,.9),worst:{y:ys[mi],pct:pc[mi]},dry:dr[di]>0?{y:ys[di],pct:pc[di],conc:aal>0?pc[di]/aal:null}:null,sumWorst:sumW,divers:sumW>0?1-pc[mi]/sumW:0,loss$:rev*aal/100}}
// Critic agents: [agent, level, english, russian]
function critics(d,r,p,yrNow){const o=r.o,R=[],add=(a,ok,en,ru,l='fail')=>R.push([a,ok?'ok':l,en,ru]),n=r.ser.length,last=d.years[d.years.length-1].y;yrNow=yrNow||new Date().getFullYear();
add('Source',!d.demo,d.demo?'Synthetic demo climate. Not for decisions.':'NASA POWER daily data, '+d.years.length+' years ('+d.years[0].y+'–'+last+')',d.demo?'Синтетический демо-климат. Не для решений.':'Ежедневные данные NASA POWER, лет: '+d.years.length+' ('+d.years[0].y+'–'+last+')','warn');
add('History',n>=45,n+' years of history in the trend ('+r.ser[0].y+'–'+last+')','Лет истории в тренде: '+n+' ('+r.ser[0].y+'–'+last+')',n>=30?'warn':'fail');
add('Freshness',last>=yrNow-1,'Latest full year is '+last,'Последний полный год: '+last,'warn');
if(!d.demo){if(d.pending&&d.pending.ext)R.push(['ERA5 check','warn','Loading 1975–1980 and the ERA5 cross-check…','Загружаем 1975–1980 и сверку с ERA5…']);
else if(d.ext){const g=Math.abs(d.bias).toFixed(1),w=d.bias>0;add('ERA5 check',Math.abs(d.bias)<2,'ERA5 agrees with NASA POWER (difference '+g+' °C on 1981–1985); 1975–1980 added','ERA5 согласуется с NASA POWER (разница '+g+' °C в 1981–1985); 1975–1980 добавлены','warn');if(Math.abs(d.bias)>=2)R[R.length-1][2]='ERA5 is '+g+' °C '+(w?'warmer':'cooler')+' than NASA POWER on 1981–1985; 1975–1980 added after correcting for it',R[R.length-1][3]='ERA5 на '+g+' °C '+(w?'теплее':'холоднее')+' NASA POWER в 1981–1985; 1975–1980 добавлены с поправкой'}
else R.push(['ERA5 check','warn','ERA5 unavailable ('+(d.notes.ext||'no answer')+'). History starts in 1981.','ERA5 недоступен ('+(d.notes.ext||'нет ответа')+'). История с 1981 года.'])}
add('Completeness',d.missing<.05,Math.round(d.missing*1000)/10+'% of days missing','Пропущено дней: '+Math.round(d.missing*1000)/10+'%');
add('Trend',r.mk.p<.05,'Hot-day trend is statistically significant (p='+r.mk.p.toFixed(3)+', '+(r.f.slope>=0?'+':'')+r.f.slope.toFixed(2)+' days a year)','Тренд жарких дней значим (p='+r.mk.p.toFixed(3)+', '+(r.f.slope>=0?'+':'')+r.f.slope.toFixed(2)+' дн. в год)','warn');
if(!d.demo){if(d.pending&&d.pending.cmip)R.push(['Projection','warn','Loading the CMIP6 climate-model projection…','Загружаем проекцию климатических моделей CMIP6…']);
else if(r.cmipUsed){const a=r.rate,b=r.f.slope,okc=Math.sign(a)==Math.sign(b)||Math.abs(a-b)<.15;add('Projection',okc&&(Math.abs(b)<.05||Math.abs(a/b)<3),'CMIP6 rate '+a.toFixed(2)+' and observed trend '+b.toFixed(2)+' days a year agree','CMIP6 ('+a.toFixed(2)+') и наблюдаемый тренд ('+b.toFixed(2)+' дн. в год) согласуются','warn')}
else R.push(['Projection','warn','CMIP6 unavailable ('+(d.notes.cmip||'no answer')+'). Faster scenario uses twice the observed trend.','CMIP6 недоступен ('+(d.notes.cmip||'нет ответа')+'). Быстрый сценарий: удвоенный наблюдаемый тренд.'])}
add('Geography',p.every(c=>c[0]>=BB[0]&&c[0]<=BB[2]&&c[1]>=BB[1]&&c[1]<=BB[3]),'Plot is inside the MENA window','Участок в пределах региона MENA');
const mx=mean(p.map(c=>c[0])),my=mean(p.map(c=>c[1]));
add('Land',LAND.some(g=>inPoly(mx,my,g)),'Centre is on land (coarse 1:50m coastline)','Центр на суше (грубая береговая линия 1:50 млн)','warn');
add('Terrain',r.hasE,'Elevation data loaded','Данные о рельефе загружены','warn');
add('Inputs',o.ha>=.1&&o.ha<=5000&&o.rev>0,'Area 0.1–5,000 ha and revenue above zero','Площадь 0,1–5000 га, выручка больше нуля');
add('Physics',r.et>500&&r.et<4000&&r.rain>=0&&r.days>=0&&r.days<=366,'Evaporation, rain and hot days are plausible','Испаряемость, осадки и жаркие дни правдоподобны');
add('Scenarios',r.all.base<=r.all.fast&&r.all.fast<=r.all.stress,'Baseline ≤ accelerated ≤ stress','Базовый ≤ ускоренный ≤ стресс');
add('Money',Math.abs(r.revenue-r.lost-r.net)<1&&r.lost>=0&&r.lost<=r.revenue,'Revenue − loss = adjusted revenue','Выручка − ущерб = итог');
const a=d.adj;add('Resolution',false,a?(a.dT?'Climate grid cell is about 50 km. Temperature adjusted by '+(a.dT>0?'+':'')+a.dT.toFixed(1)+' °C for the plot being '+Math.abs(a.dz).toFixed(0)+' m '+(a.dz>0?'higher':'lower')+' than the cell average. Wind, shade and irrigation are not captured':'Climate grid cell is about 50 km. Plot height is within 30 m of the cell average, no adjustment. Wind, shade and irrigation are not captured'):'Climate grid cell is about 50 km: local microclimate is not captured; height adjustment unavailable',a?(a.dT?'Ячейка климатической сетки около 50 км. Температура скорректирована на '+(a.dT>0?'+':'')+a.dT.toFixed(1)+' °C: участок на '+Math.abs(a.dz).toFixed(0)+' м '+(a.dz>0?'выше':'ниже')+' среднего по ячейке. Ветер, тень и орошение не учтены':'Ячейка климатической сетки около 50 км. Высота участка в пределах 30 м от среднего по ячейке, поправка не нужна. Ветер, тень и орошение не учтены'):'Ячейка климатической сетки около 50 км: местный микроклимат не учтён; поправка на высоту недоступна','warn');
add('Accuracy',false,'Not validated against loss records. Test on FAOSTAT wheat yields 1982–2023 (10 MENA countries): the annual hot-day count the model uses does not explain yield swings (r −0.3…+0.2); Oct–Mar rainfall does in rainfed North Africa (r 0.46–0.72). A drought term from Oct–Mar rain (wheat strength 50 per unit deficit; observed 27–106 in Morocco, Algeria, Tunisia, pooled 55–77) is now in the loss','Не проверена на реальных убытках. Тест на урожайности пшеницы FAOSTAT 1982–2023 (10 стран MENA): число жарких дней в году, на котором строится модель, колебания урожая не объясняет (r −0,3…+0,2); осадки окт–март объясняют в богарной Северной Африке (r 0,46–0,72). Засуха по осадкам окт–март добавлена в потери (для пшеницы 50 на единицу дефицита; наблюдалось 27–106 в Марокко, Алжире, Тунисе, объединённо 55–77)','warn');
return R}
const BB_DEFAULT=[-18,8,64,42];
if(typeof module!=='undefined')module.exports={repData,lapse,CROPG,CROPS,mean,median,sen,mk,ra,harg,doyOf,parsePower,parseDaily,cmipRates,area,inPoly,parseCoords,arcgisUrl,ringsOf,osmRings,demoData,model,critics,ncdf,quant,pfEntry,portfolio};
