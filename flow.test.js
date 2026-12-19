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
  assert(run("deliver"));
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
test("Donation creates distinct pickup bundles and prevents duplicate receipts",()=>{
const s=seed(), d={action:"donate",id:1,site:0,user:"Donor",alias:"KC",need:10,receipt:"12345678-1234-1234-1234-123456789012"}
for (const invalid of [{alias:"<script>"},{need:3},{user:"Desk"},{user:"Karan"}])assert(!change(s,{...d,...invalid}))
assert(change(s,d));assert(!change(s,d));assert.equal(s.runs.length,8)
const a={action:"claim",id:6,site:0,user:"Donor"}
assert(!change(s,a));a.user="Karan";assert(change(s,a))
assert(change(s,{...a,action:"deliver"}));assert.equal(s.runs[7].owner,null)
})
test("Existing deliveries survive a new handoff and a demand reduction",()=>{
 const s=seed()
 Object.assign(s.runs[0],{owner:"Karan",site:0,done:true})
 s.sites[0].need=15
 const apply=(action,id,user="Vansh",need=5)=>change(s,{action,id,user,site:0,need})
 assert(!apply("confirm",0,"Desk"))
 assert(apply("claim",1));assert(apply("claim",2))
 assert(apply("deliver",2));assert(apply("update",0,"Desk"))
 assert.equal(s.runs[1].owner,null)
 assert(apply("confirm",2,"Desk"))
 assert.equal(s.runs.filter(r=>r.done).length,2)
 assert.equal(s.sites[0].need,0)
})
