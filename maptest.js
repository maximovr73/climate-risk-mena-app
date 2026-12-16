// Map layer test with the real Leaflet: satellite tiles must sit above the overview image
const {JSDOM}=require('jsdom'),fs=require('fs');
let h=fs.readFileSync(process.argv[2],'utf8').replace(/<script src=[^>]+><\/script>/,()=>'<script>'+fs.readFileSync('node_modules/leaflet/dist/leaflet.js','utf8')+'</script>');
const errs=[],{window:w}=new JSDOM(h,{runScripts:'dangerously',pretendToBeVisual:true,beforeParse(w){w.SVGSVGElement.prototype.createSVGRect=()=>({});w.fetch=()=>Promise.reject(new Error('offline'));w.attachEvent=()=>{};w.onerror=m=>errs.push(m)}});
setTimeout(()=>{const d=w.document,img=d.querySelector('img.leaflet-image-layer'),pane=img.closest('.leaflet-pane'),name=pane.className.match(/leaflet-(\w+)-pane/g).pop();
const good=name!=='leaflet-overlay-pane'&&+pane.style.zIndex<200;console.log(good?'PASS':'FAIL','overview image is under satellite tiles:',name,pane.style.zIndex,errs.join(';'));process.exit(0)},300)
