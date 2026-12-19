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
