// HUD: build status pill, live code panel (with gutter + active line) and the `npm run dev` terminal intro.

const make = (tag, cls, parent) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (parent) parent.appendChild(e);
  return e;
};

const LEAF_TAGS = new Set(['h1', 'h2', 'h3', 'h4', 'h5', 'p', 'a', 'button', 'span', 'li', 'em', 'label', 'small', 'strong', 'input', 'blockquote', 'time']);
const clsOf = (el) => [...el.classList].find((c) => !c.startsWith('sb-') && !c.startsWith('is-'));
const textOf = (el) => {
  let t = '';
  el.childNodes.forEach((n) => { t += n.nodeType === 3 ? n.textContent : n.tagName === 'BR' ? ' ' : n.nodeType === 1 ? ' ' + textOf(n) + ' ' : ''; });
  return t;
};
const trunc = (s, n = 34) => (s.length > n ? s.slice(0, n - 1) + '…' : s);
const openToks = (el) => {
  const t = [['p', '<'], ['t', el.tagName.toLowerCase()]];
  const c = clsOf(el);
  if (c) t.push(['a', ' class'], ['p', '='], ['s', `"${c}"`]);
  if (el.tagName === 'A') t.push(['a', ' href'], ['p', '='], ['s', '"#"']);
  return t;
};

/**
 * The code for one scene, as token lines. Every animated element (isItem) gets its own line, so the build can
 * reveal each element the moment its line has been typed. Returns { lines, lineOf: Map(element → line index) }.
 */
export function codeLines(scene, isItem) {
  const lines = [];
  const lineOf = new Map();
  const hasItem = (el) => isItem(el) || [...el.querySelectorAll('[data-b]')].some(isItem);
  const push = (depth, toks, el) => { if (el && isItem(el) && !lineOf.has(el)) lineOf.set(el, lines.length); lines.push({ depth, toks }); };
  const leaf = (el, depth, collapsed = false) => {
    const tag = el.tagName.toLowerCase();
    if (tag === 'svg') return push(depth, [['p', '<'], ['t', 'svg'], ['a', ' viewBox'], ['p', '='], ['s', `"${el.getAttribute('viewBox') || '0 0 24 24'}"`], ['p', ' />']], el);
    if (tag === 'input') return push(depth, [...openToks(el), ['a', ' placeholder'], ['p', '='], ['s', `"${trunc(el.getAttribute('placeholder') || '', 20)}"`], ['p', ' />']], el);
    const txt = trunc(textOf(el).replace(/\s+/g, ' ').trim());
    if (!txt) return push(depth, [...openToks(el), ['p', el.children.length || collapsed ? '>…</' : '></'], ['t', tag], ['p', '>']], el);
    push(depth, [...openToks(el), ['p', '>'], ['x', txt], ['p', '</'], ['t', tag], ['p', '>']], el);
  };
  const walk = (el, depth) => {
    const tag = el.tagName.toLowerCase();
    const kids = [...el.children].filter((k) => k.tagName !== 'BR');
    const itemKids = kids.filter(hasItem);
    if (tag === 'svg' || !itemKids.length || (LEAF_TAGS.has(tag) && isItem(el))) return leaf(el, depth);
    push(depth, [...openToks(el), ['p', '>']], el);
    let collapsed = 0;
    kids.forEach((k) => {
      if (hasItem(k)) walk(k, depth + 1);
      else if (collapsed < 2) { leaf(k, depth + 1, true); collapsed++; }
    });
    push(depth, [['p', '</'], ['t', tag], ['p', '>']]);
  };
  push(0, [...openToks(scene), ['p', '>']], scene);
  [...scene.children].forEach((k) => { if (hasItem(k)) walk(k, 1); });
  push(0, [['p', '</'], ['t', scene.tagName.toLowerCase()], ['p', '>']]);
  return { lines, lineOf };
}

/** Character layout of the code panel: per scene [start, end) and the char index at the end of every line. */
export function snippetLayout(list) {
  let n = 0;
  const ranges = [];
  const ends = [];
  list.forEach((lines, i) => {
    const start = n;
    const e = [];
    if (i > 0) n += 2;
    lines.forEach((ln, j) => {
      if (j > 0) n += 1;
      n += ln.depth * 2;
      ln.toks.forEach(([, text]) => { n += [...text].length; });
      e.push(n);
    });
    ranges.push([start, n]);
    ends.push(e);
  });
  return { ranges, ends };
}

