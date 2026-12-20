let loginError;
function updateGate() {
  if (!document.getElementById("gate").hidden) {
    document.title = t("Winter relief dispatch","शीतकालीन राहत वितरण") + " · WarmLink";
  }
  document.getElementById("hint").textContent = loginError ? t(...loginError) : "";
}
document.addEventListener("warmlink-language", updateGate);
updateGate();
(async function(){
  const config=await fetch("/config.json",{cache:"no-store"}).then(r=>r.json());
  const redirect=location.origin+"/";
  const encoded=bytes=>btoa(String.fromCharCode(...new Uint8Array(bytes)))
    .replaceAll("+","-").replaceAll("/","_").replaceAll("=","");
  const random=()=>encoded(crypto.getRandomValues(new Uint8Array(32)));
  const gate=document.getElementById("gate");
  const signout=()=>{
    sessionStorage.removeItem("wl-login");
    location.replace(config.Domain+"/logout?"+new URLSearchParams({
      client_id:config.ClientId,logout_uri:redirect
    }));
  };
  document.getElementById("leave").onclick=signout;
  document.getElementById("login").onclick=async()=>{
    const verifier=random(),state=random();
    sessionStorage.setItem("wl-login",JSON.stringify({verifier,state}));
    const challenge=encoded(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(verifier)));
    location.assign(config.Domain+"/oauth2/authorize?"+new URLSearchParams({
      client_id:config.ClientId,response_type:"code",scope:"openid",redirect_uri:redirect,
      state,code_challenge:challenge,code_challenge_method:"S256"
    }));
  };
  const query=new URLSearchParams(location.search);
  if(!query.has("code")&&!query.has("error"))return;
  history.replaceState(null,"","/");
  const saved=JSON.parse(sessionStorage.getItem("wl-login")||"null");
  sessionStorage.removeItem("wl-login");
  if(!saved || saved.state!==query.get("state") || !query.get("code"))throw Error();
  const result=await fetch(config.Domain+"/oauth2/token",{
    method:"POST",body:new URLSearchParams({grant_type:"authorization_code",
      client_id:config.ClientId,code:query.get("code"),redirect_uri:redirect,code_verifier:saved.verifier})
  });
  const {access_token}=await result.json();
  if(!result.ok || !access_token)throw Error();
  window.boardRequest=async(data,version)=>{
    const replay=data==="replay";
    const headers={Authorization:"Bearer "+access_token};
    const options={headers,cache:"no-store",signal:AbortSignal.timeout(15000)};
    if(data && !replay){
      const {user,...command}=data;
      headers["Content-Type"]="application/json";
      options.method="POST";
      options.body=JSON.stringify({...command,version});
    }
    const response=await fetch(config.Api+(replay?"/replay":"/api"),options);
    if(response.status===401 || response.status===403){
      document.getElementById("workspace").hidden=true;
      gate.hidden=false;
      loginError = ["Session expired or account unassigned. Sign in again.", "सत्र समाप्त हो गया या खाते को भूमिका नहीं मिली है। फिर से साइन इन करें।"];
      updateGate();
      throw Error();
    }
    if(!response.ok && response.status!==409)throw Error();
    return response;
  };
  const initial=await (await window.boardRequest()).json();
  document.getElementById("role").replaceChildren(new Option(initial.user,initial.user));
  const script=document.createElement("script");
  script.src="/dashboard.js";
  script.onload=()=>{gate.hidden=true;document.getElementById("workspace").hidden=false};
  script.onerror=()=>{
    loginError = ["Dashboard unavailable. Reload to retry.", "डैशबोर्ड उपलब्ध नहीं है। पेज फिर से लोड करें।"];
    updateGate();
  };
  document.head.append(script);
})().catch(()=>{
  loginError = ["Sign-in failed. Check your invitation and retry.", "साइन इन नहीं हो सका। आमंत्रण जाँचें और फिर कोशिश करें।"];
  updateGate();
});
