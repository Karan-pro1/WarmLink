const { test } = require("node:test"),
  assert = require("node:assert/strict"),
  { seed, change } = require("./server");
test("Only the claimant can deliver once", () => {
  const s = seed(),
    run = (action, user = "Karan") =>
      change(s, { action, user, id: 0, site: 0 });
  assert(run("claim"));
  assert(!run("claim", "Vansh"));
  assert(!run("deliver", "Vansh"));
  assert(!run("deliver")); assert(run("pickup")); assert(run("deliver"));
  assert(!run("deliver"));
  assert.equal(s.sites[0].need,20);
  assert(!run("release"));
  assert(!run("confirm"));
  assert(!change(s,{action:"confirm",user:"Desk",site:1,id:0}));
  assert(!change(s,{action:"update",user:"Desk",site:0,id:0,need:0}));
  assert(run("confirm","Desk"));
  assert(!run("confirm","Desk"));
  assert.equal(s.sites[0].need, 15);
});
test("Reduced demand frees surplus reservations", () => {
  const s = seed(),
    run = (action, id, user = "Karan") =>
      change(s, { action, id, user, site: 2, need: 5 });
  assert(run("claim", 0));
  assert(run("claim", 1));
  assert(!run("claim", 2));
  assert(!run("update", 0));
  assert(run("update", 0, "Desk"));
  assert.equal(s.runs[1].owner, null);
  assert(run("release", 0));
});
test("Delivery timestamps follow custody, including a redirect and confirmation",()=>{
  const s=seed(), bundle=s.runs[0];
  const act=(action,site=0,user="Karan")=>change(s,{action,id:0,user,site,need:0});
  assert(act("claim"));
  assert(act("pickup"));
  assert(act("update",0,"Desk"));
  assert.equal(bundle.site,null);
  assert(act("redirect",1));
  assert(act("deliver",1));
  assert.equal(s.sites[1].need,15);
  assert(act("confirm",1,"Desk"));
  const times=["claimedAt","pickedUpAt","redirectedAt","droppedAt","confirmedAt"].map(key=>Date.parse(bundle[key]));
  assert(times.every(Number.isFinite));
  assert.deepEqual(times,[...times].sort((a,b)=>a-b));
  assert.equal(s.sites[1].need,10);
  assert(!change(s,{action:"report",id:0,user:"Karan",site:1,reason:"delay"}));
});
test("Only the owner reports and only the desk resolves without confirming",()=>{
  const s=seed(), r=s.runs[0];
  const act=(action,user="Karan",reason="delay",site=0)=>change(s,{action,id:0,user,site,reason});
  assert(!act("report"));
  assert(act("claim"));
  assert(!act("report","Vansh"));
  assert(!act("report","Karan","unknown"));
  assert(!act("report","Karan","delay",1));
  assert(act("report"));
  assert(!act("report"));
  assert(!act("resolve"));
  assert(act("resolve","Desk"));
  assert(!act("resolve","Desk"));
  assert(r.issue.resolvedAt);
  assert(!r.done && !r.pending && !r.carrying);
  assert.equal(s.sites[0].need,20);
  assert(act("pickup"));assert(act("deliver"));assert(act("report","Karan","handoff"));
  assert(act("confirm","Desk"));
  assert(r.issue.resolvedAt);
  assert.equal(s.sites[0].need,15);
});
test("A new assignment never inherits pickup times or problems, even after a closure",()=>{
  for (const end of ["release","closure","return"]) {
    const s=seed(), r=s.runs[0];
    const act=(action,user="Karan")=>change(s,{action,id:0,user,site:0,need:0,reason:"collection"});
    assert(act("claim"));
    if (end==="return") assert(act("pickup"));
    if (end==="return") assert(act("update","Desk"));
    assert(act("report"));
    if (end==="closure") assert(act("update","Desk"));
    else assert(act(end));
    assert.equal(r.owner,null);
    for (const key of ["issue","claimedAt","pickedUpAt","redirectedAt"]) assert.equal(r[key],undefined);
    assert(change(s,{action:"claim",user:"Vansh",id:0,site:1}));
    assert.equal(r.owner,"Vansh");
    assert(!r.carrying);
  }
});
test("Donation creates distinct pickup bundles and prevents duplicate receipts",()=>{
const s=seed(), d={action:"donate",id:1,site:0,user:"Donor",alias:"KC",need:10,receipt:"12345678-1234-1234-1234-123456789012"}
for (const invalid of [{alias:"<script>"},{need:3},{user:"Desk"},{user:"Karan"}])assert(!change(s,{...d,...invalid}))
assert(change(s,d));assert(!change(s,d));assert.equal(s.runs.length,8)
const a={action:"claim",id:6,site:0,user:"Donor"}
assert(!change(s,a));a.user="Karan";assert(change(s,a))
assert(change(s,{...a,action:"pickup"}));assert(change(s,{...a,action:"deliver"}));assert.equal(s.runs[7].owner,null)
})
test("Hindi donor aliases accept vowel signs and digits while preserving the length and character limits", () => {
  const board = seed();
  const donate = alias => change(board, {
    action:"donate", id:0, site:0, user:"Donor", need:5, alias,
    receipt:"12345678-1234-1234-1234-123456789012"
  });
  for (const alias of ["िनाम", "टीम<>", "अ".repeat(31)]) assert(!donate(alias));
  assert(donate("टीम किरण २"));
  assert.equal(board.runs.at(-1).alias, "टीम किरण २");
});
test("Existing deliveries survive a new handoff and a demand reduction",()=>{
 const s=seed()
 Object.assign(s.runs[0],{owner:"Karan",site:0,done:true})
 s.sites[0].need=15
 const apply=(action,id,user="Vansh",need=5)=>change(s,{action,id,user,site:0,need})
 assert(!apply("confirm",0,"Desk"))
 assert(apply("claim",1));assert(apply("claim",2))
 assert(apply("pickup",2));assert(apply("deliver",2));assert(apply("update",0,"Desk"))
 assert.equal(s.runs[1].owner,null)
 assert(apply("confirm",2,"Desk"))
 assert.equal(s.runs.filter(r=>r.done).length,2)
 assert.equal(s.sites[0].need,0)
})

