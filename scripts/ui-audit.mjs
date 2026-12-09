import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { chromium } from 'playwright-core';

const BASE_URL = process.env.UI_AUDIT_BASE_URL || 'http://localhost:5173';
const AUTH_API_URL = process.env.UI_AUDIT_AUTH_URL || 'http://localhost:8082/api/v1';
const SHOTS_DIR = process.env.UI_AUDIT_SHOTS_DIR || '';
const STRICT = process.env.UI_AUDIT_STRICT === '1';

function findChromeExecutable() {
  const candidates = [
    process.env.CHROME_PATH,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ].filter(Boolean);

  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }
  return null;
}

function assert(condition, message) {
  if (!condition) {
    throw new Error(`UI Audit Assertion Failed: ${message}`);
  }
}

async function isReachable(url) {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);
    return res.ok;
  } catch {
    return false;
  }
}

async function createAuditUser() {
  try {
    const ts = Date.now() % 1000000;
    const email = `uiaudit.${ts}@pichanguinha.local`;
    const password = 'UiAuditPass123!';
    const res = await fetch(`${AUTH_API_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email,
        username: `ui_audit_${ts}`,
        displayName: 'UI Audit QA',
        password,
      }),
    });
    if (!res.ok) return null;
    return { email, password };
  } catch {
    return null;
  }
}

async function maybeShot(page, name) {
  if (!SHOTS_DIR) return;
  fs.mkdirSync(SHOTS_DIR, { recursive: true });
  await page.screenshot({ path: path.join(SHOTS_DIR, name), fullPage: false });
}

const CONTRAST_HELPER = () => {
  function parseColor(str) {
    const m = str.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
    if (!m) return null;
    return {
      r: Number(m[1]),
      g: Number(m[2]),
      b: Number(m[3]),
      a: m[4] !== undefined ? Number(m[4]) : 1,
    };
  }

  function luminance({ r, g, b }) {
    const chan = (c) => {
      const s = c / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * chan(r) + 0.7152 * chan(g) + 0.0722 * chan(b);
  }

  function effectiveBg(el) {
    let cur = el;
    while (cur && cur !== document.documentElement) {
      const c = parseColor(getComputedStyle(cur).backgroundColor);
      if (c && c.a > 0.2) return c;
      cur = cur.parentElement;
    }
    return parseColor(getComputedStyle(document.body).backgroundColor) || { r: 248, g: 250, b: 252, a: 1 };
  }

  function ratio(fg, bg) {
    const l1 = luminance(fg);
    const l2 = luminance(bg);
    const lighter = Math.max(l1, l2);
    const darker = Math.min(l1, l2);
    return (lighter + 0.05) / (darker + 0.05);
  }

  return { parseColor, luminance, effectiveBg, ratio };
};

async function run() {
  const chromePath = findChromeExecutable();
  if (!chromePath) {
    const msg = 'No Chrome/Chromium executable found; skipping live UI audit.';
    if (STRICT) throw new Error(msg);
    console.log(`[SKIP] ${msg}`);
    return;
  }

  if (!(await isReachable(BASE_URL))) {
    const msg = `Dev/preview server not reachable at ${BASE_URL}; skipping live UI audit.`;
    if (STRICT) throw new Error(msg);
    console.log(`[SKIP] ${msg}`);
    return;
  }

  const auditCreds = await createAuditUser();
  const browser = await chromium.launch({
    executablePath: chromePath,
    headless: true,
    args: ['--no-sandbox', '--disable-gpu'],
  });

  try {
    // 0. Anonymous First-Visit Performance Audit (CLS < 0.1 & zero 401/console errors on Desktop + Mobile)
    for (const perfCase of [
      { label: 'Desktop 1350x940', viewport: { width: 1350, height: 940 } },
      { label: 'Mobile 390x844', viewport: { width: 390, height: 844 } },
    ]) {
      const perfCtx = await browser.newContext({ viewport: perfCase.viewport });
      await perfCtx.addInitScript(() => {
        window.__clsEntries = [];
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            if (!entry.hadRecentInput) {
              window.__clsEntries.push({
                value: entry.value,
                sources: (entry.sources || []).map((s) =>
                  s.node ? `${s.node.tagName}.${s.node.className}` : 'null'
                ),
              });
            }
          }
        }).observe({ type: 'layout-shift', buffered: true });
      });

      const perfPage = await perfCtx.newPage();
      const consoleErrors = [];
      const refresh401Responses = [];
      perfPage.on('console', (msg) => {
        if (msg.type() === 'error') {
          consoleErrors.push(msg.text());
        }
      });
      perfPage.on('response', (res) => {
        if (res.status() === 401 && res.url().includes('/auth/refresh')) {
          refresh401Responses.push(res.url());
        }
      });

      await perfPage.goto(BASE_URL, { waitUntil: 'networkidle' });
      await perfPage.waitForSelector('.match-card', { timeout: 10000 }).catch(() => {});
      await pageWaitSafe(perfPage, 600);

      const clsEntries = await perfPage.evaluate(() => window.__clsEntries || []);
      const totalCls = clsEntries.reduce((acc, item) => acc + (item.value || 0), 0);
      console.log(
        `[PERF] ${perfCase.label} anonymous CLS = ${totalCls.toFixed(4)}, consoleErrors = ${consoleErrors.length}, refresh401 = ${refresh401Responses.length}`
      );
      assert(
        totalCls < 0.1,
        `${perfCase.label} CLS too high (${totalCls.toFixed(4)} >= 0.1): ${JSON.stringify(clsEntries)}`
      );
      assert(
        refresh401Responses.length === 0,
        `${perfCase.label} anonymous load triggered 401 /auth/refresh`
      );
      assert(
        consoleErrors.length === 0,
        `${perfCase.label} console errors on anonymous load: ${JSON.stringify(consoleErrors)}`
      );

      await perfCtx.close();
    }

    // 1. Desktop Audit (1440x900)
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();

    if (auditCreds) {
      await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle' });
      await page.locator('#login-identifier').fill(auditCreds.email);
      await page.locator('#login-password').fill(auditCreds.password);
      await page.locator('button[type="submit"]').click();
      await page.waitForURL((u) => !u.pathname.includes('/login'), { timeout: 10000 });
    } else {
      await page.goto(BASE_URL, { waitUntil: 'networkidle' });
    }

    await page.waitForSelector('.topbar', { timeout: 10000 });
    await page.waitForTimeout(500);

    // Ensure Light Mode is active
    const currentTheme = await page.evaluate(() => document.documentElement.dataset.theme);
    if (currentTheme !== 'light') {
      await page.getByRole('button', { name: /Cambiar a modo día/i }).click();
      await page.waitForTimeout(200);
    }
    assert(
      (await page.evaluate(() => document.documentElement.dataset.theme)) === 'light',
      'Document theme should be light'
    );

    // Zero horizontal overflow on desktop
    const desktopOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth
    );
    assert(desktopOverflow <= 0, `Desktop horizontal overflow detected: ${desktopOverflow}px`);

    // Single profile nav on desktop: mobile trigger must be hidden, desktop dropdown trigger visible
    if (auditCreds) {
      const mobileTrigVisible = await page.locator('.mobile-drawer-trigger').isVisible();
      const desktopTrigVisible = await page.locator('.account-dropdown-trigger').isVisible();
      assert(!mobileTrigVisible, 'Mobile drawer trigger should be hidden on desktop 1440px');
      assert(desktopTrigVisible, 'Desktop profile dropdown trigger should be visible');
    }

    // Check .live-pill and EN VIVO AHORA (.live-mini-score) contrast in light mode
    const contrastChecks = await page.evaluate(() => {
      const checkEl = (src) => {
        const parseColor = (str) => {
          const m = str.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
          return m ? { r: Number(m[1]), g: Number(m[2]), b: Number(m[3]), a: m[4] !== undefined ? Number(m[4]) : 1 } : null;
        };
        const lum = ({ r, g, b }) => {
          const c = (x) => { const s = x / 255; return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4); };
          return 0.2126 * c(r) + 0.7152 * c(g) + 0.0722 * c(b);
        };
        let cur = src;
        let bg = { r: 255, g: 255, b: 255, a: 1 };
        while (cur && cur !== document.documentElement) {
          const p = parseColor(getComputedStyle(cur).backgroundColor);
          if (p && p.a > 0.2) { bg = p; break; }
          cur = cur.parentElement;
        }
        const fg = parseColor(getComputedStyle(src).color);
        const l1 = lum(fg), l2 = lum(bg);
        return { ratio: (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05), bgLum: l2 };
      };
      const scoreEl = document.querySelector('.live-mini-score');
      const livePillEl = document.querySelector('.live-pill');
      return {
        miniScore: scoreEl ? checkEl(scoreEl) : null,
        livePill: livePillEl ? checkEl(livePillEl) : null,
      };
    });
    if (contrastChecks.livePill) {
      assert(
        contrastChecks.livePill.ratio >= 4.5,
        `League .live-pill contrast too low in light mode: ${contrastChecks.livePill.ratio.toFixed(2)}`
      );
    }
    if (contrastChecks.miniScore) {
      assert(
        contrastChecks.miniScore.ratio >= 4.5,
        `Live mini-card score contrast too low in light mode: ${contrastChecks.miniScore.ratio.toFixed(2)}`
      );
    }

    await maybeShot(page, '01-desktop-light-dashboard.png');

    // Test sidebar collapse hides green dot + desktop dropdown & 12h/24h persistence across F5
    await page.getByRole('button', { name: 'Contraer menú de ligas' }).click();
    await page.waitForTimeout(150);
    const brandDotBox = await page.locator('.sidebar.is-collapsed .brand-dot').boundingBox().catch(() => null);
    assert(
      !brandDotBox || (brandDotBox.width === 0 && brandDotBox.height === 0),
      'Collapsed desktop sidebar should hide floating green .brand-dot'
    );

    if (auditCreds) {
      await page.locator('.account-dropdown-trigger').click();
      const dropdown = page.locator('.account-desktop-dropdown');
      assert(await dropdown.isVisible(), 'Desktop account dropdown should open');
      const box = await dropdown.boundingBox();
      assert(box && box.x >= 0 && box.x + box.width <= 1440, 'Desktop dropdown stays within horizontal viewport');

      // Switch to 12h, confirm active button + localStorage + reload persistence
      const btn12h = dropdown.getByRole('button', { name: '12h' });
      await btn12h.click();
      await page.waitForTimeout(350);
      assert((await btn12h.getAttribute('aria-pressed')) === 'true', '12h button should be active');
      assert(
        (await page.evaluate(() => window.localStorage.getItem('pichanguinha.timeFormat'))) === '12h',
        'localStorage timeFormat should be 12h'
      );

      await maybeShot(page, '02-desktop-light-dropdown-and-collapsed.png');

      await page.reload({ waitUntil: 'networkidle' });
      await page.waitForTimeout(500);
      assert(
        (await page.evaluate(() => document.documentElement.dataset.theme)) === 'light',
        'Light theme should persist after F5 reload'
      );
      assert(
        (await page.evaluate(() => window.localStorage.getItem('pichanguinha.timeFormat'))) === '12h',
        '12h time format should persist after F5 reload'
      );

      // Navigate to /favoritos and verify Light Mode card & input contrast
      await page.goto(`${BASE_URL}/favoritos`, { waitUntil: 'networkidle' });
      await page.waitForSelector('.favorites-search-bar input', { timeout: 10000 });
      await page.waitForTimeout(300);

      const favContrast = await page.evaluate(() => {
        const helper = (src, isBgOnly = false) => {
          const parseColor = (str) => {
            const m = str.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
            return m ? { r: Number(m[1]), g: Number(m[2]), b: Number(m[3]), a: m[4] !== undefined ? Number(m[4]) : 1 } : null;
          };
          const lum = ({ r, g, b }) => {
            const c = (x) => { const s = x / 255; return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4); };
            return 0.2126 * c(r) + 0.7152 * c(g) + 0.0722 * c(b);
          };
          let cur = src;
          let bg = { r: 255, g: 255, b: 255, a: 1 };
          while (cur && cur !== document.documentElement) {
            const p = parseColor(getComputedStyle(cur).backgroundColor);
            if (p && p.a > 0.2) { bg = p; break; }
            cur = cur.parentElement;
          }
          const fg = parseColor(getComputedStyle(src).color);
          const l1 = lum(fg), l2 = lum(bg);
          return {
            bgLum: l2,
            ratio: isBgOnly ? l2 : (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05),
          };
        };

        const input = document.querySelector('.favorites-search-bar input');
        const cardTitle = document.querySelector('.favorites-team-card strong');
        const pill = document.querySelector('.fav-toggle-pill');
        return {
          input: input ? helper(input) : null,
          cardTitle: cardTitle ? helper(cardTitle) : null,
          pill: pill ? helper(pill) : null,
        };
      });

      assert(favContrast.input && favContrast.input.bgLum > 0.75 && favContrast.input.ratio >= 4.5,
        `Favorites search input contrast failed in light mode: ${JSON.stringify(favContrast.input)}`);
      if (favContrast.cardTitle) {
        assert(favContrast.cardTitle.bgLum > 0.75 && favContrast.cardTitle.ratio >= 4.5,
          `Favorites team card contrast failed in light mode: ${JSON.stringify(favContrast.cardTitle)}`);
      }
      if (favContrast.pill) {
        assert(favContrast.pill.bgLum > 0.75 && favContrast.pill.ratio >= 4.5,
          `Favorites toggle pill contrast failed in light mode: ${JSON.stringify(favContrast.pill)}`);
      }

      await maybeShot(page, '03-desktop-light-favorites.png');
    }

    // Navigate from dashboard to the first match's shareable URL & audit desktop MatchDetailPage
    await page.goto(BASE_URL, { waitUntil: 'networkidle' });
    await page.waitForSelector('.match-center-btn', { timeout: 10000 });
    await page.locator('.match-center-btn').first().click();
    await page.waitForURL((u) => /\/partido\/\d+/.test(u.pathname), { timeout: 10000 });
    await page.waitForSelector('.match-page-hero-card', { timeout: 10000 });
    await page
      .waitForSelector('.mc-stats-wrap, .mc-timeline, .mc-lineups, .mc-preview, .mc-highlights-wrap', {
        timeout: 10000,
      })
      .catch(() => {});
    await pageWaitSafe(page, 250);

    const desktopMatchUrl = page.url();
    const matchDesktopOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth
    );
    assert(
      matchDesktopOverflow <= 0,
      `Desktop MatchDetailPage horizontal overflow: ${matchDesktopOverflow}px`
    );
    assert(
      await page.locator('.match-page-hero-card .mc-share-btn').isVisible(),
      'Desktop MatchDetailPage hero Share button should be visible'
    );
    await maybeShot(page, '07-desktop-match-page.png');

    await context.close();

    // 2. Mobile Audit (390x844)
    const mobileCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const mPage = await mobileCtx.newPage();

    if (auditCreds) {
      await mPage.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle' });
      await mPage.locator('#login-identifier').fill(auditCreds.email);
      await mPage.locator('#login-password').fill(auditCreds.password);
      await mPage.locator('button[type="submit"]').click();
      await mPage.waitForURL((u) => !u.pathname.includes('/login'), { timeout: 10000 });
    } else {
      await mPage.goto(BASE_URL, { waitUntil: 'networkidle' });
    }

    await mPage.waitForSelector('.topbar', { timeout: 10000 });
    await mPage.waitForTimeout(400);

    const mTheme = await mPage.evaluate(() => document.documentElement.dataset.theme);
    if (mTheme !== 'light') {
      await mPage.getByRole('button', { name: /Cambiar a modo día/i }).click();
      await mPage.waitForTimeout(150);
    }

    const mobileOverflow = await mPage.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth
    );
    assert(mobileOverflow <= 0, `Mobile horizontal overflow detected: ${mobileOverflow}px`);

    const desktopNavVisibleOnMobile = await mPage.locator('.account-nav-desktop').isVisible();
    const mobileDrawerTrigVisible = await mPage.locator('.mobile-drawer-trigger').isVisible();
    assert(!desktopNavVisibleOnMobile, 'Desktop account nav/dropdown MUST be hidden on 390px mobile');
    assert(mobileDrawerTrigVisible, 'Single mobile drawer trigger MUST be visible on 390px mobile');

    const topbarBox = await mPage.locator('.topbar').boundingBox();
    assert(topbarBox && topbarBox.height <= 90, `Mobile topbar too tall / stacked (${topbarBox?.height}px)`);

    await maybeShot(mPage, '04-mobile-light-dashboard.png');

    // Verify mobile sticky .sidebar stays above scrolling .topbar (including profile trigger)
    const layerCheck = await mPage.evaluate(() => {
      const sidebar = document.querySelector('.sidebar');
      const topbar = document.querySelector('.topbar');
      if (!sidebar || !topbar) return { missing: true };

      const sidebarZ = Number(getComputedStyle(sidebar).zIndex || 0);
      const topbarZ = Number(getComputedStyle(topbar).zIndex || 0);

      const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      const targetScroll = Math.min(48, maxScroll);
      window.scrollTo(0, targetScroll);

      const sidebarRect = sidebar.getBoundingClientRect();
      const topbarRect = topbar.getBoundingClientRect();
      const hitX = Math.floor(sidebarRect.right - 36);
      const hitY = Math.floor(sidebarRect.bottom - 14);
      const hitEl = document.elementFromPoint(hitX, hitY);

      return {
        missing: false,
        sidebarZ,
        topbarZ,
        scrollY: window.scrollY,
        maxScroll,
        sidebarBottom: Math.round(sidebarRect.bottom),
        topbarTop: Math.round(topbarRect.top),
        hitInsideSidebar: Boolean(hitEl?.closest('.sidebar')),
        hitInsideTopbar: Boolean(hitEl?.closest('.topbar')),
      };
    });

    assert(!layerCheck.missing, 'Mobile .sidebar or .topbar missing during scroll layer check');
    assert(
      layerCheck.sidebarZ > layerCheck.topbarZ,
      `Mobile sticky .sidebar z-index (${layerCheck.sidebarZ}) must exceed .topbar (${layerCheck.topbarZ})`
    );
    assert(
      layerCheck.maxScroll >= 30 && layerCheck.topbarTop < layerCheck.sidebarBottom,
      `Expected mobile scroll overlap test room, got ${JSON.stringify(layerCheck)}`
    );
    assert(
      layerCheck.hitInsideSidebar && !layerCheck.hitInsideTopbar,
      `Scrolling .topbar painted above sticky .sidebar on mobile: ${JSON.stringify(layerCheck)}`
    );

    await maybeShot(mPage, '06-mobile-scrolled-header.png');
    await mPage.evaluate(() => window.scrollTo(0, 0));
    await pageWaitSafe(mPage, 150);

    await mPage.locator('.mobile-drawer-trigger').click();
    const drawer = mPage.locator('#mobile-account-drawer');
    assert(await drawer.isVisible(), 'Mobile drawer should open');
    const backdropZ = await mPage.locator('.mobile-drawer-backdrop').evaluate((el) =>
      Number(getComputedStyle(el).zIndex || 0)
    );
    assert(backdropZ >= 2000, `Mobile drawer backdrop z-index expected >= 2000, got ${backdropZ}`);
    const drawerBox = await drawer.boundingBox();
    assert(drawerBox && drawerBox.height >= 700, 'Mobile drawer should span full viewport height above cards');

    // Toggle 24h from inside mobile drawer
    const mobile24hBtn = drawer.getByRole('button', { name: '24h' });
    await mobile24hBtn.click();
    await pageWaitSafe(mPage, 300);
    assert((await mobile24hBtn.getAttribute('aria-pressed')) === 'true', 'Mobile 24h toggle should update aria-pressed');

    await maybeShot(mPage, '05-mobile-light-drawer.png');

    // Audit Mobile Dedicated Match Page (/partido/:id/:slug)
    await mPage.locator('.mobile-drawer-close').click();
    await pageWaitSafe(mPage, 150);
    await mPage.goto(desktopMatchUrl, { waitUntil: 'networkidle' });
    await mPage.waitForSelector('.match-page-hero-card', { timeout: 10000 });
    await mPage
      .waitForSelector('.mc-stats-wrap, .mc-timeline, .mc-lineups, .mc-preview, .mc-highlights-wrap', {
        timeout: 10000,
      })
      .catch(() => {});
    await pageWaitSafe(mPage, 250);

    const matchMobileOverflow = await mPage.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth
    );
    assert(
      matchMobileOverflow <= 0,
      `Mobile MatchDetailPage horizontal overflow: ${matchMobileOverflow}px`
    );
    assert(
      (await mPage.locator('.match-page-topbar .mc-share-btn').count()) === 0,
      'Mobile MatchDetailPage topbar must not contain Share button'
    );
    assert(
      await mPage.locator('.match-page-hero-card .mc-share-btn').isVisible(),
      'Mobile MatchDetailPage Share button must be visible inside match hero card'
    );

    const matchFormContrast = await mPage.evaluate(() => {
      const checkEl = (src) => {
        const parseColor = (str) => {
          const m = str.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
          return m ? { r: Number(m[1]), g: Number(m[2]), b: Number(m[3]), a: m[4] !== undefined ? Number(m[4]) : 1 } : null;
        };
        const lum = ({ r, g, b }) => {
          const c = (x) => { const s = x / 255; return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4); };
          return 0.2126 * c(r) + 0.7152 * c(g) + 0.0722 * c(b);
        };
        let cur = src;
        let bg = { r: 255, g: 255, b: 255, a: 1 };
        while (cur && cur !== document.documentElement) {
          const p = parseColor(getComputedStyle(cur).backgroundColor);
          if (p && p.a > 0.2) { bg = p; break; }
          cur = cur.parentElement;
        }
        const fg = parseColor(getComputedStyle(src).color);
        const l1 = lum(fg), l2 = lum(bg);
        return { ratio: (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05), text: src.textContent?.trim() };
      };
      return {
        haPills: Array.from(document.querySelectorAll('.mc-recent-list .mc-ha-pill')).slice(0, 6).map(checkEl),
        formPills: Array.from(document.querySelectorAll('.mc-recent-list .form-pill')).slice(0, 6).map(checkEl),
      };
    });
    for (const item of matchFormContrast.haPills) {
      assert(item.ratio >= 4.5, `Light mode LOC/VIS pill "${item.text}" contrast too low: ${item.ratio.toFixed(2)}`);
    }
    for (const item of matchFormContrast.formPills) {
      assert(item.ratio >= 4.5, `Light mode form pill "${item.text}" contrast too low: ${item.ratio.toFixed(2)}`);
    }

    await maybeShot(mPage, '08-mobile-match-page-light.png');

    await mobileCtx.close();

    console.log('[PASS] Real Chrome Desktop & Mobile UI/Layout/Contrast/Persistence audit passed.');
  } finally {
    await browser.close();
  }
}

async function pageWaitSafe(page, ms) {
  await page.waitForTimeout(ms);
}

// Keep unused reference lint clean if imported externally
void CONTRAST_HELPER;

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
