/* ==========================================================================
   CryptoVault AI — Classical Cryptography Engine
   Covers: Caesar, Additive, Multiplicative, Affine, Playfair, Hill (2x2 & 3x3),
           Vigenère, Autokey, One-Time Pad, Kasiski Cryptanalysis,
           All 6 Transposition Ciphers, 3-Rotor Enigma Machine, Steganography
   All modular arithmetic: A=0 ... Z=25 (mod 26)
   ========================================================================== */

const ClassicalCrypto = (() => {
  const ALPHA = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

  const mod = (n, m = 26) => ((n % m) + m) % m;
  const gcd = (a, b) => {
    a = Math.abs(a); b = Math.abs(b);
    while (b !== 0) { const t = b; b = a % b; a = t; }
    return a;
  };

  const modInverse26 = (k) => {
    k = mod(k, 26);
    if (gcd(k, 26) !== 1) return null;
    for (let x = 1; x < 26; x++) {
      if ((k * x) % 26 === 1) return x;
    }
    return null;
  };

  const VALID_MULT_KEYS = [1, 3, 5, 7, 9, 11, 15, 17, 19, 21, 23, 25];
  const cleanAlpha = (str) => (str || "").toUpperCase().replace(/[^A-Z]/g, "");
  const l2n = (ch) => ch.charCodeAt(0) - 65;
  const n2l = (n) => ALPHA[mod(n, 26)];

  // ------------------------------------------------------------------------
  // 1. CAESAR CIPHER (Fixed K = 3)
  // ------------------------------------------------------------------------
  function caesar(text, mode = "encrypt") {
    return additive(text, 3, mode, "Caesar (Fixed K=3)");
  }

  // ------------------------------------------------------------------------
  // 2. ADDITIVE CIPHER (Shift by K, 0..25)
  // ------------------------------------------------------------------------
  function additive(text, key, mode = "encrypt", label = "Additive") {
    const clean = cleanAlpha(text);
    if (!clean) return { error: "Please enter at least one alphabetic character (A-Z)." };
    const k = parseInt(key, 10);
    if (Number.isNaN(k)) return { error: "Key K must be an integer between 0 and 25." };
    const K = mod(k, 26);

    const steps = [];
    let out = "";
    for (let i = 0; i < clean.length; i++) {
      const ch = clean[i];
      const v = l2n(ch);
      const raw = mode === "encrypt" ? v + K : v - K;
      const res = mod(raw, 26);
      const outCh = n2l(res);
      out += outCh;
      steps.push({
        idx: i + 1,
        inChar: ch,
        inNum: v,
        key: K,
        calc: mode === "encrypt" ? `${v} + ${K} = ${raw} -> ${res}` : `${v} - ${K} = ${raw} -> ${res}`,
        outChar: outCh,
        outNum: res
      });
    }
    return {
      output: out,
      steps,
      meta: { algorithm: label, key: K, mode, formula: mode === "encrypt" ? `C = (P + ${K}) mod 26` : `P = (C - ${K}) mod 26` }
    };
  }

  // ------------------------------------------------------------------------
  // 3. MULTIPLICATIVE CIPHER (C = (P * K) mod 26, gcd(K, 26) = 1)
  // ------------------------------------------------------------------------
  function multiplicative(text, key, mode = "encrypt") {
    const clean = cleanAlpha(text);
    if (!clean) return { error: "Please enter at least one alphabetic character (A-Z)." };
    const k = parseInt(key, 10);
    if (Number.isNaN(k)) return { error: "Key K must be an integer." };
    const K = mod(k, 26);
    const inv = modInverse26(K);
    if (inv === null) {
      return {
        error: `Invalid Multiplicative Key K=${k}: gcd(${K}, 26) = ${gcd(K, 26)} ≠ 1. Valid keys are odd numbers except 13: [${VALID_MULT_KEYS.join(", ")}].`
      };
    }

    const mult = mode === "encrypt" ? K : inv;
    const steps = [];
    let out = "";
    for (let i = 0; i < clean.length; i++) {
      const ch = clean[i];
      const v = l2n(ch);
      const raw = v * mult;
      const res = mod(raw, 26);
      const outCh = n2l(res);
      out += outCh;
      steps.push({
        idx: i + 1,
        inChar: ch,
        inNum: v,
        key: mode === "encrypt" ? `K=${K}` : `K⁻¹=${inv}`,
        calc: `${v} × ${mult} = ${raw} -> ${res}`,
        outChar: outCh,
        outNum: res
      });
    }
    return {
      output: out,
      steps,
      meta: { algorithm: "Multiplicative", key: K, inverse: inv, mode, formula: mode === "encrypt" ? `C = (P × ${K}) mod 26` : `P = (C × ${inv}) mod 26` }
    };
  }

  // ------------------------------------------------------------------------
  // 4. AFFINE CIPHER (C = (aP + b) mod 26, P = a^-1(C - b) mod 26)
  // ------------------------------------------------------------------------
  function affine(text, aVal, bVal, mode = "encrypt") {
    const clean = cleanAlpha(text);
    if (!clean) return { error: "Please enter at least one alphabetic character (A-Z)." };
    const a = mod(parseInt(aVal, 10), 26);
    const b = mod(parseInt(bVal, 10), 26);
    if (Number.isNaN(a) || Number.isNaN(b)) return { error: "Keys a and b must be integers." };
    const aInv = modInverse26(a);
    if (aInv === null) {
      return {
        error: `Invalid Affine key a=${aVal}: gcd(${a}, 26) = ${gcd(a, 26)} ≠ 1. Key 'a' must be in [${VALID_MULT_KEYS.join(", ")}].`
      };
    }

    const steps = [];
    let out = "";
    for (let i = 0; i < clean.length; i++) {
      const ch = clean[i];
      const v = l2n(ch);
      let raw, res, calc;
      if (mode === "encrypt") {
        raw = a * v + b;
        res = mod(raw, 26);
        calc = `${a}×${v} + ${b} = ${raw} -> ${res}`;
      } else {
        const diff = mod(v - b, 26);
        raw = aInv * diff;
        res = mod(raw, 26);
        calc = `${aInv}×(${v}-${b} -> ${diff}) = ${raw} -> ${res}`;
      }
      const outCh = n2l(res);
      out += outCh;
      steps.push({
        idx: i + 1,
        inChar: ch,
        inNum: v,
        key: `a=${a}, b=${b}`,
        calc,
        outChar: outCh,
        outNum: res
      });
    }
    return {
      output: out,
      steps,
      meta: { algorithm: "Affine", a, b, aInverse: aInv, mode, formula: mode === "encrypt" ? `C = (${a}P + ${b}) mod 26` : `P = ${aInv}(C - ${b}) mod 26` }
    };
  }

  // ------------------------------------------------------------------------
  // 5. PLAYFAIR CIPHER (5x5 Matrix, I/J combined, X for doubles, Z at odd end)
  // ------------------------------------------------------------------------
  function buildPlayfairMatrix(keyword) {
    const kw = cleanAlpha(keyword).replace(/J/g, "I");
    const seen = new Set();
    const cells = [];
    const kwCountSet = new Set();
    for (const ch of kw) {
      if (!seen.has(ch)) { seen.add(ch); cells.push(ch); kwCountSet.add(ch); }
    }
    for (const ch of ALPHA) {
      if (ch === "J") continue;
      if (!seen.has(ch)) { seen.add(ch); cells.push(ch); }
    }
    const grid = [];
    const pos = {};
    for (let r = 0; r < 5; r++) {
      const row = [];
      for (let c = 0; c < 5; c++) {
        const ch = cells[r * 5 + c];
        row.push(ch);
        pos[ch] = { r, c };
      }
      grid.push(row);
    }
    return { grid, pos, kwSet: kwCountSet };
  }

  function playfair(text, keyword, mode = "encrypt") {
    const raw = cleanAlpha(text).replace(/J/g, "I");
    const kw = cleanAlpha(keyword);
    if (!raw) return { error: "Please enter alphabetic text." };
    if (!kw) return { error: "Please enter an alphabetic keyword (e.g., MONARCHY)." };

    const { grid, pos, kwSet } = buildPlayfairMatrix(kw);
    const pairs = [];

    if (mode === "encrypt") {
      let i = 0;
      while (i < raw.length) {
        const a = raw[i];
        if (i + 1 >= raw.length) {
          pairs.push([a, "Z"]); // Lecture rule: odd last letter -> add Z
          i += 1;
        } else if (a === raw[i + 1]) {
          pairs.push([a, a === "X" ? "Z" : "X"]); // Double letter -> insert X
          i += 1;
        } else {
          pairs.push([a, raw[i + 1]]);
          i += 2;
        }
      }
    } else {
      if (raw.length % 2 !== 0) {
        return { error: "Playfair ciphertext must have an even number of letters." };
      }
      for (let i = 0; i < raw.length; i += 2) {
        pairs.push([raw[i], raw[i + 1]]);
      }
    }

    const shift = mode === "encrypt" ? 1 : 4; // +1 or -1 mod 5
    const steps = [];
    let out = "";
    pairs.forEach(([a, b], idx) => {
      const pa = pos[a], pb = pos[b];
      let oa, ob, rule;
      if (pa.r === pb.r) {
        rule = "Same Row";
        oa = grid[pa.r][(pa.c + shift) % 5];
        ob = grid[pb.r][(pb.c + shift) % 5];
      } else if (pa.c === pb.c) {
        rule = "Same Column";
        oa = grid[(pa.r + shift) % 5][pa.c];
        ob = grid[(pb.r + shift) % 5][pb.c];
      } else {
        rule = "Rectangle";
        oa = grid[pa.r][pb.c];
        ob = grid[pb.r][pa.c];
      }
      out += oa + ob;
      steps.push({ idx: idx + 1, pair: a + b, rule, result: oa + ob });
    });

    return {
      output: out,
      steps,
      meta: { algorithm: "Playfair", keyword: kw, grid, kwSet: Array.from(kwSet), pairs: pairs.map(p => p.join("")), mode }
    };
  }

  // ------------------------------------------------------------------------
  // 6. HILL CIPHER (Supports 2x2 and 3x3 Matrices, C = K * P mod 26)
  // ------------------------------------------------------------------------
  function detMatrixMod26(M) {
    const n = M.length;
    if (n === 2) {
      return mod(M[0][0] * M[1][1] - M[0][1] * M[1][0], 26);
    }
    if (n === 3) {
      const a = M[0][0], b = M[0][1], c = M[0][2];
      const d = M[1][0], e = M[1][1], f = M[1][2];
      const g = M[2][0], h = M[2][1], i = M[2][2];
      const raw = a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g);
      return mod(raw, 26);
    }
    return 0;
  }

  function invertMatrixMod26(M) {
    const n = M.length;
    const det = detMatrixMod26(M);
    const detInv = modInverse26(det);
    if (detInv === null) return { error: `Matrix not invertible mod 26: det(K) mod 26 = ${det}, gcd(${det}, 26) = ${gcd(det, 26)} ≠ 1.`, det };

    let adj;
    if (n === 2) {
      adj = [
        [M[1][1], -M[0][1]],
        [-M[1][0], M[0][0]]
      ];
    } else {
      adj = Array.from({ length: 3 }, () => [0, 0, 0]);
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) {
          const minor = [];
          for (let mr = 0; mr < 3; mr++) {
            if (mr === r) continue;
            const row = [];
            for (let mc = 0; mc < 3; mc++) {
              if (mc === c) continue;
              row.push(M[mr][mc]);
            }
            minor.push(row);
          }
          const sign = (r + c) % 2 === 0 ? 1 : -1;
          const cof = sign * (minor[0][0] * minor[1][1] - minor[0][1] * minor[1][0]);
          adj[c][r] = cof; // transpose
        }
      }
    }
    const inv = adj.map(row => row.map(v => mod(detInv * v, 26)));
    return { inv, det, detInv };
  }

  function hill(text, matrix, mode = "encrypt") {
    const clean = cleanAlpha(text);
    if (!clean) return { error: "Please enter alphabetic text." };
    const n = matrix.length;
    if (n !== 2 && n !== 3) return { error: "Hill cipher supports 2×2 or 3×3 key matrices." };

    const K = matrix.map(r => r.map(v => mod(parseInt(v, 10), 26)));
    if (K.some(r => r.some(v => Number.isNaN(v)))) return { error: "All key matrix entries must be valid integers." };

    const invInfo = invertMatrixMod26(K);
    if (invInfo.error) return { error: invInfo.error };

    const activeM = mode === "encrypt" ? K : invInfo.inv;
    let padded = clean;
    while (padded.length % n !== 0) padded += "X";

    const steps = [];
    let out = "";
    for (let i = 0; i < padded.length; i += n) {
      const blockStr = padded.slice(i, i + n);
      const vec = blockStr.split("").map(l2n);
      const resVec = [];
      const calcs = [];
      for (let r = 0; r < n; r++) {
        let sum = 0;
        const terms = [];
        for (let c = 0; c < n; c++) {
          sum += activeM[r][c] * vec[c];
          terms.push(`${activeM[r][c]}×${vec[c]}`);
        }
        const mVal = mod(sum, 26);
        resVec.push(mVal);
        calcs.push(`${terms.join("+")}=${sum}->${mVal}`);
      }
      const outBlock = resVec.map(n2l).join("");
      out += outBlock;
      steps.push({
        idx: i / n + 1,
        inBlock: blockStr,
        inVec: `(${vec.join(", ")})`,
        calc: calcs.join(" | "),
        outVec: `(${resVec.join(", ")})`,
        outBlock
      });
    }

    return {
      output: out,
      steps,
      meta: {
        algorithm: `Hill (${n}×${n})`,
        det: invInfo.det,
        detInv: invInfo.detInv,
        K,
        KInv: invInfo.inv,
        mode
      }
    };
  }

  function hillMatrixFromKeyword(keyword, size = 3) {
    const clean = cleanAlpha(keyword);
    if (clean.length !== size * size) return null;
    const M = [];
    for (let r = 0; r < size; r++) {
      const row = [];
      for (let c = 0; c < size; c++) row.push(l2n(clean[r * size + c]));
      M.push(row);
    }
    return M;
  }

  // ------------------------------------------------------------------------
  // 7. VIGENÈRE CIPHER (Repeating Keyword)
  // ------------------------------------------------------------------------
  function vigenere(text, keyword, mode = "encrypt") {
    const clean = cleanAlpha(text);
    const kw = cleanAlpha(keyword);
    if (!clean) return { error: "Please enter alphabetic text." };
    if (!kw) return { error: "Please enter an alphabetic keyword (e.g., LEMON)." };

    const steps = [];
    let out = "";
    for (let i = 0; i < clean.length; i++) {
      const ch = clean[i];
      const v = l2n(ch);
      const kCh = kw[i % kw.length];
      const kv = l2n(kCh);
      const raw = mode === "encrypt" ? v + kv : v - kv;
      const res = mod(raw, 26);
      const outCh = n2l(res);
      out += outCh;
      steps.push({
        idx: i + 1,
        inChar: ch,
        inNum: v,
        key: `${kCh}=${kv}`,
        calc: mode === "encrypt" ? `${v} + ${kv} = ${raw} -> ${res}` : `${v} - ${kv} = ${raw} -> ${res}`,
        outChar: outCh,
        outNum: res
      });
    }
    return {
      output: out,
      steps,
      meta: { algorithm: "Vigenère", keyword: kw, period: kw.length, mode }
    };
  }

  // ------------------------------------------------------------------------
  // 8. AUTOKEY CIPHER (Key stream = k1, P1, P2, ...)
  // ------------------------------------------------------------------------
  function autokey(text, initialKey, mode = "encrypt") {
    const clean = cleanAlpha(text);
    if (!clean) return { error: "Please enter alphabetic text." };
    let k1;
    const trimmed = String(initialKey ?? "").trim().toUpperCase();
    if (/^\d+$/.test(trimmed)) {
      k1 = mod(parseInt(trimmed, 10), 26);
    } else if (/^[A-Z]$/.test(trimmed)) {
      k1 = l2n(trimmed);
    } else {
      return { error: "Initial key k1 must be a number (0-25, e.g., 12) or a single letter (A-Z)." };
    }

    const steps = [];
    let out = "";
    let curKey = k1;
    let curKeyLabel = `k1=${k1}`;
    for (let i = 0; i < clean.length; i++) {
      const ch = clean[i];
      const v = l2n(ch);
      const raw = mode === "encrypt" ? v + curKey : v - curKey;
      const res = mod(raw, 26);
      const outCh = n2l(res);
      out += outCh;
      steps.push({
        idx: i + 1,
        inChar: ch,
        inNum: v,
        key: curKeyLabel,
        calc: mode === "encrypt" ? `${v} + ${curKey} = ${raw} -> ${res}` : `${v} - ${curKey} = ${raw} -> ${res}`,
        outChar: outCh,
        outNum: res
      });
      // Next key is the plaintext letter!
      const plainNum = mode === "encrypt" ? v : res;
      curKey = plainNum;
      curKeyLabel = `${n2l(plainNum)}=${plainNum}`;
    }
    return {
      output: out,
      steps,
      meta: { algorithm: "Autokey", k1, mode }
    };
  }

  // ------------------------------------------------------------------------
  // 9. ONE-TIME PAD (OTP — Random numeric keys mod 26, same length as message)
  // ------------------------------------------------------------------------
  function oneTimePad(text, keyInput, mode = "encrypt") {
    const clean = cleanAlpha(text);
    if (!clean) return { error: "Please enter alphabetic text." };

    let keys = [];
    const trimmed = String(keyInput || "").trim();
    if (!trimmed) return { error: "Provide a key stream of numbers (e.g., 13 7 11 6 5 9 3 19 23) or letters matching message length." };

    if (/^[\d\s,]+$/.test(trimmed)) {
      keys = trimmed.split(/[\s,]+/).filter(Boolean).map(n => mod(parseInt(n, 10), 26));
    } else {
      keys = cleanAlpha(trimmed).split("").map(l2n);
    }

    if (keys.length < clean.length) {
      return { error: `One-Time Pad key length (${keys.length}) must be at least equal to message length (${clean.length})!` };
    }

    const steps = [];
    let out = "";
    for (let i = 0; i < clean.length; i++) {
      const ch = clean[i];
      const v = l2n(ch);
      const kv = keys[i];
      const raw = mode === "encrypt" ? v + kv : v - kv;
      const res = mod(raw, 26);
      const outCh = n2l(res);
      out += outCh;
      steps.push({
        idx: i + 1,
        inChar: ch,
        inNum: v,
        key: kv,
        calc: mode === "encrypt" ? `${v} + ${kv} = ${raw} -> ${res}` : `${v} - ${kv} = ${raw} -> ${res}`,
        outChar: outCh,
        outNum: res
      });
    }
    return {
      output: out,
      steps,
      meta: { algorithm: "One-Time Pad", keyStream: keys.slice(0, clean.length).join(" "), mode }
    };
  }

  function generateOTPKey(length) {
    const arr = [];
    for (let i = 0; i < length; i++) arr.push(Math.floor(Math.random() * 26));
    return arr.join(" ");
  }

  // ------------------------------------------------------------------------
  // 10. KASISKI METHOD (Cryptanalysis to find Vigenère Key Length m)
  // ------------------------------------------------------------------------
  function kasiskiAnalysis(ciphertext, minLen = 3) {
    const clean = cleanAlpha(ciphertext);
    if (clean.length < 6) return { error: "Ciphertext too short for Kasiski examination (need at least 6 letters)." };

    const occurrences = {};
    for (let len = minLen; len <= Math.min(5, Math.floor(clean.length / 2)); len++) {
      for (let i = 0; i <= clean.length - len; i++) {
        const sub = clean.slice(i, i + len);
        if (!occurrences[sub]) occurrences[sub] = [];
        occurrences[sub].push(i + 1); // 1-indexed as in lecture
      }
    }

    const repeats = [];
    const factorCounts = {};
    Object.entries(occurrences).forEach(([seq, positions]) => {
      if (positions.length >= 2) {
        const distances = [];
        for (let i = 1; i < positions.length; i++) {
          const d = positions[i] - positions[i - 1];
          distances.push(d);
          for (let f = 2; f <= Math.min(d, 20); f++) {
            if (d % f === 0) factorCounts[f] = (factorCounts[f] || 0) + 1;
          }
        }
        repeats.push({ seq, positions, distances });
      }
    });

    repeats.sort((a, b) => b.seq.length - a.seq.length || b.positions.length - a.positions.length);

    // Compute overall GCD of distances if available
    const allDistances = repeats.flatMap(r => r.distances);
    let overallGcd = allDistances.length ? allDistances.reduce((acc, d) => gcd(acc, d)) : null;

    const rankedFactors = Object.entries(factorCounts)
      .map(([f, count]) => ({ factor: parseInt(f, 10), count }))
      .sort((a, b) => b.count - a.count || b.factor - a.factor);

    return {
      cleanLength: clean.length,
      repeats: repeats.slice(0, 15),
      rankedFactors: rankedFactors.slice(0, 8),
      overallGcd,
      likelyKeyLengths: rankedFactors.slice(0, 3).map(x => x.factor)
    };
  }

  // ========================================================================
  // CLASSICAL TRANSPOSITION CIPHERS (Lecture 3 Part 2)
  // ========================================================================

  // 11. RAIL FENCE CIPHER
  function railFence(text, rails, mode = "encrypt") {
    const clean = cleanAlpha(text);
    const depth = parseInt(rails, 10);
    if (!clean) return { error: "Please enter text." };
    if (Number.isNaN(depth) || depth < 2 || depth > 12) return { error: "Depth (rails) must be between 2 and 12." };

    const n = clean.length;
    const pattern = [];
    let r = 0, dir = 1;
    for (let i = 0; i < n; i++) {
      pattern.push(r);
      if (r === 0) dir = 1;
      else if (r === depth - 1) dir = -1;
      r += dir;
    }

    const grid = Array.from({ length: depth }, () => Array(n).fill(""));
    let out = "";

    if (mode === "encrypt") {
      for (let i = 0; i < n; i++) grid[pattern[i]][i] = clean[i];
      for (let row = 0; row < depth; row++) {
        for (let col = 0; col < n; col++) if (grid[row][col]) out += grid[row][col];
      }
    } else {
      const counts = Array(depth).fill(0);
      pattern.forEach(row => counts[row]++);
      let idx = 0;
      for (let row = 0; row < depth; row++) {
        for (let col = 0; col < n; col++) {
          if (pattern[col] === row) grid[row][col] = clean[idx++];
        }
      }
      for (let i = 0; i < n; i++) out += grid[pattern[i]][i];
    }

    return { output: out, grid, meta: { algorithm: "Rail Fence", depth, mode } };
  }

  // 12. ROW TRANSPOSITION (Keyless: write row by row, read col by col)
  function rowTransposition(text, colsInput, mode = "encrypt") {
    const clean = cleanAlpha(text);
    const cols = parseInt(colsInput, 10);
    if (!clean) return { error: "Please enter text." };
    if (Number.isNaN(cols) || cols < 2 || cols > 20) return { error: "Number of columns must be between 2 and 20." };

    const rows = Math.ceil(clean.length / cols);
    const grid = Array.from({ length: rows }, () => Array(cols).fill(""));
    let out = "";

    if (mode === "encrypt") {
      let idx = 0;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (idx < clean.length) grid[r][c] = clean[idx++];
        }
      }
      for (let c = 0; c < cols; c++) {
        for (let r = 0; r < rows; r++) if (grid[r][c]) out += grid[r][c];
      }
    } else {
      const fullCols = clean.length % cols === 0 ? cols : clean.length % cols;
      let idx = 0;
      for (let c = 0; c < cols; c++) {
        const colLen = c < fullCols ? rows : rows - 1;
        for (let r = 0; r < colLen; r++) grid[r][c] = clean[idx++];
      }
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) if (grid[r][c]) out += grid[r][c];
      }
    }

    return { output: out, grid, meta: { algorithm: "Row Transposition (Keyless)", cols, rows, mode } };
  }

  // Helper: parse permutation key e.g. "31452" or "3 1 4 5 2" -> [3,1,4,5,2] (1-indexed)
  function parsePermKey(keyStr) {
    const s = String(keyStr || "").trim();
    if (!s) return { error: "Please enter a permutation key (e.g., 31452 or 4312567)." };
    const nums = s.includes(" ") || s.includes(",")
      ? s.split(/[\s,]+/).filter(Boolean).map(Number)
      : s.split("").map(Number);
    const kLen = nums.length;
    if (kLen < 2) return { error: "Key must have at least 2 digits." };
    const sorted = [...nums].sort((a, b) => a - b);
    for (let i = 0; i < kLen; i++) {
      if (sorted[i] !== i + 1) {
        return { error: `Key must be a valid permutation of 1..${kLen} (e.g., 31452).` };
      }
    }
    return { key: nums };
  }

  // 13. BLOCK TRANSPOSITION (Keyed — Lecture Slide 8 & 9: pad Z, permute within each block)
  function blockTransposition(text, keyStr, mode = "encrypt") {
    const clean = cleanAlpha(text);
    if (!clean) return { error: "Please enter text." };
    const parsed = parsePermKey(keyStr);
    if (parsed.error) return { error: parsed.error };
    const key = parsed.key;
    const bSize = key.length;

    let work = clean;
    if (mode === "encrypt") {
      while (work.length % bSize !== 0) work += "Z";
    } else if (work.length % bSize !== 0) {
      return { error: `Ciphertext length (${work.length}) must be a multiple of block size (${bSize}).` };
    }

    const blocks = [];
    let out = "";
    for (let i = 0; i < work.length; i += bSize) {
      const blk = work.slice(i, i + bSize);
      const outArr = Array(bSize);
      if (mode === "encrypt") {
        // out[j] = blk[key[j] - 1]
        for (let j = 0; j < bSize; j++) outArr[j] = blk[key[j] - 1];
      } else {
        // inverse: out[key[j] - 1] = blk[j]
        for (let j = 0; j < bSize; j++) outArr[key[j] - 1] = blk[j];
      }
      const resBlk = outArr.join("");
      out += resBlk;
      blocks.push({ input: blk, output: resBlk });
    }

    return { output: out, blocks, meta: { algorithm: "Block Transposition (Keyed)", key: key.join(""), blockSize: bSize, mode } };
  }

  // 14. KEYED COLUMNAR / COMBINED TRANSPOSITION (Lecture Slide 11 & Slide 14)
  // variant = "lecture" (Slide 11: permute cols using key, then read cols 1..k)
  // variant = "rank"    (Slide 14: write row by row, read columns in ascending rank 1..k)
  function keyedColumnar(text, keyStr, mode = "encrypt", variant = "lecture") {
    const clean = cleanAlpha(text);
    if (!clean) return { error: "Please enter text." };
    const parsed = parsePermKey(keyStr);
    if (parsed.error) return { error: parsed.error };
    const key = parsed.key;
    const cols = key.length;

    let work = clean;
    if (mode === "encrypt") {
      while (work.length % cols !== 0) work += "Z";
    } else if (work.length % cols !== 0) {
      return { error: `Ciphertext length (${work.length}) must be a multiple of key length (${cols}).` };
    }

    const rows = work.length / cols;
    // Reading order of original columns:
    // In "lecture" mode (key 31452): new col j takes orig col (key[j]-1), then we read new col 0, 1, ..., cols-1
    // -> colOrder[j] = key[j] - 1
    // In "rank" mode (key 4312567): we read col with label 1 first, then label 2, etc.
    // -> colOrder[rank-1] = key.indexOf(rank)
    const colOrder = [];
    if (variant === "lecture") {
      for (let j = 0; j < cols; j++) colOrder.push(key[j] - 1);
    } else {
      for (let rank = 1; rank <= cols; rank++) colOrder.push(key.indexOf(rank));
    }

    const grid = Array.from({ length: rows }, () => Array(cols).fill(""));
    const permutedGrid = Array.from({ length: rows }, () => Array(cols).fill(""));
    let out = "";

    if (mode === "encrypt") {
      let idx = 0;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) grid[r][c] = work[idx++];
      }
      for (let j = 0; j < cols; j++) {
        const origCol = colOrder[j];
        for (let r = 0; r < rows; r++) {
          permutedGrid[r][j] = grid[r][origCol];
          out += grid[r][origCol];
        }
      }
    } else {
      let idx = 0;
      for (let j = 0; j < cols; j++) {
        const origCol = colOrder[j];
        for (let r = 0; r < rows; r++) {
          const ch = work[idx++];
          permutedGrid[r][j] = ch;
          grid[r][origCol] = ch;
        }
      }
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) out += grid[r][c];
      }
    }

    return {
      output: out,
      grid,
      permutedGrid,
      meta: { algorithm: variant === "lecture" ? "Combined Keyed Columnar (Slide 11)" : "Rank-Order Columnar (Slide 14)", key: key.join(""), variant, rows, cols, mode }
    };
  }

  // 15. DOUBLE TRANSPOSITION (Lecture Slide 12 & Slide 15)
  function doubleTransposition(text, key1Str, key2Str, mode = "encrypt", variant = "lecture") {
    const k2 = key2Str && key2Str.trim() ? key2Str : key1Str;
    if (mode === "encrypt") {
      const stage1 = keyedColumnar(text, key1Str, "encrypt", variant);
      if (stage1.error) return stage1;
      const stage2 = keyedColumnar(stage1.output, k2, "encrypt", variant);
      if (stage2.error) return stage2;
      return {
        output: stage2.output,
        middleText: stage1.output,
        stage1,
        stage2,
        meta: { algorithm: "Double Transposition", key1: key1Str, key2: k2, variant, mode }
      };
    } else {
      const stage1 = keyedColumnar(text, k2, "decrypt", variant);
      if (stage1.error) return stage1;
      const stage2 = keyedColumnar(stage1.output, key1Str, "decrypt", variant);
      if (stage2.error) return stage2;
      return {
        output: stage2.output,
        middleText: stage1.output,
        stage1,
        stage2,
        meta: { algorithm: "Double Transposition", key1: key1Str, key2: k2, variant, mode }
      };
    }
  }

  // ========================================================================
  // 16. ENIGMA 3-ROTOR MACHINE (Historical Wehrmacht Rotors I, II, III + Reflector B)
  // ========================================================================
  const ENIGMA_ROTORS = {
    I:   { wiring: "EKMFLGDQVZNTOWYHXUSPAIBRCJ", notch: "Q" },
    II:  { wiring: "AJDKSIRUXBLHWTMCQGZNPYFVOE", notch: "E" },
    III: { wiring: "BDFHJLCPRTXVZNYEIWGAKMUSQO", notch: "V" }
  };
  const REFLECTOR_B = "YRUHQSLDPXNGOKMIEBFZCWVJAT";

  function enigmaProcess(text, startPositions = "AAA", plugboardStr = "") {
    const clean = cleanAlpha(text);
    if (!clean) return { error: "Please enter alphabetic text." };
    const posStr = cleanAlpha(startPositions);
    if (posStr.length !== 3) return { error: "Rotor initial key must be 3 letters (e.g., AAA or KEY)." };

    // Parse plugboard pairs like "AB CD EF"
    const plugMap = {};
    for (const ch of ALPHA) plugMap[ch] = ch;
    const pairs = (plugboardStr || "").toUpperCase().trim().split(/[\s,]+/).filter(Boolean);
    const usedPlug = new Set();
    for (const p of pairs) {
      if (!/^[A-Z]{2}$/.test(p) || p[0] === p[1]) {
        return { error: `Invalid plugboard pair "${p}". Use distinct letter pairs like "AB CD".` };
      }
      if (usedPlug.has(p[0]) || usedPlug.has(p[1])) {
        return { error: `Plugboard letter reused in "${p}". Each letter can only be wired once.` };
      }
      usedPlug.add(p[0]); usedPlug.add(p[1]);
      plugMap[p[0]] = p[1];
      plugMap[p[1]] = p[0];
    }

    // Slow (Left: I), Medium (Middle: II), Fast (Right: III)
    let pL = l2n(posStr[0]), pM = l2n(posStr[1]), pR = l2n(posStr[2]);
    const rL = ENIGMA_ROTORS.I, rM = ENIGMA_ROTORS.II, rR = ENIGMA_ROTORS.III;
    const invWiring = (w) => {
      const inv = Array(26);
      for (let i = 0; i < 26; i++) inv[l2n(w[i])] = i;
      return inv;
    };
    const invL = invWiring(rL.wiring), invM = invWiring(rM.wiring), invR = invWiring(rR.wiring);

    const passFwd = (c, wiring, offset) => mod(l2n(wiring[mod(c + offset, 26)]) - offset, 26);
    const passBwd = (c, invW, offset) => mod(invW[mod(c + offset, 26)] - offset, 26);

    const steps = [];
    let out = "";
    for (let i = 0; i < clean.length; i++) {
      // Stepping mechanism (Fast steps every keystroke; triggers medium/slow at notches)
      const atMidNotch = n2l(pM) === rM.notch;
      const atRightNotch = n2l(pR) === rR.notch;
      if (atMidNotch) { pL = mod(pL + 1, 26); pM = mod(pM + 1, 26); }
      else if (atRightNotch) { pM = mod(pM + 1, 26); }
      pR = mod(pR + 1, 26);

      const inCh = clean[i];
      let c = l2n(plugMap[inCh]);
      c = passFwd(c, rR.wiring, pR);
      c = passFwd(c, rM.wiring, pM);
      c = passFwd(c, rL.wiring, pL);
      c = l2n(REFLECTOR_B[c]);
      c = passBwd(c, invL, pL);
      c = passBwd(c, invM, pM);
      c = passBwd(c, invR, pR);
      const outCh = plugMap[n2l(c)];
      out += outCh;

      steps.push({
        idx: i + 1,
        rotors: `${n2l(pL)}-${n2l(pM)}-${n2l(pR)}`,
        inChar: inCh,
        outChar: outCh
      });
    }

    return {
      output: out,
      finalRotors: [n2l(pL), n2l(pM), n2l(pR)],
      steps,
      meta: { algorithm: "Enigma 3-Rotor (I-II-III + Reflector B)", startPositions: posStr }
    };
  }

  // ========================================================================
  // 17. STEGANOGRAPHY (Zero-Width Unicode Text Stego + LSB Canvas Helper)
  // ========================================================================
  const ZW_ZERO = "\u200B"; // Zero Width Space
  const ZW_ONE  = "\u200C"; // Zero Width Non-Joiner
  const ZW_MARK = "\u200D"; // Delimiter

  function stegoTextHide(coverText, secretMessage) {
    if (!coverText || !secretMessage) return { error: "Provide both a cover text and a secret message." };
    const bytes = new TextEncoder().encode(secretMessage);
    let hidden = ZW_MARK;
    for (const b of bytes) {
      const bin = b.toString(2).padStart(8, "0");
      for (const bit of bin) hidden += bit === "1" ? ZW_ONE : ZW_ZERO;
    }
    hidden += ZW_MARK;
    // Inject seamlessly after first word
    const spaceIdx = coverText.indexOf(" ");
    const stegoText = spaceIdx > 0
      ? coverText.slice(0, spaceIdx) + hidden + coverText.slice(spaceIdx)
      : coverText + hidden;
    return { output: stegoText, hiddenBits: bytes.length * 8 };
  }

  function stegoTextExtract(stegoText) {
    if (!stegoText) return { error: "Paste text containing a hidden message." };
    const start = stegoText.indexOf(ZW_MARK);
    const end = stegoText.lastIndexOf(ZW_MARK);
    if (start === -1 || end <= start) return { error: "No hidden zero-width message detected in this text." };
    const payload = stegoText.slice(start + 1, end);
    let bits = "";
    for (const ch of payload) {
      if (ch === ZW_ZERO) bits += "0";
      else if (ch === ZW_ONE) bits += "1";
    }
    if (bits.length === 0 || bits.length % 8 !== 0) return { error: "Corrupted hidden bitstream." };
    const bytes = new Uint8Array(bits.length / 8);
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = parseInt(bits.slice(i * 8, i * 8 + 8), 2);
    }
    return { output: new TextDecoder().decode(bytes), extractedBits: bits.length };
  }

  return {
    ALPHA, VALID_MULT_KEYS, mod, gcd, modInverse26, cleanAlpha, l2n, n2l,
    caesar, additive, multiplicative, affine,
    buildPlayfairMatrix, playfair,
    detMatrixMod26, invertMatrixMod26, hill, hillMatrixFromKeyword,
    vigenere, autokey, oneTimePad, generateOTPKey, kasiskiAnalysis,
    railFence, rowTransposition, blockTransposition, keyedColumnar, doubleTransposition,
    enigmaProcess, stegoTextHide, stegoTextExtract
  };
})();
