/* ==========================================================================
   WEGHA · Project Presentation — controller
   Builds member slides, drives navigation, effects and the ambient canvas.
   ========================================================================== */
(function () {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const pad = n => String(n).padStart(2, '0');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const deck = $('#deck');
  const stage = $('#stage');
  const thanksSlide = $('.s-thanks');

  /* ------------------------------------------------------------------ data */
  const MEMBERS = [
    {
      slot: '01', name: 'Ismail Ahmed Becher', short: 'Ismail', id: '4241627',
      role: 'Team Lead & System Architecture', accent: '#27d7e8',
      photo: '../CryptoVault_AI/assets/team/ismail-ahmed-becher.jpeg',
      tags: ['Architecture', 'Integration', 'Release'],
      quote: 'If it ships, it ships verified.',
      contributions: [
        'Defined the three-layer architecture: presentation shell, crypto engines, and a stateless Node REST API.',
        'Unified seven views into one guarded single-page workspace with shared navigation and theme state.',
        'Owned the REST contract for crypto, hashing, analysis, tests, health, and key generation.',
        'Ran the final end-to-end verification and prepared the repository for delivery.'
      ],
      modules: ['server.js', 'app.js', 'shell.js'],
      metric: { value: '8', label: 'API endpoints unified' },
      notesId: 'قدّم إسماعيل كقائد الفريق ومهندس النظام. هو اللي حدد الطبقات التلاتة وربط السبع صفحات في واجهة واحدة، ومسك عقد الـ API. اذكر إنه عمل المراجعة النهائية قبل التسليم.',
      notesWork: 'شرح النقطة الأولى: الفصل بين الواجهة والمحركات والباك-إند. بعدها الربط بين الصفحات، ثم الـ endpoints الثمانية. اختم بأن التسليم النهائي كان بعد تشغيل كل الاختبارات.'
    },
    {
      slot: '02', name: 'Mohamed Ashraf Fouad', short: 'Mohamed Ashraf', id: '4241545',
      role: 'Classical Cipher Engineering', accent: '#f5b942',
      photo: '../CryptoVault_AI/assets/team/mohamed-ashraf-fouad.png',
      tags: ['Substitution', 'Transposition', 'Matrices'],
      quote: 'A cipher is only learned when you can trace it.',
      contributions: [
        'Built the substitution and transposition engines behind every classical lab.',
        'Implemented Playfair 5×5 and Hill 2×2 / 3×3 matrix logic, including modular inverses.',
        'Added round-trip validation and edge cases: double letters, padding, and singular matrices.',
        'Wired lecture examples into one-click verified presets.'
      ],
      modules: ['classical.js', 'app.js'],
      metric: { value: '18', label: 'classical schemes' },
      notesId: 'محمد أشرف مسؤول عن محركات التشفير الكلاسيكي. عرّفه كأحد أكتر الناس اللي اشتغلوا على الرياضيات: Playfair وHill والمصفوفات. اسأله لو حابب يشرح لي الحالات الخاصة.',
      notesWork: 'التغطية 18 خوارزمية. النقطة المهمة إن كل خوارزمية بتتعمل round-trip: تشفير ثم فك تشفير وترجع النص الأصلي. والحالات السلبية زي المصفوفة المفردة مرفوضة صح.'
    },
    {
      slot: '03', name: 'Fares Ahmed Adel', short: 'Fares', id: '4241131',
      role: 'Cryptography Labs', accent: '#38e0a5',
      photo: '../CryptoVault_AI/assets/team/fares-ahmed-adel.png',
      tags: ['Kasiski', 'Affine', 'Feedback'],
      quote: 'Give the learner a lever, not a lecture.',
      contributions: [
        'Translated study-guide examples into interactive, step-by-step labs.',
        'Built Kasiski and index-of-coincidence analysis helpers, plus all 26 Caesar previews.',
        'Added live input validation so mistakes are explained instead of hidden.',
        'Tuned the demonstration flow for both classroom and self-study use.'
      ],
      modules: ['classical.js', 'app.js', 'tests.js'],
      metric: { value: '24', label: 'lecture vectors covered' },
      notesId: 'فارس مسؤول عن تحويل أمثلة الـ study guide لتجارب تفاعلية. هو اللي ظبط تحليل Kasiski والـ IC، والـ 26 Caesar previews. ركّز على إن كل مثال في المحاضرة موجود كزر جاهز.',
      notesWork: 'النقاط الأربعة: الأمثلة التفاعلية، أدوات التحليل، التحقق من المدخلات، وتجربة العرض. اختم بأن التغطية 24 vector من المحاضرات، ودي اللي بتخلي المشروع مطابق للمنهج.'
    },
    {
      slot: '04', name: 'Mohamed Mahmoud Elgawiesh', short: 'Mohamed Mahmoud', id: '4241177',
      role: 'Modern Cryptography', accent: '#9b8cff',
      photo: '../CryptoVault_AI/assets/team/mohamed-mahmoud-elgawiesh.png',
      tags: ['DES', 'AES', 'RSA'],
      quote: 'Modern crypto should be opened, not just trusted.',
      contributions: [
        'Implemented DES, 2DES and 3DES with a full 16-round Feistel trace.',
        'Built AES-128 / 256 and BigInt RSA for teaching-grade transparency.',
        'Authored the P-Box, S-Box, XOR, shift, swap and split visualizers.',
        'Delivered SHA-1 / 256 / 512 hashing with an avalanche-effect comparator.'
      ],
      modules: ['modern.js', 'app.js'],
      metric: { value: '6', label: 'modern primitives' },
      notesId: 'محمد محمود مسؤول عن التشفير الحديث. هو اللي فتح الـ DES لعرض 16 round، وبنى AES وRSA والـ hashing. أكد إن الهدف تعليمي: نشوف البتات والـ rounds مش بس النتيجة.',
      notesWork: 'اشرح DES trace كمثال: كل round بيتعرض فيه L وR والمفتاح الفرعي. بعدها AES وRSA، وأخيراً الـ avalanche analyzer اللي بيثبت إن تغيير حرف بيغيّر حوالي نصف البتات.'
    },
    {
      slot: '05', name: 'Mohamed Refaat Khafagy', short: 'Mohamed Refaat', id: '4241567',
      role: 'Verification & Testing', accent: '#ff6b85',
      photo: '../CryptoVault_AI/assets/team/mohamed-refaat-khafagy.jpeg',
      tags: ['NIST', 'Negative tests', 'Timing'],
      quote: 'Trust the suite, not the demo.',
      contributions: [
        'Authored the 24-case automated verification suite.',
        'Encoded negative tests: wrong key, tampered payload, singular matrix, invalid modulus.',
        'Checked outputs against FIPS / NIST and lecture vectors.',
        'Built the pass/fail report with per-case timing.'
      ],
      modules: ['tests.js', 'app.js'],
      metric: { value: '24/24', label: 'green on release' },
      notesId: 'محمد رفعت مسؤول عن التحقق والاختبارات. عرّفه بأنه صاحب الـ 24 test case. المهم إن الاختبارات مش كلها happy path: فيه حالات سلبية بتثبت إن النظام بيرفض الغلط.',
      notesWork: 'اشرح الفرق بين اختبار إيجابي وسلبي. مثال: مفتاح غلط لازم يرفض، والتلاعب في الـ ciphertext لازم يكشفه الـ GCM tag. اختم بإن كل الإصدارات لازم تعدي 24/24.'
    },
    {
      slot: '06', name: 'Haitham Hamed', short: 'Haitham', id: '4231522',
      role: 'Security Operations', accent: '#27d7e8',
      photo: '../CryptoVault_AI/assets/team/haitham-hamed.png',
      tags: ['KDF', 'HMAC', 'Audit'],
      quote: 'Security is a property of the whole path.',
      contributions: [
        'Hardened backend flows with scrypt key derivation and AES-GCM authentication.',
        'Added encrypt-then-MAC with timing-safe tag comparison for the CBC path.',
        'Built health and readiness reporting alongside a sanitised audit history.',
        'Documented threat-analysis and security-readiness findings.'
      ],
      modules: ['server.js', 'ai-engine.js'],
      metric: { value: '0', label: 'secrets written to logs' },
      notesId: 'هيثم مسؤول عن أمن المسار ككل. هو اللي ظبط scrypt وGCM والـ encrypt-then-MAC والـ timingSafeEqual. وأهم رقم: صفر أسرار أو مفاتيح خاصة بتتكتب في الـ audit log.',
      notesWork: 'اشرح كل ممارسة في سطر: اشتقاق المفتاح، مصادقة الرسالة، مقارنة آمنة زمنياً، وسجل تدقيق منزّه. وضّح إن المفتاح الخاص للـ RSA مابيتحفظش على السيرفر.'
    },
    {
      slot: '07', name: 'Mahmoud Mohamed Elshafey', short: 'Mahmoud', id: '4241392',
      role: 'UI/UX & Product Design', accent: '#f5b942',
      photo: '../CryptoVault_AI/assets/team/mahmoud-mohamed-elshafey.jpeg',
      tags: ['Design system', 'Responsive', 'Motion'],
      quote: 'The interface is part of the explanation.',
      contributions: [
        'Designed the glassmorphism system with semantic light and dark tokens.',
        'Built the responsive icon rail and the motion layer with reduced-motion fallbacks.',
        'Shaped the analytics dashboard, visual hierarchy and focus states.',
        'Owned accessibility, typography and visual consistency across seven views.'
      ],
      modules: ['style.css', 'theme.css', 'motion.js'],
      metric: { value: '2', label: 'themes · 3 breakpoints' },
      notesId: 'محمود مسؤول عن الواجهة وتجربة المستخدم. هو اللي بنى نظام التصميم والوضعين الفاتح والغامق، والـ motion layer اللي بتحترم reduced-motion. ركّز إن التصميم مش شكل بس، ده جزء من الشرح.',
      notesWork: 'اشرح نظام الـ tokens وليه بيخلي الوضعين متسقين. بعدها الـ responsive rail والحركة، وأخيراً الـ analytics وstates الوصول. الرقم: وضعين و3 breakpoints بدون أي CSS framework.'
    }
  ];

  /* --------------------------------------------------------- build visuals */
  function buildWheel() {
    const outer = $('#wheelOuter'), inner = $('#wheelInner');
    if (!outer || !inner) return;
    const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const make = (ring, radius, offset) => {
      for (let i = 0; i < 26; i++) {
        const span = document.createElement('span');
        span.textContent = letters[i];
        span.style.transform = 'rotate(' + (i * (360 / 26) + offset) + 'deg) translateY(-' + radius + 'px)';
        ring.appendChild(span);
      }
    };
    make(outer, 236, 0);
    make(inner, 180, 6.9);
  }

  function buildPlayfair() {
    const grid = $('#playfairGrid');
    if (!grid) return;
    const keyword = 'MONARCHY';
    const kwSet = new Set(keyword.split(''));
    const seen = new Set();
    const cells = [];
    const push = ch => {
      if (ch === 'J') return;
      if (seen.has(ch)) return;
      seen.add(ch); cells.push(ch);
    };
    keyword.split('').forEach(push);
    'ABCDEFGHIKLMNOPQRSTUVWXYZ'.split('').forEach(push);
    cells.slice(0, 25).forEach((ch, i) => {
      const d = document.createElement('div');
      d.className = 'pf-cell' + (kwSet.has(ch) ? ' kw' : '');
      d.style.setProperty('--i', i);
      d.textContent = ch === 'I' ? 'I/J' : ch;
      grid.appendChild(d);
    });
  }

  function buildAes() {
    const grid = $('#aesGrid');
    if (!grid) return;
    const bytes = ['3F', '2A', 'C1', '88', 'D4', '6B', '0E', '55', '9A', 'F2', '17', 'B3', '61', 'CC', '8D', '24'];
    bytes.forEach((b, i) => {
      const d = document.createElement('div');
      d.className = 'aes-cell';
      d.style.setProperty('--i', i);
      d.textContent = b;
      grid.appendChild(d);
    });
  }

  function buildTicks() {
    const wrap = $('#desTicks');
    if (!wrap) return;
    for (let i = 0; i < 16; i++) {
      const d = document.createElement('span');
      d.className = 'tick';
      d.style.setProperty('--i', i);
      wrap.appendChild(d);
    }
  }

  function buildVerifyDots() {
    const wrap = $('#verifyDots');
    if (!wrap) return;
    for (let i = 0; i < 24; i++) {
      const d = document.createElement('span');
      d.className = 'vdot';
      d.style.setProperty('--i', i);
      wrap.appendChild(d);
    }
  }

  /* ------------------------------------------------------- build members */
  const memberSlides = [];

  function nameSpans(name) {
    return name.split(' ').map(word =>
      '<span class="word">' + Array.from(word).map((ch, i) =>
        '<span class="ch" style="--i:' + i + '">' + ch + '</span>'
      ).join('') + '</span>'
    ).join(' ');
  }

  function identitySlide(m) {
    const el = document.createElement('section');
    el.className = 'slide member-id';
    el.style.setProperty('--ac', m.accent);
    el.dataset.accent = m.accent;
    el.dataset.title = m.name;
    el.dataset.section = 'PROFILE ' + m.slot;
    el.dataset.notes = m.notesId;
    el.innerHTML =
      '<div class="m-ghost">' + m.slot + '</div>' +
      '<div class="member-grid">' +
        '<div class="portrait-wrap">' +
          '<div class="portrait-frame"><img src="' + m.photo + '" alt="' + m.name + '" />' +
            '<span class="portrait-scan"></span></div>' +
          '<div class="portrait-label"><span>' + m.slot + '</span><b>' + m.role + '</b></div>' +
        '</div>' +
        '<div class="member-copy">' +
          '<div class="kicker reveal" style="--d:120ms">TEAM PROFILE · ' + m.slot + ' / 07</div>' +
          '<h1 class="member-name">' + nameSpans(m.name) + '</h1>' +
          '<div class="member-role reveal" style="--d:420ms">' + m.role + '</div>' +
          '<div class="member-meta reveal" style="--d:500ms">' +
            '<span class="id-chip">ID ' + m.id + '</span>' +
            '<span>Computer Security &amp; Cryptography</span>' +
          '</div>' +
          '<p class="member-quote reveal" style="--d:580ms">“' + m.quote + '”</p>' +
          '<div class="tagrow reveal" style="--d:660ms">' +
            m.tags.map(t => '<span class="tag">' + t + '</span>').join('') +
          '</div>' +
        '</div>' +
      '</div>';
    return el;
  }

  function workSlide(m) {
    const el = document.createElement('section');
    el.className = 'slide member-work';
    el.style.setProperty('--ac', m.accent);
    el.dataset.accent = m.accent;
    el.dataset.title = m.name + ' — Contribution';
    el.dataset.section = 'CONTRIBUTION ' + m.slot;
    el.dataset.notes = m.notesWork;
    const icons = ['◈', '⚙', '✦', '◎'];
    el.innerHTML =
      '<header class="s-head compact">' +
        '<span class="kicker">CONTRIBUTION · ' + m.slot + ' / 07</span>' +
        '<h2 class="s-title work-title">' + m.short + '’s <span>contribution</span></h2>' +
        '<p class="s-lead">' + m.role + '</p>' +
      '</header>' +
      '<div class="work-grid">' +
        '<ul class="work-list">' +
          m.contributions.map((c, i) =>
            '<li class="reveal" style="--d:' + (120 + i * 90) + 'ms">' +
              '<span class="w-ico">' + (icons[i] || '•') + '</span><p>' + c + '</p></li>'
          ).join('') +
        '</ul>' +
        '<aside class="work-side">' +
          '<div class="metric-card reveal" style="--d:180ms">' +
            '<span class="metric-value">' + m.metric.value + '</span>' +
            '<span class="metric-label">' + m.metric.label + '</span></div>' +
          '<div class="side-block reveal" style="--d:280ms">' +
            '<div class="side-label">FOCUS MODULES</div>' +
            '<div class="tagrow">' + m.modules.map(x => '<span class="tag mono">' + x + '</span>').join('') + '</div>' +
          '</div>' +
          '<div class="terminal reveal" style="--d:380ms">' +
            '<div class="term-bar"><i></i><i></i><i></i><span>' + m.modules[0] + '</span></div>' +
            '<pre>owner  : ' + m.name + '\nrole   : ' + m.role + '\nstatus : verified\nmetric : ' + m.metric.value + ' ' + m.metric.label + '</pre>' +
          '</div>' +
        '</aside>' +
      '</div>';
    return el;
  }

  function buildMembers() {
    MEMBERS.forEach(m => {
      const a = identitySlide(m);
      const b = workSlide(m);
      memberSlides.push(a, b);
      deck.insertBefore(a, thanksSlide);
      deck.insertBefore(b, thanksSlide);
    });
  }

  function buildTeam() {
    const row = $('#teamRow');
    if (!row) return;
    MEMBERS.forEach((m, i) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'team-card reveal';
      card.style.setProperty('--d', (120 + i * 70) + 'ms');
      card.dataset.member = String(i);
      card.innerHTML =
        '<span class="tc-slot">' + m.slot + '</span>' +
        '<img src="' + m.photo + '" alt="' + m.name + '" loading="lazy" />' +
        '<strong>' + m.name + '</strong>' +
        '<span class="tc-role">' + m.role + '</span>' +
        '<span class="tc-arrow">→</span>';
      row.appendChild(card);
    });
  }

  function buildThanksTeam() {
    const wrap = $('#thanksTeam');
    if (!wrap) return;
    wrap.innerHTML = MEMBERS.map(m => '<span>' + m.short + '</span>').join('');
  }

  buildWheel();
  buildPlayfair();
  buildAes();
  buildTicks();
  buildVerifyDots();
  buildMembers();
  buildTeam();
  buildThanksTeam();

  /* ------------------------------------------------------------- slides */
  const slides = $$('.slide', deck);
  const total = slides.length;
  let current = -1;

  const memberIndex = new Map();
  MEMBERS.forEach((m, i) => memberIndex.set(i, slides.indexOf(memberSlides[i * 2])));

  $$('.team-card').forEach(card => {
    card.addEventListener('click', () => {
      const i = Number(card.dataset.member);
      if (memberIndex.has(i)) show(memberIndex.get(i));
    });
  });

  /* ------------------------------------------------------------- helpers */
  function animateCount(el) {
    const target = parseFloat(el.dataset.count || '0');
    const suffix = el.dataset.suffix || '';
    const prefix = el.dataset.prefix || '';
    if (reduce.matches) { el.textContent = prefix + target + suffix; return; }
    const start = performance.now();
    const dur = 950;
    const from = 0;
    function step(now) {
      const p = Math.min(1, (now - start) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = prefix + Math.round(from + (target - from) * eased) + suffix;
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  function scramble(el) {
    const final = el.dataset.scramble || el.textContent;
    if (reduce.matches) { el.textContent = final; return; }
    const glyphs = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&*+<>/';
    const frames = 32;
    let frame = 0;
    if (el._raf) cancelAnimationFrame(el._raf);
    (function tick() {
      frame++;
      const reveal = Math.floor((frame / frames) * final.length);
      let out = '';
      for (let i = 0; i < final.length; i++) {
        const c = final[i];
        if (c === ' ') { out += ' '; continue; }
        out += i < reveal ? c : glyphs[Math.floor(Math.random() * glyphs.length)];
      }
      el.textContent = out;
      if (frame < frames) el._raf = requestAnimationFrame(tick);
      else { el.textContent = final; el._raf = null; }
    })();
  }

  function updateNotes(slide) {
    $('#notesTitle').textContent = pad(current + 1) + ' · ' + (slide.dataset.title || '');
    $('#notesBody').textContent = slide.dataset.notes || 'لا توجد ملاحظات لهذه الشريحة.';
  }

  function updateOverview() {
    $$('.ov-card').forEach(card => {
      card.classList.toggle('current', Number(card.dataset.index) === current);
    });
  }

  function show(index, forcedDir) {
    index = Math.max(0, Math.min(total - 1, index));
    if (index === current) { updateNotes(slides[current]); return; }
    const dir = forcedDir || (index >= current ? 'next' : 'prev');
    stage.dataset.dir = dir;

    if (current >= 0) {
      const out = slides[current];
      out.classList.remove('is-active');
      out.classList.add(dir === 'next' ? 'is-out-next' : 'is-out-prev');
      window.setTimeout(() => out.classList.remove('is-out-next', 'is-out-prev'), 760);
    }

    current = index;
    const slide = slides[current];
    slide.classList.remove('is-out-next', 'is-out-prev');
    void slide.offsetWidth;
    slide.classList.add('is-active');

    $('#sectionLabel').textContent = slide.dataset.section || '';
    $('#slideCounter').textContent = pad(current + 1) + ' / ' + pad(total);
    $('#progressBar').style.width = ((current + 1) / total * 100).toFixed(2) + '%';

    animateCount && $$('[data-count]', slide).forEach(animateCount);
    $$('[data-scramble]', slide).forEach(scramble);

    ambient.setAccent(slide.dataset.accent || '#27d7e8');
    updateNotes(slide);
    updateOverview();

    try { history.replaceState(null, '', '#' + (current + 1)); } catch (e) { /* file:// */ }
  }

  function next() { if (current < total - 1) show(current + 1, 'next'); }
  function prev() { if (current > 0) show(current - 1, 'prev'); }

  /* --------------------------------------------------------- overview UI */
  function buildOverview() {
    const grid = $('#ovGrid');
    if (!grid) return;
    slides.forEach((slide, i) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'ov-card';
      card.dataset.index = String(i);
      card.style.setProperty('--ac', slide.dataset.accent || '#27d7e8');
      card.innerHTML =
        '<span class="ov-num">' + pad(i + 1) + '</span>' +
        '<div class="ov-title">' + (slide.dataset.title || 'Slide ' + (i + 1)) + '</div>' +
        '<div class="ov-sec">' + (slide.dataset.section || '') + '</div>';
      card.addEventListener('click', () => { closeAll(); show(i); });
      grid.appendChild(card);
    });
  }

  function openOverview() { closeAll(); $('#overview').classList.add('open'); updateOverview(); }
  function toggleOverview() { $('#overview').classList.contains('open') ? closeAll() : openOverview(); }
  function toggleNotes() { $('#notes').classList.toggle('open'); }
  function toggleHelp() { closeAll(); $('#help').classList.add('open'); }
  function closeAll() {
    ['#overview', '#notes', '#help'].forEach(s => $(s).classList.remove('open'));
  }

  /* ------------------------------------------------------------ chrome */
  $$('#chrome [data-act]').forEach(btn => {
    btn.addEventListener('click', () => {
      const act = btn.dataset.act;
      if (act === 'notes') toggleNotes();
      else if (act === 'overview') toggleOverview();
      else if (act === 'full') toggleFull();
      else if (act === 'help') toggleHelp();
    });
  });
  $$('[data-close]').forEach(btn => btn.addEventListener('click', closeAll));
  $$('.overlay').forEach(ov => ov.addEventListener('click', e => { if (e.target === ov) closeAll(); }));

  function toggleFull() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }

  /* --------------------------------------------------------- keyboard */
  document.addEventListener('keydown', e => {
    const open = ['#overview', '#notes', '#help'].some(s => $(s).classList.contains('open'));
    if (e.key === 'Escape') { closeAll(); return; }
    if (e.target.matches('input, textarea, select')) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;

    switch (e.key) {
      case 'ArrowRight': case 'PageDown': case ' ': case 'Spacebar':
        e.preventDefault(); next(); break;
      case 'ArrowLeft': case 'PageUp':
        e.preventDefault(); prev(); break;
      case 'Home': e.preventDefault(); show(0, 'prev'); break;
      case 'End': e.preventDefault(); show(total - 1, 'next'); break;
      case 'o': case 'O': e.preventDefault(); toggleOverview(); break;
      case 'n': case 'N': e.preventDefault(); toggleNotes(); break;
      case 'f': case 'F': e.preventDefault(); toggleFull(); break;
      case '?': case 'h': case 'H': e.preventDefault(); toggleHelp(); break;
      case 'Enter': if (open) { e.preventDefault(); closeAll(); } break;
    }
  });

  /* ------------------------------------------------------------- touch */
  let tx = 0, ty = 0;
  document.addEventListener('touchstart', e => {
    tx = e.changedTouches[0].clientX;
    ty = e.changedTouches[0].clientY;
  }, { passive: true });
  document.addEventListener('touchend', e => {
    if ($('#overview').classList.contains('open') || $('#help').classList.contains('open')) return;
    const dx = e.changedTouches[0].clientX - tx;
    const dy = e.changedTouches[0].clientY - ty;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy)) { dx < 0 ? next() : prev(); }
  }, { passive: true });

  /* --------------------------------------------------------- stage scale */
  const W = 1600, H = 900;
  function fit() {
    const s = Math.min(window.innerWidth / W, window.innerHeight / H);
    stage.style.transform = 'scale(' + s + ')';
    stage.style.left = ((window.innerWidth - W * s) / 2) + 'px';
    stage.style.top = ((window.innerHeight - H * s) / 2) + 'px';
  }
  window.addEventListener('resize', fit);
  document.addEventListener('fullscreenchange', () => setTimeout(fit, 60));
  fit();

  /* ------------------------------------------------------- portrait tilt */
  function bindTilt() {
    if (reduce.matches) return;
    $$('.portrait-frame').forEach(frame => {
      frame.addEventListener('mousemove', e => {
        const r = frame.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        frame.style.transform = 'perspective(900px) rotateY(' + (x * 9).toFixed(2) + 'deg) rotateX(' + (-y * 9).toFixed(2) + 'deg) translateZ(0)';
      });
      frame.addEventListener('mouseleave', () => { frame.style.transform = ''; });
    });
  }
  bindTilt();

  /* ----------------------------------------------------------- spotlight */
  if (!reduce.matches) {
    document.addEventListener('pointermove', e => {
      document.documentElement.style.setProperty('--mx', e.clientX + 'px');
      document.documentElement.style.setProperty('--my', e.clientY + 'px');
    }, { passive: true });
  }

  /* ------------------------------------------------------ ambient canvas */
  const ambient = (function () {
    const canvas = $('#ambient');
    if (!canvas) return { setAccent() {} };
    const ctx = canvas.getContext('2d');
    let w = 0, h = 0, dpr = 1, parts = [], rgb = [39, 215, 232];
    const pointer = { x: -9999, y: -9999 };

    function hexToRgb(hex) {
      const v = hex.replace('#', '');
      const n = v.length === 3 ? v.split('').map(c => c + c).join('') : v;
      return [parseInt(n.slice(0, 2), 16), parseInt(n.slice(2, 4), 16), parseInt(n.slice(4, 6), 16)];
    }

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth; h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = w + 'px';
      canvas.style.height = h + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.min(84, Math.max(30, Math.floor((w * h) / 24000)));
      parts = Array.from({ length: count }, () => ({
        x: Math.random() * w, y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.16, vy: (Math.random() - 0.5) * 0.16,
        r: Math.random() * 1.5 + 0.5
      }));
    }

    function draw() {
      ctx.clearRect(0, 0, w, h);
      const c = 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',';
      for (let i = 0; i < parts.length; i++) {
        const p = parts[i];
        p.x += p.vx; p.y += p.vy;
        if (p.x < -20) p.x = w + 20; if (p.x > w + 20) p.x = -20;
        if (p.y < -20) p.y = h + 20; if (p.y > h + 20) p.y = -20;

        const dxm = p.x - pointer.x, dym = p.y - pointer.y;
        const dm = Math.hypot(dxm, dym);
        if (dm < 120) { p.x += (dxm / (dm || 1)) * 0.4; p.y += (dym / (dm || 1)) * 0.4; }

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = c + '0.55)';
        ctx.fill();

        for (let j = i + 1; j < parts.length; j++) {
          const q = parts[j];
          const dx = p.x - q.x, dy = p.y - q.y;
          const d = Math.hypot(dx, dy);
          if (d < 128) {
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            ctx.strokeStyle = c + ((1 - d / 128) * 0.16).toFixed(3) + ')';
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }
      }
      raf = requestAnimationFrame(draw);
    }

    let raf = 0;
    function start() {
      if (reduce.matches) return;
      resize();
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(draw);
    }

    window.addEventListener('resize', () => { if (!reduce.matches) { resize(); } });
    window.addEventListener('pointermove', e => { pointer.x = e.clientX; pointer.y = e.clientY; }, { passive: true });

    start();

    return {
      setAccent(hex) {
        try { rgb = hexToRgb(hex); } catch (e) { /* keep */ }
      }
    };
  })();

  /* --------------------------------------------------------------- init */
  buildOverview();
  const fromHash = /#(\d+)/.exec(location.hash);
  const startIndex = fromHash ? Math.max(0, Math.min(total - 1, Number(fromHash[1]) - 1)) : 0;
  show(startIndex, 'next');
})();
