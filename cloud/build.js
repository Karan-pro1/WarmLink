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
// Share the bilingual header, theme controls and guide with the local site.
page=replaceBlock(page,"</style><link",'<a class="skip"',`
  body:has(#gate:not([hidden])) :is(#quick,.skip) {display:none}
  #gate {max-width:620px;margin:8vh auto}
  #account {margin-bottom:16px}
</style>
<meta name="referrer" content="no-referrer">
<<<<<<< HEAD
<body class="choosing">`);
page=page.replace('<button id="switchRole"', '<button hidden id="switchRole"');
page=replaceBlock(page,'<main id="welcome"','<dialog id="guide"',`
<section id="gate">
  <small data-hi="WARMLINK / भोपाल">WARMLINK / BHOPAL</small>
  <h1 data-hi="शीतकालीन राहत वितरण">Winter relief dispatch</h1>
  <p data-hi="यह साझा पायलट आमंत्रित स्वयंसेवकों, दानदाताओं और आश्रय कर्मचारियों के लिए है। केवल काल्पनिक डेटा इस्तेमाल करें।">Shared pilot for invited volunteers, donors and shelter staff. Use sample data only.</p>
  <p id="hint" role="alert"></p>
  <button id="login" data-hi="Cognito से साइन इन करें" style="background:#ffd3a1;color:#163c36">Sign in with Cognito</button>
  <button id="leave" data-hi="साइन आउट करें">Sign out</button>
</section>
<div id="workspace" hidden>
  <div class="line" id="account">
    <label><b data-hi="खाता">Signed in as</b> <select disabled id="role"></select></label>
    <button onclick="document.getElementById('leave').click()" data-hi="साइन आउट करें">Sign out</button>
  </div>
  <div id="welcome" hidden></div>
`);
page=page.replace("Local demo with","Shared AWS pilot with").replace("स्थानीय डेमो","साझा AWS पायलट");
// The signed-in account determines the role, including after history navigation.
code=replaceBlock(code,"  function openChooser(", "  function navigate(", "");
code=replaceBlock(code,"  function restorePage(", '  window.addEventListener("hashchange"',`
  function restorePage(initial) {
    currentUser = document.getElementById("role").value;
    showPage(initial);
  }
`);
code=code.replace('const choosing = !currentUser || path === "welcome" || path === "volunteers";','const choosing = false;');
=======
<section id="gate" style="max-width:620px;margin:10vh auto">
<small>WARMLINK / BHOPAL</small><h1>Winter relief dispatch</h1>
<p id="hint">Shared pilot for invited volunteers, donors and shelter staff. Use sample data only.</p>
<button id="login" style="background:#ffd3a1;color:#163c36">Sign in with Cognito</button>
<button id="leave">Sign out</button></section>
<div id="workspace" hidden>`);
page=replaceBlock(page,'  <button id="switchRole"','</header>',
  `  <button id="switchRole" hidden><span id="activeRole"></span></button>
  <label>Signed in as <select disabled id="role"></select></label>
  <button onclick="document.getElementById('leave').click()">Sign out</button>`);
page=page.replace('<main id="welcome">','<main id="welcome" hidden>');
page=page.replace("Local demo with","Shared AWS pilot with").replace("Demo profiles","Pilot profiles");
>>>>>>> 6f5c354bdc9e0a0711cd3aaa3a82656326dffcaf
code=replaceBlock(code,'      if(data==="replay")','      const next = await res.json();',
  `      const res=await window.boardRequest(data,state?.version);
      if(data==="replay")return res.json();
`);
code=code.replace('      received=true;', '      if(state && next.version<state.version)return;\n      received=true;')
  .replace(/else statusBox.innerHTML=.*?;/,'else statusBox.textContent=t("Shared board unavailable. Check connection and sign-in.", "साझा बोर्ड उपलब्ध नहीं है। कनेक्शन और साइन इन की स्थिति जाँचें।");')
  .replace("Waiting for the local dispatch server.","Waiting for shared inventory.")
  .replace("स्थानीय वितरण सर्वर का इंतज़ार है।","साझा स्टॉक की जानकारी का इंतज़ार है।");
code=replaceBlock(code,'  const script = document.createElement("script");','  restorePage(true);','');
code=code.split("</script>")[0].replace("setInterval(() => sync(), 2000);",
  "setInterval(() => {if(!document.hidden && !document.getElementById('workspace').hidden)sync()}, 5000);");
new Function(code);
write("web/index.html",page+'</div><script src="/login.js"></script>');
write("web/dashboard.js",code);
write("web/login.js",read("cloud/login.js"));
for(const file of ["server.js","rules.cedar","cloud/api.js","cedar-license.txt"])
  write("backend/"+file,read(file));
const cedar="node_modules/@cedar-policy/cedar-wasm";
for(const file of ["package.json","nodejs/package.json","nodejs/cedar_wasm.js","nodejs/cedar_wasm_bg.wasm"])
  write("backend/"+cedar+"/"+file,fs.readFileSync(path.join(root,cedar,file)));
for(const file of ["template.yaml","deploy.sh","invite.sh","cleanup.sh"])
  write(file,read("cloud/"+file).replaceAll("\r\n","\n"));
