// Drives the demo bakery scenario and records video via playwright.
// Output: docs/demo/output/raw-take.webm
const { chromium } = require("playwright");
const path = require("path");

const URL = process.env.DEMO_URL || "http://localhost:3000";
const OUT_DIR = path.resolve(__dirname, "output");

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const TURNS = [
  ["Bakery in Manila, custom cakes for parties.", 9000],
  ["Biggest leak is DM replies at night. People message at 11pm and I sleep through it.", 11000],
  ["honestly just like the social media stuff and answering people i dunno", 12000],
  ["IG and FB Messenger, around 15 to 20 inquiries a day.", 11000],
  ["Half are real but I lose them by morning, they go elsewhere.", 11000],
  ["About 200k pesos a month, just me and one assistant.", 11000],
  ["Shopify for the website, Sheets for tracking, Canva for designs.", 11000],
  ["QC moms ordering for kids parties, 3500 average ticket. Could handle 30 percent more if leads closed.", 12000],
];

async function main() {
  const browser = await chromium.launch({
    headless: false,
    args: ["--window-size=1280,720"],
  });
  const context = await browser.newContext({
    viewport: { width: 1280, height: 720 },
    recordVideo: {
      dir: OUT_DIR,
      size: { width: 1280, height: 720 },
    },
  });
  const page = await context.newPage();

  console.log("[take] navigating to", URL);
  await page.goto(URL);

  console.log("[take] HOLD intro 6s");
  await sleep(6000);

  console.log("[take] click 'start the conversation'");
  await page.getByRole("button", { name: /start the conversation/i }).click();
  await sleep(4000);

  const input = page.getByRole("textbox", { name: /type your reply/i });

  for (let i = 0; i < TURNS.length; i++) {
    const [text, hold] = TURNS[i];
    console.log(`[take] turn ${i + 1}: ${text.slice(0, 50)}...`);
    await input.fill(text);
    await input.press("Enter");
    await sleep(hold);
  }

  console.log("[take] HOLD 14s — wind-down + specialist orbs + report");
  await sleep(14000);

  console.log("[take] scroll through report");
  const scrolls = [0, 350, 700, 1100, 1500];
  for (const top of scrolls) {
    await page.evaluate((t) => window.scrollTo({ top: t, behavior: "smooth" }), top);
    await sleep(top === 0 ? 3000 : 4000);
  }

  console.log("[take] final hold 3s");
  await sleep(3000);

  console.log("[take] closing context to finalize video");
  // Save the video path before closing
  const videoPromise = page.video()?.path();
  await context.close();
  await browser.close();
  if (videoPromise) {
    const videoPath = await videoPromise;
    console.log("[take] video saved:", videoPath);
  }
}

main().catch((err) => {
  console.error("[take] FAIL:", err);
  process.exit(1);
});
