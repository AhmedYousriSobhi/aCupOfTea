// Browser smoke test for the built site.
//
//   python3 .docs/tools/stage_site.py --out _site
//   node .docs/tests/smoke.js _site [chromium|webkit]
//
// Serves the staged site on a free port, opens it in headless Chromium (or
// WebKit, the engine of every iPhone browser) at a
// desktop and a phone size, and checks what a reader would notice: the menu,
// a long page with its images, search, the page footer, the 404 page, formulas,
// diagrams, phone table cards, the phone image viewer, the theme button and
// sideways scrolling, and reading a visited page offline. Needs the `playwright` npm package (with the browser).
// Every check name starts with the engine, so a failure says where it broke.
// Exits 1 and names each failed check.
const http = require('http');
const fs = require('fs');
const path = require('path');
const playwright = require('playwright');

const root = path.resolve(process.argv[2] || '_site');
const engine = process.argv[3] || 'chromium';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.md': 'text/markdown; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.gif': 'image/gif', '.svg': 'image/svg+xml', '.webp': 'image/webp' };

const WEIGHT_BUDGET_KB = 900;
let serverDown = false; // the offline check also stops the server, so nothing can come from the network
const server = http.createServer((req, res) => {
  if (serverDown) return req.socket.destroy();
  const file = path.join(root, decodeURIComponent(req.url.split('?')[0]));
  if (!file.startsWith(root)) { res.writeHead(403); return res.end(); }
  fs.stat(file, (err, st) => {
    const target = !err && st.isDirectory() ? path.join(file, 'index.html') : file;
    fs.readFile(target, (e, data) => {
      if (e) { res.writeHead(404); return res.end('not found'); }
      res.writeHead(200, { 'Content-Type': TYPES[path.extname(target)] || 'application/octet-stream' });
      res.end(data);
    });
  });
});

const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok, detail });
  console.log((ok ? 'PASS ' : 'FAIL ') + name + (ok || !detail ? '' : '  -> ' + detail));
}

async function open(browser, size, phone) {
  const ctx = await browser.newContext({ viewport: size, isMobile: phone, hasTouch: phone, colorScheme: 'light' });
  const page = await ctx.newPage();
  page.errors = [];
  page.setDefaultTimeout(8000);
  page.on('pageerror', (e) => page.errors.push(e.message.slice(0, 120)));
  // the Content-Security-Policy blocks silently; record every refusal
  await page.addInitScript(() => {
    window.__csp = [];
    document.addEventListener('securitypolicyviolation', (e) => window.__csp.push(e.violatedDirective + ' ' + (e.blockedURI || 'inline') + ' at ' + (e.sourceFile || '').split('/').pop() + ':' + e.lineNumber + ' on ' + location.hash));
  });
  page.libs = [];
  page.bytes = 0; page.imgBytes = 0; page.biggestImg = [0, '']; // body bytes (uncompressed) fetched so far
  page.on('response', async (r) => {
    try {
      const n = (await r.body()).length;
      if ((r.headers()['content-type'] || '').startsWith('image/')) { page.imgBytes += n; if (n > page.biggestImg[0]) page.biggestImg = [n, r.url().slice(0, 90)]; } else page.bytes += n;
    } catch (e) { /* redirects, aborted */ }
  });
  page.on('request', (r) => { const m = r.url().match(/\/npm\/(mermaid|katex)@/); if (m) page.libs.push(m[1]); });
  return page;
}

