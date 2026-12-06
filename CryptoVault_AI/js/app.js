/* ==========================================================================
   CryptoVault AI — Main Application Controller
   Connects all 7 Views, Interactive Labs, Visualizations, AI Engine,
   24-Case Automated Test Suite, and 7-Member Team Roster.
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
  // ------------------------------------------------------------------------
  // UTILITIES
  // ------------------------------------------------------------------------
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));

  // Associate the visible .form-label in each group with its control. Several
  // templates render labels without a `for`, which leaves screen readers with
  // unlabeled inputs; this runs once per render and is a no-op afterwards.
  function enhanceFormLabels(root = document) {
    root.querySelectorAll(".form-group").forEach(group => {
      const label = group.querySelector("label.form-label");
      if (!label) return;
      const controls = [...group.querySelectorAll("input:not([type='hidden']), select, textarea")];
      if (!controls.length) return;
      const text = label.textContent.replace(/\s+/g, " ").trim();
      controls.forEach(control => {
        if (control.labels && control.labels.length) return;
        if (control.getAttribute("aria-label") || control.getAttribute("aria-labelledby")) return;
        if (controls.length === 1 && control.id) {
          label.htmlFor = control.id;
        } else if (text) {
          control.setAttribute("aria-label", text);
        }
      });
    });
  }

  let toastTimer = null;
  function showToast(msg) {
    const t = $("toast");
    t.textContent = msg;
    t.classList.toggle("toast-error", /(^|\s)(✕|error|failed|invalid|must|wrong)/i.test(msg));
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("show"), 2600);
  }

  function copyText(text) {
    if (!text) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => showToast("✓ Copied to clipboard")).catch(() => fallbackCopy(text));
    } else {
      fallbackCopy(text);
    }
  }
  function fallbackCopy(text) {
    const ta = document.createElement("textarea");
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    document.body.removeChild(ta);
    showToast("✓ Copied to clipboard");
  }

  // ------------------------------------------------------------------------
  // NAVIGATION & VIEW ROUTING
  // ------------------------------------------------------------------------
  const navBtns = document.querySelectorAll(".nav-btn");
  const views = document.querySelectorAll(".view-section");
  const sidebar = $("sidebar");

  function switchView(viewName, subTab = null) {
    navBtns.forEach(b => {
      const active = b.dataset.view === viewName;
      b.classList.toggle("active", active);
      if (active) b.setAttribute("aria-current", "page");
      else b.removeAttribute("aria-current");
    });
    views.forEach(v => v.classList.toggle("active", v.id === `view-${viewName}`));
    sidebar.classList.remove("open");
    window.scrollTo({ top: 0, behavior: "smooth" });

    if (viewName === "substitution" && subTab) selectSubTab(subTab);
    if (viewName === "transposition" && subTab) selectTransTab(subTab);
    if (viewName === "modern" && subTab) selectModTab(subTab);

    const heading = document.querySelector(`#view-${viewName} .page-title`);
    if (heading) {
      heading.setAttribute("tabindex", "-1");
      heading.focus({ preventScroll: true });
    }
  }

  navBtns.forEach(btn => btn.addEventListener("click", () => switchView(btn.dataset.view)));
  document.querySelector(".nav-btn.active")?.setAttribute("aria-current", "page");
  $("mobileMenuBtn").addEventListener("click", () => sidebar.classList.toggle("open"));
  document.addEventListener("keydown", event => {
    if (event.key === "Escape") sidebar.classList.remove("open");
  });

  // Quick-jump buttons & taxonomy chips
  document.querySelectorAll("[data-jump]").forEach(el => {
    el.addEventListener("click", () => switchView(el.dataset.jump, el.dataset.sub || null));
  });

  // Render Mod-26 Reference Strip
  const alphaStrip = $("alphaRefStrip");
  for (let i = 0; i < 26; i++) {
    const div = document.createElement("div");
    div.className = "alpha-cell";
    div.innerHTML = `<span class="letter">${ClassicalCrypto.ALPHA[i]}</span><span class="num">${i}</span>`;
    alphaStrip.appendChild(div);
  }

  // ========================================================================
  // VIEW 2: CLASSICAL SUBSTITUTION & KASISKI
  // ========================================================================
  const SUB_CONFIGS = {
    caesar: {
      formula: `<span><strong>Caesar Cipher:</strong> Fixed Shift <code>K = 3</code> | Enc: <code>C = (P + 3) mod 26</code> | Dec: <code>P = (C - 3) mod 26</code></span><span class="tag tag-gold">Monoalphabetic</span>`,
      example: { text: "ZEBRA" },
      keysHtml: `<div class="form-group"><label class="form-label">Fixed Key K</label><input type="text" class="form-input" value="3 (Fixed Caesar Shift)" disabled /></div>`
    },
    additive: {
      formula: `<span><strong>Additive Cipher:</strong> Shift by K (0…25) | Enc: <code>C = (P + K) mod 26</code> | Dec: <code>P = (C - K) mod 26</code></span><span class="tag tag-gold">26 Keys</span>`,
      example: { text: "SECURE", k: 15 },
      keysHtml: `<div class="form-group"><label class="form-label">Key K (0 – 25)</label><input type="number" class="form-input" id="subKeyK" value="15" min="0" max="25" /></div>`
    },
    multiplicative: {
      formula: `<span><strong>Multiplicative Cipher:</strong> <code>gcd(K, 26) = 1</code> (12 valid keys; K=13 &amp; evens INVALID) | Enc: <code>C = (P × K) mod 26</code> | Dec: <code>P = (C × K⁻¹) mod 26</code></span><span class="tag tag-cyan">12 Keys</span>`,
      example: { text: "DOG", k: 5 },
      keysHtml: `<div class="form-group"><label class="form-label">Multiplier Key K (Try 5 valid, or 13 to test error handling!)</label><input type="number" class="form-input" id="subKeyK" value="5" min="0" max="25" /></div>`
    },
    affine: {
      formula: `<span><strong>Affine Cipher:</strong> <code>gcd(a, 26) = 1</code>, <code>b ∈ 0…25</code> (312 keys) | Enc: <code>C = (aP + b) mod 26</code> | Dec: <code>P = a⁻¹(C - b) mod 26</code></span><span class="tag tag-cyan">312 Keys</span>`,
      example: { text: "DOG", a: 5, b: 8 },
      keysHtml: `<div class="form-row"><div class="form-group"><label class="form-label">Key a (gcd(a,26)=1)</label><input type="number" class="form-input" id="subKeyA" value="5" /></div><div class="form-group"><label class="form-label">Key b (0 – 25)</label><input type="number" class="form-input" id="subKeyB" value="8" /></div></div>`
    },
    playfair: {
      formula: `<span><strong>Playfair Cipher:</strong> 5×5 Matrix (I/J combined) • Doubles → insert <code>X</code> • Odd end → add <code>Z</code> • Rules: Row / Col / Rectangle</span><span class="tag tag-violet">Polygraphic</span>`,
      example: { text: "INSTRUMENTS", kw: "MONARCHY" },
      keysHtml: `<div class="form-group"><label class="form-label">Keyword (builds 5×5 matrix)</label><input type="text" class="form-input" id="subKeyKw" value="MONARCHY" /></div>`
    },
    hill: {
      formula: `<span><strong>Hill Cipher:</strong> <code>C = K · P mod 26</code> | <code>P = K⁻¹ · C mod 26</code> | Requires <code>gcd(det(K), 26) = 1</code></span><span class="tag tag-violet">Matrix Linear Algebra</span>`,
      example: { text: "GOLD", size: 2 },
      keysHtml: `
        <div class="form-row" style="margin-bottom:8px;">
          <div class="form-group"><label class="form-label">Matrix Size</label>
            <select class="form-select" id="hillSize">
              <option value="2" selected>2 × 2 (Lecture: GOLD, K=[2 3; 3 6])</option>
              <option value="3">3 × 3 (Lecture: ACT, key GYBNQKURP)</option>
            </select>
          </div>
          <div class="form-group" style="flex:0 0 auto;">
            <button class="btn btn-ghost btn-sm" id="hillLoad3x3Btn">Load 3×3 (ACT)</button>
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Key Matrix Entries (mod 26)</label>
          <div class="hill-grid g2" id="hillMatrixInputs"></div>
        </div>`
    },
    vigenere: {
      formula: `<span><strong>Vigenère Cipher:</strong> Repeating Keyword Stream | Enc: <code>Cᵢ = (Pᵢ + kᵢ) mod 26</code> | Dec: <code>Pᵢ = (Cᵢ - kᵢ) mod 26</code></span><span class="tag tag-emerald">Polyalphabetic</span>`,
      example: { text: "ATTACKATDAWN", kw: "LEMON" },
      keysHtml: `<div class="form-group"><label class="form-label">Keyword (Repeats to message length)</label><input type="text" class="form-input" id="subKeyKw" value="LEMON" /></div>`
    },
    autokey: {
      formula: `<span><strong>Autokey Cipher:</strong> Key Stream = <code>(k₁, P₁, P₂, …)</code> (No keyword repetition; decrypted sequentially left-to-right)</span><span class="tag tag-emerald">Polyalphabetic</span>`,
      example: { text: "ATTACKISTODAY", k1: "12" },
      keysHtml: `<div class="form-group"><label class="form-label">Initial Key k₁ (0–25 or Letter A–Z, e.g. 12 = M)</label><input type="text" class="form-input" id="subKeyK1" value="12" /></div>`
    },
    otp: {
      formula: `<span><strong>One-Time Pad (OTP):</strong> Truly Random Key Numbers (Length = Message, Never Reused) | <code>Cᵢ = (Pᵢ + kᵢ) mod 26</code></span><span class="tag tag-gold">Perfect Secrecy</span>`,
      example: { text: "ATTACKNOW", keyStr: "13 7 11 6 5 9 3 19 23" },
      keysHtml: `
        <div class="form-group">
          <label class="form-label">
            <span>Numeric Key Stream (space-separated 0–25) or Letters</span>
            <button class="btn btn-ghost btn-sm" id="otpGenBtn">🎲 Generate Random Key</button>
          </label>
          <input type="text" class="form-input" id="subKeyOtp" value="13 7 11 6 5 9 3 19 23" />
        </div>`
    },
    kasiski: {
      formula: `<span><strong>Kasiski Examination:</strong> Cryptanalysis to find Vigenère key length <code>m</code> from distances between repeated sequences.</span><span class="tag tag-rose">Cryptanalysis</span>`,
      example: { text: "ZICVTWQNGRZGVTWAVZHCQYGLMGJ" },
      keysHtml: `<div class="form-group"><label class="form-label">Minimum Sequence Length</label><input type="number" class="form-input" id="kasiskiMinLen" value="3" min="2" max="5" /></div>`
    }
  };

  let currentSubTab = "caesar";

  function renderHillGrid(size, values = null) {
    const grid = $("hillMatrixInputs");
    if (!grid) return;
    grid.className = `hill-grid g${size}`;
    const defaults = size === 2 ? [2, 3, 3, 6] : [6, 24, 1, 13, 16, 10, 20, 17, 15]; // GYBNQKURP
    const vals = values || defaults;
    grid.innerHTML = vals.map((v, i) => `<input type="number" class="form-input hill-cell" aria-label="Matrix entry ${i + 1}" data-idx="${i}" value="${v}" />`).join("");
  }

  function selectSubTab(tab) {
    currentSubTab = tab;
    document.querySelectorAll("#subPillBar .pill-btn").forEach(b => b.classList.toggle("active", b.dataset.subtab === tab));
    const cfg = SUB_CONFIGS[tab];
    $("subFormulaStrip").innerHTML = cfg.formula;
    $("subKeyContainer").innerHTML = cfg.keysHtml;
    enhanceFormLabels($("subKeyContainer"));
    $("subExtraVisual").innerHTML = "";
    $("subStepsContainer").innerHTML = "";
    $("subOutputBox").className = "output-box";
    $("subOutputBox").textContent = "Click Encrypt / Decrypt (or Load Lecture Example)...";

    const isKasiski = tab === "kasiski";
    $("subInputLabel").textContent = isKasiski ? "Vigenère Ciphertext to Analyze" : "Plaintext / Ciphertext (A–Z)";
    $("subEncryptBtn").textContent = isKasiski ? "🔍 Run Kasiski Analysis" : "🔒 Encrypt";
    $("subDecryptBtn").style.display = isKasiski ? "none" : "inline-flex";
    $("subSwapBtn").style.display = isKasiski ? "none" : "inline-flex";

    if (tab === "hill") {
      renderHillGrid(2);
      $("hillSize").addEventListener("change", (e) => renderHillGrid(parseInt(e.target.value, 10)));
      $("hillLoad3x3Btn").addEventListener("click", () => {
        $("hillSize").value = "3";
        renderHillGrid(3);
        $("subTextInput").value = "ACT";
        runSubstitution("encrypt");
      });
    }
    if (tab === "otp") {
      $("otpGenBtn").addEventListener("click", () => {
        const len = Math.max(4, ClassicalCrypto.cleanAlpha($("subTextInput").value).length || 9);
        $("subKeyOtp").value = ClassicalCrypto.generateOTPKey(len);
        showToast(`Generated ${len}-number random OTP key`);
      });
    }
    loadSubExample(false);
  }

  function loadSubExample(autoRun = true) {
    const cfg = SUB_CONFIGS[currentSubTab].example;
    $("subTextInput").value = cfg.text;
    if (currentSubTab === "additive" || currentSubTab === "multiplicative") $("subKeyK").value = cfg.k;
    if (currentSubTab === "affine") { $("subKeyA").value = cfg.a; $("subKeyB").value = cfg.b; }
    if (currentSubTab === "playfair" || currentSubTab === "vigenere") $("subKeyKw").value = cfg.kw;
    if (currentSubTab === "autokey") $("subKeyK1").value = cfg.k1;
    if (currentSubTab === "otp") $("subKeyOtp").value = cfg.keyStr;
    if (currentSubTab === "hill") { $("hillSize").value = "2"; renderHillGrid(2); }
    if (autoRun) runSubstitution("encrypt");
  }

  function runSubstitution(mode) {
    const text = $("subTextInput").value;
    const outBox = $("subOutputBox");
    const extra = $("subExtraVisual");
    const stepsDiv = $("subStepsContainer");
    outBox.className = "output-box";
    extra.innerHTML = "";
    stepsDiv.innerHTML = "";

    let res;
    if (currentSubTab === "caesar") res = ClassicalCrypto.caesar(text, mode);
    else if (currentSubTab === "additive") res = ClassicalCrypto.additive(text, $("subKeyK").value, mode);
    else if (currentSubTab === "multiplicative") res = ClassicalCrypto.multiplicative(text, $("subKeyK").value, mode);
    else if (currentSubTab === "affine") res = ClassicalCrypto.affine(text, $("subKeyA").value, $("subKeyB").value, mode);
    else if (currentSubTab === "playfair") res = ClassicalCrypto.playfair(text, $("subKeyKw").value, mode);
    else if (currentSubTab === "hill") {
      const sz = parseInt($("hillSize").value, 10);
      const inputs = Array.from(document.querySelectorAll(".hill-cell")).map(el => parseInt(el.value, 10));
      const M = [];
      for (let r = 0; r < sz; r++) M.push(inputs.slice(r * sz, (r + 1) * sz));
      res = ClassicalCrypto.hill(text, M, mode);
    }
    else if (currentSubTab === "vigenere") res = ClassicalCrypto.vigenere(text, $("subKeyKw").value, mode);
    else if (currentSubTab === "autokey") res = ClassicalCrypto.autokey(text, $("subKeyK1").value, mode);
    else if (currentSubTab === "otp") res = ClassicalCrypto.oneTimePad(text, $("subKeyOtp").value, mode);
    else if (currentSubTab === "kasiski") {
      const kas = ClassicalCrypto.kasiskiAnalysis(text, parseInt($("kasiskiMinLen").value, 10) || 3);
      if (kas.error) { outBox.className = "output-box error"; outBox.textContent = "⚠ " + kas.error; return; }
      outBox.textContent = kas.likelyKeyLengths.length
        ? `Likely Key Lengths (m): ${kas.likelyKeyLengths.join(", ")}   |   Overall GCD of Distances: ${kas.overallGcd}`
        : "No repeated n-grams found — try a longer Vigenère ciphertext or lower min length.";
      if (kas.repeats.length) {
        stepsDiv.innerHTML = `
          <h4 style="font-size:0.88rem;color:var(--gold);margin-bottom:8px;">Repeated Sequences &amp; Distances</h4>
          <div class="table-wrap"><table class="data-table">
            <thead><tr><th>Repeated Sequence</th><th>Start Positions (1-indexed)</th><th>Distances</th></tr></thead>
            <tbody>${kas.repeats.map(r => `<tr><td><strong style="color:var(--cyan);">${esc(r.seq)}</strong></td><td>${r.positions.join(", ")}</td><td>${r.distances.join(", ")}</td></tr>`).join("")}</tbody>
          </table></div>`;
      }
      if (kas.rankedFactors.length) {
        extra.innerHTML = `<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;"><span style="font-size:0.78rem;color:var(--text-secondary);">Common Factors:</span>${kas.rankedFactors.map(f => `<span class="tag tag-gold">m = ${f.factor} (${f.count}×)</span>`).join("")}</div>`;
      }
      return;
    }

    if (res.error) {
      outBox.className = "output-box error";
      outBox.textContent = "⚠ " + res.error;
      return;
    }

    outBox.textContent = res.output;

    // Extra Visualizations
    if (currentSubTab === "playfair") {
      const kwSet = new Set(res.meta.kwSet);
      extra.innerHTML = `
        <div style="font-size:0.78rem;color:var(--gold);font-weight:700;">5×5 Playfair Matrix (Keyword: ${esc(res.meta.keyword)} | I/J Shared)</div>
        <div class="matrix-5x5">
          ${res.meta.grid.flat().map(ch => `<div class="matrix-cell ${kwSet.has(ch) ? "kw" : ""}">${ch === "I" ? "I/J" : ch}</div>`).join("")}
        </div>
        <div style="font-size:0.78rem;color:var(--text-secondary);font-family:var(--font-mono);">Prepared Pairs: ${res.meta.pairs.join(" · ")}</div>`;
      stepsDiv.innerHTML = `
        <h4 style="font-size:0.88rem;color:var(--cyan);margin-bottom:6px;">Playfair Pair-by-Pair Trace</h4>
        <div class="table-wrap"><table class="data-table">
          <thead><tr><th>#</th><th>Input Pair</th><th>Rule Applied</th><th>Output Pair</th></tr></thead>
          <tbody>${res.steps.map(s => `<tr><td>${s.idx}</td><td>${s.pair}</td><td><span class="tag tag-gold">${s.rule}</span></td><td style="color:var(--cyan);font-weight:700;">${s.result}</td></tr>`).join("")}</tbody>
        </table></div>`;
      return;
    }

    if (currentSubTab === "hill") {
      const fmtMat = (M) => M.map(r => `[ ${r.map(v => String(v).padStart(2, " ")).join("  ")} ]`).join("<br/>");
      extra.innerHTML = `
        <div style="display:flex;gap:14px;flex-wrap:wrap;font-family:var(--font-mono);font-size:0.8rem;">
          <div class="kpi-card" style="padding:10px 14px;flex:1;">
            <div style="color:var(--gold);margin-bottom:4px;">det(K) mod 26 = ${res.meta.det} | det⁻¹ = ${res.meta.detInv}</div>
            <div style="color:var(--text-secondary);">Inverse Matrix K⁻¹ (mod 26):</div>
            <div style="color:var(--cyan);margin-top:4px;">${fmtMat(res.meta.KInv)}</div>
          </div>
        </div>`;
      stepsDiv.innerHTML = `
        <h4 style="font-size:0.88rem;color:var(--cyan);margin-bottom:6px;">Hill Block Matrix Multiplication Trace</h4>
        <div class="table-wrap"><table class="data-table">
          <thead><tr><th>#</th><th>Block</th><th>Vector</th><th>Matrix Calculation (mod 26)</th><th>Out Vector</th><th>Result</th></tr></thead>
          <tbody>${res.steps.map(s => `<tr><td>${s.idx}</td><td>${s.inBlock}</td><td>${s.inVec}</td><td>${esc(s.calc)}</td><td>${s.outVec}</td><td style="color:var(--cyan);font-weight:700;">${s.outBlock}</td></tr>`).join("")}</tbody>
        </table></div>`;
      return;
    }

    // Standard character-by-character verification table
    if (res.steps && res.steps.length) {
      const shown = res.steps.slice(0, 40);
      stepsDiv.innerHTML = `
        <h4 style="font-size:0.88rem;color:var(--cyan);margin-bottom:6px;">Step-by-Step Mod-26 Verification Table ${res.steps.length > 40 ? "(Showing first 40 letters)" : ""}</h4>
        <div class="table-wrap"><table class="data-table">
          <thead><tr><th>#</th><th>Input</th><th>Num</th><th>Key</th><th>Arithmetic (mod 26)</th><th>Out Num</th><th>Output</th></tr></thead>
          <tbody>${shown.map(s => `<tr><td>${s.idx}</td><td>${s.inChar}</td><td>${s.inNum}</td><td>${esc(s.key)}</td><td>${esc(s.calc)}</td><td>${s.outNum}</td><td style="color:var(--cyan);font-weight:800;">${s.outChar}</td></tr>`).join("")}</tbody>
        </table></div>`;
    }
  }

  document.querySelectorAll("#subPillBar .pill-btn").forEach(btn => btn.addEventListener("click", () => selectSubTab(btn.dataset.subtab)));
  $("subLoadExampleBtn").addEventListener("click", () => loadSubExample(true));
  $("subEncryptBtn").addEventListener("click", () => runSubstitution("encrypt"));
  $("subDecryptBtn").addEventListener("click", () => runSubstitution("decrypt"));
  $("subSwapBtn").addEventListener("click", () => {
    const val = $("subOutputBox").textContent;
    if (val && !val.startsWith("⚠") && !val.startsWith("Click")) $("subTextInput").value = val;
  });
  $("subCopyBtn").addEventListener("click", () => copyText($("subOutputBox").textContent));
  selectSubTab("caesar");

  // ========================================================================
  // VIEW 3: TRANSPOSITION, ROTOR MACHINES & STEGANOGRAPHY
  // ========================================================================
  const TRANS_CONFIGS = {
    railfence: {
      formula: `<span><strong>Rail Fence Cipher (Keyless):</strong> Write plaintext in a zigzag across <code>d</code> rails, read row-by-row.</span><span class="tag tag-cyan">Lecture 3 Slide 5–6</span>`,
      example: { text: "Meet me at the park", depth: 2 },
      keysHtml: `<div class="form-group"><label class="form-label">Depth / Number of Rails (2 – 12)</label><input type="number" class="form-input" id="transDepth" value="2" min="2" max="12" /></div>`
    },
    rowtrans: {
      formula: `<span><strong>Row Transposition (Keyless):</strong> Write plaintext row-by-row into matrix of <code>c</code> columns, read column-by-column.</span><span class="tag tag-cyan">Lecture 3 Slide 7</span>`,
      example: { text: "Meet me at the park", cols: 4 },
      keysHtml: `<div class="form-group"><label class="form-label">Number of Columns (2 – 20)</label><input type="number" class="form-input" id="transCols" value="4" min="2" max="20" /></div>`
    },
    blocktrans: {
      formula: `<span><strong>Block Transposition (Keyed):</strong> Split into fixed blocks (pad with <code>z</code>), permute positions within each block by Key.</span><span class="tag tag-gold">Lecture 3 Slide 8–9</span>`,
      example: { text: "enemy attacks tonight", key: "31452" },
      keysHtml: `<div class="form-group"><label class="form-label">Permutation Key (e.g., 31452)</label><input type="text" class="form-input" id="transKey1" value="31452" /></div>`
    },
    columnar: {
      formula: `<span><strong>Keyed Columnar / Combined Transposition:</strong> Write row-by-row, permute columns by key, read column-by-column.</span><span class="tag tag-gold">Lecture 3 Slide 11 &amp; 14</span>`,
      example: { text: "enemy attacks tonight", key: "31452" },
      keysHtml: `
        <div class="form-row">
          <div class="form-group"><label class="form-label">Permutation Key</label><input type="text" class="form-input" id="transKey1" value="31452" /></div>
          <div class="form-group"><label class="form-label">Lecture Ordering Convention</label>
            <select class="form-select" id="transColVariant">
              <option value="lecture">Combined Permute (Slide 11: key 31452)</option>
              <option value="rank">Rank-Order Columnar (Slide 14: key 4312567)</option>
            </select>
          </div>
        </div>`
    },
    doubletrans: {
      formula: `<span><strong>Double Transposition:</strong> Apply Keyed Columnar Transposition TWICE (Plaintext → Middle-Text → Ciphertext) for stronger diffusion.</span><span class="tag tag-emerald">Lecture 3 Slide 12 &amp; 15</span>`,
      example: { text: "enemy attacks tonight", key1: "31452", key2: "31452" },
      keysHtml: `
        <div class="form-row">
          <div class="form-group"><label class="form-label">Stage 1 Key</label><input type="text" class="form-input" id="transKey1" value="31452" /></div>
          <div class="form-group"><label class="form-label">Stage 2 Key</label><input type="text" class="form-input" id="transKey2" value="31452" /></div>
        </div>`
    },
    enigma: {
      formula: `<span><strong>Enigma 3-Rotor Machine:</strong> Plugboard → Fast(III) → Med(II) → Slow(I) → Reflector B → Reverse Path (Self-Reciprocal! Period ≈ 16,900)</span><span class="tag tag-gold">WWII Cipher Machine</span>`,
      example: { text: "DELTAUNIVERSITYCRYPTO", start: "KEY", plug: "AB CD EF" },
      keysHtml: `
        <div class="form-row">
          <div class="form-group"><label class="form-label">Initial Rotor Positions (3 Letters, e.g. KEY)</label><input type="text" class="form-input" id="enigmaStart" value="KEY" maxlength="3" /></div>
          <div class="form-group"><label class="form-label">Plugboard Pairs (Optional, e.g. AB CD)</label><input type="text" class="form-input" id="enigmaPlug" value="AB CD" /></div>
        </div>`
    }
  };

  let currentTransTab = "railfence";

  function selectTransTab(tab) {
    currentTransTab = tab;
    document.querySelectorAll("#transPillBar .pill-btn").forEach(b => b.classList.toggle("active", b.dataset.transtab === tab));
    const isStego = tab === "stego";
    $("transWorkspace").style.display = isStego ? "none" : "block";
    $("stegoWorkspace").style.display = isStego ? "flex" : "none";
    if (isStego) { initStegoSampleOnce(); return; }

    const cfg = TRANS_CONFIGS[tab];
    $("transFormulaStrip").innerHTML = cfg.formula;
    $("transKeyContainer").innerHTML = cfg.keysHtml;
    enhanceFormLabels($("transKeyContainer"));
    $("transExtraVisual").innerHTML = "";
    $("transOutputBox").className = "output-box";
    $("transOutputBox").textContent = "Click Encrypt / Decrypt...";
    $("transDecryptBtn").style.display = tab === "enigma" ? "none" : "inline-flex";
    $("transEncryptBtn").textContent = tab === "enigma" ? "⚙ Run Enigma (Encrypt / Decrypt)" : "🔒 Encrypt";
    loadTransExample(false);
  }

  function loadTransExample(autoRun = true) {
    const ex = TRANS_CONFIGS[currentTransTab].example;
    $("transTextInput").value = ex.text;
    if (currentTransTab === "railfence") $("transDepth").value = ex.depth;
    if (currentTransTab === "rowtrans") $("transCols").value = ex.cols;
    if (currentTransTab === "blocktrans" || currentTransTab === "columnar") $("transKey1").value = ex.key;
    if (currentTransTab === "doubletrans") { $("transKey1").value = ex.key1; $("transKey2").value = ex.key2; }
    if (currentTransTab === "enigma") { $("enigmaStart").value = ex.start; $("enigmaPlug").value = ex.plug; }
    if (autoRun) runTransposition("encrypt");
  }

  function renderMatrixVisual(grid, title, headers = null) {
    const cols = grid[0].length;
    let html = `<div style="font-size:0.78rem;color:var(--gold);font-weight:700;margin-bottom:6px;">${esc(title)}</div>`;
    html += `<div class="visual-grid" style="grid-template-columns: repeat(${cols}, 30px);">`;
    if (headers) headers.forEach(h => { html += `<div class="vg-cell header">${esc(h)}</div>`; });
    grid.forEach(row => row.forEach(ch => {
      html += `<div class="vg-cell ${ch ? "filled" : ""}">${ch || "·"}</div>`;
    }));
    html += `</div>`;
    return html;
  }

  function runTransposition(mode) {
    const text = $("transTextInput").value;
    const outBox = $("transOutputBox");
    const extra = $("transExtraVisual");
    outBox.className = "output-box";
    extra.innerHTML = "";

    let res;
    if (currentTransTab === "railfence") {
      res = ClassicalCrypto.railFence(text, $("transDepth").value, mode);
      if (!res.error) extra.innerHTML = renderMatrixVisual(res.grid, `Zigzag Rail Grid (${res.meta.depth} Rails)`);
    } else if (currentTransTab === "rowtrans") {
      res = ClassicalCrypto.rowTransposition(text, $("transCols").value, mode);
      if (!res.error) extra.innerHTML = renderMatrixVisual(res.grid, `Matrix (${res.meta.rows} × ${res.meta.cols})`);
    } else if (currentTransTab === "blocktrans") {
      res = ClassicalCrypto.blockTransposition(text, $("transKey1").value, mode);
      if (!res.error) {
        extra.innerHTML = `<div class="table-wrap"><table class="data-table"><thead><tr><th>Block #</th><th>Input Block</th><th>Permuted Block</th></tr></thead><tbody>${res.blocks.map((b, i) => `<tr><td>${i+1}</td><td>${b.input}</td><td style="color:var(--cyan);font-weight:700;">${b.output}</td></tr>`).join("")}</tbody></table></div>`;
      }
    } else if (currentTransTab === "columnar") {
      const v = $("transColVariant").value;
      res = ClassicalCrypto.keyedColumnar(text, $("transKey1").value, mode, v);
      if (!res.error) extra.innerHTML = renderMatrixVisual(res.permutedGrid, "Permuted Columnar Matrix", res.meta.key.split(""));
    } else if (currentTransTab === "doubletrans") {
      res = ClassicalCrypto.doubleTransposition(text, $("transKey1").value, $("transKey2").value, mode, "lecture");
      if (!res.error) {
        extra.innerHTML = `<div class="kpi-card" style="padding:10px 14px;"><div style="font-size:0.75rem;color:var(--gold);">Intermediate Middle-Text (After Stage 1):</div><div style="font-family:var(--font-mono);color:var(--cyan);margin-top:4px;word-break:break-all;">${res.middleText}</div></div>`;
      }
    } else if (currentTransTab === "enigma") {
      res = ClassicalCrypto.enigmaProcess(text, $("enigmaStart").value, $("enigmaPlug").value);
      if (!res.error) {
        const [L, M, R] = res.finalRotors;
        extra.innerHTML = `
          <div style="font-size:0.78rem;color:var(--gold);font-weight:700;">Final Rotor Positions After ${res.steps.length} Keystrokes (Self-Reciprocal!)</div>
          <div class="rotor-rack">
            <div class="rotor-dial"><div style="font-size:0.7rem;color:var(--text-muted);">SLOW (Rotor I)</div><div class="rotor-letter">${L}</div></div>
            <div class="rotor-dial"><div style="font-size:0.7rem;color:var(--text-muted);">MEDIUM (Rotor II)</div><div class="rotor-letter">${M}</div></div>
            <div class="rotor-dial"><div style="font-size:0.7rem;color:var(--text-muted);">FAST (Rotor III)</div><div class="rotor-letter">${R}</div></div>
          </div>`;
      }
    }

    if (res.error) { outBox.className = "output-box error"; outBox.textContent = "⚠ " + res.error; return; }
    outBox.textContent = res.output;
  }

  document.querySelectorAll("#transPillBar .pill-btn").forEach(btn => btn.addEventListener("click", () => selectTransTab(btn.dataset.transtab)));
  $("transLoadExampleBtn").addEventListener("click", () => loadTransExample(true));
  $("transEncryptBtn").addEventListener("click", () => runTransposition("encrypt"));
  $("transDecryptBtn").addEventListener("click", () => runTransposition("decrypt"));
  $("transSwapBtn").addEventListener("click", () => {
    const val = $("transOutputBox").textContent;
    if (val && !val.startsWith("⚠") && !val.startsWith("Click")) $("transTextInput").value = val;
  });
  $("transCopyBtn").addEventListener("click", () => copyText($("transOutputBox").textContent));
  selectTransTab("railfence");

  // --- STEGANOGRAPHY STUDIO (Image LSB + Zero-Width Text) ---
  let stegoInitialized = false;
  const stegoCanvas = $("stegoCanvas");
  const stegoCtx = stegoCanvas.getContext("2d", { willReadFrequently: true });

  function generateSampleCoverImage() {
    stegoCanvas.width = 420;
    stegoCanvas.height = 200;
    const grad = stegoCtx.createLinearGradient(0, 0, 420, 200);
    grad.addColorStop(0, "#0b1936");
    grad.addColorStop(0.5, "#113a5c");
    grad.addColorStop(1, "#1e1b4b");
    stegoCtx.fillStyle = grad;
    stegoCtx.fillRect(0, 0, 420, 200);
    // Cyber circles & grid
    stegoCtx.strokeStyle = "rgba(0, 240, 255, 0.25)";
    for (let x = 0; x < 420; x += 28) { stegoCtx.beginPath(); stegoCtx.moveTo(x, 0); stegoCtx.lineTo(x, 200); stegoCtx.stroke(); }
    for (let y = 0; y < 200; y += 28) { stegoCtx.beginPath(); stegoCtx.moveTo(0, y); stegoCtx.lineTo(420, y); stegoCtx.stroke(); }
    stegoCtx.fillStyle = "#f5b841";
    stegoCtx.font = "bold 20px monospace";
    stegoCtx.fillText("DELTA UNIVERSITY COVER IMAGE", 36, 96);
    stegoCtx.fillStyle = "#00f0ff";
    stegoCtx.font = "13px monospace";
    stegoCtx.fillText("LSB Steganography Carrier Canvas (420x200)", 56, 126);
    $("stegoImgStatus").textContent = "✓ Sample cover image ready (capacity: ~31 KB). Click 'Hide in Image'!";
  }

  function initStegoSampleOnce() {
    if (!stegoInitialized) { stegoInitialized = true; generateSampleCoverImage(); }
  }

  $("stegoGenSampleBtn").addEventListener("click", generateSampleCoverImage);
  $("stegoImgInput").addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        stegoCanvas.width = Math.min(img.width, 640);
        stegoCanvas.height = Math.round(img.height * (stegoCanvas.width / img.width));
        stegoCtx.drawImage(img, 0, 0, stegoCanvas.width, stegoCanvas.height);
        $("stegoImgStatus").textContent = `✓ Loaded image (${stegoCanvas.width}×${stegoCanvas.height}). Ready to Hide or Extract.`;
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  });

  $("stegoImgHideBtn").addEventListener("click", () => {
    const secret = $("stegoImgSecret").value;
    if (!secret) { $("stegoImgStatus").textContent = "⚠ Enter a secret message to embed."; return; }
    const payload = new TextEncoder().encode("CVSTEG:" + secret + "\0");
    const imgData = stegoCtx.getImageData(0, 0, stegoCanvas.width, stegoCanvas.height);
    const data = imgData.data;
    const totalBits = payload.length * 8;
    const maxBits = (data.length / 4) * 3;
    if (totalBits > maxBits) { $("stegoImgStatus").textContent = "⚠ Message too large for this image."; return; }

    let bitIdx = 0;
    for (let i = 0; i < data.length && bitIdx < totalBits; i++) {
      if (i % 4 === 3) continue; // skip alpha channel
      const bytePos = Math.floor(bitIdx / 8);
      const bitPos = 7 - (bitIdx % 8);
      const bit = (payload[bytePos] >> bitPos) & 1;
      data[i] = (data[i] & 0xFE) | bit;
      bitIdx++;
    }
    stegoCtx.putImageData(imgData, 0, 0);
    $("stegoImgStatus").textContent = `✓ Embedded ${secret.length} chars (${totalBits} LSB bits) invisibly into pixels! Click Extract or Download PNG.`;
    showToast("✓ Secret hidden in image LSBs!");
  });

  $("stegoImgExtractBtn").addEventListener("click", () => {
    const imgData = stegoCtx.getImageData(0, 0, stegoCanvas.width, stegoCanvas.height);
    const data = imgData.data;
    const bytes = [];
    let curByte = 0, bitCount = 0;
    for (let i = 0; i < data.length; i++) {
      if (i % 4 === 3) continue;
      curByte = (curByte << 1) | (data[i] & 1);
      bitCount++;
      if (bitCount === 8) {
        if (curByte === 0) break;
        bytes.push(curByte);
        curByte = 0; bitCount = 0;
        if (bytes.length > 4096) break;
      }
    }
    const decoded = new TextDecoder().decode(new Uint8Array(bytes));
    if (decoded.startsWith("CVSTEG:")) {
      $("stegoImgStatus").textContent = `🔓 EXTRACTED SECRET: "${decoded.slice(7)}"`;
    } else {
      $("stegoImgStatus").textContent = "⚠ No WEGHA LSB secret found in this image.";
    }
  });

  $("stegoImgDownloadBtn").addEventListener("click", () => {
    const a = document.createElement("a");
    a.download = "wegha_stego_image.png";
    a.href = stegoCanvas.toDataURL("image/png");
    a.click();
    showToast("⬇ Downloaded Stego PNG");
  });

  $("stegoTextHideBtn").addEventListener("click", () => {
    const res = ClassicalCrypto.stegoTextHide($("stegoCoverText").value, $("stegoTextSecret").value);
    if (res.error) { $("stegoTextResult").textContent = "⚠ " + res.error; return; }
    $("stegoTextOutput").value = res.output;
    $("stegoTextResult").textContent = `✓ Embedded ${res.hiddenBits} invisible zero-width bits inside the cover text!`;
  });
  $("stegoTextExtractBtn").addEventListener("click", () => {
    const res = ClassicalCrypto.stegoTextExtract($("stegoTextOutput").value);
    $("stegoTextResult").textContent = res.error ? "⚠ " + res.error : `🔓 EXTRACTED SECRET: "${res.output}" (${res.extractedBits} bits)`;
  });
  $("stegoTextCopyBtn").addEventListener("click", () => copyText($("stegoTextOutput").value));

  // ========================================================================
  // VIEW 4: MODERN CRYPTOGRAPHY & HASHING
  // ========================================================================
  const modPanels = ["components", "des", "aes", "rsa", "hashing"];
  function selectModTab(tab) {
    document.querySelectorAll("#modPillBar .pill-btn").forEach(b => b.classList.toggle("active", b.dataset.modtab === tab));
    modPanels.forEach(p => { $(`mod-${p}`).style.display = p === tab ? (p === "components" || p === "hashing" ? "flex" : "block") : "none"; });
  }
  document.querySelectorAll("#modPillBar .pill-btn").forEach(btn => btn.addEventListener("click", () => selectModTab(btn.dataset.modtab)));

  // 4.1 Components Lab: P-Box, BitOps, S-Box
  function renderBitsHtml(binStr) {
    return `<div class="bit-row">${binStr.split("").map((b, i) => `<div class="bit-box ${b === "1" ? "b1" : "b0"}" title="Bit ${i+1}">${b}</div>`).join("")}</div>`;
  }

  function execPBox() {
    const res = ModernCrypto.runPBox($("pboxInput").value, $("pboxTable").value);
    const out = $("pboxOutput");
    if (res.error) { out.innerHTML = `<div class="output-box error">⚠ ${esc(res.error)}</div>`; return; }
    out.innerHTML = `
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
        <span class="tag ${res.invertible ? "tag-emerald" : "tag-gold"}">${esc(res.type)}</span>
        <span class="tag tag-cyan">${res.input.length} bits → ${res.output.length} bits</span>
      </div>
      <div style="font-size:0.75rem;color:var(--text-secondary);">Input Bits:</div>${renderBitsHtml(res.input)}
      <div style="font-size:0.75rem;color:var(--gold);margin-top:6px;">Permuted Output (${res.output}):</div>${renderBitsHtml(res.output)}`;
  }
  $("pboxRunBtn").addEventListener("click", execPBox);
  $("pboxLectureBtn").addEventListener("click", () => { $("pboxInput").value = "1011"; $("pboxTable").value = "4 2 3"; execPBox(); });
  $("pboxPresetStraight").addEventListener("click", () => { $("pboxInput").value = "1011"; $("pboxTable").value = "4 2 3 1"; execPBox(); });
  $("pboxPresetExpand").addEventListener("click", () => { $("pboxInput").value = "101"; $("pboxTable").value = "1 3 2 1 3"; execPBox(); });
  execPBox();

  function execBitOp() {
    const res = ModernCrypto.runBitOps($("bitOpType").value, $("bitOpA").value, $("bitOpB").value);
    const out = $("bitOpOutput");
    if (res.error) { out.innerHTML = `<div class="output-box error">⚠ ${esc(res.error)}</div>`; return; }
    out.innerHTML = `
      <div class="tag tag-cyan" style="margin-bottom:8px;">${esc(res.op)}</div>
      <div style="font-size:0.75rem;color:var(--text-secondary);">Input (${res.inputA}):</div>${renderBitsHtml(res.inputA)}
      <div style="font-size:0.75rem;color:var(--gold);margin-top:6px;">Output (${res.output}):</div>${renderBitsHtml(res.output.replace(/[^01]/g, ""))}`;
  }
  $("bitOpRunBtn").addEventListener("click", execBitOp);
  $("bitOpLectureBtn").addEventListener("click", () => { $("bitOpType").value = "shiftLeft"; $("bitOpA").value = "01110011"; $("bitOpB").value = "3"; execBitOp(); });
  execBitOp();

  function execSBox() {
    const res = ModernCrypto.runSBoxDES($("sboxInput").value, $("sboxSelect").value);
    const out = $("sboxResult");
    if (res.error) { out.innerHTML = `<div class="output-box error">⚠ ${esc(res.error)}</div>`; return; }
    let tbl = `<table class="data-table sbox-table"><thead><tr><th>Row\\Col</th>${Array.from({length:16},(_,c)=>`<th>${c}</th>`).join("")}</tr></thead><tbody>`;
    for (let r = 0; r < 4; r++) {
      tbl += `<tr><th>Row ${r} (${r.toString(2).padStart(2,"0")})</th>`;
      for (let c = 0; c < 16; c++) {
        let cls = "";
        if (r === res.row && c === res.col) cls = "hl-hit";
        else if (r === res.row) cls = "hl-row";
        else if (c === res.col) cls = "hl-col";
        tbl += `<td class="${cls}">${res.table[r][c]}</td>`;
      }
      tbl += `</tr>`;
    }
    tbl += `</tbody></table>`;
    out.innerHTML = `
      <div class="formula-strip" style="margin-top:10px;">
        <span>Input: <code>${res.input}</code> → Outer Row Bits: <code>${res.rowBin}₂ = ${res.row}</code> | Middle Col Bits: <code>${res.colBin}₂ = ${res.col}</code> → Table[S${res.sboxNum}][${res.row}][${res.col}] = <code>${res.decVal}₁₀ = ${res.output}₂</code></span>
        <span class="tag tag-emerald">Output: ${res.output}</span>
      </div>
      <div class="table-wrap">${tbl}</div>`;
  }
  $("sboxRunBtn").addEventListener("click", execSBox);
  $("sboxEx1Btn").addEventListener("click", () => { $("sboxInput").value = "100011"; $("sboxSelect").value = "1"; execSBox(); });
  $("sboxEx8Btn").addEventListener("click", () => { $("sboxInput").value = "000000"; $("sboxSelect").value = "8"; execSBox(); });
  execSBox();

  // 4.2 DES / 2DES / 3DES
  function syncDesKeyFields() {
    const v = $("desVariant").value;
    $("desKey2Wrap").style.display = (v === "2des" || v === "3des2" || v === "3des3") ? "block" : "none";
    $("desKey3Wrap").style.display = v === "3des3" ? "block" : "none";
  }
  $("desVariant").addEventListener("change", syncDesKeyFields);
  syncDesKeyFields();

  function runDES(mode) {
    const res = ModernCrypto.desTextOrHex(
      $("desInput").value, $("desKey1").value, mode,
      $("desInputType").value, $("desVariant").value,
      $("desKey2").value, $("desKey3").value
    );
    const outBox = $("desOutputBox");
    const meta = $("desMetaInfo");
    const trace = $("desRoundTrace");
    outBox.className = "output-box";
    if (res.error) { outBox.className = "output-box error"; outBox.textContent = "⚠ " + res.error; return; }
    outBox.textContent = res.output;
    meta.innerHTML = `
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <span class="tag tag-cyan">Variant: ${res.variant.toUpperCase()}</span>
        <span class="tag tag-gold">K1 (64-bit hex): ${res.k1}</span>
        ${res.firstBlockTrace?.middleText ? `<span class="tag tag-rose">2DES Middle-Text M: ${res.firstBlockTrace.middleText}</span>` : ""}
      </div>`;
    if (res.firstBlockTrace?.rounds) {
      trace.innerHTML = `
        <div style="font-size:0.78rem;color:var(--text-secondary);margin-bottom:8px;font-family:var(--font-mono);">
          Initial Permutation (IP): <strong style="color:var(--cyan);">${res.firstBlockTrace.ipHex}</strong> → 16 Feistel Rounds → Final Permutation (FP): <strong style="color:var(--emerald);">${res.firstBlockTrace.output}</strong>
        </div>
        <div class="table-wrap"><table class="data-table">
          <thead><tr><th>Round</th><th>Subkey Kᵢ (48-bit)</th><th>Left Half Lᵢ (32-bit)</th><th>Right Half Rᵢ (32-bit)</th><th>f(Rᵢ₋₁, Kᵢ)</th></tr></thead>
          <tbody>${res.firstBlockTrace.rounds.map(r => `<tr><td>R${r.round}</td><td style="color:var(--gold);">${r.keyHex}</td><td>${r.L}</td><td style="color:var(--cyan);">${r.R}</td><td>${r.fOut}</td></tr>`).join("")}</tbody>
        </table></div>`;
    }
  }
  $("desEncryptBtn").addEventListener("click", () => runDES("encrypt"));
  $("desDecryptBtn").addEventListener("click", () => runDES("decrypt"));
  $("desSwapBtn").addEventListener("click", () => { const v = $("desOutputBox").textContent; if (v && !v.startsWith("⚠")) $("desInput").value = v; });
  $("desCopyBtn").addEventListener("click", () => copyText($("desOutputBox").textContent));
  $("desNistBtn").addEventListener("click", () => {
    $("desVariant").value = "des"; syncDesKeyFields();
    $("desInputType").value = "hex";
    $("desInput").value = "0123456789ABCDEF";
    $("desKey1").value = "133457799BBCDFF1";
    runDES("encrypt");
  });
  $("desIpTestBtn").addEventListener("click", () => {
    const ip = ModernCrypto.desInitialPermutationHex("0002000000000001");
    $("desOutputBox").className = "output-box";
    $("desOutputBox").textContent = `Lecture 5 Slide 7 IP(0x0002000000000001) = 0x${ip.output}`;
    showToast("Verified Lecture 5 IP Box Example!");
  });

  // 4.3 AES-128 & AES-256
  function runAES(mode) {
    const res = ModernCrypto.aesProcess(
      $("aesInput").value, $("aesKey").value, mode,
      parseInt($("aesKeySize").value, 10), $("aesMode").value
    );
    const outBox = $("aesOutputBox");
    outBox.className = "output-box";
    if (res.error) { outBox.className = "output-box error"; outBox.textContent = "⚠ " + res.error; return; }
    outBox.textContent = res.output;
    $("aesMeta").innerHTML = `
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <span class="tag tag-emerald">${esc(res.cipherMode)}</span>
        <span class="tag tag-gold">${res.rounds} SPN Rounds</span>
        ${res.ivHex ? `<span class="tag tag-cyan">IV: ${res.ivHex.slice(0, 16)}…</span>` : ""}
      </div>`;
  }
  $("aesEncryptBtn").addEventListener("click", () => runAES("encrypt"));
  $("aesDecryptBtn").addEventListener("click", () => runAES("decrypt"));
  $("aesSwapBtn").addEventListener("click", () => { const v = $("aesOutputBox").textContent; if (v && !v.startsWith("⚠")) $("aesInput").value = v; });
  $("aesCopyBtn").addEventListener("click", () => copyText($("aesOutputBox").textContent));
  $("aesNistBtn").addEventListener("click", () => {
    $("aesKeySize").value = "128";
    $("aesMode").value = "ecb-hex";
    $("aesInput").value = "00112233445566778899aabbccddeeff";
    $("aesKey").value = "000102030405060708090a0b0c0d0e0f";
    runAES("encrypt");
  });

  // 4.4 RSA Asymmetric
  let currentRsaKeys = null;
  function genRsa() {
    const res = ModernCrypto.rsaGenerateKeys($("rsaP").value, $("rsaQ").value, $("rsaE").value);
    const disp = $("rsaKeyDisplay");
    if (res.error) { disp.className = "output-box error"; disp.textContent = "⚠ " + res.error; currentRsaKeys = null; return; }
    currentRsaKeys = res;
    disp.className = "output-box";
    disp.innerHTML = `<strong>Public Key (e, n):</strong> (${res.e}, ${res.n})<br/><strong>Private Key (d, n):</strong> (${res.d}, ${res.n})<br/><span style="color:var(--text-secondary);">n = ${res.p}×${res.q} = ${res.n} | φ(n) = ${res.phi} | check (e·d) mod φ(n) = 1 ✓</span>`;
  }
  $("rsaGenBtn").addEventListener("click", genRsa);
  $("rsaBigPresetBtn").addEventListener("click", () => { $("rsaP").value = "1009"; $("rsaQ").value = "1013"; $("rsaE").value = "65537"; genRsa(); });
  genRsa();

  $("rsaEncryptBtn").addEventListener("click", () => {
    if (!currentRsaKeys) genRsa();
    if (!currentRsaKeys) return;
    const res = ModernCrypto.rsaEncrypt($("rsaInput").value, currentRsaKeys.e, currentRsaKeys.n);
    const out = $("rsaOutputBox");
    out.className = "output-box";
    if (res.error) { out.className = "output-box error"; out.textContent = "⚠ " + res.error; return; }
    out.textContent = res.output;
    $("rsaSteps").innerHTML = `<div class="table-wrap"><table class="data-table"><thead><tr><th>Char</th><th>ASCII (M)</th><th>C = Mᵉ mod n</th></tr></thead><tbody>${res.steps.map(s => `<tr><td>${esc(s.char)}</td><td>${s.m}</td><td style="color:var(--cyan);font-weight:700;">${s.c}</td></tr>`).join("")}</tbody></table></div>`;
  });
  $("rsaDecryptBtn").addEventListener("click", () => {
    if (!currentRsaKeys) genRsa();
    if (!currentRsaKeys) return;
    const res = ModernCrypto.rsaDecrypt($("rsaInput").value, currentRsaKeys.d, currentRsaKeys.n);
    const out = $("rsaOutputBox");
    out.className = "output-box";
    if (res.error) { out.className = "output-box error"; out.textContent = "⚠ " + res.error; return; }
    out.textContent = res.output;
    $("rsaSteps").innerHTML = `<div class="table-wrap"><table class="data-table"><thead><tr><th>Cipher Block (C)</th><th>M = Cᵈ mod n</th><th>Char</th></tr></thead><tbody>${res.steps.map(s => `<tr><td>${s.c}</td><td>${s.m}</td><td style="color:var(--emerald);font-weight:700;">${esc(s.char)}</td></tr>`).join("")}</tbody></table></div>`;
  });
  $("rsaSwapBtn").addEventListener("click", () => { const v = $("rsaOutputBox").textContent; if (v && !v.startsWith("⚠")) $("rsaInput").value = v; });
  $("rsaCopyBtn").addEventListener("click", () => copyText($("rsaOutputBox").textContent));

  // 4.5 Hashing & Avalanche Live
  function updateHashes() {
    const txt = $("hashInput").value;
    $("hashOut256").textContent = ModernCrypto.sha256(txt);
    $("hashOut512").textContent = ModernCrypto.sha512(txt);
    $("hashOut1").textContent = ModernCrypto.sha1(txt);
  }
  $("hashInput").addEventListener("input", updateHashes);
  updateHashes();
  document.querySelectorAll("[data-copy-target]").forEach(btn => {
    btn.addEventListener("click", () => copyText($(btn.dataset.copyTarget).textContent));
  });

  function updateAvalanche() {
    const av = ModernCrypto.avalancheAnalyze($("avalA").value, $("avalB").value);
    $("avalancheBadge").textContent = `${av.flippedBits}/${av.totalBits} Bits Flipped (${av.percentage}%)`;
    const cells = av.diffs.slice(0, 128).map((d, i) => `<div class="bit-box ${d ? "diff" : "same"}" style="width:18px;height:18px;font-size:0.62rem;" title="Bit ${i+1}: ${d ? "FLIPPED" : "Same"}">${d ? "×" : "·"}</div>`).join("");
    $("avalancheViz").innerHTML = `
      <div style="font-family:var(--font-mono);font-size:0.76rem;color:var(--text-secondary);margin-bottom:8px;word-break:break-all;">
        <div><strong>SHA-256(A):</strong> <span style="color:var(--cyan);">${av.hashA}</span></div>
        <div><strong>SHA-256(B):</strong> <span style="color:var(--gold);">${av.hashB}</span></div>
      </div>
      <div style="font-size:0.75rem;color:var(--text-secondary);margin-bottom:4px;">First 128 Bits Diff Heatmap (<span style="color:#fda4af;">× = Flipped</span>, <span style="color:var(--emerald);">· = Same</span>):</div>
      <div class="bit-row" style="gap:3px;">${cells}</div>`;
  }
  $("avalA").addEventListener("input", updateAvalanche);
  $("avalB").addEventListener("input", updateAvalanche);
  updateAvalanche();

  // ========================================================================
  // VIEW 5: AI CRYPTANALYST LAB
  // ========================================================================
  $("aiSampleCaesar").addEventListener("click", () => {
    $("aiCipherInput").value = "WKH TXLFN EURZQ IRA MXPSV RYHU WKH ODCB GRJ DWWDFN DW GDZQ";
    $("aiDeepOut").innerHTML = "";
    runAIClassify(); runAICrack();
  });
  $("aiSampleVig").addEventListener("click", () => {
    $("aiCipherInput").value = ClassicalCrypto.vigenere("ATTACKATDAWNTHESECUREMESSAGEFROMDELTAUNIVERSITYCRYPTOGRAPHYLAB", "LEMON", "encrypt").output;
    $("aiDeepOut").innerHTML = "";
    runAIClassify(); runAICrack();
  });
  $("aiSampleSha").addEventListener("click", () => {
    $("aiCipherInput").value = ModernCrypto.sha256("Delta University Cryptography");
    $("aiCrackOut").innerHTML = "";
    $("aiDeepOut").innerHTML = "";
    runAIClassify();
  });

  function runAIClassify() {
    const res = CryptoAI.classifyCipher($("aiCipherInput").value);
    const out = $("aiClassifyOut");
    if (res.error) { out.innerHTML = `<div class="output-box error">⚠ ${esc(res.error)}</div>`; return; }
    window.WegHAAnalytics?.recordAiRun(res.predictions?.[0]?.prob || 92);
    const f = res.features;
    out.innerHTML = `
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px;">
        <span class="tag tag-cyan">Len: ${f.length}</span>
        <span class="tag tag-gold">Entropy: ${f.entropy} bits</span>
        <span class="tag tag-emerald">IC: ${f.ic}</span>
        <span class="tag tag-violet">χ²: ${f.chiSquared}</span>
      </div>
      <div style="font-size:0.82rem;font-weight:700;color:#fff;margin-bottom:8px;">AI Classification Probabilities:</div>
      ${res.predictions.map(p => `
        <div class="prob-item">
          <div class="prob-head"><span>${esc(p.name)}</span><strong style="color:var(--cyan);">${p.prob}%</strong></div>
          <div class="prob-track"><div class="prob-fill" style="width:${p.prob}%;"></div></div>
        </div>`).join("")}
      <div style="margin-top:10px;font-size:0.78rem;color:var(--text-secondary);">
        <strong style="color:var(--gold);">AI Reasoning:</strong>
        <ul style="margin-left:18px;margin-top:4px;">${res.reasons.map(r => `<li>${esc(r)}</li>`).join("")}</ul>
      </div>`;
  }

  function runAICrack() {
    const res = CryptoAI.autoCrack($("aiCipherInput").value, "auto");
    const out = $("aiCrackOut");
    if (res.error) { out.innerHTML = `<div class="output-box error">⚠ ${esc(res.error)}</div>`; return; }
    window.WegHAAnalytics?.recordAiRun(res.topCandidates?.[0]?.confidence || 92);
    out.innerHTML = `
      <div style="font-size:0.84rem;font-weight:700;color:var(--emerald);margin-bottom:6px;">
        ⚡ AI Auto-Cracker Results (Tested ${res.testedKeys} Keys across Caesar, Additive, Affine &amp; Vigenère):
      </div>
      <div class="table-wrap"><table class="data-table">
        <thead><tr><th>Rank</th><th>Method &amp; Key</th><th>Confidence</th><th>Recovered Plaintext</th></tr></thead>
        <tbody>${res.topCandidates.map(c => `
          <tr>
            <td>#${c.rank}</td>
            <td><span class="tag ${c.rank === 1 ? "tag-emerald" : "tag-cyan"}">${esc(c.method)}</span><div style="font-size:0.72rem;color:var(--gold);margin-top:3px;">${esc(c.key)}</div></td>
            <td><strong>${c.confidence}%</strong></td>
            <td style="color:${c.rank === 1 ? "var(--emerald)" : "var(--text-primary)"};font-weight:${c.rank === 1 ? 800 : 400};word-break:break-all;">${esc(c.plaintext)}</td>
          </tr>`).join("")}</tbody>
      </table></div>`;
  }

  $("aiClassifyBtn").addEventListener("click", runAIClassify);
  $("aiCrackBtn").addEventListener("click", runAICrack);

  // Deep AI analysis: local statistics are sent to the backend, then the LLM
  // explains the evidence. The browser never sees the provider API key.
  async function runAIDeepAnalysis() {
    const input = $("aiCipherInput").value.trim();
    const out = $("aiDeepOut");
    if (!input) {
      out.innerHTML = `<div class="output-box error">⚠ Paste a ciphertext or hash first.</div>`;
      return;
    }
    const status = await CryptoAI.getBackendStatus();
    if (!status.configured) {
      out.innerHTML = `<div class="output-box error">⚠ Live AI is not configured. Add <code>AI_API_KEY</code> to the server <code>.env</code> and restart the backend.</div>`;
      return;
    }
    out.innerHTML = `<div class="output-box ai-loading">🧠 Asking ${esc(status.providerLabel || status.provider)} for a deep analysis…</div>`;
    try {
      const result = await CryptoAI.analyzeWithAI(input);
      const f = result.features || {};
      out.innerHTML = `
        <div class="output-box ai-analysis">
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px;">
            <span class="tag tag-emerald">${esc(result.provider || "AI")} · ${esc(result.model || "")}</span>
            ${f.family ? `<span class="tag tag-cyan">Local family: ${esc(f.family)}</span>` : ""}
            ${f.bestShift ? `<span class="tag tag-gold">Best shift: ${esc(f.bestShift.shift)}</span>` : ""}
          </div>
          <div class="ai-analysis-text">${formatMdLite(result.analysis)}</div>
        </div>`;
      window.WegHAAnalytics?.recordAiRun(90);
    } catch (error) {
      out.innerHTML = `<div class="output-box error">⚠ ${esc(error.message || "AI analysis failed")}</div>`;
    }
  }
  $("aiDeepAnalyzeBtn").addEventListener("click", runAIDeepAnalysis);

  // Security Auditor
  function runAIAudit() {
    const res = CryptoAI.auditSecurity($("aiKeyAuditInput").value, $("aiScenario").value);
    window.WegHAAnalytics?.recordAiRun(res.score || 92);
    const gradeColor = res.score >= 70 ? "tag-emerald" : res.score >= 45 ? "tag-gold" : "tag-rose";
    $("aiAuditOut").innerHTML = `
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
        <span class="tag ${gradeColor}">Score: ${res.score}/100 (${res.grade})</span>
        <span class="tag tag-cyan">Entropy: ${res.entropyBits} bits</span>
        <span class="tag tag-gold">GPU Crack Est: ${res.crackTime}</span>
      </div>
      ${res.warnings.length ? `<div style="font-size:0.78rem;color:#fda4af;margin-bottom:8px;">${res.warnings.map(w => `⚠ ${esc(w)}`).join("<br/>")}</div>` : ""}
      <div class="kpi-card" style="padding:10px 12px;font-size:0.8rem;">
        <div style="color:var(--emerald);font-weight:700;">Recommended Scheme: ${esc(res.recommendation.algo)}</div>
        <div style="color:var(--text-secondary);margin-top:3px;">${esc(res.recommendation.why)}</div>
      </div>`;
  }
  $("aiAuditBtn").addEventListener("click", runAIAudit);
  runAIAudit();

  // AI backend status + live tutor chat
  function updateAiStatus(status) {
    const tag = $("aiTutorModeTag");
    const backend = $("aiEngineStatus");
    const model = $("aiModelName");
    const title = $("aiEngineTitle");
    const note = $("aiEngineNote");
    const hint = $("aiBackendHint");
    if (!tag) return;
    if (status.configured) {
      tag.textContent = "Live AI connected";
      tag.className = "tag tag-emerald";
      backend.textContent = "LIVE";
      backend.className = "signal-success";
      backend.style.color = "";
      model.textContent = status.model || status.provider || "—";
      title.textContent = "Hybrid AI online";
      note.textContent = "Local statistics run instantly and the tutor streams answers from the server-side provider.";
      hint.textContent = `Connected to ${status.providerLabel || status.provider} (${status.model}). The API key stays on the server.`;
      hint.dataset.mode = "live";
    } else {
      tag.textContent = "Offline course engine";
      tag.className = "tag tag-gold";
      backend.textContent = "OFFLINE";
      backend.className = "";
      backend.style.color = "var(--gold)";
      model.textContent = "—";
      title.textContent = "Local engine ready";
      note.textContent = "Statistical classification, auto-cracking and key auditing work offline. Add AI_API_KEY to .env to enable the live tutor.";
      hint.textContent = status.error
        ? `AI backend: ${status.error} The built-in course engine is active.`
        : "AI backend is not configured. The built-in course engine is active.";
      hint.dataset.mode = "offline";
    }
    window.WegHAAnalytics?.setAiStatus(status);
  }
  CryptoAI.getBackendStatus().then(updateAiStatus);

  function appendChat(role, htmlText, badge = "") {
    const win = $("aiChatWindow");
    const div = document.createElement("div");
    div.className = `chat-msg ${role}`;
    div.innerHTML = (role === "ai" ? `<strong>WEGHA AI${badge ? ` (${esc(badge)})` : ""}:</strong> ` : `<strong>You:</strong> `) + htmlText;
    win.appendChild(div);
    win.scrollTop = win.scrollHeight;
    return div;
  }

  function formatMdLite(str) {
    return esc(str)
      .replace(/\*\*(.+?)\*\*/g, "<strong style='color:var(--gold);'>$1</strong>")
      .replace(/`(.+?)`/g, "<code style='color:var(--cyan);'>$1</code>")
      .replace(/\n/g, "<br/>");
  }

  let chatHistory = [];
  let chatBusy = false;

  async function sendChat(customQ = null) {
    if (chatBusy) return;
    const inp = $("aiChatInput");
    const q = (customQ !== null ? customQ : inp.value).trim();
    if (!q) return;
    if (customQ === null) inp.value = "";

    appendChat("user", esc(q));
    chatHistory.push({ role: "user", content: q });
    chatHistory = chatHistory.slice(-10);

    chatBusy = true;
    $("aiChatSendBtn").disabled = true;
    inp.disabled = true;

    const bubble = appendChat("ai", "");
    const thinking = document.createElement("span");
    thinking.className = "ai-typing";
    thinking.textContent = "thinking…";
    bubble.appendChild(thinking);
    const content = document.createElement("span");
    content.className = "ai-stream-text";
    bubble.appendChild(content);

    let full = "";
    try {
      const resp = await CryptoAI.askTutor(q, {
        history: chatHistory.slice(0, -1),
        onDelta: (delta) => {
          if (thinking.isConnected) thinking.remove();
          full += delta;
          content.textContent = full;
          $("aiChatWindow").scrollTop = $("aiChatWindow").scrollHeight;
        }
      });
      if (resp.cancelled) { bubble.remove(); return; }
      if (!full) {
        if (thinking.isConnected) thinking.remove();
        full = resp.answer || "";
        content.innerHTML = formatMdLite(full);
      }
      const badge = bubble.querySelector("strong");
      if (badge) badge.textContent = `WEGHA AI (${resp.source || "AI"}):`;
      if (resp.error) {
        const note = document.createElement("div");
        note.className = "ai-error-note";
        note.textContent = `Live AI unavailable: ${resp.error}`;
        bubble.appendChild(note);
      }
      chatHistory.push({ role: "assistant", content: full });
      chatHistory = chatHistory.slice(-10);
    } catch (error) {
      bubble.remove();
      appendChat("ai", `<span style="color:#fda4af;">⚠ ${esc(error.message || "AI request failed")}</span>`);
    } finally {
      chatBusy = false;
      $("aiChatSendBtn").disabled = false;
      inp.disabled = false;
      inp.focus();
    }
  }
  $("aiChatSendBtn").addEventListener("click", () => sendChat());
  $("aiChatInput").addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); sendChat(); } });
  document.querySelectorAll(".ai-quick-q").forEach(btn => btn.addEventListener("click", () => sendChat(btn.textContent)));

  // ========================================================================
  // VIEW 6: AUTOMATED TEST SUITE (24 VERIFIED CASES)
  // ========================================================================
  let lastTestReport = null;
  function executeTestSuite() {
    const report = CryptoTests.runAll();
    lastTestReport = report;
    $("testPassedVal").textContent = report.passed;
    $("testFailedVal").textContent = report.failed;
    $("testTotalVal").textContent = report.total;
    $("testTimeVal").textContent = `${report.totalMs} ms`;
    const tag = $("testStatusTag");
    tag.className = `tag ${report.failed === 0 ? "tag-emerald" : "tag-rose"}`;
    tag.textContent = report.failed === 0 ? `ALL ${report.total}/${report.total} PASSED ✓` : `${report.failed} FAILED`;

    $("testResultsBody").innerHTML = report.results.map(r => `
      <tr>
        <td>${r.id}</td>
        <td><span class="tag tag-cyan">${esc(r.category)}</span></td>
        <td><strong>${esc(r.name)}</strong></td>
        <td>${esc(r.expected)}</td>
        <td style="color:${r.pass ? "var(--emerald)" : "#fda4af"};">${esc(r.actual)}</td>
        <td>${r.ms} ms</td>
        <td><span class="tag ${r.pass ? "tag-emerald" : "tag-rose"}">${r.pass ? "PASS ✓" : "FAIL ✗"}</span></td>
      </tr>`).join("");
    showToast(`Test Suite Complete: ${report.passed}/${report.total} Passed in ${report.totalMs}ms`);
  }
  $("runTestsBtn").addEventListener("click", executeTestSuite);
  $("exportTestsBtn").addEventListener("click", () => {
    if (!lastTestReport) executeTestSuite();
    const blob = new Blob([JSON.stringify(lastTestReport, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "wegha_test_report.json";
    a.click();
    showToast("⬇ Exported JSON Test Report");
  });

  // ========================================================================
  // VIEW 7: TEAM WORKSPACE
  // ========================================================================
  const TEAM_STORAGE_KEY = "wegha_team_v4";
  function loadTeam() {
    try {
      const saved = localStorage.getItem(TEAM_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length === 7) {
          return parsed.map(member => member && member.name === "Mohamed Mahmoud Abdelkhaleq"
            ? { ...member, name: "Mohamed Mahmoud Elgawiesh", photo: "assets/team/mohamed-mahmoud-elgawiesh.png" }
            : member);
        }
      }
    } catch {}
    return DEFAULT_TEAM_MEMBERS.map(m => ({ ...m, tags: [...m.tags] }));
  }

  let teamMembers = loadTeam();

  function getInitials(name, slot) {
    const parts = (name || "").trim().split(/\s+/).filter(Boolean);
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return parts[0] ? parts[0].slice(0, 2).toUpperCase() : `M${slot}`;
  }

  function renderTeamCards() {
    $("teamCardsGrid").innerHTML = teamMembers.map(m => `
      <article class="member-card">
        <span class="member-num">#${esc(m.slot)}</span>
        <div class="member-top">
          <div class="member-avatar ${m.photo ? "photo-avatar" : ""}">${m.photo ? `<img src="${esc(m.photo)}" alt="${esc(m.name)}" />` : esc(getInitials(m.name, m.slot))}</div>
          <div>
            <div class="member-name">${esc(m.name)}</div>
            <div class="member-id">${esc(m.studentId)}</div>
          </div>
        </div>
        <div class="member-role">${esc(m.role)}</div>
        <p class="member-bio">${esc(m.bio || "لم تتم إضافة وصف للدور بعد.")}</p>
        <div class="member-tags">
          ${m.tags.map(t => `<span class="tag tag-cyan">${esc(t)}</span>`).join("")}
        </div>
      </article>`).join("");
  }

  function renderTeamEditor() {
    $("teamEditorGrid").innerHTML = teamMembers.map((m, i) => `
      <div class="kpi-card" style="padding:12px;">
        <div style="font-size:0.75rem;color:var(--gold);font-weight:700;margin-bottom:8px;">Member #${m.slot}</div>
        <div class="form-row">
          <div class="form-group" style="margin-bottom:8px;"><label class="form-label">Full Name</label><input type="text" class="form-input tm-name" data-i="${i}" value="${esc(m.name)}" /></div>
          <div class="form-group" style="margin-bottom:8px;"><label class="form-label">Student ID</label><input type="text" class="form-input tm-id" data-i="${i}" value="${esc(m.studentId)}" /></div>
        </div>
        <div class="form-group" style="margin-bottom:8px;"><label class="form-label">What they do in the team</label><input type="text" class="form-input tm-role" data-i="${i}" value="${esc(m.role)}" /></div>
        <div class="form-group" style="margin-bottom:8px;"><label class="form-label">Short contribution</label><textarea class="form-textarea tm-bio" data-i="${i}" rows="2">${esc(m.bio || "")}</textarea></div>
        <div class="form-group" style="margin-bottom:0;"><label class="form-label">Member photo</label><input type="file" accept="image/*" class="form-input tm-photo" data-i="${i}" /></div>
      </div>`).join("");
    enhanceFormLabels($("teamEditorGrid"));
    document.querySelectorAll(".tm-photo").forEach(el => el.addEventListener("change", event => {
      const file = event.target.files?.[0];
      if (!file) return;
      if (!file.type.startsWith("image/")) { showToast("Please choose an image file"); return; }
      if (file.size > 2 * 1024 * 1024) { showToast("Image must be smaller than 2 MB"); return; }
      const reader = new FileReader();
      reader.onload = () => { teamMembers[Number(event.target.dataset.i)].photo = reader.result; renderTeamCards(); showToast("✓ Photo selected"); };
      reader.readAsDataURL(file);
    }));
  }

  $("teamEditToggleBtn").addEventListener("click", () => {
    const panel = $("teamEditorPanel");
    const opening = panel.style.display === "none";
    panel.style.display = opening ? "block" : "none";
    if (opening) renderTeamEditor();
  });

  $("teamSaveEditsBtn").addEventListener("click", () => {
    document.querySelectorAll(".tm-name").forEach(el => { teamMembers[el.dataset.i].name = el.value.trim() || `Team Member ${Number(el.dataset.i)+1}`; });
    document.querySelectorAll(".tm-id").forEach(el => { teamMembers[el.dataset.i].studentId = el.value.trim(); });
    document.querySelectorAll(".tm-role").forEach(el => { teamMembers[el.dataset.i].role = el.value.trim(); });
    document.querySelectorAll(".tm-bio").forEach(el => { teamMembers[el.dataset.i].bio = el.value.trim(); });
    try { localStorage.setItem(TEAM_STORAGE_KEY, JSON.stringify(teamMembers)); } catch {}
    renderTeamCards();
    $("teamEditorPanel").style.display = "none";
    showToast("✓ Saved all 7 team members!");
  });

  $("teamResetEditsBtn").addEventListener("click", () => {
    try { localStorage.removeItem(TEAM_STORAGE_KEY); } catch {}
    teamMembers = DEFAULT_TEAM_MEMBERS.map(m => ({ ...m, tags: [...m.tags] }));
    renderTeamCards();
    renderTeamEditor();
    showToast("↺ Reset team roster to defaults");
  });

  enhanceFormLabels();
  renderTeamCards();
});
