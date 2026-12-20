const {chromium}=require("playwright");
const assert=require("node:assert/strict");
const {createHandler}=require("./out/backend/cloud/api");
const {seed}=require("./out/backend/server");
const path=require("node:path");
let current={board:seed(),version:0};
const handle=createHandler({
  async read(){return structuredClone(current)},
  async write(board,version){
    if(current.version!==version)return false;
    current={board,version:version+1};
    return true;
  }
},"test");
async function session(browser,user,width){
  const p=await browser.newPage({viewport:{width,height:850}});
  p.setDefaultTimeout(6000);
  p.on("pageerror",e=>console.error(e.message));
  await p.route("**/*",async route=>{
    const r=route.request(),u=new URL(r.url());
    if(u.host!=="localhost")return route.abort();
    if(u.pathname==="/config.json")return route.fulfill({json:{ClientId:"test",Domain:u.origin,Api:u.origin}});
    if(u.pathname==="/oauth2/authorize"){
      assert.equal(u.searchParams.get("code_challenge_method"),"S256");
      assert.equal(u.searchParams.get("code_challenge").length,43);
      return route.fulfill({status:302,headers:{location:"/?code=mock&state="+u.searchParams.get("state")}});
    }
    if(u.pathname==="/oauth2/token"){
      assert(new URLSearchParams(r.postData()).get("code_verifier"));
      return route.fulfill({json:{access_token:"test-"+user}});
    }
    if(["/api","/replay"].includes(u.pathname)){
      assert.equal(r.headers().authorization,"Bearer test-"+user);
      const reply=await handle({rawPath:u.pathname,body:r.postData(),requestContext:{
        http:{method:r.method()},authorizer:{jwt:{claims:{username:user,token_use:"access",client_id:"test"}}}
      }});
      return route.fulfill({status:reply.statusCode,body:reply.body,headers:reply.headers});
    }
    const file=u.pathname==="/"?"/index.html":u.pathname;
    if(!["/index.html","/dashboard.js","/login.js","/assets/warmlink.css","/assets/blankets.jpg",
         "/assets/anton.woff2","/assets/dm-sans.woff2"].includes(file))return route.abort();
    return route.fulfill({path:path.join(__dirname,"out/web",file)});
  });
  await p.goto("http://localhost/");
  await p.click("#login");
  await p.waitForSelector("#workspace:visible");
  assert(await p.isDisabled("#role"));
  assert.equal(await p.inputValue("#role"),user);
  return {p,nav:key=>p.click('[data-page="'+key+'"]'),
    click:name=>p.getByRole("button",{name}).first().click()};
}
(async()=>{
  const browser=await chromium.launch(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{});
  try{
    const k=await session(browser,"Karan",390);
    await k.p.click("#languageToggle");
    assert.equal(await k.p.textContent("#pageTitle"),"कंबल वितरण");
    await k.p.click("#themeToggle");
    await k.p.click("#languageToggle");
    assert.equal(await k.p.textContent("#pageTitle"),"Blanket dispatch");
    await k.click("Run dispatch test");
    await k.p.waitForSelector('#proof:has-text("Cedar denies")');
    await k.nav("pickups");await k.click("Claim pickup");
    await k.p.waitForSelector("#delivery:visible");
    await k.click("Picked up");await k.p.waitForSelector('button:has-text("Mark dropped off")');
    const desk=await session(browser,"Desk",1280);
    await desk.nav("shelters");await desk.p.fill("#n0","0");await desk.click("Update");
    await k.click("Redirect to Lake shelter");await k.click("Mark dropped off");await k.click("Confirm drop-off");
    await desk.nav("handoffs");await desk.click("Confirm receipt");await desk.p.click("#acceptReview");
    await desk.nav("dashboard");await desk.p.waitForSelector('#stats strong:text-is("5")');
    assert.equal(current.board.runs[0].done,true);
    assert.equal(current.version,6);
    console.log("Passed simulated Cognito and two-session cloud handoff");
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