export function launchCommand(file) {
  if (file === 'index.html?v=phone') return 'npm run dev:phone:gallery';
  const id = file.match(/^phone\/([a-z0-9-]+)\.html$/)?.[1];
  if (!id) return file.startsWith('crowd/') || file.endsWith('?v=crowd') ? 'npm run dev:crowd' : 'npm run dev';
  const mode = new URLSearchParams(location.search).get('player') === 'reel' ? 'reel' : 'phone';
  return 'npm run dev:' + mode + ' -- ' + id;
}

export const introEnd = (at, command) => at + 0.55 + command.length * 0.065 + 0.3 + 8 * 0.1 + 0.55 + 0.3;

const BARS = {
  corner: (f) => `<i></i><i></i><i></i><span>${f}</span>`,
  editor: (f) => `<i></i><i></i><i></i><span class="sb-tab is-on">◆ ${f}</span><span class="sb-tab">styles.css</span><span class="sb-tab">main.js</span><span class="sb-live">● LIVE</span>`,
  devtools: () => `<span class="sb-dt is-on">Elements</span><span class="sb-dt">Console</span><span class="sb-dt">Sources</span><span class="sb-dt">Network</span><span class="sb-dt">Performance</span><span class="sb-dt sb-dt--r">⚙ ⋮ ✕</span>`,
  figma: (f) => `<span class="sb-fg is-on">Design</span><span class="sb-fg sb-fg--dev">&lt;/&gt; Dev Mode</span><span class="sb-fg-f">${f}</span>`,
  terminal: (f) => `<span>&gt;_ hot-reload</span><span class="sb-term-f">${f}</span><span class="sb-live">● REC</span>`,
};

