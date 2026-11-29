/* ==========================================================================
   CryptoVault AI — Modern Cryptography Engine (100% Pure JS, Zero Dependencies)
   Works offline over file:// and online without SecureContext limitations.
   Covers:
     - Block Cipher Components (P-Box, S-Box, XOR, Circular Shift, Swap, Split/Combine)
     - DES (FIPS 46-3, 16 Feistel Rounds + Round Trace), 2DES, 3DES (2-key & 3-key EDE)
     - AES-128 & AES-256 (FIPS 197, ECB Raw Block & CBC Text Mode w/ PKCS#7)
     - RSA (BigInt Keygen, Modular Exponentiation, Extended Euclidean Inverse)
     - Hashing: SHA-256, SHA-1, SHA-512 + Avalanche Effect Bit-Diff Analyzer
   ========================================================================== */

const ModernCrypto = (() => {
  // ========================================================================
  // COMMON HEX / BIT / UTF-8 HELPERS
  // ========================================================================
  const hexToBin = (hex) => {
    const clean = hex.replace(/[^0-9a-fA-F]/g, "");
    let out = "";
    for (let i = 0; i < clean.length; i++) {
      out += parseInt(clean[i], 16).toString(2).padStart(4, "0");
    }
    return out;
  };

  const binToHex = (bin) => {
    let out = "";
    for (let i = 0; i < bin.length; i += 4) {
      out += parseInt(bin.slice(i, i + 4), 2).toString(16).toUpperCase();
    }
    return out;
  };

  const bytesToHex = (bytes) => Array.from(bytes).map(b => b.toString(16).padStart(2, "0")).join("").toUpperCase();

  const hexToBytes = (hex) => {
    const clean = hex.replace(/[^0-9a-fA-F]/g, "");
    if (clean.length % 2 !== 0) return null;
    const out = new Uint8Array(clean.length / 2);
    for (let i = 0; i < out.length; i++) {
      out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
    }
    return out;
  };

  const permuteBits = (bits, table) => {
    let out = "";
    for (let i = 0; i < table.length; i++) out += bits[table[i] - 1];
    return out;
  };

  const xorBits = (a, b) => {
    let out = "";
    for (let i = 0; i < a.length; i++) out += (a[i] === b[i] ? "0" : "1");
    return out;
  };

  const rotLeftBits = (bits, shift) => {
    const n = bits.length;
    const s = ((shift % n) + n) % n;
    return bits.slice(s) + bits.slice(0, s);
  };

  const rotRightBits = (bits, shift) => {
    const n = bits.length;
    const s = ((shift % n) + n) % n;
    return bits.slice(n - s) + bits.slice(0, n - s);
  };

  // ========================================================================
  // DES TABLES (FIPS 46-3 — Verified against Lecture 5 Slides)
  // ========================================================================
  const DES_IP = [
    58,50,42,34,26,18,10,2, 60,52,44,36,28,20,12,4,
    62,54,46,38,30,22,14,6, 64,56,48,40,32,24,16,8,
    57,49,41,33,25,17,9,1,  59,51,43,35,27,19,11,3,
    61,53,45,37,29,21,13,5, 63,55,47,39,31,23,15,7
  ];
  const DES_FP = [
    40,8,48,16,56,24,64,32, 39,7,47,15,55,23,63,31,
    38,6,46,14,54,22,62,30, 37,5,45,13,53,21,61,29,
    36,4,44,12,52,20,60,28, 35,3,43,11,51,19,59,27,
    34,2,42,10,50,18,58,26, 33,1,41,9,49,17,57,25
  ];
  const DES_PC1 = [
    57,49,41,33,25,17,9,  1,58,50,42,34,26,18,
    10,2,59,51,43,35,27,  19,11,3,60,52,44,36,
    63,55,47,39,31,23,15, 7,62,54,46,38,30,22,
    14,6,61,53,45,37,29,  21,13,5,28,20,12,4
  ];
  const DES_PC2 = [
    14,17,11,24,1,5,3,28,   15,6,21,10,23,19,12,4,
    26,8,16,7,27,20,13,2,   41,52,31,37,47,55,30,40,
    51,45,33,48,44,49,39,56, 34,53,46,42,50,36,29,32
  ];
  const DES_E = [
    32,1,2,3,4,5,     4,5,6,7,8,9,
    8,9,10,11,12,13,  12,13,14,15,16,17,
    16,17,18,19,20,21, 20,21,22,23,24,25,
    24,25,26,27,28,29, 28,29,30,31,32,1
  ];
  const DES_P = [
    16,7,20,21,29,12,28,17, 1,15,23,26,5,18,31,10,
    2,8,24,14,32,27,3,9,    19,13,30,6,22,11,4,25
  ];
  const DES_SHIFTS = [1,1,2,2,2,2,2,2,1,2,2,2,2,2,2,1];
  const DES_SBOX = [
    [[14,4,13,1,2,15,11,8,3,10,6,12,5,9,0,7],[0,15,7,4,14,2,13,1,10,6,12,11,9,5,3,8],[4,1,14,8,13,6,2,11,15,12,9,7,3,10,5,0],[15,12,8,2,4,9,1,7,5,11,3,14,10,0,6,13]],
    [[15,1,8,14,6,11,3,4,9,7,2,13,12,0,5,10],[3,13,4,7,15,2,8,14,12,0,1,10,6,9,11,5],[0,14,7,11,10,4,13,1,5,8,12,6,9,3,2,15],[13,8,10,1,3,15,4,2,11,6,7,12,0,5,14,9]],
    [[10,0,9,14,6,3,15,5,1,13,12,7,11,4,2,8],[13,7,0,9,3,4,6,10,2,8,5,14,12,11,15,1],[13,6,4,9,8,15,3,0,11,1,2,12,5,10,14,7],[1,10,13,0,6,9,8,7,4,15,14,3,11,5,2,12]],
    [[7,13,14,3,0,6,9,10,1,2,8,5,11,12,4,15],[13,8,11,5,6,15,0,3,4,7,2,12,1,10,14,9],[10,6,9,0,12,11,7,13,15,1,3,14,5,2,8,4],[3,15,0,6,10,1,13,8,9,4,5,11,12,7,2,14]],
    [[2,12,4,1,7,10,11,6,8,5,3,15,13,0,14,9],[14,11,2,12,4,7,13,1,5,0,15,10,3,9,8,6],[4,2,1,11,10,13,7,8,15,9,12,5,6,3,0,14],[11,8,12,7,1,14,2,13,6,15,0,9,10,4,5,3]],
    [[12,1,10,15,9,2,6,8,0,13,3,4,14,7,5,11],[10,15,4,2,7,12,9,5,6,1,13,14,0,11,3,8],[9,14,15,5,2,8,12,3,7,0,4,10,1,13,11,6],[4,3,2,12,9,5,15,10,11,14,1,7,6,0,8,13]],
    [[4,11,2,14,15,0,8,13,3,12,9,7,5,10,6,1],[13,0,11,7,4,9,1,10,14,3,5,12,2,15,8,6],[1,4,11,13,12,3,7,14,10,15,6,8,0,5,9,2],[6,11,13,8,1,4,10,7,9,5,0,15,14,2,3,12]],
    [[13,2,8,4,6,15,11,1,10,9,3,14,5,0,12,7],[1,15,13,8,10,3,7,4,12,5,6,11,0,14,9,2],[7,11,4,1,9,12,14,2,0,6,10,13,15,3,5,8],[2,1,14,7,4,10,8,13,15,12,9,0,3,5,6,11]]
  ];

  // ========================================================================
  // 1. MODERN BLOCK CIPHER COMPONENTS LAB (Lecture 4)
  // ========================================================================
  function runPBox(bitsStr, tableStr) {
    const bits = (bitsStr || "").replace(/[^01]/g, "");
    const table = (tableStr || "").trim().split(/[\s,]+/).filter(Boolean).map(Number);
    if (!bits) return { error: "Enter a binary input (e.g., 1011)." };
    if (!table.length || table.some(Number.isNaN)) return { error: "Enter valid 1-based bit positions (e.g., 4 2 3 1)." };
    for (const pos of table) {
      if (pos < 1 || pos > bits.length) {
        return { error: `Table position ${pos} is out of range for ${bits.length}-bit input (must be 1..${bits.length}).` };
      }
    }
    const output = permuteBits(bits, table);
    let type = "Straight P-Box (Invertible)";
    let invertible = true;
    if (table.length > bits.length) { type = "Expansion P-Box (Not Invertible)"; invertible = false; }
    else if (table.length < bits.length) { type = "Compression P-Box (Not Invertible)"; invertible = false; }
    else if (new Set(table).size !== table.length) { type = "Non-Bijective P-Box (Not Invertible)"; invertible = false; }
    return { input: bits, output, table, type, invertible };
  }

  function runSBoxDES(bits6Str, sboxIndex = 1) {
    const bits = (bits6Str || "").replace(/[^01]/g, "");
    if (bits.length !== 6) return { error: "DES S-Box requires exactly 6 input bits (e.g., 100011)." };
    const idx = parseInt(sboxIndex, 10) - 1;
    if (idx < 0 || idx > 7) return { error: "Select S-Box 1 through 8." };
    const rowBin = bits[0] + bits[5];
    const colBin = bits.slice(1, 5);
    const row = parseInt(rowBin, 2);
    const col = parseInt(colBin, 2);
    const decVal = DES_SBOX[idx][row][col];
    const outBin = decVal.toString(2).padStart(4, "0");
    return {
      input: bits, sboxNum: idx + 1, rowBin, row, colBin, col, decVal, output: outBin,
      table: DES_SBOX[idx]
    };
  }

  function runBitOps(op, inputA, paramB) {
    const a = (inputA || "").replace(/[^01]/g, "");
    if (!a) return { error: "Enter binary bits (0s and 1s)." };
    if (op === "xor") {
      const b = (paramB || "").replace(/[^01]/g, "");
      if (b.length !== a.length) return { error: `XOR requires equal bit lengths (Input: ${a.length} bits, Key: ${b.length} bits).` };
      return { op: "XOR", inputA: a, inputB: b, output: xorBits(a, b) };
    }
    if (op === "shiftLeft") {
      const k = parseInt(paramB, 10) || 1;
      return { op: `Circular Shift Left (${k})`, inputA: a, shift: k, output: rotLeftBits(a, k) };
    }
    if (op === "shiftRight") {
      const k = parseInt(paramB, 10) || 1;
      return { op: `Circular Shift Right (${k})`, inputA: a, shift: k, output: rotRightBits(a, k) };
    }
    if (op === "swap") {
      if (a.length % 2 !== 0) return { error: "Swap requires an even number of bits (e.g., 8 bits: 01110011)." };
      const half = a.length / 2;
      const left = a.slice(0, half), right = a.slice(half);
      return { op: "Swap Halves", inputA: a, left, right, output: right + left };
    }
    if (op === "split") {
      if (a.length % 2 !== 0) return { error: "Split requires an even number of bits." };
      const half = a.length / 2;
      return { op: "Split & Combine", inputA: a, left: a.slice(0, half), right: a.slice(half), output: `${a.slice(0, half)}  |  ${a.slice(half)}` };
    }
    return { error: "Unknown bit operation." };
  }

  // ========================================================================
  // 2. DES, DOUBLE DES (2DES), TRIPLE DES (3DES) — Full FIPS 46-3
  // ========================================================================
  function desGenerateSubkeys(keyHex) {
    const cleanKey = keyHex.replace(/[^0-9a-fA-F]/g, "").toUpperCase();
    if (cleanKey.length !== 16) return { error: "DES Key must be exactly 16 hex characters (64 bits including 8 parity bits)." };
    const keyBin = hexToBin(cleanKey);
    const key56 = permuteBits(keyBin, DES_PC1);
    let C = key56.slice(0, 28);
    let D = key56.slice(28);
    const subkeys = [];
    for (let r = 0; r < 16; r++) {
      C = rotLeftBits(C, DES_SHIFTS[r]);
      D = rotLeftBits(D, DES_SHIFTS[r]);
      subkeys.push(permuteBits(C + D, DES_PC2));
    }
    return { subkeys, key56Hex: binToHex(key56) };
  }

  function desInitialPermutationHex(hex16) {
    const clean = (hex16 || "").replace(/[^0-9a-fA-F]/g, "").toUpperCase();
    if (clean.length !== 16) return { error: "Input must be 16 hex characters (64 bits)." };
    const ipBin = permuteBits(hexToBin(clean), DES_IP);
    return { input: clean, output: binToHex(ipBin), binary: ipBin };
  }

  function desBlock(hex16, keyHex16, mode = "encrypt") {
    const cleanIn = (hex16 || "").replace(/[^0-9a-fA-F]/g, "").toUpperCase();
    if (cleanIn.length !== 16) return { error: "DES block input must be exactly 16 hex characters (64 bits)." };
    const keyGen = desGenerateSubkeys(keyHex16);
    if (keyGen.error) return keyGen;

    const keys = mode === "encrypt" ? keyGen.subkeys : [...keyGen.subkeys].reverse();
    const inBin = hexToBin(cleanIn);
    const ipBin = permuteBits(inBin, DES_IP);
    let L = ipBin.slice(0, 32);
    let R = ipBin.slice(32);

    const rounds = [];
    for (let i = 0; i < 16; i++) {
      const expanded = permuteBits(R, DES_E);
      const xored = xorBits(expanded, keys[i]);
      let sOut = "";
      for (let b = 0; b < 8; b++) {
        const chunk = xored.slice(b * 6, b * 6 + 6);
        const row = parseInt(chunk[0] + chunk[5], 2);
        const col = parseInt(chunk.slice(1, 5), 2);
        sOut += DES_SBOX[b][row][col].toString(2).padStart(4, "0");
      }
      const fOut = permuteBits(sOut, DES_P);
      const nextL = R;
      const nextR = xorBits(L, fOut);
      L = nextL;
      R = nextR;
      rounds.push({
        round: i + 1,
        keyHex: binToHex(keys[i]),
        L: binToHex(L),
        R: binToHex(R),
        fOut: binToHex(fOut)
      });
    }

    const preOutput = R + L; // 32-bit Swap before FP
    const fpBin = permuteBits(preOutput, DES_FP);
    const outputHex = binToHex(fpBin);

    return {
      output: outputHex,
      ipHex: binToHex(ipBin),
      fpHex: outputHex,
      rounds
    };
  }

  function normalizeDesKey(keyInput) {
    const raw = (keyInput || "").trim();
    const hexClean = raw.replace(/^0x/i, "").replace(/\s+/g, "");
    if (/^[0-9a-fA-F]{16}$/.test(hexClean)) return hexClean.toUpperCase();
    // Convert UTF-8 string to 8 bytes (pad/truncate) -> 16 hex
    const enc = new TextEncoder().encode(raw);
    const buf = new Uint8Array(8);
    for (let i = 0; i < 8; i++) buf[i] = i < enc.length ? enc[i] : 0;
    return bytesToHex(buf);
  }

  function desTextOrHex(input, keyInput, mode = "encrypt", inputType = "hex", variant = "des", key2Input = "", key3Input = "") {
    if (!input || !input.trim()) return { error: "Please enter plaintext or ciphertext." };
    if (!keyInput || !keyInput.trim()) return { error: "Please enter Key 1 (16 hex chars or 8-char text)." };

    const k1 = normalizeDesKey(keyInput);
    const k2 = (variant === "2des" || variant === "3des2" || variant === "3des3")
      ? (key2Input && key2Input.trim() ? normalizeDesKey(key2Input) : null) : null;
    const k3 = variant === "3des3"
      ? (key3Input && key3Input.trim() ? normalizeDesKey(key3Input) : null) : null;

    if ((variant === "2des" || variant === "3des2" || variant === "3des3") && !k2) {
      return { error: "Please enter Key 2 for Double/Triple DES." };
    }
    if (variant === "3des3" && !k3) {
      return { error: "Please enter Key 3 for 3-Key Triple DES." };
    }

    const runBlockVariant = (blkHex, dir) => {
      if (variant === "des") return desBlock(blkHex, k1, dir);
      if (variant === "2des") {
        if (dir === "encrypt") {
          const s1 = desBlock(blkHex, k1, "encrypt");
          const s2 = desBlock(s1.output, k2, "encrypt");
          return { output: s2.output, middleText: s1.output, rounds: s2.rounds, ipHex: s1.ipHex };
        } else {
          const s1 = desBlock(blkHex, k2, "decrypt");
          const s2 = desBlock(s1.output, k1, "decrypt");
          return { output: s2.output, middleText: s1.output, rounds: s2.rounds, ipHex: s1.ipHex };
        }
      }
      // 3DES (EDE): Enc = E(k3, D(k2, E(k1, P))), Dec = D(k1, E(k2, D(k3, C)))
      const effK3 = variant === "3des2" ? k1 : k3;
      if (dir === "encrypt") {
        const s1 = desBlock(blkHex, k1, "encrypt");
        const s2 = desBlock(s1.output, k2, "decrypt");
        const s3 = desBlock(s2.output, effK3, "encrypt");
        return { output: s3.output, stage1: s1.output, stage2: s2.output, rounds: s1.rounds, ipHex: s1.ipHex };
      } else {
        const s1 = desBlock(blkHex, effK3, "decrypt");
        const s2 = desBlock(s1.output, k2, "encrypt");
        const s3 = desBlock(s2.output, k1, "decrypt");
        return { output: s3.output, stage1: s1.output, stage2: s2.output, rounds: s3.rounds, ipHex: s1.ipHex };
      }
    };

    if (inputType === "hex") {
      const cleanHex = input.replace(/^0x/i, "").replace(/[^0-9a-fA-F]/g, "").toUpperCase();
      if (cleanHex.length === 0 || cleanHex.length % 16 !== 0) {
        return { error: `Hex input must be a multiple of 16 hex chars (64-bit blocks). Got ${cleanHex.length} hex chars.` };
      }
      let outHex = "";
      let firstRes = null;
      for (let i = 0; i < cleanHex.length; i += 16) {
        const res = runBlockVariant(cleanHex.slice(i, i + 16), mode);
        if (res.error) return res;
        if (!firstRes) firstRes = res;
        outHex += res.output;
      }
      return { output: outHex, k1, k2, k3, firstBlockTrace: firstRes, variant, mode, inputType };
    } else {
      // UTF-8 Text mode with PKCS#7 padding (encrypt -> hex, decrypt hex -> UTF-8)
      if (mode === "encrypt") {
        const bytes = new TextEncoder().encode(input);
        const padLen = 8 - (bytes.length % 8);
        const padded = new Uint8Array(bytes.length + padLen);
        padded.set(bytes);
        padded.fill(padLen, bytes.length);
        const hexAll = bytesToHex(padded);
        let outHex = "";
        let firstRes = null;
        for (let i = 0; i < hexAll.length; i += 16) {
          const res = runBlockVariant(hexAll.slice(i, i + 16), "encrypt");
          if (!firstRes) firstRes = res;
          outHex += res.output;
        }
        return { output: outHex, k1, k2, k3, firstBlockTrace: firstRes, variant, mode, inputType };
      } else {
        const cleanHex = input.replace(/[^0-9a-fA-F]/g, "").toUpperCase();
        if (cleanHex.length === 0 || cleanHex.length % 16 !== 0) {
          return { error: "Ciphertext for decryption must be a valid hex string (multiple of 16 hex chars)." };
        }
        let decHex = "";
        let firstRes = null;
        for (let i = 0; i < cleanHex.length; i += 16) {
          const res = runBlockVariant(cleanHex.slice(i, i + 16), "decrypt");
          if (!firstRes) firstRes = res;
          decHex += res.output;
        }
        const rawBytes = hexToBytes(decHex);
        const padLen = rawBytes[rawBytes.length - 1];
        if (padLen < 1 || padLen > 8) return { error: "Decryption failed: invalid PKCS#7 padding (wrong key or corrupted ciphertext)." };
        for (let i = rawBytes.length - padLen; i < rawBytes.length; i++) {
          if (rawBytes[i] !== padLen) return { error: "Decryption failed: padding mismatch (check your key!)." };
        }
        const unpadded = rawBytes.slice(0, rawBytes.length - padLen);
        return { output: new TextDecoder().decode(unpadded), k1, k2, k3, firstBlockTrace: firstRes, variant, mode, inputType };
      }
    }
  }

  // ========================================================================
  // 3. AES-128 & AES-256 (Pure JS FIPS 197 — ECB Hex & CBC Text Mode)
  // ========================================================================
  const AES_SBOX = new Uint8Array([
    0x63,0x7c,0x77,0x7b,0xf2,0x6b,0x6f,0xc5,0x30,0x01,0x67,0x2b,0xfe,0xd7,0xab,0x76,
    0xca,0x82,0xc9,0x7d,0xfa,0x59,0x47,0xf0,0xad,0xd4,0xa2,0xaf,0x9c,0xa4,0x72,0xc0,
    0xb7,0xfd,0x93,0x26,0x36,0x3f,0xf7,0xcc,0x34,0xa5,0xe5,0xf1,0x71,0xd8,0x31,0x15,
    0x04,0xc7,0x23,0xc3,0x18,0x96,0x05,0x9a,0x07,0x12,0x80,0xe2,0xeb,0x27,0xb2,0x75,
    0x09,0x83,0x2c,0x1a,0x1b,0x6e,0x5a,0xa0,0x52,0x3b,0xd6,0xb3,0x29,0xe3,0x2f,0x84,
    0x53,0xd1,0x00,0xed,0x20,0xfc,0xb1,0x5b,0x6a,0xcb,0xbe,0x39,0x4a,0x4c,0x58,0xcf,
    0xd0,0xef,0xaa,0xfb,0x43,0x4d,0x33,0x85,0x45,0xf9,0x02,0x7f,0x50,0x3c,0x9f,0xa8,
    0x51,0xa3,0x40,0x8f,0x92,0x9d,0x38,0xf5,0xbc,0xb6,0xda,0x21,0x10,0xff,0xf3,0xd2,
    0xcd,0x0c,0x13,0xec,0x5f,0x97,0x44,0x17,0xc4,0xa7,0x7e,0x3d,0x64,0x5d,0x19,0x73,
    0x60,0x81,0x4f,0xdc,0x22,0x2a,0x90,0x88,0x46,0xee,0xb8,0x14,0xde,0x5e,0x0b,0xdb,
    0xe0,0x32,0x3a,0x0a,0x49,0x06,0x24,0x5c,0xc2,0xd3,0xac,0x62,0x91,0x95,0xe4,0x79,
    0xe7,0xc8,0x37,0x6d,0x8d,0xd5,0x4e,0xa9,0x6c,0x56,0xf4,0xea,0x65,0x7a,0xae,0x08,
    0xba,0x78,0x25,0x2e,0x1c,0xa6,0xb4,0xc6,0xe8,0xdd,0x74,0x1f,0x4b,0xbd,0x8b,0x8a,
    0x70,0x3e,0xb5,0x66,0x48,0x03,0xf6,0x0e,0x61,0x35,0x57,0xb9,0x86,0xc1,0x1d,0x9e,
    0xe1,0xf8,0x98,0x11,0x69,0xd9,0x8e,0x94,0x9b,0x1e,0x87,0xe9,0xce,0x55,0x28,0xdf,
    0x8c,0xa1,0x89,0x0d,0xbf,0xe6,0x42,0x68,0x41,0x99,0x2d,0x0f,0xb0,0x54,0xbb,0x16
  ]);
  const AES_INV_SBOX = new Uint8Array(256);
  for (let i = 0; i < 256; i++) AES_INV_SBOX[AES_SBOX[i]] = i;
  const AES_RCON = [0x00,0x01,0x02,0x04,0x08,0x10,0x20,0x40,0x80,0x1b,0x36];

  const gfMul = (a, b) => {
    let p = 0;
    for (let i = 0; i < 8; i++) {
      if (b & 1) p ^= a;
      const hi = a & 0x80;
      a = (a << 1) & 0xff;
      if (hi) a ^= 0x1b;
      b >>= 1;
    }
    return p;
  };

  function aesKeyExpansion(keyBytes) {
    const Nk = keyBytes.length / 4; // 4 (AES-128) or 8 (AES-256)
    const Nr = Nk + 6;              // 10 or 14
    const totalWords = 4 * (Nr + 1);
    const w = new Uint8Array(totalWords * 4);
    w.set(keyBytes);
    for (let i = Nk; i < totalWords; i++) {
      let t0 = w[(i - 1) * 4], t1 = w[(i - 1) * 4 + 1], t2 = w[(i - 1) * 4 + 2], t3 = w[(i - 1) * 4 + 3];
      if (i % Nk === 0) {
        const tmp = t0;
        t0 = AES_SBOX[t1] ^ AES_RCON[i / Nk];
        t1 = AES_SBOX[t2];
        t2 = AES_SBOX[t3];
        t3 = AES_SBOX[tmp];
      } else if (Nk > 6 && i % Nk === 4) {
        t0 = AES_SBOX[t0]; t1 = AES_SBOX[t1]; t2 = AES_SBOX[t2]; t3 = AES_SBOX[t3];
      }
      w[i * 4]     = w[(i - Nk) * 4]     ^ t0;
      w[i * 4 + 1] = w[(i - Nk) * 4 + 1] ^ t1;
      w[i * 4 + 2] = w[(i - Nk) * 4 + 2] ^ t2;
      w[i * 4 + 3] = w[(i - Nk) * 4 + 3] ^ t3;
    }
    return { w, Nr };
  }

  function aesEncryptBlock(block16, keyBytes) {
    const { w, Nr } = aesKeyExpansion(keyBytes);
    const s = new Uint8Array(block16);
    const addRK = (round) => { for (let i = 0; i < 16; i++) s[i] ^= w[round * 16 + i]; };
    addRK(0);
    for (let r = 1; r <= Nr; r++) {
      // SubBytes
      for (let i = 0; i < 16; i++) s[i] = AES_SBOX[s[i]];
      // ShiftRows (column-major: row r, col c -> index c*4 + r)
      let t = s[1]; s[1]=s[5]; s[5]=s[9]; s[9]=s[13]; s[13]=t;
      t = s[2]; s[2]=s[10]; s[10]=t; t = s[6]; s[6]=s[14]; s[14]=t;
      t = s[15]; s[15]=s[11]; s[11]=s[7]; s[7]=s[3]; s[3]=t;
      // MixColumns
      if (r < Nr) {
        for (let c = 0; c < 4; c++) {
          const i = c * 4;
          const a0 = s[i], a1 = s[i+1], a2 = s[i+2], a3 = s[i+3];
          s[i]   = gfMul(a0,2) ^ gfMul(a1,3) ^ a2 ^ a3;
          s[i+1] = a0 ^ gfMul(a1,2) ^ gfMul(a2,3) ^ a3;
          s[i+2] = a0 ^ a1 ^ gfMul(a2,2) ^ gfMul(a3,3);
          s[i+3] = gfMul(a0,3) ^ a1 ^ a2 ^ gfMul(a3,2);
        }
      }
      addRK(r);
    }
    return s;
  }

  function aesDecryptBlock(block16, keyBytes) {
    const { w, Nr } = aesKeyExpansion(keyBytes);
    const s = new Uint8Array(block16);
    const addRK = (round) => { for (let i = 0; i < 16; i++) s[i] ^= w[round * 16 + i]; };
    addRK(Nr);
    for (let r = Nr - 1; r >= 0; r--) {
      // InvShiftRows
      let t = s[13]; s[13]=s[9]; s[9]=s[5]; s[5]=s[1]; s[1]=t;
      t = s[2]; s[2]=s[10]; s[10]=t; t = s[6]; s[6]=s[14]; s[14]=t;
      t = s[3]; s[3]=s[7]; s[7]=s[11]; s[11]=s[15]; s[15]=t;
      // InvSubBytes
      for (let i = 0; i < 16; i++) s[i] = AES_INV_SBOX[s[i]];
      addRK(r);
      // InvMixColumns
      if (r > 0) {
        for (let c = 0; c < 4; c++) {
          const i = c * 4;
          const a0 = s[i], a1 = s[i+1], a2 = s[i+2], a3 = s[i+3];
          s[i]   = gfMul(a0,14) ^ gfMul(a1,11) ^ gfMul(a2,13) ^ gfMul(a3,9);
          s[i+1] = gfMul(a0,9)  ^ gfMul(a1,14) ^ gfMul(a2,11) ^ gfMul(a3,13);
          s[i+2] = gfMul(a0,13) ^ gfMul(a1,9)  ^ gfMul(a2,14) ^ gfMul(a3,11);
          s[i+3] = gfMul(a0,11) ^ gfMul(a1,13) ^ gfMul(a2,9)  ^ gfMul(a3,14);
        }
      }
    }
    return s;
  }

  function deriveAesKey(keyStr, keySizeBits = 128) {
    const byteLen = keySizeBits === 256 ? 32 : 16;
    const cleanHex = keyStr.trim().replace(/^0x/i, "").replace(/\s+/g, "");
    if (cleanHex.length === byteLen * 2 && /^[0-9a-fA-F]+$/.test(cleanHex)) {
      return hexToBytes(cleanHex);
    }
    // Derive deterministic key bytes using SHA-256 of passphrase
    const hashHex = sha256(keyStr);
    return hexToBytes(hashHex).slice(0, byteLen);
  }

  function aesProcess(input, keyStr, mode = "encrypt", keySizeBits = 128, cipherMode = "cbc") {
    if (!input || !input.trim()) return { error: "Please enter input text or hex." };
    if (!keyStr || !keyStr.trim()) return { error: "Please enter an AES key (passphrase or hex key)." };
    const keyBytes = deriveAesKey(keyStr, keySizeBits);
    const rounds = keySizeBits === 256 ? 14 : 10;

    if (cipherMode === "ecb-hex") {
      const cleanHex = input.replace(/^0x/i, "").replace(/[^0-9a-fA-F]/g, "");
      if (cleanHex.length === 0 || cleanHex.length % 32 !== 0) {
        return { error: "Raw AES Hex Block mode requires a multiple of 32 hex chars (128-bit blocks)." };
      }
      const inBytes = hexToBytes(cleanHex);
      const outBytes = new Uint8Array(inBytes.length);
      for (let i = 0; i < inBytes.length; i += 16) {
        const blk = inBytes.slice(i, i + 16);
        const res = mode === "encrypt" ? aesEncryptBlock(blk, keyBytes) : aesDecryptBlock(blk, keyBytes);
        outBytes.set(res, i);
      }
      return { output: bytesToHex(outBytes), keyHex: bytesToHex(keyBytes), rounds, cipherMode: "ECB (Raw 128-bit Hex)" };
    }

    // CBC Mode with random 16-byte IV prepended (IV:Ciphertext in Hex)
    if (mode === "encrypt") {
      const plainBytes = new TextEncoder().encode(input);
      const padLen = 16 - (plainBytes.length % 16);
      const padded = new Uint8Array(plainBytes.length + padLen);
      padded.set(plainBytes);
      padded.fill(padLen, plainBytes.length);

      const iv = new Uint8Array(16);
      for (let i = 0; i < 16; i++) iv[i] = Math.floor(Math.random() * 256);

      const out = new Uint8Array(16 + padded.length);
      out.set(iv, 0);
      let prev = iv;
      for (let i = 0; i < padded.length; i += 16) {
        const blk = new Uint8Array(16);
        for (let j = 0; j < 16; j++) blk[j] = padded[i + j] ^ prev[j];
        const enc = aesEncryptBlock(blk, keyBytes);
        out.set(enc, 16 + i);
        prev = enc;
      }
      return {
        output: bytesToHex(out),
        ivHex: bytesToHex(iv),
        keyHex: bytesToHex(keyBytes),
        rounds,
        cipherMode: `AES-${keySizeBits}-CBC (PKCS#7)`
      };
    } else {
      const cleanHex = input.replace(/[^0-9a-fA-F]/g, "");
      if (cleanHex.length < 64 || cleanHex.length % 32 !== 0) {
        return { error: "AES-CBC Ciphertext must be hex containing 16-byte IV + at least one 16-byte block (>= 64 hex chars)." };
      }
      const allBytes = hexToBytes(cleanHex);
      const iv = allBytes.slice(0, 16);
      const ct = allBytes.slice(16);
      const dec = new Uint8Array(ct.length);
      let prev = iv;
      for (let i = 0; i < ct.length; i += 16) {
        const blk = ct.slice(i, i + 16);
        const decBlk = aesDecryptBlock(blk, keyBytes);
        for (let j = 0; j < 16; j++) dec[i + j] = decBlk[j] ^ prev[j];
        prev = blk;
      }
      const padLen = dec[dec.length - 1];
      if (padLen < 1 || padLen > 16) return { error: "AES Decryption failed: invalid padding (wrong key or corrupted hex)." };
      for (let i = dec.length - padLen; i < dec.length; i++) {
        if (dec[i] !== padLen) return { error: "AES Decryption failed: padding mismatch (verify key!)." };
      }
      return {
        output: new TextDecoder().decode(dec.slice(0, dec.length - padLen)),
        ivHex: bytesToHex(iv),
        keyHex: bytesToHex(keyBytes),
        rounds,
        cipherMode: `AES-${keySizeBits}-CBC (PKCS#7)`
      };
    }
  }

  // ========================================================================
  // 4. RSA ASYMMETRIC CIPHER (Exact BigInt Arithmetic)
  // ========================================================================
  function isPrimeBig(n) {
    if (n < 2n) return false;
    if (n === 2n || n === 3n) return true;
    if (n % 2n === 0n || n % 3n === 0n) return false;
    for (let i = 5n; i * i <= n; i += 6n) {
      if (n % i === 0n || n % (i + 2n) === 0n) return false;
    }
    return true;
  }

  function gcdBig(a, b) {
    a = a < 0n ? -a : a;
    b = b < 0n ? -b : b;
    while (b !== 0n) { const t = b; b = a % b; a = t; }
    return a;
  }

  function modInverseBig(e, phi) {
    let [old_r, r] = [e, phi];
    let [old_s, s] = [1n, 0n];
    while (r !== 0n) {
      const q = old_r / r;
      [old_r, r] = [r, old_r - q * r];
      [old_s, s] = [s, old_s - q * s];
    }
    if (old_r !== 1n) return null;
    return ((old_s % phi) + phi) % phi;
  }

  function modPowBig(base, exp, modN) {
    let result = 1n;
    base = ((base % modN) + modN) % modN;
    while (exp > 0n) {
      if (exp & 1n) result = (result * base) % modN;
      exp >>= 1n;
      base = (base * base) % modN;
    }
    return result;
  }

  function rsaGenerateKeys(pVal, qVal, eVal) {
    let p, q, e;
    try { p = BigInt(pVal); q = BigInt(qVal); }
    catch { return { error: "Primes p and q must be valid integers." }; }
    if (!isPrimeBig(p)) return { error: `p = ${p} is NOT a prime number!` };
    if (!isPrimeBig(q)) return { error: `q = ${q} is NOT a prime number!` };
    if (p === q) return { error: "p and q must be distinct prime numbers." };

    const n = p * q;
    if (n < 256n) return { error: `Modulus n = p × q = ${n} is too small for ASCII text (choose primes with n >= 256, e.g., p=61, q=53).` };
    const phi = (p - 1n) * (q - 1n);

    if (eVal && String(eVal).trim()) {
      try { e = BigInt(eVal); } catch { return { error: "Public exponent e must be an integer." }; }
      if (e <= 1n || e >= phi || gcdBig(e, phi) !== 1n) {
        return { error: `Invalid e=${e}: must satisfy 1 < e < φ(n) (${phi}) and gcd(e, φ(n)) = 1.` };
      }
    } else {
      const candidates = [65537n, 17n, 7n, 5n, 3n];
      e = candidates.find(c => c < phi && gcdBig(c, phi) === 1n);
      if (!e) {
        for (let c = 3n; c < phi; c += 2n) {
          if (gcdBig(c, phi) === 1n) { e = c; break; }
        }
      }
    }

    const d = modInverseBig(e, phi);
    return {
      p: p.toString(), q: q.toString(),
      n: n.toString(), phi: phi.toString(),
      e: e.toString(), d: d.toString()
    };
  }

  function rsaEncrypt(plaintext, eStr, nStr) {
    if (!plaintext) return { error: "Enter text to encrypt with RSA." };
    let e, n;
    try { e = BigInt(eStr); n = BigInt(nStr); }
    catch { return { error: "Generate or provide valid Public Key (e, n)." }; }

    const bytes = new TextEncoder().encode(plaintext);
    const blocks = [];
    const steps = [];
    for (let i = 0; i < bytes.length; i++) {
      const m = BigInt(bytes[i]);
      if (m >= n) return { error: `Byte value ${m} >= modulus n (${n}). Use larger primes p, q.` };
      const c = modPowBig(m, e, n);
      blocks.push(c.toString());
      if (i < 12) steps.push({ char: plaintext[i] || `0x${bytes[i].toString(16)}`, m: m.toString(), c: c.toString() });
    }
    return { output: blocks.join(" "), steps, count: blocks.length };
  }

  function rsaDecrypt(cipherBlocksStr, dStr, nStr) {
    if (!cipherBlocksStr || !cipherBlocksStr.trim()) return { error: "Enter space-separated RSA cipher numbers." };
    let d, n;
    try { d = BigInt(dStr); n = BigInt(nStr); }
    catch { return { error: "Provide valid Private Key (d, n)." }; }

    const tokens = cipherBlocksStr.trim().split(/[\s,]+/).filter(Boolean);
    const bytes = new Uint8Array(tokens.length);
    const steps = [];
    for (let i = 0; i < tokens.length; i++) {
      let c;
      try { c = BigInt(tokens[i]); } catch { return { error: `Invalid cipher number: "${tokens[i]}"` }; }
      const m = modPowBig(c, d, n);
      if (m > 255n) return { error: `Decrypted value ${m} exceeds byte range (check your Private Key d, n).` };
      bytes[i] = Number(m);
      if (i < 12) steps.push({ c: c.toString(), m: m.toString(), char: String.fromCharCode(Number(m)) });
    }
    return { output: new TextDecoder().decode(bytes), steps };
  }

  // ========================================================================
  // 5. CRYPTOGRAPHIC HASHING (Pure JS SHA-256, SHA-1, SHA-512 + Avalanche)
  // ========================================================================
  function sha256(message) {
    const K = [
      0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
      0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
      0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
      0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
      0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
      0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
      0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
      0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2
    ];
    let H = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
    const bytes = new TextEncoder().encode(message);
    const bitLen = bytes.length * 8;
    const padLen = ((bytes.length + 9 + 63) & ~63);
    const buf = new Uint8Array(padLen);
    buf.set(bytes);
    buf[bytes.length] = 0x80;
    const dv = new DataView(buf.buffer);
    dv.setUint32(padLen - 8, Math.floor(bitLen / 0x100000000), false);
    dv.setUint32(padLen - 4, bitLen >>> 0, false);

    const rotr = (x, n) => (x >>> n) | (x << (32 - n));
    const W = new Uint32Array(64);
    for (let off = 0; off < padLen; off += 64) {
      for (let i = 0; i < 16; i++) W[i] = dv.getUint32(off + i * 4, false);
      for (let i = 16; i < 64; i++) {
        const s0 = rotr(W[i-15], 7) ^ rotr(W[i-15], 18) ^ (W[i-15] >>> 3);
        const s1 = rotr(W[i-2], 17) ^ rotr(W[i-2], 19) ^ (W[i-2] >>> 10);
        W[i] = (W[i-16] + s0 + W[i-7] + s1) >>> 0;
      }
      let [a, b, c, d, e, f, g, h] = H;
      for (let i = 0; i < 64; i++) {
        const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
        const ch = (e & f) ^ (~e & g);
        const t1 = (h + S1 + ch + K[i] + W[i]) >>> 0;
        const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
        const maj = (a & b) ^ (a & c) ^ (b & c);
        const t2 = (S0 + maj) >>> 0;
        h = g; g = f; f = e; e = (d + t1) >>> 0;
        d = c; c = b; b = a; a = (t1 + t2) >>> 0;
      }
      H = [(H[0]+a)>>>0,(H[1]+b)>>>0,(H[2]+c)>>>0,(H[3]+d)>>>0,(H[4]+e)>>>0,(H[5]+f)>>>0,(H[6]+g)>>>0,(H[7]+h)>>>0];
    }
    return H.map(v => v.toString(16).padStart(8, "0")).join("");
  }

  function sha1(message) {
    let h0 = 0x67452301, h1 = 0xEFCDAB89, h2 = 0x98BADCFE, h3 = 0x10325476, h4 = 0xC3D2E1F0;
    const bytes = new TextEncoder().encode(message);
    const bitLen = bytes.length * 8;
    const padLen = ((bytes.length + 9 + 63) & ~63);
    const buf = new Uint8Array(padLen);
    buf.set(bytes);
    buf[bytes.length] = 0x80;
    const dv = new DataView(buf.buffer);
    dv.setUint32(padLen - 8, Math.floor(bitLen / 0x100000000), false);
    dv.setUint32(padLen - 4, bitLen >>> 0, false);

    const rotl = (x, n) => ((x << n) | (x >>> (32 - n))) >>> 0;
    const W = new Uint32Array(80);
    for (let off = 0; off < padLen; off += 64) {
      for (let i = 0; i < 16; i++) W[i] = dv.getUint32(off + i * 4, false);
      for (let i = 16; i < 80; i++) W[i] = rotl(W[i-3] ^ W[i-8] ^ W[i-14] ^ W[i-16], 1);
      let a = h0, b = h1, c = h2, d = h3, e = h4;
      for (let i = 0; i < 80; i++) {
        let f, k;
        if (i < 20) { f = (b & c) | (~b & d); k = 0x5A827999; }
        else if (i < 40) { f = b ^ c ^ d; k = 0x6ED9EBA1; }
        else if (i < 60) { f = (b & c) | (b & d) | (c & d); k = 0x8F1BBCDC; }
        else { f = b ^ c ^ d; k = 0xCA62C1D6; }
        const temp = (rotl(a, 5) + f + e + k + W[i]) >>> 0;
        e = d; d = c; c = rotl(b, 30); b = a; a = temp;
      }
      h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0; h4 = (h4 + e) >>> 0;
    }
    return [h0, h1, h2, h3, h4].map(v => v.toString(16).padStart(8, "0")).join("");
  }

  function sha512(message) {
    const M64 = 0xffffffffffffffffn;
    const rotr64 = (x, n) => ((x >> n) | (x << (64n - n))) & M64;
    const K = [
      0x428a2f98d728ae22n,0x7137449123ef65cdn,0xb5c0fbcfec4d3b2fn,0xe9b5dba58189dbbcn,
      0x3956c25bf348b538n,0x59f111f1b605d019n,0x923f82a4af194f9bn,0xab1c5ed5da6d8118n,
      0xd807aa98a3030242n,0x12835b0145706fben,0x243185be4ee4b28cn,0x550c7dc3d5ffb4e2n,
      0x72be5d74f27b896fn,0x80deb1fe3b1696b1n,0x9bdc06a725c71235n,0xc19bf174cf692694n,
      0xe49b69c19ef14ad2n,0xefbe4786384f25e3n,0x0fc19dc68b8cd5b5n,0x240ca1cc77ac9c65n,
      0x2de92c6f592b0275n,0x4a7484aa6ea6e483n,0x5cb0a9dcbd41fbd4n,0x76f988da831153b5n,
      0x983e5152ee66dfabn,0xa831c66d2db43210n,0xb00327c898fb213fn,0xbf597fc7beef0ee4n,
      0xc6e00bf33da88fc2n,0xd5a79147930aa725n,0x06ca6351e003826fn,0x142929670a0e6e70n,
      0x27b70a8546d22ffcn,0x2e1b21385c26c926n,0x4d2c6dfc5ac42aedn,0x53380d139d95b3dfn,
      0x650a73548baf63den,0x766a0abb3c77b2a8n,0x81c2c92e47edaee6n,0x92722c851482353bn,
      0xa2bfe8a14cf10364n,0xa81a664bbc423001n,0xc24b8b70d0f89791n,0xc76c51a30654be30n,
      0xd192e819d6ef5218n,0xd69906245565a910n,0xf40e35855771202an,0x106aa07032bbd1b8n,
      0x19a4c116b8d2d0c8n,0x1e376c085141ab53n,0x2748774cdf8eeb99n,0x34b0bcb5e19b48a8n,
      0x391c0cb3c5c95a63n,0x4ed8aa4ae3418acbn,0x5b9cca4f7763e373n,0x682e6ff3d6b2b8a3n,
      0x748f82ee5defb2fcn,0x78a5636f43172f60n,0x84c87814a1f0ab72n,0x8cc702081a6439ecn,
      0x90befffa23631e28n,0xa4506cebde82bde9n,0xbef9a3f7b2c67915n,0xc67178f2e372532bn,
      0xca273eceea26619cn,0xd186b8c721c0c207n,0xeada7dd6cde0eb1en,0xf57d4f7fee6ed178n,
      0x06f067aa72176fban,0x0a637dc5a2c898a6n,0x113f9804bef90daen,0x1b710b35131c471bn,
      0x28db77f523047d84n,0x32caab7b40c72493n,0x3c9ebe0a15c9bebcn,0x431d67c49c100d4cn,
      0x4cc5d4becb3e42b6n,0x597f299cfc657e2an,0x5fcb6fab3ad6faecn,0x6c44198c4a475817n
    ];
    let H = [
      0x6a09e667f3bcc908n,0xbb67ae8584caa73bn,0x3c6ef372fe94f82bn,0xa54ff53a5f1d36f1n,
      0x510e527fade682d1n,0x9b05688c2b3e6c1fn,0x1f83d9abfb41bd6bn,0x5be0cd19137e2179n
    ];
    const bytes = new TextEncoder().encode(message);
    const bitLen = BigInt(bytes.length) * 8n;
    const padLen = ((bytes.length + 17 + 127) & ~127);
    const buf = new Uint8Array(padLen);
    buf.set(bytes);
    buf[bytes.length] = 0x80;
    const dv = new DataView(buf.buffer);
    dv.setBigUint64(padLen - 16, bitLen >> 64n, false);
    dv.setBigUint64(padLen - 8, bitLen & M64, false);

    const W = new Array(80);
    for (let off = 0; off < padLen; off += 128) {
      for (let i = 0; i < 16; i++) W[i] = dv.getBigUint64(off + i * 8, false);
      for (let i = 16; i < 80; i++) {
        const s0 = rotr64(W[i-15], 1n) ^ rotr64(W[i-15], 8n) ^ (W[i-15] >> 7n);
        const s1 = rotr64(W[i-2], 19n) ^ rotr64(W[i-2], 61n) ^ (W[i-2] >> 6n);
        W[i] = (W[i-16] + s0 + W[i-7] + s1) & M64;
      }
      let [a, b, c, d, e, f, g, h] = H;
      for (let i = 0; i < 80; i++) {
        const S1 = rotr64(e, 14n) ^ rotr64(e, 18n) ^ rotr64(e, 41n);
        const ch = (e & f) ^ ((~e & M64) & g);
        const t1 = (h + S1 + ch + K[i] + W[i]) & M64;
        const S0 = rotr64(a, 28n) ^ rotr64(a, 34n) ^ rotr64(a, 39n);
        const maj = (a & b) ^ (a & c) ^ (b & c);
        const t2 = (S0 + maj) & M64;
        h = g; g = f; f = e; e = (d + t1) & M64;
        d = c; c = b; b = a; a = (t1 + t2) & M64;
      }
      H = [
        (H[0]+a)&M64,(H[1]+b)&M64,(H[2]+c)&M64,(H[3]+d)&M64,
        (H[4]+e)&M64,(H[5]+f)&M64,(H[6]+g)&M64,(H[7]+h)&M64
      ];
    }
    return H.map(v => v.toString(16).padStart(16, "0")).join("");
  }

  function avalancheAnalyze(textA, textB) {
    const hA = sha256(textA || "");
    const hB = sha256(textB || "");
    const bA = hexToBin(hA);
    const bB = hexToBin(hB);
    let flipped = 0;
    const diffs = [];
    for (let i = 0; i < bA.length; i++) {
      const diff = bA[i] !== bB[i];
      if (diff) flipped++;
      diffs.push(diff);
    }
    return {
      hashA: hA, hashB: hB,
      totalBits: bA.length,
      flippedBits: flipped,
      percentage: ((flipped / bA.length) * 100).toFixed(2),
      diffs
    };
  }

  return {
    hexToBin, binToHex, bytesToHex, hexToBytes,
    DES_SBOX, DES_IP, DES_FP,
    runPBox, runSBoxDES, runBitOps,
    desInitialPermutationHex, desBlock, desTextOrHex,
    aesProcess, aesEncryptBlock, aesDecryptBlock,
    rsaGenerateKeys, rsaEncrypt, rsaDecrypt,
    sha256, sha1, sha512, avalancheAnalyze
  };
})();
