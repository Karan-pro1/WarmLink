const test=require("node:test"),assert=require("node:assert/strict");
const {createHandler}=require("./api");
const {seed}=require("../server");
function setup(){
  let current={board:seed(),version:0};
  const run=createHandler({
    async read(){return structuredClone(current)},
    async write(board,version){
      if(current.version!==version)return false;
      current={board,version:version+1};
      return true;
    }
  },"app");
  return (username,command,extra={})=>run({
    rawPath:"/api",body:JSON.stringify(command),
    requestContext:{http:{method:command?"POST":"GET"},authorizer:{jwt:{
      claims:{username,client_id:"app",token_use:"access",...extra}
    }}}
  });
}
const claim={id:0,site:0,action:"claim",version:0};
test("Cloud rejects unknown accounts, wrong clients and ID tokens",async()=>{
  const call=setup();
  for(const args of [[undefined],["Unknown"],["Desk",null,{client_id:"other"}],["Karan",null,{token_use:"id"}]])
    assert.equal((await call(...args)).statusCode,403);
});
test("JWT identity overrides role in submitted commands",async()=>{
  const call=setup();
  assert.equal((await call("Donor",{...claim,user:"Karan"})).statusCode,409);
  assert.equal((await call("Karan",{...claim,user:"Desk",action:"update",need:0})).statusCode,409);
  const reply=await call("Karan",{...claim,user:"Vansh"});
  assert.equal(JSON.parse(reply.body).runs[0].owner,"Karan");
});
test("Concurrent cloud writes preserve one winner and reject stale desk edits",async()=>{
  const call=setup();
  const replies=await Promise.all(["Karan","Vansh"].map(u=>call(u,claim)));
  assert.deepEqual(replies.map(r=>r.statusCode).sort(),[200,409]);
  const stale=await call("Desk",{...claim,action:"update",need:0});
  assert.equal(stale.statusCode,409);
  assert.equal(JSON.parse(stale.body).sites[0].need,20);
  assert.equal(JSON.parse(stale.body).version,1);
});
test("Cloud custody crosses accounts without duplicate delivery",async()=>{
  const call=setup();
  const steps=[["Karan","claim"],["Karan","pickup"],["Desk","update"],["Karan","redirect",1],["Karan","deliver",1],["Desk","confirm",1]];
  for(const [version,[user,action,site=0]] of steps.entries()){
    const reply=await call(user,{id:0,site,action,version,need:0});
    assert.equal(reply.statusCode,200);
  }
  assert.equal((await call("Desk",{...claim,site:1,action:"confirm",version:6})).statusCode,409);
  assert.equal(JSON.parse((await call("Donor")).body).sites[1].need,10);
});