export function createHud({ file, project = 'site-builder', parent = document.documentElement, skin = 'corner' }) {
  const root = make('div', 'sb-hud sb-hud--' + skin, parent);
  root.innerHTML = `
    <div class="sb-status" style="opacity:0">
      <span class="sb-dot"></span><span class="sb-status__txt">Starting…</span>
      <span class="sb-status__n"></span>
      <div class="sb-status__bar"><i></i></div>
    </div>
    <div class="sb-code" style="opacity:0">
      <div class="sb-code__bar">${(BARS[skin] || BARS.corner)(file)}</div>
      <div class="sb-code__body"><pre class="sb-code__gut"></pre><div class="sb-code__wrap"><i class="sb-code__hl"></i><pre class="sb-code__pre"></pre></div></div>
    </div>`;
  const status = root.querySelector('.sb-status');
  const statusTxt = root.querySelector('.sb-status__txt');
  const statusN = root.querySelector('.sb-status__n');
  const bar = root.querySelector('.sb-status__bar i');
  const code = root.querySelector('.sb-code');
  const pre = root.querySelector('.sb-code__pre');
  const gut = root.querySelector('.sb-code__gut');
  const hl = root.querySelector('.sb-code__hl');

  /* ── code panel ── */
  const chars = [];
  const charLine = [];
  let lineNo = 0;
  const addChar = (ch, cls) => {
    const s = make('span', cls ? 'k-' + cls : '', pre);
    s.textContent = ch;
    chars.push(s);
    charLine.push(lineNo);
  };
  function loadSnippets(list) {
    list.forEach((lines, i) => {
      if (i > 0) { addChar('\n'); lineNo++; addChar('\n'); lineNo++; }
      lines.forEach((ln, j) => {
        if (j > 0) { addChar('\n'); lineNo++; }
        for (let k = 0; k < ln.depth * 2; k++) addChar(' ');
        ln.toks.forEach(([cls, text]) => { for (const ch of text) addChar(ch, cls); });
      });
    });
  }
  let shown = 0;
  let lh = 0;
  let curLine = -1; // eslint-disable-line no-unused-vars
  function setShown(n) {
    n = Math.max(0, Math.min(chars.length, n));
    if (n === shown) return;
    if (chars[shown - 1]) chars[shown - 1].classList.remove('cur');
    if (n > shown) for (let i = shown; i < n; i++) chars[i].classList.add('on');
    else for (let i = n; i < shown; i++) chars[i].classList.remove('on');
    shown = n;
    if (chars[n - 1]) chars[n - 1].classList.add('cur');
    if (!lh) lh = parseFloat(getComputedStyle(pre).lineHeight) || 18;
    const line = charLine[Math.max(0, n - 1)] || 0;
    pre.scrollTop = Math.max(0, (line + 1) * lh - pre.clientHeight * 0.72);
    const top = pre.scrollTop; // actual (clamped at the end of the file)
    if (line !== curLine) gut.textContent = Array.from({ length: line + 1 }, (_, i) => i + 1).join('\n') + '\n'.repeat(Math.max(0, lineNo - line));
    curLine = line;
    gut.scrollTop = top;
    hl.style.transform = `translateY(${line * lh - top}px)`;
  }
  const counter = { n: 0 };
  /** type up to absolute char index n between at and at+dur */
  function typeTo(tl, n, at, dur) {
    tl.to(counter, { n, duration: Math.max(0.01, dur), ease: 'none', onUpdate: () => setShown(Math.round(counter.n)) }, at);
  }

  /* ── terminal intro ── */
  function intro(tl, at, command = launchCommand(file)) {
    const phone = file.startsWith('phone/');
    const term = make('div', 'sb-term', phone ? parent : document.documentElement);
    term.innerHTML = `<div class="sb-term__bar"><i></i><i></i><i></i><span>zsh — ${project}</span></div><div class="sb-term__body"></div>`;
    const body = term.querySelector('.sb-term__body');
    const prompt = make('div', 'sb-term__line', body);
    prompt.innerHTML = `<span class="k-a">~/${project}</span> <span class="k-g">❯</span> `;
    if (phone) {
      term.classList.add('sb-term--phone');
      prompt.querySelector('.k-a').remove();
      term.querySelector('.sb-term__bar span').textContent = project + ' / ' + file;
    }
    const cmd = [...command].map((ch) => { const s = make('span', 'k-x', prompt); s.textContent = ch; return s; });
    const ms = 180 + Math.round(Math.random() * 160);
    const out = [
      ['', ''],
      [`> ${project}@1.0.0 ${command.split(' ')[2]}`, 'k-m'],
      [phone ? '> node scripts/phone.mjs ' + command.split(':')[1].replace(' -- ', ' ') : '> vite', 'k-m'],
      ['', ''],
      [`  <span class="k-g k-b">VITE</span> <span class="k-g">ready</span> <span class="k-m">in</span> <span class="k-b">${ms}</span> <span class="k-m">ms</span>`, ''],
      ['', ''],
      [`  <span class="k-g">➜</span>  <span class="k-b">Local</span>: <span class="k-a">${location.origin}/</span>`, ''],
      [`  <span class="k-y">⚡</span> assembling <span class="k-s">${file}</span> …`, ''],
    ].map(([html, cls]) => { const l = make('div', 'sb-term__line ' + cls, body); l.innerHTML = html; return l; });

    tl.fromTo(term, { opacity: 0, y: 24, scale: 0.97 }, { opacity: 1, y: 0, scale: 1, duration: 0.7, ease: 'expo.out' }, at);
    const tType = at + 0.55;
    tl.fromTo(cmd, { opacity: 0 }, { opacity: 1, duration: 0.01, stagger: 0.065, ease: 'none' }, tType);
    const tOut = tType + cmd.length * 0.065 + 0.3;
    tl.fromTo(out, { opacity: 0 }, { opacity: 1, duration: 0.01, stagger: 0.1, ease: 'none' }, tOut);
    const tEnd = tOut + out.length * 0.1 + 0.55;
    tl.to(term, { opacity: 0, scale: 0.95, y: -12, duration: 0.45, ease: 'power2.in' }, tEnd);
    tl.set(term, { display: 'none' }, tEnd + 0.46);
    return introEnd(at, command);
  }

  return {
    root,
    setShown,
    loadSnippets,
    typeTo,
    intro,
    show(tl, at) {
      tl.fromTo([status, code], { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.6, ease: 'expo.out', stagger: 0.08 }, at);
    },
    hideCode(tl, at) { tl.to(code, { opacity: 0, y: 16, duration: 0.5, ease: 'power2.in' }, at); },
    hideStatus(tl, at) { tl.to(status, { opacity: 0, y: 16, duration: 0.5, ease: 'power2.in' }, at); },
    status(name, i, n) {
      status.classList.remove('is-done');
      statusTxt.innerHTML = `building <b>${name}</b>`;
      statusN.textContent = `${String(i).padStart(2, '0')}/${String(n).padStart(2, '0')}`;
    },
    progress(p) { bar.style.transform = `scaleX(${p})`; },
    done(n, secs) {
      status.classList.add('is-done');
      statusTxt.innerHTML = `<b>✓ built</b> ${n} sections`;
      statusN.textContent = `${secs.toFixed(1)}s`;
    },
  };
}
