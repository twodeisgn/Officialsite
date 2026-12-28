import { mkdir, readdir, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { padRight } from '../lib/args.mjs';
import { pathExists } from '../lib/fs-utils.mjs';

export const VIEWPORTS = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'tablet', width: 834, height: 1194 },
  { name: 'mobile', width: 390, height: 844 },
];

async function findCachedChromium() {
  const cacheRoots = [
    join(homedir(), 'Library/Caches/ms-playwright'),
    join(homedir(), '.cache/ms-playwright'),
  ];
  for (const root of cacheRoots) {
    if (!(await pathExists(root))) continue;
    const entries = await readdir(root);
    const chromiumDirs = entries
      .filter((e) => /^chromium-\d+$/.test(e))
      .sort()
      .reverse();
    for (const dir of chromiumDirs) {
      const candidates = [
        join(root, dir, 'chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing'),
        join(root, dir, 'chrome-mac/Chromium.app/Contents/MacOS/Chromium'),
        join(root, dir, 'chrome-linux/chrome'),
      ];
      for (const bin of candidates) {
        if (await pathExists(bin)) return bin;
      }
    }
  }
  return undefined;
}

async function loadPlaywright() {
  for (const pkg of ['playwright', 'playwright-core']) {
    try {
      const mod = await import(pkg);
      return mod.default ?? mod;
    } catch {
      // Try next package
    }
  }
  return null;
}

function collectDomTelemetryScript() {
  return () => {
    const parseRgba = (str) => {
      const m = str.match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[\s,/]+([\d.]+))?\s*\)/i);
      if (!m) return null;
      return {
        r: Number(m[1]),
        g: Number(m[2]),
        b: Number(m[3]),
        a: m[4] === undefined ? 1 : Number(m[4]),
      };
    };

    const blend = (fg, bg) => {
      const a = fg.a;
      return {
        r: fg.r * a + bg.r * (1 - a),
        g: fg.g * a + bg.g * (1 - a),
        b: fg.b * a + bg.b * (1 - a),
        a: 1,
      };
    };

    const luminance = ({ r, g, b }) => {
      const toLin = (c) => {
        const s = c / 255;
        return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
      };
      return 0.2126 * toLin(r) + 0.7152 * toLin(g) + 0.0722 * toLin(b);
    };

    const contrastRatio = (c1, c2) => {
      const l1 = luminance(c1);
      const l2 = luminance(c2);
      const hi = Math.max(l1, l2);
      const lo = Math.min(l1, l2);
      return (hi + 0.05) / (lo + 0.05);
    };

    const resolveBg = (el) => {
      const layers = [];
      let node = el;
      while (node && node.nodeType === 1) {
        const bg = parseRgba(getComputedStyle(node).backgroundColor);
        if (bg && bg.a > 0) {
          layers.push(bg);
          if (bg.a >= 0.999) break;
        }
        node = node.parentElement;
      }
      let base = { r: 255, g: 255, b: 255, a: 1 };
      for (let i = layers.length - 1; i >= 0; i -= 1) {
        base = blend(layers[i], base);
      }
      return base;
    };

    const horizontalOverflowPx = Math.max(
      0,
      Math.round(document.documentElement.scrollWidth - window.innerWidth)
    );

    const fontSet = new Set();
    const contrastIssues = [];
    const pillButtons = [];

    const elements = document.querySelectorAll('h1,h2,h3,p,a,button,span,td,th,dt,dd,li,label,code');
    let checkedContrast = 0;

    for (const el of elements) {
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) continue;
      const style = getComputedStyle(el);
      if (style.visibility === 'hidden' || style.display === 'none' || Number(style.opacity) === 0) {
        continue;
      }

      const primaryFont = style.fontFamily.split(',')[0]?.replace(/['"]/g, '').trim();
      if (primaryFont) fontSet.add(primaryFont);

      if (el.tagName === 'BUTTON' && !el.closest('.specimen-pane-before')) {
        const radius = Number.parseFloat(style.borderRadius);
        if (radius >= 999) {
          pillButtons.push((el.textContent || '').trim().slice(0, 40));
        }
      }

      // Skip intentional Before anti-pattern specimens during automated contrast check
      if (el.closest('.specimen-pane-before')) continue;

      const directText = [...el.childNodes]
        .filter((n) => n.nodeType === 3)
        .map((n) => n.textContent || '')
        .join('')
        .trim();

      if (directText.length > 0 && checkedContrast < 250) {
        checkedContrast += 1;
        const fg = parseRgba(style.color);
        if (fg) {
          const bg = resolveBg(el);
          const effectiveFg = fg.a < 1 ? blend(fg, bg) : fg;
          const ratio = contrastRatio(effectiveFg, bg);
          const fontSize = Number.parseFloat(style.fontSize);
          const fontWeight = Number.parseInt(style.fontWeight, 10) || 400;
          const isLarge = fontSize >= 24 || (fontSize >= 18.66 && fontWeight >= 600);
          const minRatio = isLarge ? 3.0 : 4.5;
          if (ratio < minRatio) {
            contrastIssues.push({
              tag: el.tagName.toLowerCase(),
              text: directText.slice(0, 40),
              ratio: Number(ratio.toFixed(2)),
              required: minRatio,
            });
          }
        }
      }
    }

    return {
      horizontalOverflowPx,
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
      documentHeight: document.documentElement.scrollHeight,
      fontFamilies: [...fontSet],
      pillButtons,
      contrastChecked: checkedContrast,
      contrastIssues: contrastIssues.slice(0, 20),
    };
  };
}

