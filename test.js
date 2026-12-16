// Testing agent for Climate Risk Intelligence. Usage: node test.js [index.html]
// Part 1: unit tests of core.js. Part 2: the built page in jsdom with real Leaflet and a mocked network.
const {JSDOM}=require('jsdom'),fs=require('fs'),path=require('path');
const file=process.argv[2]||path.join(__dirname,'index.html'),T=[],ok=(n,c)=>T.push([n,!!c]);
const html=fs.readFileSync(file,'utf8');
// ---------- part 1: core unit tests ----------
const m=html.match(/<script>(const LAND=[\s\S]*?)<\/script>/)[1];const core=require('./core.js');
globalThis.BB=[-18,8,64,42];globalThis.LAND=[[[30,20],[60,20],[60,35],[30,35]]];
const C=core;
const power=(f)=>{const o={T2M_MAX:{},T2M_MIN:{},PRECTOTCORR:{}};for(let y=1981;y<=2025;y++)for(let d=0;d<365;d++){const dt=new Date(Date.UTC(y,0,1+d)),k=dt.toISOString().slice(0,10).replace(/-/g,''),tx=34+9*Math.cos((d-200)/365*2*Math.PI)+.05*(y-1981)+((y*31+d*17)%9-4)*.6;o.T2M_MAX[k]=tx;o.T2M_MIN[k]=tx-12;o.PRECTOTCORR[k]=((y+d)%11===0)?2:0}
if(f)o.T2M_MAX['19810105']=-999;return{properties:{parameter:o}}};
const P=C.parsePower(power(),25.7);
ok('POWER: 45 complete years',P.years.length===45&&P.years[0].y===1981&&P.years[44].y===2025);
ok('POWER: -999 counted as missing',C.parsePower(power(true),25.7).missing>0);
ok('POWER: ET0 and rain in plausible range',(()=>{const y=P.years[10];return y.et>1200&&y.et<3500&&y.rain>=0})());
ok('ET0 summer day 6–12 mm',(()=>{const e=C.harg(40,26,25.7,180);return e>6&&e<12})());
ok('Theil-Sen recovers slope',Math.abs(C.sen([2,4,6,8,10],[1,2,3,4,5]).slope-2)<1e-9);
ok('Mann-Kendall: trend vs flat',C.mk([1,2,3,4,5,6,7,8,9,10]).p<.001&&C.mk([5,5,5,5,5,5,5,5]).p>.9);
ok('CMIP rates need enough years',(()=>{try{C.cmipRates([{y:2000,t:[1]}]);return false}catch{return true}})());
ok('GPS: decimal, DMS and junk',String(C.parseCoords('25.6, 51.4'))=='25.6,51.4'&&Math.abs(C.parseCoords('25°41\'06"N 51°29\'06"E')[1]-51.485)<.001&&C.parseCoords('x')===null&&C.parseCoords('95, 10')===null);
ok('27 crops with sane parameters',Object.values(C.CROPS).length>=25&&Object.values(C.CROPS).every(v=>v[2]>=30&&v[2]<=50&&v[3]>0&&v[3]<.4&&v[4]>0&&C.CROPG[v[5]]));
const L1=C.lapse([1000],[400,400,400,400]),L2=C.lapse([410],[400,400,400,400]),L3=C.lapse([3000],[0,0,0,0]);
ok('lapse: +600 m gives −3.9 °C',L1&&Math.abs(L1.dT+3.9)<.01);ok('lapse: gap under 30 m gives no adjustment',L2&&L2.dT===0);ok('lapse: capped at ±4 °C',L3&&L3.dT===-4);ok('lapse: missing data gives null',C.lapse(null,[1,2,3,4])===null);
ok('POWER shift moves temperatures',(()=>{const j={properties:{parameter:{T2M_MAX:{},T2M_MIN:{},PRECTOTCORR:{}}}};for(let d=0;d<366;d++){const k='2020'+String(Math.floor(d/31)+1).padStart(2,'0')+String(d%31+1).padStart(2,'0');j.properties.parameter.T2M_MAX[k]=40;j.properties.parameter.T2M_MIN[k]=25;j.properties.parameter.PRECTOTCORR[k]=0}const a=C.parsePower(j,25,0).years[0].t[0],b=C.parsePower(j,25,-4).years[0].t[0];return a===40&&b===36})());
ok('ArcGIS query escapes quotes',/a''b/.test(C.arcgisUrl('https://h/FeatureServer/0/','NO',"a'b"))&&/f=geojson/.test(C.arcgisUrl('https://h/x/query','NO','1')));
ok('Overpass parsing keeps closed rings only',C.osmRings({elements:[{id:1,geometry:[{lat:1,lon:1},{lat:1,lon:2},{lat:2,lon:2},{lat:1,lon:1}]},{id:2,geometry:[{lat:1,lon:1}]}]}).length===1);
const dd={...C.demoData(25,51)};dd.years=P.years;
const o={crop:'veg',rev:45000,ha:10,hz:3,sc:'base'},r=C.model(dd,o);
ok('Model: scenario order and money',r.all.base<=r.all.fast&&r.all.fast<=r.all.stress&&Math.abs(r.revenue-r.lost-r.net)<1);
ok('Model: warming trend detected on warming data',r.f.slope>0&&r.mk.p<.05);
ok('Model: CMIP rate feeds the faster scenario',(()=>{const x=C.model({...dd,cmip:{rates:{veg:2}}},{...o,sc:'fast'});return x.cmipUsed&&x.days>r.dayz.base})());
ok('Model: ERA5 extension lengthens the series',(()=>{const e=[1975,1976].map(y=>({y,t:Array(365).fill(41)}));return C.model({...dd,ext:e,extBias:0},o).ser.length===47})());
const cq=(d,rr,sq)=>C.critics(d,rr,sq,2026),sq=[[51,25],[51.01,25],[51.01,25.01],[51,25.01]];
ok('Critics pass real-looking data',!cq(dd,r,sq).some(x=>x[1]=='fail'));
ok('Critics block short history',cq({...dd,years:P.years.slice(-10)},C.model({...dd,years:P.years.slice(-10)},o),sq).some(x=>x[0]=='History'&&x[1]=='fail'));
ok('Critics block missing data',cq({...dd,missing:.2},r,sq).some(x=>x[0]=='Completeness'&&x[1]=='fail'));
ok('Critics block zero area',cq(dd,C.model(dd,{...o,ha:0}),sq).some(x=>x[0]=='Inputs'&&x[1]=='fail'));
ok('Critics flag outside region',cq(dd,r,sq.map(c=>[c[0]+100,c[1]])).some(x=>x[0]=='Geography'&&x[1]=='fail'));
ok('Critics flag stale data',cq(dd,r,sq).concat(C.critics(dd,r,sq,2031)).some(x=>x[0]=='Freshness'&&x[1]=='warn'));
// ---------- part 2: end-to-end in jsdom ----------
const wait=ms=>new Promise(r=>setTimeout(r,ms));
function omSeries(y0,y1,off,slope){const time=[],v=[];for(let y=y0;y<=y1;y++)for(let d=0;d<365;d++){time.push(new Date(Date.UTC(y,0,1+d)).toISOString().slice(0,10));v.push(34+9*Math.cos((d-200)/365*2*Math.PI)+slope*(y-1981)+off+((y*31+d*17)%9-4)*.6)}return{daily:{time,temperature_2m_max:v}}}
async function session(net,body){
 const leaflet=fs.readFileSync(path.join(__dirname,'node_modules/leaflet/dist/leaflet.js'),'utf8'),errs=[],calls=[];
 let h=html.replace(/<script src=[^>]+><\/script>/,()=>'<script>'+leaflet+'</script>');
 const dom=new JSDOM(h,{runScripts:'dangerously',pretendToBeVisual:true,url:'https://maximovr73.github.io/x/',beforeParse(w){w.SVGSVGElement.prototype.createSVGRect=()=>({});w.attachEvent=()=>{};w.AbortSignal.timeout=()=>new w.AbortController().signal;w.navigator.clipboard={writeText:async()=>{}};
  w.fetch=async(u,op)=>{u=String(u);calls.push(u);const x=net(u,op);if(x instanceof Error)throw x;const st=x.status||200;return{ok:st<400,status:st,json:async()=>x.json,text:async()=>x.text!==undefined?x.text:JSON.stringify(x.json)}};w.onerror=e=>errs.push(String(e))}});
 const w=dom.window,$=i=>w.document.getElementById(i);await body(w,$,calls);return errs}
