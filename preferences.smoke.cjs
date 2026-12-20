// Optional browser regression test. Run node build-demo.js first, with Playwright available.
const { chromium } = require("playwright");
const { strict: assert } = require("node:assert");
const path = require("node:path");

async function checkLocalWithoutStorage(browser) {
  const page = await browser.newPage({colorScheme:"dark"});
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on("pageerror", error => errors.push(error));
  await page.addInitScript(() => {
    Object.defineProperty(window,"localStorage",{get() { throw new DOMException("Storage blocked","SecurityError"); }});
  });
  await page.route("**/*", route => {
    if (route.request().url() === "http://127.0.0.1:3000/") {
      return route.fulfill({path:path.join(__dirname,"index.html")});
    }
    return route.abort();
  });
  await page.goto("http://127.0.0.1:3000/");
  await page.click("#languageToggle");
  await page.click("#themeToggle");
  assert.equal(await page.getAttribute("html","lang"), "hi");
  assert.equal(await page.getAttribute("html","data-theme"), "light");
  await page.click('[data-user="Donor"]');
  await page.click("#skipGuide");
  await page.waitForSelector("#connection:visible");
  assert.match(await page.innerText("#connection"),/सर्वर/);
  await page.click("#languageToggle");
  assert.match(await page.innerText("#connection"),/server/);
  assert.deepEqual(errors,[]);
  await page.close();
  console.log("Passed local language and theme switches with storage blocked and server offline");
}

async function check(browser) {
  const page = await browser.newPage({viewport:{width:1280,height:850}, colorScheme:"light"});
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on("pageerror", err => { errors.push(err); console.error(err); });
  await page.route("**/*", route => {
    const url = new URL(route.request().url());
    if (url.origin !== "http://localhost") return route.abort();
    const file = url.pathname === "/" ? "index.html" : url.pathname.slice(1);
    if (!["index.html", "cedar_wasm.js", "cedar_wasm_bg.wasm"].includes(file)) return route.abort();
    return route.fulfill({path:path.join(__dirname,"docs",file)});
  });
  const click = selector => page.locator(selector).click();
  const text = selector => page.locator(selector).innerText();
  const toggle = () => click("#languageToggle");
  const preferences = async (lang, theme) => {
    assert.equal(await page.getAttribute("html","lang"),lang);
    assert.equal(await page.getAttribute("html","data-theme"),theme);
    assert.equal(await page.locator("body").evaluate(el => getComputedStyle(el).colorScheme), theme);
    assert(await page.locator("#themeToggle ."+(theme === "dark" ? "sun" : "moon")).isVisible());
  };
  const layout = async (width, name) => {
    await page.setViewportSize({width,height:850});
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    assert.equal(overflow,0, name+" overflows at "+width);
    if (process.env.WARMLINK_SHOTS) {
      await page.screenshot({path:path.join(process.env.WARMLINK_SHOTS,name+".png"),fullPage:true});
    }
  };
  await page.goto("http://localhost/");
  await preferences("en","light");
  await page.emulateMedia({colorScheme:"dark"});
  await page.waitForSelector('html[data-theme="dark"]');
  await click("#themeToggle");
  await preferences("en","light");
  await layout(1280,"welcome");
  await click("#themeToggle");
  await toggle();
  await preferences("hi","dark");
  assert.match(await text("#introTitle"),/मदद/);
  await layout(1280,"hindi");
  await layout(360,"phone");
  await click("#quick");
  assert.match(await text("#guideSteps"),/कंबल/);
  await click("#startTask");
  await page.reload();
  await preferences("hi","dark");
  await click('[data-user="Donor"]');
  assert.match(await text("#guideTitle"),/दान/);
  await click("#startTask");
  await page.waitForSelector("#place option",{state:"attached"});
  await click("#submitGift");
  assert.match(await text("#nicknameError"),/उपनाम/);
  await toggle();
  assert.match(await text("#nicknameError"),/alias/);
  await page.fill("#nickname","टीम किरण");
  await page.selectOption("#place","3");
  await click("#more");
  await toggle();
  assert.equal(await page.inputValue("#nickname"),"टीम किरण");
  assert.equal(await page.inputValue("#place"),"3");
  assert.equal(await page.inputValue("#quantity"),"15");
  assert.equal(await text("#place option:checked"),"कोलार रोड");
  await layout(320,"donate");
  await click("#submitGift");
  await page.waitForSelector("#ledger article");
  assert.match(await text("#ledger"), /टीम किरण · कोलार रोड/);
  await click("#switchRole");
  await click("#chooseVolunteer");
  await click('[data-user="Karan"]');
  await click("#skipGuide");
  await page.waitForSelector("#stats strong");
  await layout(320,"dashboard");
  await layout(1280,"desktop");
  await click("#dispatchTest button");
  await page.waitForSelector("#proof b");
  assert.match(await text("#proof"),/करण/);
  await toggle();
  assert.match(await text("#proof"),/Karan/);
  await click('[data-page="pickups"]');
  await click('[data-filter="available"]');
  await page.waitForURL("**/#/pickups/available");
  await toggle();
  assert.equal(await page.getAttribute('[data-filter="available"]',"aria-pressed"),"true");
  await click("#claim-0");
  await click('[data-page="mine"]');
  await click("#pickup-0");
  await click("#deliver-0");
  await page.waitForSelector("#bundle-0:has-text('पुष्टि')");
  await click('[data-page="map"]');
  await click("#listToggle");
  assert.match(await text("#locations"),/रेलवे/);
  await toggle();
  assert.match(await text("#locations"),/Railway/);
  await click("#listToggle");
  await click("#expandMap");
  await click("#closeMap");
  await click("#switchRole");
  await click('[data-user="Desk"]');
  await click("#startTask");
  await page.fill("#n0","10");
  await toggle();
  assert.equal(await page.inputValue("#n0"),"10");
  await layout(390,"requests");
  await click('[data-page="handoffs"]');
  assert.match(await text("#handoffs"), /करण/);
  await click("#confirm-0");
  await page.waitForSelector("#handoffs p");
  await click("#resetDemo");
  await page.waitForSelector("#welcome:visible");
  await preferences("hi","dark");
  await toggle();
  await click("#themeToggle");
  await page.reload();
  await preferences("en","light");
  assert.deepEqual(errors,[]);
  console.log("Passed English/Hindi, light/dark, saved settings and three-role demo flow");
}
(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROME_PATH});
  try {
    await checkLocalWithoutStorage(browser);
    await check(browser);
  }
  finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode=1; });
