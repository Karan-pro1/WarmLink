// Build an isolated static demo from the same rules and operations as Node.
const fs=require('node:fs')
const read=file=>fs.readFileSync(file,'utf8')
const server=read('server.js')
const core=server.slice(server.indexOf('function seed()'),server.indexOf('module.exports'))
if(!core.includes('function change('))throw Error('Check shared logic before rebuilding')
const html=read('index.html')
const start=html.indexOf('      if(data==="replay"')
const end=html.indexOf('      const next = await res.json();',start)
if(start<0||end<0)throw Error('Check API adapter')
const adapter=`
      const [cedar]=await engine
      const policies={staticPolicies:${JSON.stringify(read('rules.cedar'))}}
      ${core}
      if(data==="replay")return replay()
      const key='warmlink-6'
      const snapshot=JSON.parse(sessionStorage.getItem(key)||'null')||seed()
      const ok=!data||change(snapshot,data)
      if(ok&&data)sessionStorage.setItem(key,JSON.stringify(snapshot))
      const res={ok,json:async()=>snapshot}
`
const result=(html.slice(0,start)+adapter+html.slice(end))
.replace('<script>',`<script>
const engine=import('./cedar_wasm.js').then(async lib=>{await lib.default();return [lib]})
`)
.replace(/else statusBox.innerHTML=.*?;/,"else statusBox.textContent=t('Demo could not load. Serve over HTTP and allow session storage.', 'डेमो लोड नहीं हुआ। HTTP पर खोलें और सेशन स्टोरेज की अनुमति दें।');")
.replace('</header>',`</header><div class="line" id="demoBanner"><small data-hi="ब्राउज़र डेमो · डेटा इसी टैब में रहता है · काल्पनिक उपनाम इस्तेमाल करें">Browser demo · Data stays in this tab · Use sample aliases</small><button id="resetDemo" data-hi="डेमो रीसेट करें">Reset demo</button></div>`)
.replace(/<\/script>\s*$/,`
  document.getElementById("resetDemo").onclick = () => {
    sessionStorage.removeItem("warmlink-6");
    for (const group of Object.keys(menus)) sessionStorage.removeItem("warmlink-guide-"+group);
    history.replaceState(null,"","#/welcome");
    location.reload();
  };
</script>
`)
.replace('Local demo with','Browser demo with')
.replace('स्थानीय डेमो','ब्राउज़र डेमो')
fs.mkdirSync('docs',{recursive:true})
fs.writeFileSync('docs/index.html',result)
for(const f of ['cedar_wasm.js','cedar_wasm_bg.wasm'])fs.copyFileSync('node_modules/@cedar-policy/cedar-wasm/web/'+f,'docs/'+f)
fs.copyFileSync('cedar-license.txt','docs/cedar-license.txt')
