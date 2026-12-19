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
function change(s, { id, user, action, site, need, alias, receipt }) {
  const r = s.runs[id],
    t = s.sites[site];
  if (
    !Number.isInteger(id) ||
    !Number.isInteger(site) ||
    !r ||
    !t ||
    !["Karan", "Vansh", "Dhruv", "Satyam", "Desk", "Donor"].includes(user) ||
    !["confirm","donate","update", "claim", "deliver", "release"].includes(action)
  )
    return false;
  const reserved =
    s.runs.filter((x) => x.site === site && !x.done && x !== r).length * 5;
  const context = {
    open: !r.owner && !["Desk","Donor"].includes(user),
    pending: !!r.pending, sameSite: r.site === site,
    mine: r.owner === user && r.site === site,
    needed: action === "claim" ? t.need - reserved >= 5 : t.need >= 5,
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
  if (action === "donate") {
    if (id < 0 || id >= 6 || !Number.isInteger(need) || need<5 || need>50 || need%5 ||
        typeof alias!=="string" || !/^[a-zA-Z0-9][a-zA-Z0-9 ._-]{0,29}$/.test(alias) ||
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
    for (const x of s.runs)
      if (x.site === site && !x.done && !x.pending && slots-- <= 0) {
        x.owner = null;
        x.site = null;
      }
  }
  if (action === "claim") {
    r.owner = user;
    r.site = site;
  }
  if (action === "release") {
    r.owner = null;
    r.site = null;
  }
  if (action === "deliver") r.pending=true;
  if (action === "confirm") {
    r.pending=false;
    r.confirmedAt=new Date().toISOString();
    r.done = true;
    t.need -= 5;
  }
  return true;
}
module.exports = { seed, change };
if (require.main === module) {
  let state = fs.existsSync("state.json")
    ? JSON.parse(fs.readFileSync("state.json"))
    : seed();
  http
    .createServer(async (req, res) => {
      res.setHeader("Cache-Control", "no-store");
      if (req.url === "/") {
        res.setHeader("Content-Type", "text/html; charset=utf-8");
        if (!fs.existsSync("index.html")) {
          res.writeHead(503);
          return res.end("Copy index.html beside server.js and refresh.");
        }
        return res.end(fs.readFileSync("index.html"));
      }
      res.setHeader("Content-Type", "application/json");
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
            fs.writeFileSync("state.tmp", JSON.stringify(next));
            fs.renameSync("state.tmp", "state.json");
            state = next;
          }
        } catch {
          res.statusCode = 400;
        }
      }
      res.end(JSON.stringify(state));
    })
    .listen(3000, "127.0.0.1", () => console.log("Open http://127.0.0.1:3000"));
}