async function run(browser, base, label, size, phone) {
  const page = await open(browser, size, phone);
  const go = async (hash, wait = 3000) => { await page.goto(base + '/#/' + hash); await page.waitForTimeout(wait); };
  const c = (name, ok, detail) => check(`[${engine} ${label}] ${name}`, ok, detail);

  await go('');
  await page.waitForTimeout(1500);
  // Page weight: scripts, styles, fonts and data a first visit downloads (uncompressed; the host compresses
  // text, so this is an upper bound). Pictures are content and only reported. Budget = measured run + headroom.
  const kb = Math.round(page.bytes / 1024);
  console.log(`INFO [${engine} ${label}] first visit to the home page: ${kb} KB without pictures, ${Math.round(page.imgBytes / 1024)} KB pictures (largest ${Math.round(page.biggestImg[0] / 1024)} KB ${page.biggestImg[1]})`);
  c('home page weight is within budget', kb <= WEIGHT_BUDGET_KB, kb + ' KB > ' + WEIGHT_BUDGET_KB + ' KB');
  const home = await page.evaluate(() => ({
    h1: (document.querySelector('.markdown-section h1') || {}).textContent,
    nav: document.querySelectorAll('.sidebar-nav li').length,
    recent: /Recently added/.test(document.body.textContent),
    cards: document.querySelectorAll('table.stack').length,
    time: !!document.querySelector('.reading-time'),
  }));
  c('home page renders with the menu', home.h1 === 'aCupOfTea' && home.nav > 50, JSON.stringify(home));
  c('home page lists recently added pages', home.recent);
  c('home page has no reading time', !home.time);
  // Ari's bar (.docs/ari-bar.js): rules only, no page data before the first order, honest refusals, can be sent home
  const bar = await page.evaluate(async () => {
    const wait = (f) => new Promise((ok) => { let n = 0; const t = setInterval(() => { if (f() || ++n > 80) { clearInterval(t); ok(); } }, 50); });
    const q = (s) => document.querySelector('.ari-bar ' + s), all = (s) => [...document.querySelectorAll('.ari-bar ' + s)];
    const fetched = () => performance.getEntriesByType('resource').filter((r) => /generated\/paths\.json/.test(r.name)).length;
    await wait(() => q('.ari-orders button'));
    if (!q('.ari-orders button')) return { missing: true };
    const early = fetched(), greet = q('.ari-says').textContent, offers = all('.ari-more button').map((b) => b.textContent).join(), orders = all('.ari-orders button').length;
    const last = () => all('.ari-turn.ari').pop();
    const turn = async (go) => { const was = last(); go(); await wait(() => last() !== was); return { cups: [...last().querySelectorAll('.ari-cup')].map((a) => ({ href: a.getAttribute('href'), min: parseInt(a.querySelector('.ari-meta').textContent, 10) })), text: last().textContent }; };
    const type = (t) => turn(() => { q('.ari-ask input').value = t; q('.ari-send').click(); });
    // a story: the greeting offers one, a word of a story brings the story first and the page only when asked for
    const press = (t) => turn(() => all('.ari-more button').find((b) => b.textContent === t).click());
    const begun = await press('What happened?');
    const vlan = await type('what is VLAN?'), told = await press('What happened?'), subnet = await type('and a subnet?');
    const cron = await type('what is cron'), yes = await type('no, tell me'), next = await type('tell me a story'), no = await type('no thanks');
    const story = { greet, offers, begun: begun.cups.length, vlan, told: told.cups.map((x) => x.href).join(), tells: told.text, subnet: subnet.cups.map((x) => x.href).join(), cron: cron.cups.length, yes: yes.cups.map((x) => x.href).join(), next: next.cups.length, no: no.cups.length };
    const five = await turn(() => all('.ari-orders button').find((b) => /5 minutes/.test(b.textContent)).click());
    const topic = await type('why is my job pending'), off = await type('weather'), code = await type('<img src=x>');
    // the second sip: a page finished five days ago brings one question, the reminder only on request
    const had = localStorage.getItem('acot-read');
    localStorage.setItem('acot-read', JSON.stringify({ '/fields/schedulers/slurm-intro': Date.now() - 5 * 864e5 }));
    const ask = await type('second sip'), hidden = !last().querySelector('.ari-note');
    await press('Show me');
    const note = (last().querySelector('.ari-note') || {}).textContent || '';
    const gone = await press('It was gone');
    const sip = { ask: ask.text, hidden, note, page: gone.cups.map((x) => x.href).join() };
    if (had === null) localStorage.removeItem('acot-read'); else localStorage.setItem('acot-read', had);
    const small = all(':is(button:not(.ari-home), a.ari-cup, input)').filter((e) => e.getBoundingClientRect().height < 43.5).length;
    q('.ari-home').click();
    const away = !q('.ari-log') && !!q('.ari-call');
    const box = (s) => { const e = document.querySelector(s); return e ? e.getBoundingClientRect() : { height: 0 }; };
    const sign = { away: box('.bar-logo').height > 60 && box('.bar-scene').height === 0 };
    q('.ari-call').click();
    const front = box('.bar-front'), tag = box('.bar-tagline'), logo = document.querySelector('.bar-logo');
    sign.first = !!logo && logo.naturalWidth > 0 && front.top < box('.markdown-section blockquote').top;
    // Ari is drawn from x 478 of 900 (the hair) and the picture is cropped on phones: the sign must end left of that
    const scale = Math.max(front.width / 900, front.height / 250), ari = front.left - (900 * scale - front.width) * 0.33 + 478 * scale;
    sign.clear = Math.max(tag.right, box('.bar-logo').right) < ari - 8 && Math.min(tag.left, box('.bar-logo').left) > front.left && tag.bottom < front.top + front.height * 0.75;
    return { story, sign, early, orders, sip, five, topic, off: off.cups.length, tags: all('.ari-log img').length, small, away, back: !!q('.ari-log'), role: q('.ari-log').getAttribute('role') };
  });
  c('Ari\'s bar opens without fetching the shelf', !bar.missing && bar.early === 0 && bar.orders >= 6 && bar.role === 'log', JSON.stringify(bar));
  c('the home page opens with the bar, the logo hanging over it, also when Ari is away', !bar.missing && bar.sign.first && bar.sign.clear && bar.sign.away, JSON.stringify(bar.sign));
  c('Ari opens with a story and tells what happened', !bar.missing && bar.story.greet.length > 30 && /What happened\?/.test(bar.story.offers) && bar.story.begun >= 1, JSON.stringify(bar.story));
  c('a word of a story brings the story first, then the page', !bar.missing && /half the cluster/.test(bar.story.vlan.text) && bar.story.vlan.cups.length === 0 && /networking\/network/.test(bar.story.told) && /Tariq/.test(bar.story.tells) && /networking\/network/.test(bar.story.subnet), JSON.stringify(bar.story));
  c('a typed answer to a story goes on or leaves it', !bar.missing && bar.story.cron === 0 && /bash-scripting/.test(bar.story.yes) && bar.story.next === 0 && bar.story.no === 0, JSON.stringify(bar.story));
  c('Ari serves a page that fits five minutes', !bar.missing && bar.five.cups.length === 1 && bar.five.cups[0].min <= 5, JSON.stringify(bar.five));
  c('Ari finds a topic, refuses the weather and shows typed code as text', !bar.missing && /pending/.test(JSON.stringify(bar.topic.cups)) && bar.off === 0 && bar.tags === 0, JSON.stringify([bar.topic, bar.off, bar.tags]));
  c('Ari\'s second sip asks first, shows the reminder on request and offers the page', !bar.missing && /partition/.test(bar.sip.ask) && bar.sip.hidden && /pool of nodes/.test(bar.sip.note) && /slurm-intro/.test(bar.sip.page), JSON.stringify(bar.sip));
  c('Ari can be sent home and called back, with 44px targets', !bar.missing && bar.away && bar.back && bar.small === 0, JSON.stringify([bar.away, bar.back, bar.small]));
  if (phone) c('tables become cards on a phone', home.cards >= 1, 'stack tables: ' + home.cards);
  if (phone) {
    await go('fields/devops/kubernetes/cheatsheet', 3500);
    const bar = await page.evaluate(() => {
      const nav = document.querySelector('nav.app-nav').getBoundingClientRect();
      const first = (document.querySelector('.markdown-section .crumbs') || document.querySelector('.markdown-section h1')).getBoundingClientRect();
      const tog = document.querySelector('button.sidebar-toggle').getBoundingClientRect();
      const rows = new Set([...document.querySelectorAll('nav.app-nav > ul > li')].filter((l) => l.offsetParent).map((l) => Math.round(l.getBoundingClientRect().top)));
      const search = document.getElementById('search-toggle').getBoundingClientRect(), theme = document.getElementById('theme-toggle').getBoundingClientRect();
      const last = [...document.querySelectorAll('nav.app-nav > ul > li')].filter((l) => l.offsetParent).pop().getBoundingClientRect();
      return { navH: Math.round(nav.height), gap: Math.round(first.top - nav.bottom), rows: rows.size, menuTop: Math.round(tog.top), menuLabel: getComputedStyle(document.querySelector('button.sidebar-toggle'), '::after').content,
        overlap: last.right > search.left || search.right > theme.left };
    });
    c('phone top bar is one row of at most 56px', bar.navH <= 56 && bar.rows === 1, JSON.stringify(bar));
    c('phone page title starts within 24px of the top bar', bar.gap >= 0 && bar.gap <= 24, JSON.stringify(bar));
    c('phone top bar has a labelled Menu button at the top and nothing overlaps', bar.menuTop < 8 && /Menu/.test(bar.menuLabel) && !bar.overlap, JSON.stringify(bar));
    await go('');
  }

  await go('fields/deep-learning/concepts/convolution', 4000);
  const conv = await page.evaluate(() => ({
    imgs: document.querySelectorAll('.markdown-section img').length,
    first: (() => { const i = document.querySelector('.markdown-section img'); return !!i && i.complete && i.naturalWidth > 0; })(),
    footer: (document.querySelector('.page-footer') || {}).textContent || '',
  }));
  const a11y = await page.evaluate(() => {
    const bad = [];
    const name = (e) => (e.getAttribute('aria-label') || e.getAttribute('title') || e.textContent || '').trim() ||
      !!e.querySelector('img[alt]:not([alt=""]), [aria-label]');
    document.querySelectorAll('.markdown-section img').forEach((i) => { if (!i.hasAttribute('alt')) bad.push('image without alt: ' + (i.getAttribute('src') || '').slice(-40)); });
    document.querySelectorAll('a[href], button').forEach((e) => { if (!name(e)) bad.push('no name: ' + e.outerHTML.slice(0, 70)); });
    document.querySelectorAll('input:not([type=hidden]):not([type=file]), select, textarea').forEach((e) => {
      if (!e.getAttribute('aria-label') && !e.getAttribute('placeholder') && !e.id) bad.push('unlabelled field: ' + e.outerHTML.slice(0, 70));
    });
    const seen = {};
    document.querySelectorAll('[id]').forEach((e) => { if (seen[e.id]) bad.push('duplicate id ' + e.id); seen[e.id] = 1; });
    if (!document.documentElement.lang) bad.push('html has no lang');
    if (!document.querySelector('main, [role=main], section.content')) bad.push('no main landmark');
    return bad;
  });
  c('accessibility scan: names, alt text, labels, unique ids, language, landmark', a11y.length === 0, a11y.slice(0, 5).join(' | '));
  if (!phone) {
    // glossary: the first use of a term links to its entry, with the meaning as the tooltip
    await go('fields/schedulers/slurm-mixed-gpus/four-ways-to-mix-gpus', 3500);
    const term = await page.evaluate(() => { const a = document.querySelector('.markdown-section a[href*="references/glossary"]'); return a ? { href: a.getAttribute('href'), title: a.getAttribute('title'), text: a.textContent } : null; });
    c('a glossary term links to its entry with the meaning as tooltip', !!term && /glossary\?id=/.test(term.href) && /^[^:]+: .{20,}/.test(term.title || ''), JSON.stringify(term));
    if (term) {
      const gl = await page.$('.markdown-section a[href*="references/glossary"]');
      await gl.scrollIntoViewIfNeeded();
      await page.waitForTimeout(800);
      await gl.hover();
      await page.waitForSelector('.link-preview.open', { timeout: 4000 }).catch(() => {});
      const tip = await page.evaluate(() => { const k = document.querySelector('.link-preview'); return k ? { title: k.querySelector('.lp-title').textContent, says: (k.querySelector('.lp-summary') || {}).textContent || '' } : null; });
      c('hovering a glossary term shows what it means', !!tip && tip.title.startsWith(term.text + ': ') && tip.says.length > 20 && !/acronyms used across/.test(tip.says), JSON.stringify(tip));
      await page.mouse.move(2, 2);
      await page.waitForTimeout(300);
      c('the glossary link gets its tooltip back', (await gl.getAttribute('title')) === term.title);
      await page.click('.markdown-section a[href*="references/glossary"]');
      await page.waitForTimeout(2500);
      const g = await page.evaluate(() => ({ h1: (document.querySelector('.markdown-section h1') || {}).textContent, hash: location.hash, target: !!document.querySelector('.markdown-section h2[id]') }));
      c('the glossary link opens the glossary at that term', g.h1 === 'Glossary' && /references\/glossary/.test(g.hash) && g.target, JSON.stringify(g));
    }
    await go('fields/deep-learning/concepts/convolution', 4000);
  }
  c('long page has its images', conv.imgs >= 80, 'images: ' + conv.imgs);
  c('first image loads', conv.first);
  c('page footer has an edit link and a date', /Edit this page/.test(conv.footer) && /Last updated \d{4}-\d{2}-\d{2}/.test(conv.footer), conv.footer);
  const sideways = await page.evaluate(async () => {
    window.scrollTo(200, 0); await new Promise((r) => setTimeout(r, 150)); return window.scrollX;
  });
  c('no sideways scrolling', sideways === 0, 'scrollX ' + sideways);
  const prog = await page.evaluate(async () => {
    const before = !document.getElementById('back-to-top').hidden;
    window.scrollTo(0, document.documentElement.scrollHeight / 2);
    await new Promise((r) => setTimeout(r, 300));
    const bar = document.getElementById('read-progress');
    const t = bar.querySelector('.read-main').style.width;
    const shown = !document.getElementById('back-to-top').hidden;
    const icon = Math.round(document.querySelector('#back-to-top svg').getBoundingClientRect().width);
    const nav = Math.round(document.querySelector('nav.app-nav').getBoundingClientRect().top);
    document.getElementById('back-to-top').click();
    await new Promise((r) => setTimeout(r, 1500));
    return { before, bar: !bar.hidden && parseFloat(t) > 10, shown, icon, nav, back: Math.round(window.scrollY) };
  });
  c('progress bar and back-to-top work on a long page', !prog.before && prog.bar && prog.shown && prog.icon > 10 && prog.back < 20, JSON.stringify(prog));
  // reading focus: on a long page the text around the block you read dims a little (never below 0.6), and the switch turns it off
  const focus = await page.evaluate(async () => {
    window.scrollTo(0, document.documentElement.scrollHeight * 0.3);
    await new Promise((r) => setTimeout(r, 600));
    const dimmed = document.querySelectorAll('.markdown-section > .rf-dim');
    const op = dimmed.length ? parseFloat(getComputedStyle(dimmed[0]).opacity) : 1;
    document.documentElement.setAttribute('data-focus', 'off');
    await new Promise((r) => setTimeout(r, 500)); // the dim fades over 0.3 s: read the value after it settles
    const off = dimmed.length ? parseFloat(getComputedStyle(dimmed[0]).opacity) : 0;
    document.documentElement.removeAttribute('data-focus');
    window.scrollTo(0, 0);
    return { dimmed: dimmed.length, op, off };
  });
  c('reading focus dims the text around the block you read, and the switch turns it off', focus.dimmed > 5 && focus.op < 1 && focus.op >= 0.6 && focus.off === 1, JSON.stringify(focus));
  c('top menu stays on screen while scrolling', prog.nav === 0, 'menu top ' + prog.nav);
  if (phone) {
    const bar = await page.evaluate(async () => {
      window.scrollTo(0, 3000); await new Promise((r) => setTimeout(r, 300));
      const t = document.getElementById('theme-toggle').getBoundingClientRect();
      const corner = document.querySelector('.github-corner');
      return { top: Math.round(t.top), right: Math.round(window.innerWidth - t.right),
        corner: !!corner && corner.getBoundingClientRect().width > 0, github: !!document.querySelector('#menu-github a[href*="github.com"]') };
    });
    c('theme button sits in the top bar on the right and stays there', bar.top >= 0 && bar.top < 12 && bar.right < 20, JSON.stringify(bar));
    c('GitHub link moves from the corner into the menu', !bar.corner && bar.github, JSON.stringify(bar));
  }
  c('pages without diagrams or formulas skip Mermaid and KaTeX', page.libs.length === 0, page.libs.join(', '));

  if (phone) {
    await page.evaluate(() => { const i = document.querySelector('.markdown-section img[src*="convolution-0"]'); if (i) i.scrollIntoView({ block: 'center' }); });
    await page.waitForTimeout(500);
    try {
      await page.tap('.markdown-section img[src*="convolution-0"]', { timeout: 4000 });
      await page.waitForTimeout(500);
      c('tapping an image opens the viewer', await page.evaluate(() => document.documentElement.style.overflow === 'hidden'));
    } catch (e) { c('tapping an image opens the viewer', false, e.message.split('\n')[0]); }
  }

  // Series bar and route (.docs/reading-history.js): a page in a series gets a bar above its title (Part N of M,
  // one segment per step, the current one marked) and a route list; the first step opens the route; nothing scrolls sideways.
  await go('fields/schedulers/slurm-cluster-operations/slurm-reservations-and-maintenance', 2500);
  const ser = await page.evaluate(() => {
    const q = (x) => document.querySelector('.markdown-section ' + x);
    const bar = q('.series-bar'), h1 = q('h1');
    return {
      bar: !!bar, text: bar ? bar.textContent : '', segments: document.querySelectorAll('.series-dots li').length,
      current: document.querySelectorAll('.series-dots li.current a[aria-current="page"]').length,
      above: !!(bar && h1 && (bar.compareDocumentPosition(h1) & Node.DOCUMENT_POSITION_FOLLOWING)),
      steps: document.querySelectorAll('.series-steps li').length, open: !!(q('.series-route') || {}).open,
      wide: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    };
  });
  c('series bar sits above the title with one segment per step', ser.bar && ser.above && /Part 1 of 8/.test(ser.text) && ser.segments === 8 && ser.current === 1, JSON.stringify(ser));
  c('the first step opens the route list with every step', ser.open && ser.steps === 8, JSON.stringify(ser));
  c('series bar and route do not scroll the page sideways', !ser.wide);

  // Scroll-position memory (.docs/scroll-memory.js): leave a long page mid-way, come back, land where you were with a
  // quiet note; "Start from the top" undoes it; ?id= opens at the section; a page read to its end opens at the top.
  {
    const long = 'fields/schedulers/slurm-intro', other = 'fields/schedulers/slurm-sacct-job-forensics';
    const wait = (ms) => page.waitForTimeout(ms);
    const y = () => page.evaluate(() => Math.round(window.scrollY));
    await go(long, 2500);
    await page.evaluate(() => localStorage.removeItem('aCupOfTea-pos'));
    await page.evaluate(() => window.scrollTo(0, 2500)); await wait(900);
    await go(other, 2000);
    await go(long, 2500);
    const back = await y(), note = await page.evaluate(() => { const n = document.querySelector('.scroll-memory-note'); return n ? n.getAttribute('role') + '|' + n.textContent : ''; });
    c('a page left mid-way opens where you stopped, with a status note', back > 2000 && back < 3000 && /^status\|Back where you left off/.test(note), back + ' ' + note);
    await page.click('.scroll-memory-note button'); await wait(500);
    c('"Start from the top" jumps to the top and removes the note', (await y()) === 0 && !(await page.$('.scroll-memory-note')));
    await page.evaluate(() => window.scrollTo(0, 2500)); await wait(900);
    await go(other, 2000);
    await page.goto(base + '/#/' + long + '?id=the-job-scheduler-landscape'); await wait(2500);
    c('a link naming a section opens at the section, not at the saved position', !(await page.$('.scroll-memory-note')));
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight)); await wait(900);
    await go(other, 2000);
    await go(long, 2500);
    c('a page read to its end opens at the top', (await y()) === 0 && !(await page.$('.scroll-memory-note')));
    c('no position is kept for the home page', await page.evaluate(() => !/"\/"/.test(localStorage.getItem('aCupOfTea-pos') || '')));
  }

  // A page is "read" only when its end was reached and it stayed 20 seconds; opening it is not enough. Each section
  // heading of a page with 3 or more sections shows "Section k of n" with a ten-cell meter.
  const where = await page.evaluate(() => [...document.querySelectorAll('.markdown-section h2[data-where]')].map((h) => h.getAttribute('data-where')));
  c('section headings show where you are in the page', where.length >= 3 && /^Section 1 of \d+ +\u25b0\u25b1*/.test(where[0]) && /last section$/.test(where[where.length - 1]), JSON.stringify(where.slice(0, 2)));
  const readKey = () => page.evaluate(() => { try { return !!(JSON.parse(localStorage.getItem('acot-read')) || {})['/fields/schedulers/slurm-cluster-operations/slurm-reservations-and-maintenance']; } catch (e) { return null; } });
  await page.evaluate(() => { try { localStorage.removeItem('acot-read'); } catch (e) { /* storage blocked */ } });
  await go('fields/schedulers/slurm-cluster-operations/slurm-reservations-and-maintenance', 2500);
  c('opening a page does not mark it read', (await readKey()) === false);
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await page.waitForTimeout(22000);
  c('reaching the end and staying 20 seconds marks it read', (await readKey()) === true);

  // Link previews (.docs/link-previews.js): resting the mouse on an internal link shows a card with the target's
  // summary (from the search index); an external link shows none; leaving the link closes it.
  await go('fields/schedulers/slurm-intro', 3000);
  // timeline rail: the intro's Monday beats (bold times) get a dot each, and the beat at the reading line is marked
  const rail = await page.evaluate(async () => {
    const beats = Array.from(document.querySelectorAll('.markdown-section p.tl'));
    if (beats.length < 3) return { beats: beats.length };
    window.scrollTo(0, beats[2].getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.38);
    await new Promise((r) => setTimeout(r, 700));
    return { beats: beats.length, now: beats.findIndex((p) => p.classList.contains('tl-now')), done: beats.filter((p) => p.classList.contains('tl-done')).length };
  });
  c('timeline rail marks the beat being read and the ones already read', rail.beats >= 3 && rail.now === 2 && rail.done === 2, JSON.stringify(rail));
  // scrolly track: a segment joins each pair of step circles and fills behind the step being read
  const track = await page.evaluate(async () => {
    const sc = document.querySelector('.markdown-section .scrolly');
    if (!sc) return { scrolly: false };
    const lis = Array.from(sc.querySelectorAll('.scrolly-steps ol > li'));
    const total = sc.querySelectorAll('.scrolly-track').length;
    lis[lis.length - 1].scrollIntoView({ block: 'center' });
    await new Promise((r) => setTimeout(r, 700));
    return { scrolly: true, steps: lis.length, total, done: sc.querySelectorAll('.scrolly-track.done').length };
  });
  c('scrolly steps have a track that fills as you read', track.scrolly && track.total === track.steps - 1 && track.done === track.steps - 1, JSON.stringify(track));
  const lpSel = '.markdown-section a[href*="slurm-preemption-requeue-signals"]';
  const lpLink = await page.$(lpSel);
  if (lpLink && !phone) {   // a phone has no hover: the previews are for a mouse
    await lpLink.scrollIntoViewIfNeeded();
    await page.waitForTimeout(800);
    await lpLink.hover();
    await page.waitForSelector('.link-preview.open', { timeout: 4000 }).catch(() => {});
    const lp = await page.evaluate((sel) => {
      const card = document.querySelector('.link-preview');
      const a = document.querySelector(sel);
      const r = card && card.getBoundingClientRect();
      return card ? { role: card.getAttribute('role'), title: (card.querySelector('.lp-title') || {}).textContent, summary: ((card.querySelector('.lp-summary') || {}).textContent || '').length, described: a.getAttribute('aria-describedby') === card.id, inside: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight } : null;
    }, lpSel);
    c('hovering an internal link shows a preview card with its summary', !!lp && lp.role === 'tooltip' && lp.title && lp.summary > 20 && lp.described && lp.inside, JSON.stringify(lp));
    await page.mouse.move(2, 2);
    await page.waitForTimeout(300);
    c('leaving the link closes the preview', (await page.$('.link-preview')) === null);
  } else if (!phone) { c('slurm-intro has an internal link to preview', false); }
  const lpExt = await page.$('.markdown-section a[href^="http"]');
  if (lpExt && !phone) {
    await lpExt.scrollIntoViewIfNeeded();
    await page.waitForTimeout(800);
    await lpExt.hover();
    await page.waitForTimeout(900);
    c('an external link shows no preview', (await page.$('.link-preview')) === null);
    await page.mouse.move(2, 2);
  }

  // The realm around a page (.docs/realm.js): a page with relations gets a folded panel; opening it lists the
  // neighbours, a peek moves the panel and the page stays, "Leave realm" goes back to the start, and "Open this
  // page" leaves a way back on the next page.
  await go('fields/system-administration/sysadmin-journey', 4500);
  const realm = await page.evaluate(async () => {
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const q = (s) => document.querySelector(s);
    const box = q('details.realm');
    if (!box) return { panel: false };
    box.open = true;
    await wait(500);
    const items = box.querySelectorAll('.realm-item').length;
    const start = (q('.realm-card h3') || {}).textContent;
    box.querySelector('.realm-col .realm-item').click();
    await wait(200);
    const moved = (q('.realm-card h3') || {}).textContent;
    const trail = !!q('.realm-trail');
    const stay = location.hash;
    q('.realm-leave').click();
    await wait(200);
    const home = (q('.realm-card h3') || {}).textContent;
    const wide = document.documentElement.scrollWidth <= window.innerWidth;
    const palace = [...box.querySelectorAll('a.realm-palace')].map((a) => a.getAttribute('href')); // read before "Open this page" navigates away
    box.querySelector('.realm-col .realm-item').click();
    await wait(200);
    q('.realm-open').click();
    return { panel: true, items, start, moved, trail, stay, home, wide, palace };
  });
  c('realm panel lists the neighbours of a page', realm.panel && realm.items >= 3, JSON.stringify(realm));
  c('peeking a neighbour moves the panel, not the page', realm.moved && realm.moved !== realm.start && realm.trail && /sysadmin-journey/.test(realm.stay), JSON.stringify(realm));
  c('Leave realm returns to the start page', realm.home === realm.start, JSON.stringify(realm));
  c('realm panel does not scroll the page sideways', realm.wide);
  c('the realm panel links to the page in the palace', realm.palace.length === 1 && /explore\/map\?from=/.test(realm.palace[0]), JSON.stringify(realm.palace));
  await page.waitForTimeout(2500);
  const back = await page.evaluate(() => ({ text: (document.querySelector('.realm-return') || {}).textContent, href: (document.querySelector('.realm-return a') || {}).getAttribute && document.querySelector('.realm-return a').getAttribute('href'), here: location.hash }));
  c('opening a neighbour leaves a way back to the start page', /sysadmin-journey/.test(back.href || '') && !/sysadmin-journey/.test(back.here), JSON.stringify(back));
  await page.evaluate(() => { try { sessionStorage.removeItem('realm-from'); } catch (e) { /* storage blocked */ } }); // the way-back bar would sit above every later page
  const nxt = await page.evaluate(async () => {
    const a = document.querySelector('.pagination-item--next a');
    if (!a) return null;
    for (let i = 0; i < 3; i++) {  // late images move the end of the page: scroll until Next is steady
      a.scrollIntoView({ block: 'end' });
      await new Promise((r) => setTimeout(r, 500));
    }
    window.scrollTo(0, document.documentElement.scrollHeight);
    await new Promise((r) => setTimeout(r, 400));
    const gap = document.getElementById('back-to-top').getBoundingClientRect().top - document.querySelector('.pagination-item--next').getBoundingClientRect().bottom;
    a.click();
    await new Promise((r) => setTimeout(r, 2000));
    return { y: Math.round(window.scrollY), gap: Math.round(gap) };
  });
  c('Next opens the next page at its top, clear of back-to-top', nxt && nxt.y < 20 && nxt.gap >= 0, JSON.stringify(nxt));

  await go('fields/deep-learning/concepts/sequence-models');
  const strip = await page.evaluate(() => {
    const el = document.querySelector('.related-strip');
    const h1 = document.querySelector('.markdown-section h1');
    return { links: el ? el.querySelectorAll('a').length : 0, underTitle: !!el && !!h1 && h1.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING && el.getBoundingClientRect().top - h1.getBoundingClientRect().bottom < 120 };
  });
  const time = await page.evaluate(() => (document.querySelector('.markdown-section h1 ~ .reading-time') || {}).textContent || '');
  c('reading time is shown under the title', /\b\d+ min read\b/.test(time.trim()), time);
  c('related pages are linked right under the title', strip.links >= 1 && strip.underTitle, JSON.stringify(strip));

  // Keep note: opt-in front matter only; a page without the keys shows none
  const keepOn = await (async () => { await go('fields/schedulers/slurm-backfill-tuning');
    return page.evaluate(() => { const n = document.querySelector('.markdown-section h1 ~ .keep-note');
      return n ? n.textContent : ''; }); })();
  c('keep note shows both lines under the title on an adopter page', /Hold onto/.test(keepOn) && /Fine to forget/.test(keepOn), keepOn);
  await go('fields/deep-learning/concepts/sequence-models');
  c('a page without keep/forget shows no keep note', (await page.locator('.keep-note').count()) === 0);

  await go('fields/benchmarks/hpl');
  c('formulas render', (await page.locator('.math-block .katex').count()) >= 8);
  await go('fields/system-administration/openmp-and-open-mpi/threads-and-ranks', 4000); // a page with two Mermaid diagrams
  c('diagrams render', (await page.locator('.mermaid svg').count()) >= 2);
  await go('fields/benchmarks/stream');
  c('alerts render', (await page.locator('.markdown-section .callout').count()) >= 1);
  // The palace on Explore > Map (.docs/palace.js): every area a room, a click walks in, and a finger
  // on the map still scrolls the page (one finger pans the page up and down until full screen)
  await go('.docs/generated/explore/map', 4000);
  const palace = await page.evaluate(async () => {
    const want = (await (await fetch('.docs/generated/palace.json')).json()).areas.length;
    const rooms = [...document.querySelectorAll('.palace .pl-map rect.r')];
    const map = document.querySelector('.palace .pl-map');
    return { want, rooms: rooms.length, cards: document.querySelectorAll('.palace .pl-map rect.b').length,
      touch: map ? getComputedStyle(map).touchAction : '', headings: document.querySelectorAll('.palace h1, .palace h2, .palace h3').length };
  });
  c('the Map page draws every area as a room, and the map lets the page scroll', palace.want > 0 && palace.rooms === palace.want && palace.cards > 0 && palace.touch === 'pan-y' && palace.headings === 0, JSON.stringify(palace));
  const room = await page.evaluate(() => {
    const r = document.querySelector('.palace .pl-map rect.r');
    r.scrollIntoView({ block: 'center' });
    const b = r.getBoundingClientRect();
    return [b.x + b.width / 2, b.y + b.height / 2, r.querySelector('title').textContent];
  });
  await page.mouse.click(room[0], room[1]);
  await page.waitForTimeout(1200);
  const crumbs = await page.evaluate(() => document.querySelector('.palace .pl-crumbs').textContent);
  c('a click on a room in the palace walks into it', crumbs.includes(room[2]), crumbs);
  // the Map is one tap away from the top bar on every page, phones included
  await go('fields/benchmarks/stream');
  c('a page on the map has "Find in the palace" in its breadcrumb',
    (await page.locator('.markdown-section .crumbs a.palace-pin[href*="explore/map?from=fields/benchmarks/stream"]').count()) === 1);
  const mapLink = page.locator('nav.app-nav > ul > li > p > a[href*="explore/map"]');
  c('the top bar has a visible Map link that carries the page being read', (await mapLink.count()) === 1 && await mapLink.isVisible() && /from=fields%2Fbenchmarks%2Fstream/.test(await mapLink.getAttribute('href')), await mapLink.getAttribute('href'));
  await mapLink.click();
  await page.waitForTimeout(3000);
  c('the top bar Map link opens the palace', (await page.locator('.palace .pl-map rect.r').count()) > 0, page.url());
  // "You are here": the Map opened from a page walks into that page's room with its card marked and in view
  const here = await page.evaluate(() => {
    const card = document.querySelector('.palace .lb.card.here'), w = document.querySelector('.palace .pl-wrap').getBoundingClientRect();
    if (!card || card.style.display === 'none') return { card: false };
    const q = card.getBoundingClientRect();
    return { card: true, inView: q.left >= w.left - 1 && q.right <= w.right + 1 && q.top >= w.top - 1 && q.bottom <= w.bottom + 1,
      crumbs: document.querySelector('.palace .pl-crumbs').textContent, title: card.title };
  });
  c('the Map opened from a page shows "You are here" on its card, in its room', here.card && here.inView && /Benchmarks/.test(here.crumbs), JSON.stringify(here));
  // pictures on cards: a page's own picture loads in its card
  const pic = await page.evaluate(async () => {
    const im = [...document.querySelectorAll('.palace .lb.card img.pic')].find((i) => i.closest('.lb').style.display !== 'none');
    if (!im) return 'no picture shown';
    if (!im.complete) await new Promise((ok) => { im.onload = im.onerror = ok; });
    return im.naturalWidth > 0 ? 'ok' : 'failed: ' + im.src;
  });
  c('a card shows its page\'s picture', pic === 'ok', pic);
  // a room is a mind map: its folders are named branches drawn as lines from the room, and every title is whole
  const tree = await page.evaluate(() => {
    const vis = (e) => e.style.display !== 'none';
    return { lines: [...document.querySelectorAll('.palace .pl-map path.tw')].filter((p) => !p.classList.contains('dim')).length,
      cut: [...document.querySelectorAll('.palace .lb.card .tx')].filter((t) => vis(t.parentElement) && t.scrollHeight > t.clientHeight + 1).map((t) => t.textContent) };
  });
  c('a room is drawn as a tree of its folders, with every title whole', tree.lines > 0 && tree.cut.length === 0, JSON.stringify(tree));
  // a page in focus: each linked card says how it is linked
  await page.locator('.palace .pl-panel .here button').click();
  await page.waitForTimeout(1500);
  const badges = await page.evaluate(() => [...[...document.querySelectorAll('.palace .lb.card .bdg')].filter((b) => !b.hidden && b.closest('.lb').style.display !== 'none').map((b) => b.textContent),
    ...[...document.querySelectorAll('.palace .lb.book')].filter((d) => d.style.display !== 'none' && d.textContent.includes(' \u00b7 ')).map((d) => d.textContent.split(' \u00b7 ')[0])]);
  c('a page in focus labels its linked pages (read first, read next, related, mentioned)', badges.length > 0 && badges.every((t) => /^(read first|read next|related|mentioned)$/.test(t)), JSON.stringify(badges));
  await page.locator('.palace .pl-crumbs button').nth(1).click();
  await page.waitForTimeout(1200);
  // recall: the button on the map hides the room's titles
  const recallBtn = page.locator('.palace .pl-recallbtn');
  c('a room has a visible "Test my memory" button on the map', await recallBtn.isVisible());
  await recallBtn.click();
  await page.waitForTimeout(300);
  c('the memory test turns the room\'s titles into question marks',
    await page.evaluate(() => [...document.querySelectorAll('.palace .lb.card.q')].some((d) => d.style.display !== 'none')));

  // a room with a journey opens with it as the door
  const door = await page.evaluate(() => ({ door: (document.querySelector('.palace .pl-panel .door') || {}).textContent || '', crumbs: document.querySelector('.palace .pl-crumbs').textContent }));
  c('a room that has a journey offers it as the first stop', /journey/i.test(door.door), JSON.stringify(door));
  for (const [kind, route] of [['script', 'programming/software-goals/robustness/script_RectangleClass.py'],
    ['notebook', 'programming/software-goals/robustness/nb_Robustness.ipynb']]) {
    await go(route);
    const code = await page.evaluate(() => ({
      head: !!document.querySelector('.code-file a[href*="github.com"]'),
      blocks: document.querySelectorAll('.markdown-section pre[data-lang="python"]').length,
      missing: /This page is not here/.test(document.body.textContent),
      colours: document.querySelectorAll('.markdown-section pre[data-lang="python"] .token.keyword').length,
    }));
    c(`a ${kind} link opens a readable page`, code.head && code.blocks >= 1 && !code.missing, JSON.stringify(code));
    if (kind === 'script') c('Python code is highlighted', code.colours >= 3, 'keywords: ' + code.colours);
  }

  await go('this-page-does-not-exist');
  c('missing page shows the friendly 404', /This page is not here/.test(await page.locator('.markdown-section').innerText()));

  // fail the page's own requests for one file (a route abort would not reach them: the service worker answers first)
  await page.evaluate(() => {
    const open = XMLHttpRequest.prototype.open;
    XMLHttpRequest.prototype.open = function (m, u, ...rest) { return open.call(this, m, /tips\/markdown\.md/.test(u) ? 'http://127.0.0.1:1/x.md' : u, ...rest); };
    const f = window.fetch;
    window.fetch = function (u, ...rest) { return /tips\/markdown\.md/.test(String(u)) ? Promise.reject(new TypeError('Failed to fetch')) : f.call(this, u, ...rest); };
  });
  await go('tips/markdown', 4000);
  const failedText = await page.locator('.markdown-section').innerText();
  c('a page that cannot be fetched shows a message and Try again, not "0 -"',
    /could not be loaded/.test(failedText) && /connection failed/.test(failedText) && !/^\s*0 -/.test(failedText) && (await page.locator('.markdown-section button.load-retry').count()) === 1, failedText.slice(0, 80));

  await go('');
  if (phone) {
    const sizes = await page.evaluate(() => ['button.sidebar-toggle', '#theme-toggle'].map((sel) => {
      const r = document.querySelector(sel).getBoundingClientRect();
      return [sel, Math.round(r.width), Math.round(r.height)];
    }));
    c('menu and theme buttons are at least 44px to tap', sizes.every(([, w, h]) => w >= 44 && h >= 44), JSON.stringify(sizes));
    const edge = await page.evaluate(() => {
      const el = document.elementFromPoint(20, window.innerHeight / 3);
      return !!el && !el.closest('.sidebar-toggle');
    });
    c('text near the left edge is not covered by the menu button', edge);
    const x = () => page.evaluate(() => Math.round(document.querySelector('aside.sidebar').getBoundingClientRect().x));
    const before = await x();
    // the menu button is `.sidebar-toggle-button` on Docsify 5; older builds also had an overlay `.sidebar-pin`
    for (const sel of ['.sidebar-toggle-button', '.sidebar-pin']) {
      if ((await x()) >= 0) break;
      await page.tap(sel, { timeout: 2000 }).catch(() => {});
      await page.waitForTimeout(800);
    }
    const after = await x();
    c('phone menu opens', before < 0 && after >= 0, `x ${before} -> ${after}`);
    // a page link in the menu opens the page and closes the menu
    try {
      await page.evaluate(() => { const g = [...document.querySelectorAll('.sidebar-nav li.group')].find((l) => /Tips/.test(l.querySelector(':scope > a, :scope > strong').textContent)); if (g) g.click(); });
      await page.waitForTimeout(300);
      await page.tap('.sidebar-nav a[href*="tips/kaggle"]', { timeout: 3000 });
      await page.waitForTimeout(1200);
      const after = await page.evaluate(() => ({ hash: location.hash, open: document.querySelector('aside.sidebar').classList.contains('show') }));
      c('a page link in the phone menu opens the page and closes the menu', /kaggle/.test(after.hash) && !after.open, JSON.stringify(after));
      await go('');
      await page.tap('.sidebar-toggle-button', { timeout: 2000 }).catch(() => {});
      await page.waitForTimeout(800);
    } catch (e) { c('a page link in the phone menu opens the page and closes the menu', false, e.message.split('\n')[0]); }
    // the menu stays open: on a phone the search box lives inside it
  }
  try {
    await page.locator('.srch input').click();
    await page.waitForSelector('#sp:not([hidden]) #sp-input');
    c('the search box opens the search overlay', true);
    await page.fill('#sp-input', 'convolution');
    await page.waitForTimeout(3000);
    c('search finds pages', (await page.locator('#sp a.sp-item').count()) >= 3);
    const groups = await page.evaluate(() => [...document.querySelectorAll('#sp .sp-group h3')].map((h) => h.firstChild.textContent));
    c('results are grouped: pages and inside pages', groups[0] === 'Pages' && groups[1] === 'Inside pages', groups.join(','));
    await page.fill('#sp-input', 'Conv2d');
    await page.waitForTimeout(2500);
    const codeGroup = await page.evaluate(() => [...document.querySelectorAll('#sp .sp-group h3')].some((h) => h.firstChild.textContent === 'Code'));
    c('code is searched in its own group', codeGroup);
    await page.fill('#sp-input', '');
    await page.waitForTimeout(500);
    const chips = await page.locator('#sp .sp-chip').count();
    c('filter chips for type, level and domain', chips >= 6, 'chips: ' + chips);
    await page.locator('#sp .sp-chip[data-key=level]').first().click();
    await page.waitForTimeout(400);
    const filtered = await page.evaluate(() => ({ items: document.querySelectorAll('#sp a.sp-item').length, on: document.querySelectorAll('#sp .sp-chip[aria-pressed=true]').length }));
    c('a filter lists the pages that match it', filtered.items >= 1 && filtered.on === 1, JSON.stringify(filtered));
    await page.locator('#sp .sp-chip[aria-pressed=true]').click();
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
    c('Escape closes the search overlay', await page.evaluate(() => document.getElementById('sp').hidden));
    await page.keyboard.press('/');
    await page.waitForTimeout(300);
    c('"/" opens the search overlay', await page.evaluate(() => !document.getElementById('sp').hidden && document.activeElement.id === 'sp-input'));
    await page.fill('#sp-input', 'bias variance');
    await page.waitForTimeout(2500);
    await page.evaluate(() => document.querySelector('#sp a.sp-item').click());
    await page.waitForTimeout(2000);
    c('choosing a result closes the overlay', await page.evaluate(() => document.getElementById('sp').hidden));
    const where = await page.evaluate(() => {
      const here = document.querySelector('.sidebar-nav a.here') || document.querySelector('.sidebar-nav li.active > a');
      return { found: !!here, hidden: !!here && !!here.closest('li.group.collapsed, li.group.collapsed *') && !!here.closest('ul') && [...document.querySelectorAll('.sidebar-nav li.group.collapsed')].some((g) => g.contains(here)) };
    });
    c('after a search result the menu marks and shows the current page', where.found && !where.hidden && (await page.locator('.sidebar-nav a.here').count()) === 1, JSON.stringify(where));
  } catch (e) { c('search finds pages', false, 'search box not usable: ' + e.message.split('\n')[0]); }

  const menu = await page.evaluate(() => !!document.getElementById('theme-toggle'));
  if (menu) {
    const look = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor + '|' + getComputedStyle(document.querySelector('.sidebar')).backgroundColor);
    const seen = { light: await look() };
    for (const id of ['black', 'sepia', 'dark', 'midnight']) {
      await page.evaluate(() => document.getElementById('theme-toggle').click());
      await page.evaluate((t) => document.querySelector(`#theme-menu [data-choice="${t}"]`).click(), id);
      await page.waitForTimeout(300);
      seen[id] = await look();
    }
    const colours = new Set(Object.values(seen));
    c('theme list switches to five different looks', colours.size === 5, JSON.stringify(seen));
    c('black theme is really black', seen.black.startsWith('rgb(0, 0, 0)'), seen.black);
    await page.reload();
    await page.waitForTimeout(2500);
    c('theme choice survives a reload', (await look()) === seen.midnight);
    await page.evaluate(() => document.getElementById('theme-toggle').click());
    await page.evaluate(() => document.querySelector('#theme-menu [data-size="xl"]').click());
    await go('fields/deep-learning/concepts/sequence-models');
    const big = await page.evaluate(async () => {
      const px = parseFloat(getComputedStyle(document.querySelector('.markdown-section p')).fontSize);
      window.scrollTo(200, 0); await new Promise((r) => setTimeout(r, 150));
      return { px, wide: document.documentElement.scrollWidth - window.innerWidth, x: window.scrollX };
    });
    c('largest text size applies, fits the screen and is remembered', big.px >= 19 && big.wide <= 0 && big.x === 0, JSON.stringify(big));
  } else {
    // pages built before the theme list: the older single button
    const old = await page.evaluate(() => !!document.getElementById('docsify-darklight-theme'));
    if (old) {
      const a = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
      await page.evaluate(() => document.getElementById('docsify-darklight-theme').click());
      await page.waitForTimeout(500);
      c('theme button switches the colours', a !== (await page.evaluate(() => getComputedStyle(document.body).backgroundColor)));
    }
  }
  const csp = await page.evaluate(() => {
    // docsify-pagination probes for `global` with eval inside try/catch and falls back; harmless
    const before = window.__csp.filter((v) => !/^script-src eval\b.*docsify-pagination/.test(v) && !/^style-src-elem https:\/\/fonts\.googleapis\.com\/css2\?family=Roboto\+Mono/.test(v)); // the two known, harmless ones: the eval probe, and the Google Fonts @import inside Docsify's vue.css (blocked on purpose; the site self-hosts its fonts)
    const s = document.createElement('script');
    s.textContent = 'window.__injected = true';
    document.body.appendChild(s);
    return { before, injected: !!window.__injected };
  });
  c('previous / next page links work under the policy', (await page.evaluate(() => document.querySelectorAll('.pagination-item a').length)) >= 1);
  c('security policy blocks nothing the site needs', csp.before.length === 0, csp.before.slice(0, 5).join(' | '));
  c('security policy blocks an injected inline script', !csp.injected);
  if (!phone) {
    // Embedded labs (.docs/lab-embed.js): sandboxed frames from this site only, no access to the page
    await go('fields/data-science/probability-statistics/probability/quick-guide', 2500);
    // a lab is a card first: no frame exists until the reader opens it
    const cards = await page.locator('.markdown-section figure.lab-embed').count();
    c('labs are cards, with no frame until asked', cards >= 2 && (await page.locator('.markdown-section iframe').count()) === 0, String(cards));
    // One real mouse click, on the first card. A lab that has just opened grows and pushes the cards below it away, so a second
    // mouse click can land where the button was and leave that lab shut: the others are clicked in the page itself.
    const opens = await page.locator('.markdown-section .lab-open').all();
    for (const [i, b] of opens.entries()) { if (i) await b.evaluate((el) => el.click()); else await b.click(); }
    await page.waitForFunction((n) => document.querySelectorAll('.markdown-section iframe').length >= n, cards, { timeout: 8000 }).catch(() => {});
    const lab = await page.evaluate(() => Array.from(document.querySelectorAll('.markdown-section iframe')).map((f) => ({
      sandbox: f.getAttribute('sandbox'), src: f.src, origin: location.origin, ref: f.getAttribute('referrerpolicy'), h: f.getBoundingClientRect().height })));
    c('every lab card opens as a frame', lab.length === cards, lab.length + ' of ' + cards);
    c('lab frames are sandboxed without same-origin access', lab.every((f) => f.sandbox === 'allow-scripts'), JSON.stringify(lab.map((f) => f.sandbox)));
    c('lab frames load only lab pages of this site', lab.every((f) => f.src.startsWith(f.origin + '/') && /\/labs\/[a-z0-9-]+\.html\?embed=1&theme=(light|dark)$/.test(f.src)), JSON.stringify(lab.map((f) => f.src)));
    c('lab frames send no referrer', lab.every((f) => f.ref === 'no-referrer'));
    // the frames load lazily (loading=lazy): scroll the bayes frame itself into view (the first frame may be another lab, and a frame far below the fold never loads),
    // then wait for the frame to exist and finish loading; scroll again once if nothing appeared, so a slow runner has two real chances
    const bayesEl = page.locator('.markdown-section iframe[src*="bayes.html"]').first();
    let frame = null;
    for (let attempt = 0; attempt < 2 && !frame; attempt++) {
      await bayesEl.scrollIntoViewIfNeeded({ timeout: 15000 }).catch(() => {});
      const handle = await bayesEl.elementHandle({ timeout: 5000 }).catch(() => null);
      const deadline = Date.now() + 25000;
      while (!frame && Date.now() < deadline) {
        frame = (handle && (await handle.contentFrame().catch(() => null))) || page.frames().find((f) => /\/labs\/bayes\.html/.test(f.url())) || null;
        if (frame && !/\/labs\/bayes\.html/.test(frame.url())) frame = null; // still about:blank
        if (!frame) await page.waitForTimeout(500);
      }
      if (frame) await frame.waitForLoadState('load', { timeout: 20000 }).catch(() => {});
    }
    if (frame) {
      await frame.waitForSelector('#post', { timeout: 8000 }).catch(() => {});
      const inner = await frame.evaluate(() => {
        let parentRead = 'allowed';
        try { void window.parent.document.title; } catch (e) { parentRead = 'blocked'; }
        let store = 'allowed';
        try { void window.localStorage.length; } catch (e) { store = 'blocked'; }
        return { origin: window.origin, parentRead, store, embed: document.documentElement.classList.contains('embed'), posterior: (document.getElementById('post') || {}).textContent };
      });
      c('the framed lab cannot read the page or its storage', inner.origin === 'null' && inner.parentRead === 'blocked' && inner.store === 'blocked', JSON.stringify(inner));
      c('the framed lab runs in embed mode', inner.embed && /^9\.0%/.test(inner.posterior || ''), JSON.stringify(inner));
      // the bayes frame, the one in view: another lab on the page may be far away and, loading lazily, not have started
      const tall = () => page.evaluate(() => Math.round(document.querySelector('.markdown-section iframe[src*="bayes.html"]').getBoundingClientRect().height));
      let h = await tall();
      for (const end = Date.now() + 10000; h <= 520 && Date.now() < end; h = await tall()) await page.waitForTimeout(250);
      c('the frame grows to the lab height', h > 520 && h <= 3000, h + ' px');
    } else c('the framed lab loads', false, 'no frame for bayes.html');
    for (const [slug, want] of [['data-science/probability-statistics/inference/quick-guide', 3], ['data-science/probability-statistics/describing-data/quick-guide', 3], ['digital-image-processing/quick-guide', 5]]) {
      await go('fields/' + slug, 2000);
      const nCards = await page.locator('.markdown-section figure.lab-embed').count();
      c('every lab on ' + slug + ' is a card with no frame yet', nCards === want && (await page.locator('.markdown-section iframe').count()) === 0, String(nCards));
      // click in the page itself: on a slow runner a frame that has just opened grows between the position check and the click, and a real click lands on the frame above
      for (const b of await page.locator('.markdown-section .lab-open').all()) await b.evaluate((el) => el.click());
      // a slow runner can lag behind the clicks: wait for the frames, so a real missing frame still fails
      await page.waitForFunction((w) => document.querySelectorAll('.markdown-section iframe').length >= w, want, { timeout: 8000 }).catch(() => {});
      const n = await page.evaluate(() => Array.from(document.querySelectorAll('.markdown-section iframe')).map((f) => f.getAttribute('sandbox')));
      c('every embedded lab on ' + slug + ' is sandboxed', n.length === want && n.every((v) => v === 'allow-scripts'), JSON.stringify(n));
    }
    // the Slurm playground: a typed command is answered by the small cluster and costs a minute of tea
    await go('fields/schedulers/before-the-tea-goes-cold', 2000);
    await page.locator('.markdown-section .lab-open').first().click();
    const tea = page.frameLocator('.markdown-section iframe').first();
    await tea.locator('#t-slurm .chip').first().waitFor({ timeout: 20000 }).catch(() => {}); // the lab's script has run
    await tea.locator('#cmd').fill('squeue', { timeout: 20000 }).catch(() => {});
    await tea.locator('#cmd').press('Enter', { timeout: 5000 }).catch(() => {});
    const said = await tea.locator('#out').innerText({ timeout: 5000 }).catch(() => '');
    const clock = await tea.locator('#clock').innerText({ timeout: 5000 }).catch(() => '');
    c('the Slurm playground answers a typed command and the tea cools', /PartitionTimeLimit/.test(said) && /1 min in/.test(clock), JSON.stringify([said.slice(-80), clock]));
    // the OpenMP playground: the first run shows the recorded wrong count and asks before it judges
    await go('programming/parallel-programming/the-wrong-answer-that-never-changed', 2000);
    await page.locator('.markdown-section .lab-open').first().click();
    const omp = page.frameLocator('.markdown-section iframe').first();
    await omp.locator('#dares li').first().waitFor({ timeout: 20000 }).catch(() => {}); // the lab's script has run
    await omp.locator('#run').click({ timeout: 5000 }).catch(() => {});
    await omp.locator('#check').click({ timeout: 5000 }).catch(() => {});
    const told = await omp.locator('.answer').innerText({ timeout: 5000 }).catch(() => '');
    c('the OpenMP playground shows a recorded run and judges it when asked', /1,000,000/.test(told) && /It is wrong/.test(told) && /8,000,000/.test(told), JSON.stringify(told.slice(0, 160)));
    // a link to one lab (quick-guide.md?id=<lab>) must land on that lab, although the frames above it grow after the jump
    await go('fields/digital-image-processing/README', 1500); // click the README table link, as a reader does
    await page.locator('.markdown-section a', { hasText: 'Wavelets lab' }).first().click();
    await page.waitForTimeout(4000);
    const labAt = await page.evaluate(() => { const h = document.getElementById('wavelets-lab'); return { top: h ? Math.round(h.getBoundingClientRect().top) : null, bar: Math.round(document.querySelector('nav.app-nav').getBoundingClientRect().bottom) }; });
    c('a link to one lab lands on that lab, not on the first, below the top menu', labAt.top !== null && labAt.top >= labAt.bar && labAt.top < 300, JSON.stringify(labAt));
    const opened = await page.evaluate(() => { let n = document.getElementById('wavelets-lab'); n = n && n.nextElementSibling; while (n && !(n.classList && n.classList.contains('lab-embed'))) n = n.nextElementSibling; return !!(n && n.querySelector('iframe')); });
    c('the link opens the lab it points at', opened);
    await go('fields/digital-image-processing/spatial-filtering', 2500);
    c('a page with a lab says so under its title', (await page.locator('.lab-line a').count()) === 1, String(await page.locator('.lab-line a').count()));
    const policy = await page.evaluate(() => window.__csp.filter((v) => /^frame-src/.test(v)));
    c('no frame is blocked by the policy', policy.length === 0, policy.join(' | '));
  }
  if (!phone) {
    const landed = new Set();
    for (let i = 0; i < 4; i++) {
      await page.evaluate(() => document.getElementById('surprise-me').click());
      await page.waitForTimeout(1200);
      const at = await page.evaluate(() => ({ hash: location.hash, h1: !!document.querySelector('.markdown-section h1'), lost: /This page is not here/.test(document.body.textContent) }));
      if (at.h1 && !at.lost && !/README/.test(at.hash)) landed.add(at.hash);
    }
      await go('fields/benchmarks/hpl');
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {});
    const link = await page.evaluate(async () => {
      const b = document.querySelector('.markdown-section h2 .section-link-copy');
      if (!b) return {};
      b.click();
      await new Promise((r) => setTimeout(r, 300));
      return { url: b.getAttribute('data-url'), note: b.getAttribute('data-note') };
    });
    c('copy-a-link button copies the section address', /#\/fields\/benchmarks\/hpl\?id=/.test(link.url || '') && link.note === 'Copied', JSON.stringify(link));
    await go('fields/system-administration/linux-basics/q-and-a');
    const code = await page.evaluate(async () => {
      const pre = document.querySelector('.markdown-section pre[data-lang="bash"]');
      const b = pre && pre.querySelector('.code-copy');
      if (!b) return { buttons: 0 };
      const want = pre.querySelector('code').textContent.replace(/\n$/, '');
      // what the button hands to the clipboard: WebKit refuses readText() without a real user gesture, so the real clipboard is only compared where it can be read
      const sent = [];
      const write = navigator.clipboard.writeText.bind(navigator.clipboard);
      navigator.clipboard.writeText = (t) => { sent.push(t); return write(t); };
      b.click();
      await new Promise((r) => setTimeout(r, 300));
      let text = null;
      try { text = await navigator.clipboard.readText(); } catch (e) { /* not readable in this browser */ }
      return { buttons: document.querySelectorAll('.code-copy').length, old: document.querySelectorAll('.docsify-copy-code-button').length,
        note: b.getAttribute('data-note'), same: sent.length === 1 && sent[0] === want && (text === null || text === want), readable: text !== null };
    });
    c('code block copy button copies the code', code.buttons >= 1 && !code.old && code.note === 'Copied' && code.same, JSON.stringify(code));
    if (link.url) {
      await page.goto(link.url);
      await page.waitForTimeout(2500);
      const id = decodeURIComponent(link.url.split('?id=')[1]);
      const at = await page.evaluate((i) => ({ top: Math.round(document.getElementById(i).getBoundingClientRect().top),
        bar: Math.round(document.querySelector('nav.app-nav').getBoundingClientRect().bottom) }), id);
      c('a copied section link opens with that section on screen, below the top menu', at.top >= at.bar && at.top < 800, JSON.stringify(at));
    }
  c('"Surprise me" opens different real pages', landed.size >= 3, [...landed].join(' '));
  }
  // Pin this (.docs/pin-this.js): pin a paragraph, see its one-line note in the tray, go back to it, remove it.
  // Desktop pins with the hover button; the phone run has touch and no hover, so it uses a text selection and the "Pin" bubble.
  await go('fields/schedulers/slurm-pending-jobs/who-goes-first', 3500);
  await page.evaluate(() => { try { localStorage.removeItem('aCupOfTea-pins'); } catch (e) { /* none */ } });
  await go('fields/schedulers/slurm-pending-jobs/who-goes-first', 3500);
  const pinned = await page.evaluate(async () => {
    const own = [...document.querySelectorAll('.markdown-section p')].filter((e) => e.offsetParent && e.getBoundingClientRect().height > 50 && e.textContent.trim().length > 60);
    if (own.length < 4) return { blocks: own.length };
    own[3].setAttribute('data-pin-test', '1');
    own[3].scrollIntoView({ block: 'center' });
    return { blocks: own.length, text: own[3].textContent.trim().slice(0, 30) };
  });
  c('a long page has paragraphs a reader can pin', pinned.blocks >= 4, JSON.stringify(pinned));
  if (pinned.blocks >= 4) {
    await page.waitForTimeout(400);
    if (phone) {
      await page.evaluate(() => {
        const el = document.querySelector('[data-pin-test]'), r = document.createRange();
        r.setStart(el.firstChild, 0); r.setEnd(el.firstChild, 6);
        const s = getSelection(); s.removeAllRanges(); s.addRange(r);
      });
      await page.waitForTimeout(700);
    } else {
      await page.hover('[data-pin-test]');
      await page.waitForTimeout(300);
    }
    const btn = await page.evaluate(() => { const b = document.querySelector('.pin-btn'); return b && !b.hidden ? { label: b.getAttribute('aria-label'), pressed: b.getAttribute('aria-pressed'), tag: b.tagName } : null; });
    c('the pin button is a labelled button that shows for the pointed-at block', !!btn && btn.tag === 'BUTTON' && btn.label === 'Pin this paragraph' && btn.pressed === 'false', JSON.stringify(btn));
    await page.click('.pin-btn');
    await page.waitForTimeout(300);
    const tray = await page.evaluate(() => {
      const t = document.getElementById('pin-tray');
      const n = t && t.querySelector('.pin-note');
      const bar = Math.round(document.querySelector('nav.app-nav').getBoundingClientRect().bottom);
      return t && !t.hidden && n ? { role: t.getAttribute('role'), label: t.getAttribute('aria-label'), notes: t.querySelectorAll('.pin-note').length,
        oneLine: n.getBoundingClientRect().height < 40, text: n.textContent.length <= 90, top: Math.round(t.getBoundingClientRect().top), bar } : null;
    });
    c('a pinned paragraph shows as one line in the tray under the top bar', !!tray && tray.role === 'region' && tray.label === 'Pinned notes' && tray.notes === 1 && tray.oneLine && tray.text && tray.top >= tray.bar - 1, JSON.stringify(tray));
    await page.reload();
    await page.waitForTimeout(3000);
    const kept = await page.evaluate(() => ({ notes: document.querySelectorAll('#pin-tray .pin-note').length, lost: document.querySelectorAll('#pin-tray .pin-note.lost').length }));
    c('the pin is still there after the page is opened again and the text is found', kept.notes === 1 && kept.lost === 0, JSON.stringify(kept));
    await page.evaluate(() => scrollTo(0, 0));
    await page.waitForTimeout(300);
    await page.click('#pin-tray .pin-note');
    await page.waitForTimeout(1500);
    const back = await page.evaluate(() => ({ y: Math.round(scrollY), flash: !!document.querySelector('.pin-flash') }));
    c('a click on the note scrolls back to the pinned text', back.y > 200 && back.flash, JSON.stringify(back));
    await page.click('#pin-tray .pin-x');
    await page.waitForTimeout(300);
    const gone = await page.evaluate(() => ({ hidden: document.getElementById('pin-tray').hidden, stored: localStorage.getItem('aCupOfTea-pins') }));
    c('the x removes the pin and the tray collapses', gone.hidden && gone.stored === '{}', JSON.stringify(gone));
  }
  await go('explore/map', 3000);
  c('no pin tray on a generated Explore page', await page.evaluate(() => { const t = document.getElementById('pin-tray'); return !t || t.hidden; }));
  const nested = await page.evaluate(() => {
    const label = (t) => [...document.querySelectorAll('.sidebar-nav li.group')].find((l) => l.querySelector(':scope > a, :scope > strong').textContent.trim() === t);
    ['Fields', 'Benchmarks'].forEach((t) => { const l = label(t); if (l && l.classList.contains('collapsed')) l.click(); });
    const b = label('Benchmarks');
    return !!b && !b.classList.contains('collapsed') && b.querySelectorAll('a').length > 1;
  });
  c('a folder inside a folder in the menu opens when tapped', nested);
  const fold = await page.evaluate(() => {
    const b = document.querySelector('.sidebar-nav li.group > button.fold');
    const r = b && b.getBoundingClientRect();
    return { has: !!b, w: r && Math.round(r.width), h: r && Math.round(r.height), exp: b && b.getAttribute('aria-expanded'), label: b && b.getAttribute('aria-label') };
  });
  c('folders have a real fold button of at least 24px with its state announced', fold.has && fold.w >= 24 && fold.h >= 24 && /^(true|false)$/.test(fold.exp) && /^(Expand|Collapse) /.test(fold.label), JSON.stringify(fold));
  const twice = await page.evaluate(() => [...document.querySelectorAll('.sidebar-nav li.group > a')].filter((a) => [...a.parentNode.querySelectorAll(':scope > ul > li > a')].some((k) => k.getAttribute('href') === a.getAttribute('href'))).length);
  c('a folder heading and its index page are one menu entry, not two', twice === 0, twice + ' folders list their index twice');
  // reading history: a page read is dimmed in the menu, and "Continue" returns to it
  await go('tips/kaggle-tips', 1500);
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight)); // read it: end reached, 20 s in front of you
  await page.waitForTimeout(21500);
  await go('', 1500);
  const hist = await page.evaluate(() => {
    const cont = document.getElementById('continue-reading');
    const read = [...document.querySelectorAll('.sidebar-nav a.read')].some((a) => /kaggle-tips/.test(a.getAttribute('href')));
    return { href: cont && cont.getAttribute('href'), read };
  });
  c('pages already read are marked in the menu and "Continue" links to the last one', hist.read && hist.href === '#/tips/kaggle-tips', JSON.stringify(hist));
  // saved pages: the button saves, the menu lists it, removing empties the list
  await go('tips/kaggle-tips', 1500);
  await page.click('.save-page');
  await go('', 1500);
  const savedOn = await page.evaluate(() => { const d = document.getElementById('saved-pages'); return { text: d && d.querySelector('summary').textContent, href: d && d.querySelector('a').getAttribute('href') }; });
  await page.evaluate(() => document.querySelector('#saved-pages li button').click());
  const savedOff = await page.evaluate(() => !document.getElementById('saved-pages'));
  c('a saved page is listed in the menu and can be removed', /Saved \(1\)/.test(savedOn.text || '') && savedOn.href === '#/tips/kaggle-tips' && savedOff, JSON.stringify(savedOn) + ' removed=' + savedOff);
  // share links: a page has its own share page with its title for link previews, and a footer button for it
  await go('tips/kaggle-tips', 1500);
  const share = await page.evaluate(async () => {
    const r = await fetch('./tips/kaggle-tips/');
    const t = r.ok ? await r.text() : '';
    const og = (t.match(/property="og:title" content="([^"]*)"/) || [])[1];
    const refresh = (t.match(/prerender-redirect\.js" data-target="([^"]*)"/) || [])[1];
    const h1 = document.querySelector('.markdown-section h1').textContent.trim();
    return { ok: r.ok, og, refresh, h1, button: !!document.querySelector('.page-footer .share-link') };
  });
  c('a page has a share page with its own title and a "Copy share link" button', share.ok && !!share.og && share.refresh === '../../#/tips/kaggle-tips' && share.button, JSON.stringify(share));
  // pinned context strip: inside a section with `context:` front matter the strip shows its facts; elsewhere it is hidden
  await go('fields/schedulers/slurm-intro', 1500);
  const ctxAt = () => page.evaluate(() => { const s = document.querySelector('.ctx-strip'); return s && { on: s.classList.contains('on') && getComputedStyle(s).visibility === 'visible', hidden: s.getAttribute('aria-hidden'), text: s.textContent }; });
  // scroll memory puts a reader back where they left this page earlier in the run: start from the top
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(800);
  const ctxTop = await ctxAt();
  await page.evaluate(() => { const h = document.getElementById('the-slurm-architecture-at-a-glance'); window.scrollTo(0, h.getBoundingClientRect().top + scrollY - 200); });
  await page.waitForTimeout(600);
  const ctxIn = await ctxAt();
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(600);
  const ctxOut = await ctxAt();
  c('the context strip shows the section facts inside the section and hides outside it', !!ctxTop && !ctxTop.on && !!ctxIn && ctxIn.on && ctxIn.hidden === 'false' && /slurmctld decides/.test(ctxIn.text) && !!ctxOut && !ctxOut.on && ctxOut.hidden === 'true', JSON.stringify({ ctxTop, ctxIn, ctxOut }));
  c('no script errors', page.errors.length === 0, page.errors.join(' | '));
  await page.context().close();
}

// Read offline: the service worker (sw.js, written by stage_site.py) takes
// over, keeps the pages that were read, and shows one again with no network.
async function offline(browser, base) {
  const c = (name, ok, detail) => check(`[${engine} desktop] ${name}`, ok, detail);
  if (!fs.existsSync(path.join(root, 'sw.js'))) return c('staged site has a service worker (sw.js)', false, 'no sw.js in ' + root);
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, colorScheme: 'light' });
  const page = await ctx.newPage();
  page.setDefaultTimeout(10000);
  const h1 = () => page.evaluate(() => ({
    h1: ((document.querySelector('.markdown-section h1') || {}).textContent || '').trim(),
    lost: /This page is not here|You are offline/.test(document.body.textContent),
  }));
  try {
    await page.goto(base + '/#/');
    const active = await page.evaluate(() => Promise.race([
      navigator.serviceWorker.ready.then((r) => !!r.active),
      new Promise((r) => setTimeout(() => r(false), 15000)),
    ]));
    await page.reload();
    await page.waitForTimeout(2000);
    const controlled = await page.evaluate(() => !!navigator.serviceWorker.controller);
    c('a service worker is registered and controls the page after a reload', active && controlled, JSON.stringify({ active, controlled }));
    // "Save this series for offline": one click fetches the folder, then a page never opened works offline
    await page.goto(base + '/#/fields/devops/kubernetes/');
    await page.waitForSelector('.offline-series button', { timeout: 8000 });
    await page.click('.offline-series button');
    await page.waitForFunction(() => /^Saved \d+ pages/.test((document.querySelector('.offline-status') || {}).textContent || ''), null, { timeout: 60000 });
    c('the series button saves a folder for offline', true);
    await page.goto(base + '/#/fields/benchmarks/hpl');
    await page.waitForTimeout(3000);
    const online = await h1();
    serverDown = true;
    await ctx.setOffline(true);
    await page.reload();
    await page.waitForFunction(() => document.querySelector('.markdown-section h1'), null, { timeout: 10000 }).catch(() => {});
    await page.waitForTimeout(1000);
    const off = await h1();
    c('a page read before opens again offline', !!online.h1 && off.h1 === online.h1 && !off.lost, JSON.stringify({ online, off }));
    const seriesPage = await page.evaluate(() => fetch('./.docs/_sidebar.md').then((r) => r.text()).then((t) => (t.match(/\]\(\/?(fields\/devops\/kubernetes\/[^)\s]+)\.md\)/g) || []).map((m) => m.replace(/^\]\(\/?/, '').slice(0, -4)).filter((p) => !/README$/.test(p) && p !== 'fields/devops/kubernetes').pop()));
    await page.goto(base + '/#/' + seriesPage);
    await page.reload();
    await page.waitForFunction(() => document.querySelector('.markdown-section h1'), null, { timeout: 10000 }).catch(() => {});
    const series = await h1();
    c('a page of the saved series, never opened, opens offline', !!seriesPage && !!series.h1 && !series.lost, JSON.stringify({ seriesPage, series }));
  } catch (e) {
    c('read offline run finished', false, e.message.split('\n')[0]);
  } finally {
    serverDown = false;
    await ctx.setOffline(false).catch(() => {});
    await ctx.close();
  }
}