export async function runSnap(positionals, flags, io = console) {
  const targetUrl = positionals[0];
  if (!targetUrl) {
    io.error('Usage: t2-design snap <url> [--out .t2-snap] [--dark] [--full-page] [--wait 300]');
    return 2;
  }

  let parsedUrl;
  try {
    parsedUrl = new URL(targetUrl);
  } catch {
    io.error(`Invalid URL: "${targetUrl}". Provide a full URL such as http://localhost:5173.`);
    return 2;
  }

  const playwright = await loadPlaywright();
  if (!playwright) {
    io.error('Playwright is required for `t2-design snap`, but was not found in node_modules.');
    io.error('Install it in your workspace:  npm i -D playwright && npx playwright install chromium');
    return 1;
  }

  const outDir = resolve(typeof flags.out === 'string' ? flags.out : '.t2-snap');
  const includeDark = Boolean(flags.dark);
  const fullPage = Boolean(flags['full-page']);
  const waitMs = typeof flags.wait === 'string' ? Number.parseInt(flags.wait, 10) || 250 : 250;
  const themes = includeDark ? ['light', 'dark'] : ['light'];

  await mkdir(outDir, { recursive: true });

  const launchOpts = { headless: true };
  const cachedBin = await findCachedChromium();
  if (cachedBin && !process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH) {
    launchOpts.executablePath = cachedBin;
  }

  const browser = await playwright.chromium.launch(launchOpts);
  const captures = [];

  try {
    for (const theme of themes) {
      for (const vp of VIEWPORTS) {
        const context = await browser.newContext({
          viewport: { width: vp.width, height: vp.height },
          colorScheme: theme,
          deviceScaleFactor: 2,
        });
        const page = await context.newPage();

        const consoleErrors = [];
        const pageErrors = [];
        const failedRequests = [];

        page.on('console', (msg) => {
          if (msg.type() === 'error') consoleErrors.push(msg.text());
        });
        page.on('pageerror', (err) => {
          pageErrors.push(err.message);
        });
        page.on('response', (res) => {
          if (res.status() >= 400) {
            failedRequests.push({ status: res.status(), url: res.url() });
          }
        });
        page.on('requestfailed', (req) => {
          failedRequests.push({
            status: 0,
            url: req.url(),
            error: req.failure()?.errorText ?? 'requestfailed',
          });
        });

        await page.goto(parsedUrl.href, { waitUntil: 'networkidle', timeout: 30000 });
        if (waitMs > 0) {
          await page.waitForTimeout(waitMs);
        }

        const telemetry = await page.evaluate(collectDomTelemetryScript());
        const fileName = `${vp.name}-${theme}.png`;
        const filePath = join(outDir, fileName);
        await page.screenshot({ path: filePath, fullPage });

        captures.push({
          viewport: vp.name,
          width: vp.width,
          height: vp.height,
          theme,
          screenshot: filePath,
          consoleErrors,
          pageErrors,
          failedRequests,
          ...telemetry,
        });

        await context.close();
      }
    }
  } finally {
    await browser.close();
  }

  const report = {
    url: parsedUrl.href,
    capturedAt: new Date().toISOString(),
    captures,
  };
  const reportPath = join(outDir, 'report.json');
  await writeFile(reportPath, JSON.stringify(report, null, 2), 'utf8');

  if (flags.json) {
    io.log(JSON.stringify(report, null, 2));
  } else {
    io.log(`T2 Snap complete — ${captures.length} screenshot(s) saved to ${outDir}`);
    io.log('');
    io.log(
      `${padRight('Viewport', 16)}${padRight('Theme', 8)}${padRight('Overflow', 11)}${padRight('Errors', 9)}${padRight('Contrast', 11)}File`
    );
    for (const c of captures) {
      const errCount = c.consoleErrors.length + c.pageErrors.length + c.failedRequests.length;
      io.log(
        `${padRight(`${c.viewport} (${c.width})`, 16)}${padRight(c.theme, 8)}${padRight(`${c.horizontalOverflowPx}px`, 11)}${padRight(String(errCount), 9)}${padRight(`${c.contrastIssues.length} warn`, 11)}${c.screenshot}`
      );
    }
    io.log('');
    io.log(`Telemetry report: ${reportPath}`);
    io.log('Inspect all screenshots against the 9-point V2 rubric before declaring completion.');
  }

  const hasOverflow = captures.some((c) => c.horizontalOverflowPx > 0);
  const hasErrors = captures.some(
    (c) => c.consoleErrors.length > 0 || c.pageErrors.length > 0 || c.failedRequests.length > 0
  );
  const hasContrast = captures.some((c) => c.contrastIssues.length > 0);

  if (flags['fail-on-overflow'] && hasOverflow) return 1;
  if (flags['fail-on-console'] && hasErrors) return 1;
  if (flags['fail-on-contrast'] && hasContrast) return 1;
  return 0;
}
