process.chdir(__dirname);
const fs = require("node:fs"),
  http = require("node:http");
const cedar = require("@cedar-policy/cedar-wasm/nodejs");
const policies = { staticPolicies: fs.readFileSync("rules.cedar", "utf8") };
function seed() {
  return {
    sites: [
      ["Railway shelter", 20, 5],
      ["Lake shelter", 15, 7],
      ["Market shelter", 10, 9],
    ].map(([name, need, temp]) => ({ name, need, temp })),
    runs: [
      "MP Nagar",
      "New Market",
      "Arera Colony",
      "Kolar Road",
      "Shahpura",
      "Bairagarh",
    ].map((name) => ({ name, owner: null, site: null, done: false })),
  };
}
function clearAssignment(run) {
  run.owner = null;
  run.site = null;
  run.carrying = false;
  for (const key of ["claimedAt","pickedUpAt","redirectedAt","issue"]) delete run[key];
}
function change(s, { id, user, action, site, need, alias, receipt, reason }) {
  const r = s.runs[id],
    t = s.sites[site];
  if (
    !Number.isInteger(id) ||
    !Number.isInteger(site) ||
    !r ||
    !t ||
    !["Karan", "Vansh", "Dhruv", "Satyam", "Desk", "Donor"].includes(user) ||
    !["report","resolve","pickup","redirect","return","confirm","donate","update", "claim", "deliver", "release"].includes(action)
  )
    return false;
  const reserved =
    s.runs.filter((x) => x.site === site && !x.done && x !== r).length * 5;
  const context = {
    assigned: !!r.owner && (r.site === site || (r.site === null && r.carrying && site === 0)),
    reported: !!r.issue && !r.issue.resolvedAt,
    carrying: !!r.carrying,
    stranded: !!r.carrying && r.site === null && r.owner === user,
    open: !r.owner && !["Desk","Donor"].includes(user),
    pending: !!r.pending, sameSite: r.site === site,
    mine: r.owner === user && r.site === site,
    needed: ["claim","redirect"].includes(action) ? t.need - reserved >= 5 : t.need >= 5,
    done: r.done,
  };
  const result = cedar.isAuthorized({
    principal: { type: "User", id: user },
    action: { type: "Action", id: action },
    resource: { type: "Run", id: String(id) },
    context,
    entities: [],
    policies,
  });
  if (result.response?.decision !== "allow") return false;
  const now = new Date().toISOString();
  if (action === "report") {
    if (!["collection","delay","destination","handoff"].includes(reason)) return false;
    r.issue = {reason,reportedAt:now};
  }
  if (action === "resolve") r.issue.resolvedAt = now;
  if (action === "donate") {
    if (id < 0 || id >= 6 || !Number.isInteger(need) || need<5 || need>50 || need%5 ||
        typeof alias!=="string" || !/^[A-Za-z0-9अ-हक़-ॡ०-९][A-Za-z0-9\u0900-\u0963०-९ ._-]{0,29}$/.test(alias) ||
        typeof receipt!=="string" || !/^[a-f0-9-]{36}$/.test(receipt) ||
        s.runs.some(x=>x.receipt===receipt)) return false;
    for(let i=0;i<need;i+=5)
      s.runs.push({name:r.name,point:id,alias,receipt,owner:null,site:null,done:false});
  }
  if (action === "update") {
    if (!Number.isInteger(need) || need < 0 || need > 500 || need % 5)
      return false;
    const locked=s.runs.filter(x=>x.site===site && x.pending).length;
    if(need<locked*5)return false;
    t.need = need;
    let slots = need / 5 - locked;
    for (const x of [...s.runs].sort((a,b)=>Number(!!b.carrying)-Number(!!a.carrying)))
      if (x.site === site && !x.done && !x.pending && slots-- <= 0) {
        if (x.carrying) x.site = null;
        else clearAssignment(x);
      }
  }
  if (action === "claim") {
    r.owner = user;
    r.site = site;
    r.claimedAt = now;
  }
  if (action === "pickup") { r.carrying=true; r.pickedUpAt=now; }
  if (action === "redirect") { r.site=site; r.redirectedAt=now; }
  if (action === "return" || action === "release") clearAssignment(r);
  if (action === "deliver") { r.pending=true; r.carrying=false; r.droppedAt=now; }
  if (action === "confirm") {
    r.pending=false;
    r.confirmedAt=now;
    if (context.reported) r.issue.resolvedAt=now;
    r.done = true;
    t.need -= 5;
  }
  return true;
}
function replay() {
  const board=seed();
  const attempt=(action,user,site=0,need)=>change(board,{action,user,site,need,id:0});
  const first=attempt("claim","Karan"), second=attempt("claim","Vansh");
  const picked=attempt("pickup","Karan"), closed=attempt("update","Desk",0,0);
  const held=board.runs[0].owner==="Karan" && board.runs[0].site===null;
  const redirected=attempt("redirect","Karan",1);
  return {first,second,picked,closed,held,redirected};
}
module.exports = { seed, change, replay };
function createServer(directory) {
  const file = require("node:path").join(directory,"state.json");
  const assets = new Map([
    ["/assets/warmlink.css", "text/css; charset=utf-8"],
    ["/assets/blankets.jpg", "image/jpeg"],
    ["/assets/anton.woff2", "font/woff2"],
    ["/assets/dm-sans.woff2", "font/woff2"],
  ]);
  let state = fs.existsSync(file)
    ? JSON.parse(fs.readFileSync(file))
    : seed();
  return http
    .createServer(async (req, res) => {
      res.setHeader("Cache-Control", "no-store");
      if (assets.has(req.url)) {
        const path = require("node:path").join(__dirname,"docs",req.url);
        return fs.readFile(path,(error,data)=>{
          if (error) return res.writeHead(404).end();
          res.setHeader("Content-Type",assets.get(req.url));
          res.setHeader("Cache-Control","no-cache");
          res.end(data);
        });
      }
      if (req.url === "/") {
        res.setHeader("Content-Type", "text/html; charset=utf-8");
        if (!fs.existsSync("index.html")) {
          res.writeHead(503);
          return res.end("Copy index.html beside server.js and refresh.");
        }
        return res.end(fs.readFileSync("index.html"));
      }
      res.setHeader("Content-Type", "application/json");
      if (req.url === "/replay") return res.end(JSON.stringify(replay()));
      if (req.url !== "/api") {
        res.writeHead(404);
        return res.end();
      }
      if (req.method === "POST") {
        try {
          if (req.headers["content-type"] !== "application/json") throw Error();
          let body = "";
          for await (const chunk of req) {
            body += chunk;
            if (body.length > 2048) throw Error();
          }
          const next = structuredClone(state);
          if (!change(next, JSON.parse(body))) res.statusCode = 409;
          else {
            fs.writeFileSync(file+".tmp", JSON.stringify(next));
            fs.renameSync(file+".tmp", file);
            state = next;
          }
        } catch {
          res.statusCode = 400;
        }
      }
      res.end(JSON.stringify(state));
    });
}
module.exports.createServer=createServer;
if (require.main === module) {
  createServer(__dirname).listen(3000, "127.0.0.1", () => console.log("Open http://127.0.0.1:3000"));
}
