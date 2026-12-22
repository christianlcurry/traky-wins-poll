// Screenshots the built leaderboard into dist/leaderboard.png, so it deploys
// with the site and the weekly email can link to it. Run after `npm run build`.
import { preview } from 'astro';
import { chromium } from 'playwright';

const OUT = 'dist/leaderboard.png';

const server = await preview({ root: '.', server: { port: 4329 }, logLevel: 'warn' });
// In CI, PLAYWRIGHT_CHANNEL=chrome uses the runner's installed Chrome.
const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || undefined });
try {
  const page = await browser.newPage({
    viewport: { width: 760, height: 800 },
    deviceScaleFactor: 2,
    colorScheme: 'dark',
  });
  await page.goto('http://localhost:4329/traky-wins-poll/', { waitUntil: 'networkidle' });

  // Team logos are lazy-loaded; load them all so a full-page shot has every one.
  await page.evaluate(async () => {
    const imgs = [...document.images];
    imgs.forEach((img) => (img.loading = 'eager'));
    await Promise.all(imgs.map((img) => img.decode().catch(() => {})));
    await document.fonts.ready;
  });

  // Links don't work in a picture: drop the nav and footer.
  await page.addStyleTag({ content: 'nav, footer { display: none !important; } body { padding-bottom: 12px; }' });

  await page.screenshot({ path: OUT, fullPage: true });
  console.log(`Wrote ${OUT}`);
} finally {
  await browser.close();
  await server.stop();
}
