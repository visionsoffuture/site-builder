// HUD: build status pill, live code panel (with gutter + active line) and the `npm run dev` terminal intro.

const make = (tag, cls, parent) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (parent) parent.appendChild(e);
  return e;
};

const escapeHTML = text => text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
function openToks(el, compact = false) {
  const tokens = [['p','<'],['t',el.localName]];
  for (const attr of ['id','class','href','src','placeholder','viewBox','aria-controls','data-i']) {
    const value = el.getAttribute(attr);
    if (value) tokens.push(['a',' '+attr],['p','='],['s','"'+escapeHTML(value).replaceAll('"','&quot;')+'"']);
  }
  const photo = el.style.getPropertyValue('--photo');
  if (compact && el.dataset.photo) tokens.push(['a',' data-photo'],['p','='],['s',JSON.stringify(el.dataset.photo)]);
  else if (photo) tokens.push(['a',' style'],['p','='],['s',"'--photo: "+photo+"'"]);
  return tokens;
}

// Compact source from the unsplit page. Keep nested build targets separate,
// including headings in cards and icons inside controls.
export function codeLines(scene, isItem, columns = 46) {
  const phone = document.documentElement.dataset.kind === 'phone';
  const lines = [];
  const lineOf = new Map();
  function walk(el, depth) {
    const children = [...el.children].filter(c => c.getClientRects().length);
    const branch = el === scene || [...el.querySelectorAll('[data-b],[data-photo]')].some(isItem)
      || (children.length && (el.dataset.b === 'stagger' || el.matches('form, label')));
    const open = openToks(el, phone);
    const close = [['p','</'],['t',el.localName],['p','>']];
    lineOf.set(el,lines.length);
    if (branch) {
      lines.push({depth,toks:[...open,['p','>']]});
      for (const child of children) walk(child,depth+1);
      lines.push({depth,toks:close});
    } else if (['img','input','br','hr','svg'].includes(el.localName)) {
      lines.push({depth,toks:[...open,['p',' />']]});
    } else {
      const text = phone && el.dataset.photo ? '' : escapeHTML([...el.childNodes].map(n => n.textContent).join(' ').replace(/\s+/g,' ').trim());
      const icon = phone && children.find(child => child.matches('i[data-i]'));
      if (icon) {
        lines.push({depth,toks:[...open,['p','>']]});
        lines.push({depth:depth+1,toks:[...openToks(icon),['p','></'],['t','i'],['p','>']]});
        if (text) lines.push({depth:depth+1,toks:[['x',text]]});
        lineOf.set(el,lines.length);
        lines.push({depth,toks:close});
      } else lines.push({depth,toks:[...open,['p','>'],['x',text],...close]});
    }
  }
  walk(scene,0);
  // Break source at HTML whitespace so the caret stays in view without
  // moving the other lines. Commit each element at its last wrapped line.
  const formatted = [];
  const last = [];
  for (const {depth,toks} of lines) {
    let line = {depth,toks:[]};
    let width = depth*2;
    for (const [kind,value] of toks) {
      const parts = kind === 'x' ? value.split(/(?= )/) : [value];
      for (const part of parts) {
        const token = kind === 'a' || kind === 'x';
        const wrap = token && width > line.depth*2 && width + part.length + (kind === 'a' ? 14 : 0) > columns;
        if (wrap) {
          formatted.push(line);
          line = {depth:depth+1,toks:[]};
          width = line.depth*2;
        }
        const content = wrap ? part.trimStart() : part;
        line.toks.push([kind,content]);
        width += content.length;
      }
    }
    last.push(formatted.length);
    formatted.push(line);
  }
  for (const [el,index] of lineOf) lineOf.set(el,last[index]);
  return {lines:formatted,lineOf};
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

// One stream drives both the editor and preview. Pre-measured nodes stay in layout
// so the camera and guides can target them before their source line is complete.
export function createWriter(tl, hud, blocks) {
  const lists = blocks.map(b => b.lines);
  const layout = snippetLayout(lists);
  hud?.loadSnippets(lists);
  const commits = [];
  const weights = [0];
  const add = ch => {
    // Fast indentation and tag completion, a beat at punctuation and line breaks.
    const cost = ch === '\n' ? 7 : ch === '>' ? 4 : /[.,=]/.test(ch) ? 2 : ch === ' ' ? .45 : 1;
    weights.push(weights.at(-1) + cost);
  };
  blocks.forEach(({ lines, lineOf }, i) => {
    if (i) { add('\n'); add('\n'); }
    lines.forEach(({depth,toks}, j) => {
      if (j) add('\n');
      for (let k=0; k<depth*2; k++) add(' ');
      for (const [,text] of toks) for (const ch of text) add(ch);
    });
    for (const [el,line] of lineOf) {
      el.setAttribute('data-sb-pending','');
      commits.push({el,end:layout.ends[i][line]});
    }
  });
  let committed = 0;
  function display(n) {
    hud?.setShown(n);
    while (committed < commits.length && commits[committed].end <= n) {
      commits[committed++].el.removeAttribute('data-sb-pending');
    }
    while (committed && commits[committed-1].end > n) {
      commits[--committed].el.setAttribute('data-sb-pending','');
    }
  }
  let from = 0;
  function typeTo(to, at, duration) {
    const start = from;
    if (to <= start) return;
    from = to;
    const cursor = { weight: weights[start] };
    tl.to(cursor, { weight: weights[to], duration, ease:'none', onUpdate() {
      let lo = start, hi = to;
      while (lo < hi) {
        const mid = Math.ceil((lo+hi)/2);
        if (weights[mid] <= cursor.weight + .00001) lo = mid;
        else hi = mid-1;
      }
      display(lo);
    }},at);
  }
  return { ...layout, typeTo };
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
  app: (f) => `<span class="sb-app-tag">&lt;/&gt;</span><span>${f}</span>`,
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
  let curLine = -1;
  const phone = file.startsWith('phone/');
  function setShown(n) {
    n = Math.max(0, Math.min(chars.length, n));
    if (n === shown) return;
    if (chars[shown - 1]) chars[shown - 1].classList.remove('sb-caret');
    if (n > shown) for (let i = shown; i < n; i++) chars[i].classList.add('on');
    else for (let i = n; i < shown; i++) chars[i].classList.remove('on');
    shown = n;
    if (chars[n - 1]) chars[n - 1].classList.add('sb-caret');
    positionCaret();
  }
  function positionCaret() {
    if (!lh) lh = parseFloat(getComputedStyle(pre).lineHeight) || 18;
    const line = charLine[Math.max(0, shown - 1)] || 0;
    // Follow the insertion point even on a narrow reel or a long photo URL.
    if (line !== curLine) pre.scrollLeft = 0;
    const caret = chars[shown-1];
    if (caret && caret.textContent !== '\n') {
      const x = caret.offsetLeft + caret.offsetWidth;
      if (x > pre.scrollLeft + pre.clientWidth - 14 || x < pre.scrollLeft)
        pre.scrollLeft = Math.max(0,x-pre.clientWidth*.78);
    }
    const offset = Math.max(0, (line + 1) * lh - pre.clientHeight * 0.72);
    pre.scrollTop = phone ? Math.ceil(offset / lh) * lh : offset;
    const top = pre.scrollTop; // actual (clamped at the end of the file)
    if (line !== curLine) gut.textContent = Array.from({ length: line + 1 }, (_, i) => i + 1).join('\n') + '\n'.repeat(Math.max(0, lineNo - line));
    curLine = line;
    gut.scrollTop = top;
    hl.style.transform = `translateY(${line * lh - top}px)`;
  }
  if (phone) new ResizeObserver(() => {
    lh = 0;
    if (shown && pre.clientHeight) positionCaret();
  }).observe(pre);

  /* ── terminal intro ── */
  function intro(tl, at, command = launchCommand(file)) {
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
