const fs=require("node:fs");
const path=require("node:path");
const root=path.join(__dirname,"..");
const out=path.join(__dirname,"out");
const read=name=>fs.readFileSync(path.join(root,name),"utf8");
function write(name,content){
  const file=path.join(out,name);
  fs.mkdirSync(path.dirname(file),{recursive:true});
  fs.writeFileSync(file,content);
}
let [page,code]=read("index.html").split("<script>");
function replaceBlock(s,start,end,replacement){
  const i=s.indexOf(start), j=s.indexOf(end,i+start.length);
  if(i<0||j<0)throw Error("Missing dashboard boundary "+start);
  return s.slice(0,i)+replacement+s.slice(j);
}
page=replaceBlock(page,"<link data-map",'<a class="skip"',`
<meta name="referrer" content="no-referrer">
<section id="gate" style="max-width:620px;margin:10vh auto">
<small>WARMLINK / BHOPAL</small><h1>Winter relief dispatch</h1>
<p id="hint">Shared pilot for invited volunteers, donors and shelter staff. Use sample data only.</p>
<button id="login">Sign in with Cognito</button>
<button id="leave">Sign out</button></section>
<div id="workspace" hidden>`);
page=replaceBlock(page,'  <button id="switchRole"','</header>',
  `  <button id="switchRole" hidden><span id="activeRole"></span></button>
  <label>Signed in as <select disabled id="role"></select></label>
  <button onclick="document.getElementById('leave').click()">Sign out</button>`);
page=page.replace('<main id="welcome">','<main id="welcome" hidden>');
page=page.replace("Local demo with","Shared AWS pilot with").replace("Demo profiles","Pilot profiles");
code=replaceBlock(code,'      if(data==="replay")','      const next = await res.json();',
  `      const res=await window.boardRequest(data,state?.version);
      if(data==="replay")return res.json();
`);
code=code.replace('      received=true;', '      if(state && next.version<state.version)return;\n      received=true;')
  .replace(/else statusBox.innerHTML=.*?;/,'else statusBox.textContent="Shared board unavailable. Check connection and sign-in.";')
  .replace("Waiting for the local dispatch server.","Waiting for shared inventory.")
  .replace("Request declined. Check availability, role and quantity.","Board changed or action denied. Review the latest board before retrying.");
code=replaceBlock(code,'  const script = document.createElement("script");','  restorePage(true);','');
code=code.split("</script>")[0].replace("setInterval(() => sync(), 2000);",
  "setInterval(() => {if(!document.hidden && !document.getElementById('workspace').hidden)sync()}, 5000);");
new Function(code);
write("web/index.html",page+'</div><script src="/login.js"></script>');
write("web/dashboard.js",code);
write("web/login.js",read("cloud/login.js"));
fs.cpSync(path.join(root,"docs/assets"),path.join(out,"web/assets"),{recursive:true});
for(const file of ["server.js","rules.cedar","cloud/api.js","cedar-license.txt"])
  write("backend/"+file,read(file));
const cedar="node_modules/@cedar-policy/cedar-wasm";
for(const file of ["package.json","nodejs/package.json","nodejs/cedar_wasm.js","nodejs/cedar_wasm_bg.wasm"])
  write("backend/"+cedar+"/"+file,fs.readFileSync(path.join(root,cedar,file)));
for(const file of ["template.yaml","deploy.sh","invite.sh","cleanup.sh"])
  write(file,read("cloud/"+file).replaceAll("\r\n","\n"));
