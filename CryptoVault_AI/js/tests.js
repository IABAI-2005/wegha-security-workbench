/* ==========================================================================
   CryptoVault AI — Automated Verification & Lecture Test Suite (24 Tests)
   Verifies every worked example in the 4 Course PDFs + Error Handling + NIST
   ========================================================================== */

const CryptoTests = (() => {
  function runAll() {
    const cases = [
      // --- CLASSICAL SUBSTITUTION (Study Guide Pages 2-6) ---
      {
        category: "Classical Substitution",
        name: "Caesar Cipher (ZEBRA, K=3)",
        run: () => {
          const enc = ClassicalCrypto.caesar("ZEBRA", "encrypt");
          const dec = ClassicalCrypto.caesar(enc.output, "decrypt");
          return { expected: "CHEUD -> ZEBRA", actual: `${enc.output} -> ${dec.output}`, pass: enc.output === "CHEUD" && dec.output === "ZEBRA" };
        }
      },
      {
        category: "Classical Substitution",
        name: "Additive Cipher (SECURE, K=15)",
        run: () => {
          const enc = ClassicalCrypto.additive("SECURE", 15, "encrypt");
          const dec = ClassicalCrypto.additive(enc.output, 15, "decrypt");
          return { expected: "HTRJGT -> SECURE", actual: `${enc.output} -> ${dec.output}`, pass: enc.output === "HTRJGT" && dec.output === "SECURE" };
        }
      },
      {
        category: "Classical Substitution",
        name: "Multiplicative Cipher (DOG, K=5, K⁻¹=21)",
        run: () => {
          const enc = ClassicalCrypto.multiplicative("DOG", 5, "encrypt");
          const dec = ClassicalCrypto.multiplicative(enc.output, 5, "decrypt");
          return { expected: "PSE -> DOG", actual: `${enc.output} -> ${dec.output}`, pass: enc.output === "PSE" && dec.output === "DOG" && enc.meta.inverse === 21 };
        }
      },
      {
        category: "Error Handling",
        name: "Multiplicative Rejects Invalid K=13 (gcd=13 ≠ 1)",
        run: () => {
          const res = ClassicalCrypto.multiplicative("DOG", 13, "encrypt");
          return { expected: "Error rejected", actual: res.error ? "Rejected cleanly" : res.output, pass: Boolean(res.error) };
        }
      },
      {
        category: "Classical Substitution",
        name: "Affine Cipher (DOG, a=5, b=8)",
        run: () => {
          const enc = ClassicalCrypto.affine("DOG", 5, 8, "encrypt");
          const dec = ClassicalCrypto.affine(enc.output, 5, 8, "decrypt");
          return { expected: "XAM -> DOG", actual: `${enc.output} -> ${dec.output}`, pass: enc.output === "XAM" && dec.output === "DOG" };
        }
      },
      {
        category: "Classical Substitution",
        name: "Playfair 5×5 (INSTRUMENTS, keyword MONARCHY)",
        run: () => {
          const enc = ClassicalCrypto.playfair("INSTRUMENTS", "MONARCHY", "encrypt");
          const dec = ClassicalCrypto.playfair(enc.output, "MONARCHY", "decrypt");
          return { expected: "GATLMZCLRQTX -> INSTRUMENTSZ", actual: `${enc.output} -> ${dec.output}`, pass: enc.output === "GATLMZCLRQTX" && dec.output === "INSTRUMENTSZ" };
        }
      },
      {
        category: "Classical Substitution",
        name: "Hill Cipher 2×2 (GOLD, K=[2 3; 3 6])",
        run: () => {
          const K = [[2, 3], [3, 6]];
          const enc = ClassicalCrypto.hill("GOLD", K, "encrypt");
          const dec = ClassicalCrypto.hill(enc.output, K, "decrypt");
          return { expected: "CYFZ -> GOLD", actual: `${enc.output} -> ${dec.output}`, pass: enc.output === "CYFZ" && dec.output === "GOLD" };
        }
      },
      {
        category: "Classical Substitution",
        name: "Hill Cipher 3×3 (ACT, key GYBNQKURP)",
        run: () => {
          const K = ClassicalCrypto.hillMatrixFromKeyword("GYBNQKURP", 3);
          const enc = ClassicalCrypto.hill("ACT", K, "encrypt");
          const dec = ClassicalCrypto.hill(enc.output, K, "decrypt");
          return { expected: "POH -> ACT", actual: `${enc.output} -> ${dec.output}`, pass: enc.output === "POH" && dec.output === "ACT" };
        }
      },
      {
        category: "Error Handling",
        name: "Hill Rejects Singular Matrix [2 4; 3 6] (det=0)",
        run: () => {
          const res = ClassicalCrypto.hill("GOLD", [[2, 4], [3, 6]], "encrypt");
          return { expected: "Error rejected", actual: res.error ? "Rejected cleanly" : res.output, pass: Boolean(res.error) };
        }
      },
      {
        category: "Classical Substitution",
        name: "Vigenère Cipher (ATTACKATDAWN, LEMON)",
        run: () => {
          const enc = ClassicalCrypto.vigenere("ATTACKATDAWN", "LEMON", "encrypt");
          const dec = ClassicalCrypto.vigenere(enc.output, "LEMON", "decrypt");
          return { expected: "LXFOPVEFRNHR -> ATTACKATDAWN", actual: `${enc.output} -> ${dec.output}`, pass: enc.output === "LXFOPVEFRNHR" && dec.output === "ATTACKATDAWN" };
        }
      },
      {
        category: "Classical Substitution",
        name: "Autokey Cipher (ATTACKISTODAY, k1=12)",
        run: () => {
          const enc = ClassicalCrypto.autokey("ATTACKISTODAY", 12, "encrypt");
          const dec = ClassicalCrypto.autokey(enc.output, 12, "decrypt");
          return { expected: "MTMTCMSALHRDY -> ATTACKISTODAY", actual: `${enc.output} -> ${dec.output}`, pass: enc.output === "MTMTCMSALHRDY" && dec.output === "ATTACKISTODAY" };
        }
      },
      {
        category: "Classical Substitution",
        name: "One-Time Pad (ATTACKNOW, Lecture Key)",
        run: () => {
          const k = "13 7 11 6 5 9 3 19 23";
          const enc = ClassicalCrypto.oneTimePad("ATTACKNOW", k, "encrypt");
          const dec = ClassicalCrypto.oneTimePad(enc.output, k, "decrypt");
          return { expected: "NAEGHTQHT -> ATTACKNOW", actual: `${enc.output} -> ${dec.output}`, pass: enc.output === "NAEGHTQHT" && dec.output === "ATTACKNOW" };
        }
      },
      {
        category: "Cryptanalysis",
        name: "Kasiski Method (Lecture VTW distance=9 -> m=3,9)",
        run: () => {
          const res = ClassicalCrypto.kasiskiAnalysis("ZICVTWQNGRZGVTWAVZHCQYGLMGJ");
          const hasVTW = res.repeats.some(r => r.seq === "VTW" && r.distances.includes(9));
          return { expected: "VTW dist=9, m∈{3,9}", actual: `gcd=${res.overallGcd}, likely=[${res.likelyKeyLengths.join(",")}]`, pass: hasVTW && res.overallGcd === 9 };
        }
      },
      // --- TRANSPOSITION, ROTOR & STEGANOGRAPHY (Lecture 3 Part 2) ---
      {
        category: "Transposition",
        name: "Rail Fence Depth 2 ('Meet me at the park')",
        run: () => {
          const enc = ClassicalCrypto.railFence("Meet me at the park", 2, "encrypt");
          const dec = ClassicalCrypto.railFence(enc.output, 2, "decrypt");
          return { expected: "MEMATEAKETETHPR", actual: `${enc.output} -> ${dec.output}`, pass: enc.output === "MEMATEAKETETHPR" && dec.output === "MEETMEATTHEPARK" };
        }
      },
      {
        category: "Transposition",
        name: "Row Transposition Keyless (4 cols)",
        run: () => {
          const enc = ClassicalCrypto.rowTransposition("Meet me at the park", 4, "encrypt");
          const dec = ClassicalCrypto.rowTransposition(enc.output, 4, "decrypt");
          return { expected: "MMTAEEHREAEKTTP", actual: `${enc.output} -> ${dec.output}`, pass: enc.output === "MMTAEEHREAEKTTP" && dec.output === "MEETMEATTHEPARK" };
        }
      },
      {
        category: "Transposition",
        name: "Block Transposition ('enemy attacks tonight', 31452)",
        run: () => {
          const enc = ClassicalCrypto.blockTransposition("enemy attacks tonight", "31452", "encrypt");
          const dec = ClassicalCrypto.blockTransposition(enc.output, "31452", "decrypt");
          return { expected: "EEMYNTAACTTKONSHITZG", actual: enc.output, pass: enc.output === "EEMYNTAACTTKONSHITZG" && dec.output === "ENEMYATTACKSTONIGHTZ" };
        }
      },
      {
        category: "Transposition",
        name: "Combined & Double Transposition (Slide 11 & 12)",
        run: () => {
          const dbl = ClassicalCrypto.doubleTransposition("enemy attacks tonight", "31452", "31452", "encrypt", "lecture");
          const dec = ClassicalCrypto.doubleTransposition(dbl.output, "31452", "31452", "decrypt", "lecture");
          return {
            expected: "Mid: ETTHEAKIMAOTYCNZNTSG | Out: TIYTEAOZHMCSEANGTKTN",
            actual: `Mid: ${dbl.middleText} | Out: ${dbl.output}`,
            pass: dbl.middleText === "ETTHEAKIMAOTYCNZNTSG" && dbl.output === "TIYTEAOZHMCSEANGTKTN" && dec.output === "ENEMYATTACKSTONIGHTZ"
          };
        }
      },
      {
        category: "Rotor & Stego",
        name: "Enigma 3-Rotor Self-Reciprocal + Zero-Width Stego",
        run: () => {
          const e1 = ClassicalCrypto.enigmaProcess("DELTAUNIVERSITY", "KEY", "AB CD");
          const e2 = ClassicalCrypto.enigmaProcess(e1.output, "KEY", "AB CD");
          const st = ClassicalCrypto.stegoTextHide("Hello world from Delta", "SECRET42");
          const ex = ClassicalCrypto.stegoTextExtract(st.output);
          return {
            expected: "DELTAUNIVERSITY & SECRET42",
            actual: `${e2.output} & ${ex.output}`,
            pass: e2.output === "DELTAUNIVERSITY" && ex.output === "SECRET42"
          };
        }
      },
      // --- MODERN CRYPTOGRAPHY & HASHING (Lecture 4 & 5) ---
      {
        category: "Modern Components",
        name: "DES IP (0002000000000001) & S1(100011)=1100, S8(000000)=1101",
        run: () => {
          const ip = ModernCrypto.desInitialPermutationHex("0002000000000001");
          const s1 = ModernCrypto.runSBoxDES("100011", 1);
          const s8 = ModernCrypto.runSBoxDES("000000", 8);
          return {
            expected: "0000008000000002, S1=1100, S8=1101",
            actual: `${ip.output}, S1=${s1.output}, S8=${s8.output}`,
            pass: ip.output === "0000008000000002" && s1.output === "1100" && s8.output === "1101"
          };
        }
      },
      {
        category: "Modern Symmetric",
        name: "DES FIPS 46-3 Standard Vector (16 Feistel Rounds)",
        run: () => {
          const enc = ModernCrypto.desBlock("0123456789ABCDEF", "133457799BBCDFF1", "encrypt");
          const dec = ModernCrypto.desBlock(enc.output, "133457799BBCDFF1", "decrypt");
          return { expected: "85E813540F0AB405 -> 0123456789ABCDEF", actual: `${enc.output} -> ${dec.output}`, pass: enc.output === "85E813540F0AB405" && dec.output === "0123456789ABCDEF" };
        }
      },
      {
        category: "Modern Symmetric",
        name: "Triple DES (3DES 2-Key EDE) Round-Trip",
        run: () => {
          const enc = ModernCrypto.desTextOrHex("Delta Crypto Lab!", "133457799BBCDFF1", "encrypt", "text", "3des2", "0E329232EA6D0D73");
          const dec = ModernCrypto.desTextOrHex(enc.output, "133457799BBCDFF1", "decrypt", "text", "3des2", "0E329232EA6D0D73");
          return { expected: "Delta Crypto Lab!", actual: dec.output, pass: dec.output === "Delta Crypto Lab!" };
        }
      },
      {
        category: "Modern Symmetric",
        name: "AES-128 NIST FIPS 197 Vector + AES-256-CBC Round-Trip",
        run: () => {
          const nist = ModernCrypto.aesProcess("00112233445566778899aabbccddeeff", "000102030405060708090a0b0c0d0e0f", "encrypt", 128, "ecb-hex");
          const enc256 = ModernCrypto.aesProcess("Top Secret Message 2026", "DeltaSuperKey!2026", "encrypt", 256, "cbc");
          const dec256 = ModernCrypto.aesProcess(enc256.output, "DeltaSuperKey!2026", "decrypt", 256, "cbc");
          return {
            expected: "69C4E0D86A7B0430D8CDB78070B4C55A & Round-Trip OK",
            actual: `${nist.output} & ${dec256.output === "Top Secret Message 2026" ? "OK" : "FAIL"}`,
            pass: nist.output === "69C4E0D86A7B0430D8CDB78070B4C55A" && dec256.output === "Top Secret Message 2026"
          };
        }
      },
      {
        category: "Modern Asymmetric & Hash",
        name: "RSA (p=61, q=53) + SHA-256 / SHA-1 / SHA-512 NIST Vectors",
        run: () => {
          const keys = ModernCrypto.rsaGenerateKeys("61", "53", "17");
          const enc = ModernCrypto.rsaEncrypt("DELTA", keys.e, keys.n);
          const dec = ModernCrypto.rsaDecrypt(enc.output, keys.d, keys.n);
          const s256 = ModernCrypto.sha256("abc");
          const s1 = ModernCrypto.sha1("abc");
          const s512 = ModernCrypto.sha512("abc");
          const ok = dec.output === "DELTA"
            && s256 === "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"
            && s1 === "a9993e364706816aba3e25717850c26c9cd0d89d"
            && s512.startsWith("ddaf35a193617abacc417349ae204131");
          return { expected: "RSA=DELTA & SHA Vectors Exact", actual: ok ? "All 4 Exact Match" : "Mismatch", pass: ok };
        }
      },
      {
        category: "AI Integration",
        name: "AI Auto-Cracker Breaks Unknown Additive Ciphertext",
        run: () => {
          const ct = ClassicalCrypto.additive("ATTACKATDAWNTHESECUREMESSAGEFROMDELTA", 11, "encrypt").output;
          const cracked = CryptoAI.autoCrack(ct, "additive");
          const top = cracked.topCandidates[0];
          return {
            expected: "K = 11 -> ATTACKATDAWN...",
            actual: `${top.key} -> ${top.plaintext.slice(0, 16)}...`,
            pass: top.plaintext === "ATTACKATDAWNTHESECUREMESSAGEFROMDELTA"
          };
        }
      }
    ];

    const t0 = performance.now();
    const results = cases.map((tc, i) => {
      const s = performance.now();
      let res;
      try { res = tc.run(); }
      catch (err) { res = { expected: "No Exception", actual: String(err), pass: false }; }
      return {
        id: i + 1,
        category: tc.category,
        name: tc.name,
        expected: res.expected,
        actual: res.actual,
        pass: Boolean(res.pass),
        ms: (performance.now() - s).toFixed(2)
      };
    });
    const totalMs = (performance.now() - t0).toFixed(2);
    const passed = results.filter(r => r.pass).length;
    return { results, passed, total: results.length, failed: results.length - passed, totalMs };
  }

  return { runAll };
})();
