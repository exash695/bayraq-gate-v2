/**
 * Standalone Offline HTML Exporter for The Living Book (الكتاب الحي 🌌)
 * Generates a 100% self-contained tactile paper-book HTML file (Claude Book Style)
 * with interactive SVG diagrams, Lift-the-Flap challenges, Web Audio API SFX, and SpeechSynthesis.
 */

import { UniversalSpatialBlueprint } from '../components/LivingBook3D/aiUniversalAnalyzer';

export async function exportLivingBookToOfflineHtml(blueprint: UniversalSpatialBlueprint): Promise<Blob> {
  try {
    const response = await fetch('/api/living-book/export-html', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ blueprint })
    });

    if (response.ok) {
      return await response.blob();
    }
  } catch (e) {
    console.warn('Server export fallback to client-side bundle generation:', e);
  }

  const htmlContent = generateClientSideStandaloneHtml(blueprint);
  return new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
}

export function downloadLivingBookHtml(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.html') ? filename : `${filename}.html`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/**
 * Builds a warm, tactile, Claude-style interactive paper book HTML5 application
 */
export function generateClientSideStandaloneHtml(blueprint: UniversalSpatialBlueprint): string {
  const serializedBlueprint = JSON.stringify(blueprint).replace(/</g, '\\u003c');

  return `<!doctype html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
  <meta name="color-scheme" content="light dark">
  <title>الكتاب الحي — ${escapeHtml(blueprint.lessonTitle)}</title>
  <style>
    :root {
      --paper: #fff6dc;
      --paper2: #f4e4bc;
      --ink: #3a2c18;
      --muted: #6f5839;
      --line: #d6c094;
      --can: #1f8b4c;
      --can-bg: #d9f5e5;
      --cant: #d9372b;
      --cant-bg: #fde0dc;
      --verb: #2a69cf;
      --verb-bg: #dce8fb;
      --subj: #8447c2;
      --subj-bg: #eadcf8;
      --gold: #e0a526;
      --leather: #7b3b2a;
      --leather2: #5a281c;
      --table1: #8a6a47;
      --table2: #5d4329;
      --font: "Tajawal", "Segoe UI", Tahoma, Arial, sans-serif;
    }
    :root[data-theme="dark"] {
      --paper: #2d2820;
      --paper2: #38311f;
      --ink: #f3e9d2;
      --muted: #bfae8b;
      --line: #4a4130;
      --can: #53c883;
      --can-bg: #1f3d2b;
      --cant: #ff8064;
      --cant-bg: #4a2620;
      --verb: #78adff;
      --verb-bg: #1f3252;
      --subj: #c093f5;
      --subj-bg: #3a2756;
      --leather: #4a2519;
      --leather2: #2e160f;
      --table1: #3b2e20;
      --table2: #1d150d;
    }
    * { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
    html, body {
      margin: 0;
      height: 100%;
      background: radial-gradient(120% 90% at 50% 20%, var(--table1), var(--table2) 78%);
      color: var(--ink);
      font-family: var(--font);
      overflow-x: hidden;
    }
    button { font: inherit; color: inherit; cursor: pointer; }
    .app {
      display: grid;
      grid-template-rows: auto minmax(0, 1fr) auto;
      min-height: 100dvh;
      width: 100%;
    }
    .top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 10px 16px;
      color: #fff6e0;
      background: rgba(0, 0, 0, 0.25);
      border-bottom: 1px solid rgba(255, 255, 255, 0.12);
    }
    .brand { font-weight: 800; font-size: 17px; }
    .brand small { font-weight: 500; opacity: 0.85; margin-inline-start: 8px; font-size: 13px; }
    .tools { display: flex; gap: 8px; }
    .ib {
      width: 38px;
      height: 38px;
      border-radius: 12px;
      border: 1px solid rgba(255, 255, 255, 0.2);
      background: rgba(0, 0, 0, 0.3);
      color: #fff6e0;
      display: grid;
      place-items: center;
      font-size: 16px;
    }
    .ib.on { background: var(--gold); color: #3a2c18; border-color: transparent; }
    .stage {
      display: grid;
      place-items: center;
      padding: 16px;
      overflow-y: auto;
    }
    .book-frame {
      width: 100%;
      max-width: 880px;
      background: linear-gradient(135deg, var(--leather), var(--leather2));
      padding: 14px;
      border-radius: 20px;
      box-shadow: 0 24px 50px rgba(0, 0, 0, 0.55), inset 0 0 0 2px rgba(255, 255, 255, 0.08);
    }
    .page-sheet {
      background: var(--paper);
      border-radius: 14px;
      padding: 22px 24px;
      box-shadow: 0 4px 0 #d5c49b, 0 8px 0 #c9b88c;
      min-height: 490px;
      display: flex;
      flex-direction: column;
      gap: 14px;
      position: relative;
      transition: transform 0.35s ease, opacity 0.35s ease;
    }
    .hd {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      flex-wrap: wrap;
      border-bottom: 2px dashed var(--line);
      padding-bottom: 10px;
    }
    .chip {
      background: var(--gold);
      color: #3a2c18;
      font-weight: 800;
      font-size: 13px;
      border-radius: 999px;
      padding: 3px 14px;
    }
    .hd h2 {
      margin: 0;
      font-size: 22px;
      font-weight: 900;
      color: var(--can);
    }
    .explain {
      font-size: 16px;
      color: var(--muted);
      font-weight: 600;
      line-height: 1.65;
      margin: 0;
    }
    body.teacher .explain { display: none !important; }
    .kidbox {
      min-height: 195px;
      border-radius: 18px;
      background: linear-gradient(180deg, #d6ecff, #fff6dc 75%);
      border: 2px solid var(--line);
      padding: 14px;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      position: relative;
      overflow: hidden;
    }
    :root[data-theme="dark"] .kidbox {
      background: linear-gradient(180deg, #27405f, #3d3a2b 75%);
    }
    .concept-grid {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      justify-content: center;
      width: 100%;
    }
    .concept-btn {
      padding: 10px 16px;
      border-radius: 14px;
      border: 2px solid var(--verb);
      background: var(--verb-bg);
      color: var(--verb);
      font-weight: 800;
      font-size: 15px;
      display: flex;
      align-items: center;
      gap: 8px;
      transition: all 0.2s;
    }
    .concept-btn.active {
      background: var(--verb);
      color: #fff;
      transform: scale(1.05);
    }
    .sent-banner {
      width: 100%;
      padding: 12px 16px;
      border-radius: 14px;
      background: var(--paper2);
      border: 2px solid var(--line);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      font-weight: 800;
      font-size: 17px;
    }
    .spk {
      border: 2px solid var(--verb);
      background: var(--verb-bg);
      color: var(--verb);
      width: 42px;
      height: 42px;
      border-radius: 50%;
      display: grid;
      place-items: center;
      flex-shrink: 0;
    }
    /* Lift-the-flap */
    .opts { display: flex; flex-direction: column; gap: 8px; }
    .opt {
      border: 2px solid var(--line);
      background: rgba(255, 255, 255, 0.45);
      border-radius: 14px;
      padding: 10px 14px;
      font-weight: 800;
      font-size: 16px;
      text-align: right;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      transition: 0.15s;
    }
    :root[data-theme="dark"] .opt { background: rgba(255, 255, 255, 0.06); }
    .opt.picked { border-color: var(--verb); background: var(--verb-bg); }
    .opt.right { border-color: var(--can); background: var(--can-bg); color: var(--can); }
    .opt.wrong { border-color: var(--cant); background: var(--cant-bg); color: var(--cant); }
    .reveal {
      position: relative;
      min-height: 110px;
      perspective: 700px;
      margin-top: 4px;
    }
    .ans {
      border-radius: 14px;
      background: var(--paper2);
      border: 2px dashed var(--gold);
      padding: 12px 16px;
      font-size: 15px;
      font-weight: 700;
      line-height: 1.55;
    }
    .flap {
      position: absolute;
      inset: 0;
      width: 100%;
      border-radius: 14px;
      border: 2px solid var(--line);
      transform-origin: 50% 0;
      transition: transform 0.8s cubic-bezier(0.4, 0.1, 0.2, 1);
      backface-visibility: hidden;
      background: linear-gradient(180deg, #f9e9b8, #f0d58b);
      color: #5b4310;
      font-weight: 800;
      font-size: 17px;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 10px;
      box-shadow: 0 8px 14px -6px rgba(0, 0, 0, 0.45);
    }
    :root[data-theme="dark"] .flap {
      background: linear-gradient(180deg, #6b5a2b, #51431f);
      color: #fbeab5;
    }
    .flap:disabled { opacity: 0.65; cursor: not-allowed; }
    .reveal.open .flap { transform: rotateX(178deg); pointer-events: none; }
    .nav {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 14px;
      padding: 10px 16px;
      color: #fff6e0;
    }
    .nb {
      height: 42px;
      padding: 0 18px;
      border-radius: 14px;
      border: 1px solid rgba(255, 255, 255, 0.2);
      background: rgba(0, 0, 0, 0.35);
      color: #fff6e0;
      font-weight: 800;
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .nb:disabled { opacity: 0.35; cursor: default; }
    .dots { display: flex; gap: 7px; align-items: center; }
    .dots i {
      width: 9px;
      height: 9px;
      border-radius: 9px;
      background: rgba(255, 255, 255, 0.3);
      transition: 0.25s;
      display: inline-block;
    }
    .dots i.on { width: 26px; background: var(--gold); }
  </style>
</head>
<body>
  <div class="app">
    <header class="top">
      <div class="brand">الكتاب الحي <small>${escapeHtml(blueprint.domainName)} · ${escapeHtml(blueprint.lessonTitle)}</small></div>
      <div class="tools">
        <button class="ib" id="bSound" title="الصوت">🔊</button>
        <button class="ib" id="bTheme" title="الوضع الليلي">🌙</button>
        <button class="ib" id="bTeacher" title="وضع المعلم (السبورة)">🖥️</button>
        <button class="ib" id="bFull" title="ملء الشاشة">⛶</button>
      </div>
    </header>

    <main class="stage">
      <div class="book-frame">
        <div class="page-sheet" id="pageHost"></div>
      </div>
    </main>

    <footer class="nav">
      <button class="nb" id="bPrev">→ السابق</button>
      <div id="pgLabel" style="font-weight:800;font-size:14px;">الصفحة 1 / 4</div>
      <div class="dots" id="dots"></div>
      <button class="nb" id="bNext">التالي ←</button>
    </footer>
  </div>

  <script>
    const BLUEPRINT = ${serializedBlueprint};
    let curPage = 0;
    let muted = false;
    let actx = null;

    function ctx() {
      if (!actx) {
        try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {}
      }
      if (actx && actx.state === 'suspended') actx.resume();
      return actx;
    }

    const SFX = {
      tone(freq, dur = 0.12, type = 'sine', vol = 0.12, when = 0) {
        if (muted) return;
        const c = ctx(); if (!c) return;
        const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + when;
        o.type = type; o.frequency.value = freq;
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(vol, t + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        o.connect(g); g.connect(c.destination);
        o.start(t); o.stop(t + dur + 0.02);
      },
      tap() { this.tone(640, 0.07, 'triangle', 0.1); },
      good() { this.tone(660, 0.16, 'sine', 0.13); this.tone(880, 0.22, 'sine', 0.13, 0.12); },
      bad() { this.tone(240, 0.22, 'triangle', 0.12); this.tone(190, 0.26, 'triangle', 0.1, 0.12); },
      lift() { this.tone(420, 0.12, 'sine', 0.08); this.tone(560, 0.14, 'sine', 0.08, 0.08); }
    };

    function speak(text) {
      if (muted || !('speechSynthesis' in window)) return;
      try {
        speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.lang = /[a-zA-Z]/.test(text) ? 'en-US' : 'ar-SA';
        u.rate = 0.9;
        speechSynthesis.speak(u);
      } catch (e) {}
    }

    function renderBookIllustration(activeNodeIdx = 0) {
      const node = BLUEPRINT.nodes[activeNodeIdx] || BLUEPRINT.nodes[0];
      const colors = ['#1f8b4c', '#2a69cf', '#8447c2', '#e0a526', '#d9372b'];
      const col = colors[activeNodeIdx % colors.length];
      return \`
        <svg viewBox="0 0 520 180" style="width:100%;max-height:175px;overflow:visible">
          <defs>
            <radialGradient id="glowG" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stop-color="\${col}" stop-opacity="0.32"/>
              <stop offset="100%" stop-color="\${col}" stop-opacity="0"/>
            </radialGradient>
          </defs>
          <ellipse cx="260" cy="95" rx="190" ry="75" fill="url(#glowG)"/>
          <!-- Interactive Visual Diagram Cards inside SVG -->
          \${BLUEPRINT.nodes.map((n, idx) => {
            const x = 65 + idx * (390 / Math.max(1, BLUEPRINT.nodes.length - 1));
            const y = idx % 2 === 0 ? 65 : 115;
            const isSel = idx === activeNodeIdx;
            return \`
              <line x1="260" y1="90" x2="\${x}" y2="\${y}" stroke="\${isSel ? col : '#b89f72'}" stroke-width="\${isSel ? 3.5 : 2}" stroke-dasharray="\${isSel ? 'none' : '5,5'}"/>
              <g transform="translate(\${x}, \${y})" style="cursor:pointer" onclick="window.selectConceptNode(\${idx})">
                <rect x="-56" y="-24" width="112" height="48" rx="14" fill="\${isSel ? col : '#fff6dc'}" stroke="\${col}" stroke-width="2.5"/>
                <text y="5" text-anchor="middle" fill="\${isSel ? '#ffffff' : '#3a2c18'}" font-weight="800" font-size="12">\${n.label.slice(0, 16)}</text>
              </g>
            \`;
          }).join('')}
        </svg>
      \`;
    }

    let selectedNodeIndex = 0;
    window.selectConceptNode = function(idx) {
      selectedNodeIndex = idx;
      SFX.tap();
      const n = BLUEPRINT.nodes[idx];
      if (n) speak(n.label + '. ' + n.description);
      renderCurrentPage();
    };

    function renderCurrentPage() {
      const host = document.getElementById('pageHost');
      const totalPages = 4;
      document.getElementById('pgLabel').textContent = 'الصفحة ' + (curPage + 1) + ' / ' + totalPages;
      document.getElementById('bPrev').disabled = curPage === 0;
      document.getElementById('bNext').disabled = curPage === totalPages - 1;
      document.getElementById('dots').innerHTML = Array.from({ length: totalPages }, (_, i) => \`<i class="\${i === curPage ? 'on' : ''}"></i>\`).join('');

      if (curPage === 0) {
        const activeNode = BLUEPRINT.nodes[selectedNodeIndex] || BLUEPRINT.nodes[0];
        host.innerHTML = \`
          <div class="hd">
            <span class="chip">\${BLUEPRINT.domainName}</span>
            <h2>\${BLUEPRINT.lessonTitle}</h2>
          </div>
          <p class="explain">\${BLUEPRINT.coreEntity.description}</p>
          <div class="kidbox">
            \${renderBookIllustration(selectedNodeIndex)}
          </div>
          <div class="concept-grid">
            \${BLUEPRINT.nodes.map((n, i) => \`
              <button class="concept-btn \${i === selectedNodeIndex ? 'active' : ''}" onclick="window.selectConceptNode(\${i})">
                <span>\${i + 1}. \${n.label}</span>
              </button>
            \`).join('')}
          </div>
          <div class="sent-banner">
            <div>
              <div style="font-size:13px;color:var(--muted);">\${activeNode.label}</div>
              <div>\${activeNode.description}</div>
            </div>
            <button class="spk" onclick="speak('\${activeNode.description.replace(/'/g, '')}')" title="استمع للشرح">🔊</button>
          </div>
        \`;
      } else if (curPage === 1) {
        const steps = BLUEPRINT.variable.steps || [];
        const curStep = steps[selectedNodeIndex % Math.max(1, steps.length)] || steps[0] || { statement: BLUEPRINT.lessonTitle, description: '' };
        host.innerHTML = \`
          <div class="hd">
            <span class="chip">متحكم السبب والنتيجة</span>
            <h2>\${BLUEPRINT.variable.label}</h2>
          </div>
          <p class="explain">اختر الحالة لمشاهدة كيف تتغير النتيجة العلمية أو اللغوية فوراً:</p>
          <div class="kidbox">
            \${renderBookIllustration(selectedNodeIndex % BLUEPRINT.nodes.length)}
          </div>
          <div class="concept-grid">
            \${steps.map((st, idx) => \`
              <button class="concept-btn \${(selectedNodeIndex % steps.length) === idx ? 'active' : ''}" onclick="window.selectConceptNode(\${idx})">
                <span>الحالة \${st.value}: \${st.statement.slice(0, 28)}</span>
              </button>
            \`).join('')}
          </div>
          <div class="sent-banner">
            <div>
              <div style="color:var(--can);">\${curStep.statement}</div>
              <div style="font-size:14px;color:var(--muted);margin-top:4px;">\${curStep.description}</div>
            </div>
            <button class="spk" onclick="speak('\${curStep.statement.replace(/'/g, '')}')">🔊</button>
          </div>
        \`;
      } else if (curPage === 2) {
        const pred = BLUEPRINT.prediction;
        host.innerHTML = \`
          <div class="hd">
            <span class="chip">توقّع ثم اكشف</span>
            <h2>تحدي كشف الخطأ الشائع</h2>
          </div>
          <p class="explain">اختر توقعك أولاً، ثم ارفع اللسان الورقي لتكتشف الإجابة الصحيحة:</p>
          <div style="font-weight:900;font-size:19px;">\${pred.question}</div>
          <div class="opts" id="predOpts">
            \${pred.options.map((o, idx) => \`
              <button class="opt" onclick="window.pickOption(\${idx})" id="optBtn_\${idx}">
                <span>\${o.text}</span>
                <span class="mk" id="optMk_\${idx}"></span>
              </button>
            \`).join('')}
          </div>
          <div class="reveal" id="flapReveal">
            <div class="ans" id="flapAns">
              <div style="color:var(--can);margin-bottom:4px;">✅ \${pred.correctExplanation}</div>
              <div style="color:var(--muted);font-size:14px;">\${pred.flapSecretNote}</div>
            </div>
            <button class="flap" id="flapBtn" disabled onclick="window.liftFlap()">
              <span>⬆️ اختر توقعك أولاً ثم ارفع اللسان</span>
            </button>
          </div>
        \`;
      } else {
        host.innerHTML = \`
          <div class="hd">
            <span class="chip">خلاصة الدرس وبوصلة الإتقان</span>
            <h2>ملخص: \${BLUEPRINT.lessonTitle}</h2>
          </div>
          <div class="kidbox">
            \${renderBookIllustration(0)}
          </div>
          <div class="ans">
            <div style="font-weight:900;margin-bottom:6px;">📌 القاعدة الذهبية للدرس:</div>
            <div>\${BLUEPRINT.prediction.flapSecretNote}</div>
          </div>
          <button class="nb" style="align-self:center;background:var(--verb);color:#fff;" onclick="curPage=0;SFX.tap();renderCurrentPage();">
            🔄 إعادة قراءة الكتاب من البداية
          </button>
        \`;
      }
    }

    let pickedOpt = null;
    window.pickOption = function(idx) {
      SFX.tap();
      pickedOpt = idx;
      BLUEPRINT.prediction.options.forEach((_, i) => {
        const b = document.getElementById('optBtn_' + i);
        if (b) b.classList.toggle('picked', i === idx);
      });
      const flapBtn = document.getElementById('flapBtn');
      if (flapBtn) {
        flapBtn.disabled = false;
        flapBtn.innerHTML = '<span>⬆️ ارفع اللسان لترى الإجابة!</span>';
      }
    };

    window.liftFlap = function() {
      if (pickedOpt === null) return;
      SFX.lift();
      const reveal = document.getElementById('flapReveal');
      if (reveal) reveal.classList.add('open');
      const opt = BLUEPRINT.prediction.options[pickedOpt];
      BLUEPRINT.prediction.options.forEach((o, i) => {
        const b = document.getElementById('optBtn_' + i);
        const mk = document.getElementById('optMk_' + i);
        if (!b) return;
        b.disabled = true;
        b.classList.remove('picked');
        if (o.isCorrect) { b.classList.add('right'); if (mk) mk.textContent = '✓'; }
        else if (i === pickedOpt) { b.classList.add('wrong'); if (mk) mk.textContent = '✗'; }
      });
      setTimeout(() => opt && opt.isCorrect ? SFX.good() : SFX.bad(), 350);
    };

    document.getElementById('bPrev').onclick = () => { if (curPage > 0) { curPage--; SFX.tap(); renderCurrentPage(); } };
    document.getElementById('bNext').onclick = () => { if (curPage < 3) { curPage++; SFX.tap(); renderCurrentPage(); } };
    document.getElementById('bSound').onclick = function() { muted = !muted; this.textContent = muted ? '🔇' : '🔊'; };
    document.getElementById('bTheme').onclick = function() {
      const dark = document.documentElement.getAttribute('data-theme') === 'dark';
      if (dark) document.documentElement.removeAttribute('data-theme');
      else document.documentElement.setAttribute('data-theme', 'dark');
    };
    document.getElementById('bTeacher').onclick = function() {
      document.body.classList.toggle('teacher');
      this.classList.toggle('on');
    };
    document.getElementById('bFull').onclick = () => {
      if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
      else document.exitFullscreen?.().catch(() => {});
    };

    renderCurrentPage();
  </script>
</body>
</html>`;
}

function escapeHtml(str: string): string {
  if (!str) return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
