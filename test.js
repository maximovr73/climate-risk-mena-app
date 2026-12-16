// Testing agent: runs the built page in jsdom; the map library is stubbed
const {JSDOM}=require('jsdom'),fs=require('fs');
let h=fs.readFileSync('index.html','utf8').replace(/<script src=[^>]+><\/script>/,'<script>const P=new Proxy(function(){},{get:()=>P,apply:()=>P});window.L=P</script>');
const errs=[],{window:w}=new JSDOM(h,{runScripts:'dangerously',beforeParse(w){w.fetch=()=>Promise.reject(1);w.onerror=m=>errs.push(m)}});
const $=i=>w.document.getElementById(i),wait=()=>new Promise(r=>setTimeout(r,200)),T=[];
const ok=(n,c)=>T.push([n,!!c]);
(async()=>{ok('built-in tests',/8\/8/.test($('tests').textContent));
$('run').click();ok('no plot: guidance shown',/First pick/.test($('msg').textContent));
for(const id of ['DEMO-QA-001','DEMO-AE-002','DEMO-SA-003','DEMO-EG-004']){$('q').value=id;$('find').click();$('run').click();await wait();ok(id+' assessed, demo flagged',/Adjusted revenue/.test($('out').textContent)&&/Demo data/.test($('out').textContent))}
$('q').value='25.2, 55.4';$('find').click();$('run').click();await wait();ok('GPS search',/Adjusted/.test($('out').textContent));
$('q').value='48.8, 2.3';$('find').click();$('run').click();await wait();ok('outside region blocked',/blocked/.test($('out').textContent));
$('q').value='XX-1';$('find').click();ok('unknown number explained',/Not found/.test($('msg').textContent));
$('lang').click();ok('Russian switch',/Найдите/.test(w.document.body.textContent));
ok('no script errors',!errs.length);
T.forEach(x=>console.log(x[1]?'PASS':'FAIL',x[0]));console.log(T.filter(x=>x[1]).length+'/'+T.length,errs.join(';'));process.exit(0)})();