// What readers say to Ari and what must come back. Each talk starts as a new visitor (the script is loaded again, so Ari
// remembers nothing). An expectation is a pattern for "line | hrefs of the cups | buttons" of the last answer.
const ITS_PAGE = /networking\/network\b/;
const TALKS = [
  [['what is vlan'], /half the cluster.* \|  \| What happened\?/],
  [['ansible vault'], /key that sat in Git/], [['nfs vs lustre'], /every login froze|opens and the one next/], [['moir\u00e9'], /striped shirt/], [['relu'], /ten-layer/],
  [['a story about networks'], /half the cluster/], [['a funny story'], /What happened\?/], [['a story, not about slurm'], /What happened\?/],
  [['vlan page'], ITS_PAGE], [['vlan in 5 minutes'], /networking\/quick-guide/], [['no story please'], /^[^|]* \|  \| Surprise me$/],
  ...['yes', 'no', 'nope, tell me', 'how did it end', 'what was the problem', 'was it the cable?', 'who is Tariq?', 'haha', "I've never heard that one", 'tell me the story'].map((t) => [['what is vlan', t], /link light stayed green.*networking\/network\b/]),
  ...['just the page', 'no story, just the page', 'I know that one'].map((t) => [['what is vlan', t], ITS_PAGE]),
  ...['another one', 'something else', 'another story'].map((t) => [['what is vlan', t], /\|  \| What happened\?/]),
  [['what is vlan', 'no thanks'], /^[^|]* \|  \| $/], [['what is vlan', 'docker'], /101-docker/],
  [['what is vlan', 'what happened', 'and then?'], ITS_PAGE], [['what is vlan', 'what happened', 'another one'], /\|  \| What happened\?/],
  [['teach me', 'slurm'], /slurm-admin-journey/], [['docker', 'another one'], /\| #/], [['p-value'], /courtroom/],
  [['constructor'], /Search the shelves/], [['football scores'], /\|  \| Search/], [['help'], /a story/], [['?'], /\| #/],
];
async function talks(browser, base, label, size, phone) {
  const page = await open(browser, size, phone);
  await page.goto(base + '/#/');
  await page.waitForSelector('.ari-orders button', { timeout: 20000 });
  const said = await page.evaluate(async (all) => {
    const root = document.querySelector('#ari-bar'), opening = root.getAttribute('data-stories'), out = [], notes = ['acot-ari', 'acot-read', 'acot-last', 'aCupOfTea-pos'];
    const fresh = () => new Promise((ok) => {
      notes.forEach((k) => localStorage.removeItem(k));
      const s = document.createElement('script'); s.src = '.docs/ari-bar.js';
      s.onload = () => { window.ariBar.mount(root); s.remove(); ok(); };
      document.head.appendChild(s);
    });
    const last = () => [...root.querySelectorAll('.ari-turn.ari')].pop();
    const type = async (t) => {
      const was = last();
      root.querySelector('.ari-ask input').value = t; root.querySelector('.ari-send').click();
      for (let i = 0; i < 300 && last() === was; i++) await new Promise((r) => setTimeout(r, 10));
      const e = last();
      return e === was ? 'NO ANSWER' : [e.querySelector('.ari-says').textContent, [...e.querySelectorAll('.ari-cup')].map((a) => a.getAttribute('href')).join(' '), [...e.querySelectorAll('.ari-more button')].map((b) => b.textContent).join(', ')].join(' | ');
    };
    root.removeAttribute('data-stories');   // the greeting picks a story by dice; the talks must not depend on it
    for (const turns of all) { await fresh(); let a; for (const t of turns) a = await type(t); out.push(a); }
    // Ari's own questions, answered with a plain yes
    root.setAttribute('data-stories', opening);
    await fresh(); const own = { story: await type('yes') };
    await fresh(); localStorage.setItem('acot-last', JSON.stringify({ route: '/tips/tmux', title: 'tmux' })); localStorage.setItem('aCupOfTea-pos', JSON.stringify({ '/tips/tmux': { f: 0.4, t: Date.now() } }));
    window.ariBar.mount(root); own.warm = await type('yes');
    localStorage.removeItem('acot-last'); localStorage.removeItem('aCupOfTea-pos'); localStorage.setItem('acot-read', JSON.stringify({ '/fields/schedulers/slurm-intro': Date.now() - 5 * 864e5 }));
    window.ariBar.mount(root); own.due = await type('yes');
    notes.forEach((k) => localStorage.removeItem(k));
    return { out, own };
  }, TALKS.map((t) => t[0]));
  await page.context().close();
  const bad = TALKS.map((t, i) => (t[1].test(said.out[i]) ? '' : t[0].join(' > ') + ' => ' + said.out[i])).filter(Boolean);
  check(`[${engine} ${label}] Ari understands ${TALKS.length} talks`, !bad.length, bad.join(' ;; '));
  check(`[${engine} ${label}] a plain yes answers Ari's own question`, /\| #/.test(said.own.story) && /tips\/tmux/.test(said.own.warm) && /Show me/.test(said.own.due), JSON.stringify(said.own));
}

async function reducedMotion(browser, base) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 800 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  await page.goto(base + '/#/');
  await page.waitForTimeout(2500);
  const t = await page.evaluate(() => [getComputedStyle(document.querySelector('aside.sidebar')).transitionDuration,
    getComputedStyle(document.documentElement).scrollBehavior]);
  check(`[${engine} phone] reduced motion turns off the menu slide and smooth scrolling`,
    t[0].split(',').every((d) => parseFloat(d) < 0.01) && t[1] !== 'smooth', JSON.stringify(t));
  await ctx.close();
}

// Every interactive lab (<folder>/labs/<name>.html), found in the staged site, so a new lab is covered without wiring.
// On its own page: no script or policy error on load or after pressing every button, choosing every option and moving
// every slider; nothing scrolls sideways; no drawing is blank after use (some start empty). In a sandboxed frame, as a page embeds it: it reports its
// height, and that height fits the 3000 px limit of .docs/lab-embed.js.
function findLabs(dir = root, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (!e.isDirectory() || e.name.startsWith('.')) continue;
    const sub = path.join(dir, e.name);
    if (e.name === 'labs') fs.readdirSync(sub).filter((f) => f.endsWith('.html')).forEach((f) => out.push(path.relative(root, path.join(sub, f)).split(path.sep).join('/')));
    else findLabs(sub, out);
  }
  return out.sort();
}
async function labs(browser, base, label, size, phone) {
  const todo = findLabs();
  check(`[${engine} ${label}] the staged site has labs to open`, todo.length >= 26, String(todo.length));
  const one = async (lab) => {
    const page = await open(browser, size, phone), bad = [];
    try {
      await page.goto(base + '/' + lab + '?standalone=1', { waitUntil: 'load' });
      await page.waitForTimeout(250);
      const look = () => page.evaluate(() => ({ csp: window.__csp.slice(0, 3), side: document.documentElement.scrollWidth - innerWidth,
        blank: [...document.querySelectorAll('canvas')].filter((v) => v.getClientRects().length && (!v.width || !v.getContext('2d').getImageData(0, 0, v.width, v.height).data.some(Boolean))).map((v) => v.id) }));
      const note = (when, v) => { if (v.csp.length) bad.push(when + ' policy: ' + v.csp.join(', ')); if (v.side > 1) bad.push(when + ' scrolls sideways by ' + v.side + ' px'); if (when === 'after use' && v.blank.length) bad.push(when + ' blank drawing: ' + v.blank.join(', ')); };
      note('on load', await look());
      await page.evaluate(async () => {
        const pause = () => new Promise((r) => setTimeout(r, 4)), fire = (e, t) => e.dispatchEvent(new Event(t, { bubbles: true }));
        for (const e of document.querySelectorAll('summary')) { e.click(); await pause(); }
        for (const b of document.querySelectorAll('main button')) if (b.isConnected && b.id !== 'theme' && !b.disabled && b.getClientRects().length) { b.click(); await pause(); }
        for (const s of document.querySelectorAll('select')) for (const o of [...s.options]) { s.value = o.value; fire(s, 'change'); await pause(); }
        for (const r of document.querySelectorAll('input[type=range]')) for (const v of [r.min, r.max]) { r.value = v; fire(r, 'input'); await pause(); }
      });
      await page.waitForTimeout(150);
      note('after use', await look());
      if (page.errors.length) bad.push('script error: ' + page.errors.slice(0, 2).join(' | '));
      await page.route('**/lab-holder', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><meta name=viewport content="width=device-width"><body>' })); // a bare page of this site to hold the frame
      await page.goto(base + '/lab-holder');
      const h = await page.evaluate((src) => new Promise((done) => {
        let last = 0;
        addEventListener('message', (e) => { if (e.data && e.data.type === 'lab-height') last = e.data.h; });
        const f = document.createElement('iframe');
        f.setAttribute('sandbox', 'allow-scripts');
        f.style.cssText = 'width:' + (innerWidth < 500 ? innerWidth - 34 : 900) + 'px;height:520px;border:0';
        f.src = src; document.body.appendChild(f);
        setTimeout(() => done(last), 1500);
      }), base + '/' + lab + '?embed=1&theme=light');
      if (!(h > 240 && h <= 3000)) bad.push('framed height ' + h + ' px');
    } catch (e) { bad.push(e.message.split('\n')[0]); }
    await page.context().close();
    check(`[${engine} ${label}] lab ${lab.replace(/^.*\/labs\//, '').replace('.html', '')} opens, works and fits its frame`, !bad.length, bad.join('; '));
  };
  await Promise.all([0, 1, 2].map(async () => { while (todo.length) await one(todo.shift()); })); // three at a time
}

(async () => {
  if (!fs.existsSync(path.join(root, 'index.html'))) { console.error('no index.html in ' + root); process.exit(2); }
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + server.address().port;
  if (!['chromium', 'webkit'].includes(engine)) { console.error('engine must be chromium or webkit'); process.exit(2); }
  const browser = await playwright[engine].launch();
  try {
    for (const [label, size, phone] of [['desktop', { width: 1280, height: 800 }, false], ['phone', { width: 390, height: 800 }, true]]) {
      try { await run(browser, base, label, size, phone); }
      catch (e) { check(`[${engine} ${label}] run finished`, false, e.message.split('\n')[0]); }
      if (!phone) await talks(browser, base, label, size, phone).catch((e) => check(`[${engine} ${label}] talks with Ari finished`, false, e.message.split('\n')[0]));
      await labs(browser, base, label, size, phone).catch((e) => check(`[${engine} ${label}] labs run finished`, false, e.message.split('\n')[0]));
    }
    // Playwright's WebKit cannot reload a service-worker page with the network
    // emulated off ("internal error"); Safari itself supports service workers.
    if (engine === 'chromium') {
      await offline(browser, base).catch((e) => check(`[${engine} desktop] read offline run finished`, false, e.message.split('\n')[0]));
    } else {
      console.log(`SKIP [${engine} desktop] read offline (not supported by Playwright's WebKit)`);
    }
    await reducedMotion(browser, base).catch((e) => check(`[${engine} phone] reduced motion run finished`, false, e.message.split('\n')[0]));
  } finally {
    await browser.close();
    server.close();
  }
  const failed = results.filter((r) => !r.ok);
  console.log(`\n${engine}: ${results.length - failed.length} of ${results.length} checks passed`);
  process.exit(failed.length ? 1 : 0);
})();