const happy=u=>/power\.larc/.test(u)?{json:power()}:/elevation/.test(u)?{json:{elevation:(n=>Array.from({length:n},(_,i)=>n==50?(i<25?1000:400):10+i%5))(decodeURIComponent(u).match(/latitude=([^&]*)/)[1].split(',').length)}}:/archive-api/.test(u)?{json:omSeries(1975,1985,1,.05)}:/climate-api/.test(u)?{json:omSeries(1991,2050,0,.08)}:/nominatim/.test(u)?{json:[{lat:'25.28',lon:'51.52',display_name:'Doha, Qatar'},{lat:'25.5',lon:'51.4',display_name:'Doha Industrial, Qatar'}]}:/westerncape/.test(u)?(/MapServer\/13/.test(u)?{json:{features:['Stellenbosch','Knysna'].map((m,i)=>({properties:{TAG_VALUE:'RE/183',PRCL_KEY:'K'+i,MUNICNAME:m,RD_name:m.toUpperCase(),GEOM_AREA:1e6},geometry:{type:'Polygon',coordinates:[[[18.8+i,-33.9],[18.81+i,-33.9],[18.81+i,-33.91],[18.8+i,-33.91]]]}}))}}:{json:{features:[]}}):/FeatureServer/.test(u)?{json:{features:[{properties:{NO:'12345'},geometry:{type:'Polygon',coordinates:[[[51.4,25.6],[51.41,25.6],[51.41,25.61],[51.4,25.61],[51.4,25.6]]]}}]}}:/overpass-api\.de/.test(u)?{status:502,text:'busy'}:/mail\.ru/.test(u)?{text:'<html>error</html>'}:/kumi/.test(u)?{json:{elements:[{id:7,tags:{landuse:'farmland'},geometry:[{lat:25.6,lon:51.4},{lat:25.6,lon:51.41},{lat:25.61,lon:51.41},{lat:25.6,lon:51.4}]}]}}:{status:404,json:{}};
(async()=>{
 let e1=await session(happy,async(w,$,calls)=>{
  ok('page boots with self-test',/\/\d+/.test($('tests').textContent)&&!/✗/.test($('tests').textContent+w.document.querySelector('#tests details').textContent));
  $('run').click();ok('no plot: guidance',/First pick/.test($('msg').textContent));
  $('q').value='DEMO-QA-001';$('find').click();await wait(50);$('run').click();await wait(900);
  const out=$('out').textContent;ok('real-data flow: result shown',/Adjusted revenue/.test(out)&&!/Demo data/.test(out));
  $('addpf').click();$('addpf').click();ok('UI portfolio: two plots summed, worst year shown',!$('pf').hidden&&/Worst year|Худший год/.test($('pf').textContent)&&/2 (plots|уч\.)/.test($('pf').textContent));{let got=[];w.URL.createObjectURL=b=>{got.push(b);return 'blob:x'};w.HTMLAnchorElement.prototype.click=function(){};w.open=()=>null;$('pfcsv').click();$('pfrep').click();const tx=await Promise.all(got.map(b=>new Promise(r=>{const fr=new w.FileReader();fr.onload=()=>r(fr.result);fr.readAsText(b)})));ok('portfolio CSV: plots, summary and yearly rows',/plot,crop/.test(tx[0])&&/AAL,/.test(tx[0])&&/year,portfolio_loss_pct/.test(tx[0]));ok('portfolio report: summary and per-plot table',/Portfolio climate risk/.test(tx[1])&&/1-in-10/.test(tx[1])&&/Limits/.test(tx[1]))}$('pfclr').click();ok('UI portfolio: clear hides it',$('pf').hidden);
  {const gj={features:[{properties:{cadastral_number:'IMP-1',name:'A'},geometry:{type:'Polygon',coordinates:[[[51.40,25.60],[51.41,25.60],[51.41,25.61],[51.40,25.61],[51.40,25.60]]]}},{properties:{cadastral_number:'IMP-2',name:'B'},geometry:{type:'Polygon',coordinates:[[[51.50,25.70],[51.51,25.70],[51.51,25.71],[51.50,25.71],[51.50,25.70]]]}}]};
  await $('file').onchange({target:{files:[{text:async()=>JSON.stringify(gj)}]}});ok('import shows batch button',!$('pfimp').hidden);$('pfimp').click();await wait(2500);ok('batch: imported plots land in portfolio',!$('pf').hidden&&/IMP-1/.test($('pf').textContent)&&/IMP-2/.test($('pf').textContent));$('pfclr').click()}
  ok('sources: POWER shown by critics',/NASA POWER daily data, 45 years/.test($('qa').textContent));
  await wait(800);ok('ERA5 check passes and history grows to 51 years',/ERA5 (agrees|is )/.test($('qa').textContent)&&/51 years of history/.test($('qa').textContent));
  ok('Resolution critic reports the height adjustment',/adjusted by -3\.9 °C for the plot being 600 m higher/.test($('qa').textContent));
  ok('CMIP6 projection used and compared',/CMIP6 rate/.test($('qa').textContent));
  ok('chart is drawn',/<svg/.test($('out').innerHTML));

  const rp=w.eval('reportHtml()');ok('report: all sections, AAL, NGFS and IFRS S2 named, no raw undefined',/AAL/.test(rp)&&/NGFS/.test(rp)&&/IFRS S2/.test(rp)&&/1-in-10/.test(rp)&&/PCAF/.test(rp)&&!/undefined|NaN/.test(rp)&&(rp.match(/<h2>/g)||[]).length===5);
  ok('report states what is not calculated',/Not calculated/.test(rp)&&/not been validated/.test(rp));
  ok('report has five time horizons incl. 2030 and 2050',(rp.match(/ yr\)?<\/span>|\d+ yr \(20\d\d\)/g)||[]).length>=4&&/2050/.test(rp)&&/2030/.test(rp));
  ok('years go up to 10 and not beyond',[...$('hz').options].map(o=>+o.value).join()==='1,2,3,4,5,6,7,8,9,10');
  ok('olive and grape are separate crops',!!$('crop').querySelector('option[value=olive]')&&!!$('crop').querySelector('option[value=grape]')&&!$('crop').querySelector('option[value=orchard]'));
  ok('dashboard shows report preview (horizons, AAL, standards)',/AAL/.test($('out').textContent)&&/1-in-50/.test($('out').textContent)&&/IFRS S2/.test($('out').textContent)&&/NGFS/.test($('out').textContent));
  ok('report covers regulatory pillars, banks, insurers, appendix',/BCBS/.test(rp)&&/PCAF/.test(rp)&&/Vulnerability function/.test(rp)&&/Methodology and governance appendix/.test(rp)&&/Delayed Transition/.test(rp)&&/doi:10\.1002/.test(rp));
  ok('crop list is long and grouped',$('crop').options.length>=25&&$('crop').querySelectorAll('optgroup').length===4);
  ok('report button exists',!!w.document.getElementById('rep'));  ok('API calls: POWER first, 1981 start',/power\.larc[^]*start=19810101/.test(calls[0]));
  ok('API calls are sequential for Open-Meteo',calls.filter(c=>/archive-api|climate-api/.test(c)).length===2);
  $('q').value='25°41\'06"N 51°29\'06"E';$('find').click();await wait(50);ok('DMS search selects a plot',/Selected/.test($('msg').textContent));
  $('q').value='Doha';$('find').click();await wait(100);ok('place search lists hits',w.document.querySelectorAll('.hit').length===2);
  w.document.querySelector('.hit').click();await wait(50);ok('picking a hit selects a plot',/Selected: Doha/.test($('msg').textContent));
  $('cadurl').value='https://gis.example/arcgis/rest/services/p/FeatureServer/0';$('cadfld').value='NO';$('cadsave').click();
  $('q').value='12345';$('find').click();await wait(150);ok('cadastre number resolves to a polygon',/12345 \(cadastre\)/.test($('msg').textContent));
  $('cadpre').value='za-wc';$('cadpre').dispatchEvent(new w.Event('change'));
  $('q').value='RE/183';$('find').click();await wait(200);ok('preset: ambiguous number offers a choice by district',w.document.querySelectorAll('.hit').length===2&&/Stellenbosch/.test(w.document.querySelector('.hit').textContent));
  w.document.querySelector('.hit').click();await wait(50);ok('preset: picking a district selects the plot',/Plot selected: RE\/183/.test($('out').textContent));
  w.eval('map.setView([25.6,51.4],13)');$('near').click();await wait(300);ok('nearby fields fall back across Overpass mirrors',/1 fields found/.test($('msg').textContent));
  $('lang').click();ok('Russian switch',/Оценить риск/.test(w.document.body.textContent)&&/Культура/.test(w.document.body.textContent));
 });
 let e2=await session(u=>/power\.larc/.test(u)?{status:500,json:{}}:happy(u),async(w,$)=>{
  $('q').value='25.2, 55.4';$('find').click();await wait(50);$('run').click();await wait(300);
  ok('POWER failure: clear error, no rating',/did not load/.test($('out').textContent)&&!/Adjusted revenue/.test($('out').textContent)&&!!w.document.getElementById('retry'));
  w.document.getElementById('demo').click();await wait(50);ok('demo is labelled synthetic',/Demo data/.test($('out').textContent));
 });
 let e3=await session(u=>/archive-api|climate-api/.test(u)?{status:429,json:{reason:'Too many concurrent requests'}}:happy(u),async(w,$)=>{
  $('q').value='24.15, 55.7';$('find').click();await wait(50);$('run').click();await wait(900);
  ok('Open-Meteo down: result still shown from POWER',/Adjusted revenue/.test($('out').textContent));
 });
 let e4=await session(u=>/overpass/.test(u)?{status:502,text:'busy'}:happy(u),async(w,$)=>{
  w.eval('map.setView([25.6,51.4],13)');$('near').click();await wait(300);ok('all Overpass mirrors down: honest message',/busy/.test($('msg').textContent));
  $('q').value='NOPE-1';$('find').click();await wait(100);ok('unknown number explained',/Ничего|Nothing|Pick a place/.test($('msg').textContent));
 });
 ok('no script errors',!(e1.concat(e2,e3,e4)).length);
{const C=require('./core.js');const mk=dry=>{const P={T2M_MAX:{},T2M_MIN:{},PRECTOTCORR:{}};for(let y=1981;y<=2023;y++)for(let m=1;m<=12;m++)for(let d=1;d<=28;d++){const k=''+y+String(m).padStart(2,'0')+String(d).padStart(2,'0');P.T2M_MAX[k]=30;P.T2M_MIN[k]=15;P.PRECTOTCORR[k]=(m>=10||m<=3)?(dry&&y%5==0?.5:2):.1}return Object.assign(C.parsePower({properties:{parameter:P}},33),{cmip:null,ext:[],notes:{}})};const o={crop:'wheat',ha:100,rev:1800,hz:5,sc:'base'};const a=mk(true),b=mk(false),ra=C.model(a,o),rb=C.model(b,o);
ok('drought term: dry seasons add loss, steady rain adds none',ra.dm>0&&rb.dm===0&&ra.pct>rb.pct);const ri=C.model(a,{...o,irr:true});ok('wheat drought strength 50 (barley 27)',Math.abs(C.model(a,{...o,crop:'wheat'}).dm/C.model(a,{...o,crop:'barley'}).dm-50/27)<0.05);ok('irrigated plot: no rain-drought term',ri.dm===0&&ri.pct<ra.pct);ok('region-wide drought row: worst dry season above AAL',(()=>{const R=C.repData(a,ra,o);return R.dry&&R.dry.pct>R.aal&&R.dry.conc>1})());ok('irrigated plot has no region-wide drought row',C.repData(a,ri,o).dry===null);ok('drought years widen the 1-in-10 loss',C.repData(a,ra,o).p10>C.repData(b,rb,o).p10);{const e1=C.pfEntry(a,ra,o,'A'),e2=C.pfEntry(a,ra,{...o,ha:50},'B'),e3=C.pfEntry(b,rb,o,'C'),S=C.portfolio([e1,e2]),S1=C.portfolio([e1]);ok('portfolio of identical-weather plots: AAL equals plot AAL, no diversification',Math.abs(S.aal-e1.aal)<1e-6&&S.divers<1e-6);ok('portfolio synchronous drought year is above AAL',S.dry&&S.dry.pct>S.aal&&S1.dry.y===S.dry.y);ok('portfolio weights by revenue: dry plot + wet plot lies between',(()=>{const M=C.portfolio([e1,e3]);return M.aal<e1.aal&&M.aal>e3.aal-1e-9})());ok('empty portfolio returns null',C.portfolio([])===null)}}
 T.forEach(x=>console.log(x[1]?'PASS':'FAIL',x[0]));const p=T.filter(x=>x[1]).length;console.log(p+'/'+T.length,(e1.concat(e2,e3,e4)).join(';'));process.exit(p===T.length?0:1)})();