test("Cedar replay rejects the second claim and preserves custody",()=>{
  assert.deepEqual(require("./server").replay(),{
    first:true,second:false,picked:true,closed:true,held:true,redirected:true
  });
});
test("A carried bundle outranks a reservation and only its owner can return it",()=>{
  const s=seed();
  const act=(action,id=1,user="Karan",site=0,need)=>change(s,{action,id,user,site,need});
  assert(act("claim",0)); assert(act("claim")); assert(act("pickup"));
  assert(!act("release")); assert(!act("return"));
  assert(act("update",0,"Desk",0,5));
  assert.equal(s.runs[0].owner,null); assert.equal(s.runs[1].site,0);
  assert(act("update",0,"Desk",0,0));
  assert(!act("redirect")); assert(!act("redirect",1,"Vansh",1));
  assert(!act("return",1,"Vansh")); assert(!act("claim",1,"Vansh",1));
  assert(act("return")); assert(!act("return")); assert(act("claim",1,"Vansh",1));
});
test("Concurrent HTTP claims yield one winner and one persisted reservation",async t=>{
  const fs=require("node:fs"), path=require("node:path");
  const dir=fs.mkdtempSync(path.join(require("node:os").tmpdir(),"warmlink-"));
  const server=require("./server").createServer(dir);
  t.after(()=>{
    server.close();
    fs.rmSync(path.join(dir,"state.json"),{force:true});
    fs.rmdirSync(dir);
  });
  await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
  const url="http://127.0.0.1:"+server.address().port+"/api";
  const users=["Karan","Vansh"];
  const replies=await Promise.all(users.map(user=>fetch(url,{
    method:"POST",headers:{"Content-Type":"application/json"},
    body:JSON.stringify({action:"claim",user,id:0,site:0})
  })));
  assert.deepEqual(replies.map(r=>r.status).sort(),[200,409]);
  const saved=JSON.parse(fs.readFileSync(path.join(dir,"state.json")));
  assert.equal(saved.runs[0].owner,users[replies.findIndex(r=>r.ok)]);
  assert.deepEqual(await (await fetch(url)).json(),saved);
});
