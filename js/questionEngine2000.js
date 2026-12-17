/* SorakIN. — Question Engine 2000× (Kurikulum Merdeka · AKM · HOTS · SNBT Grade)
 * Every question carries:
 *   - Authentic Indonesian context / AKM stimulus (never bare 5-word trivia)
 *   - Bloom's Cognitive Level tag: 'C2 Konsep' | 'C3 Aplikasi' | 'C4 HOTS' | 'C5 Evaluasi' (or TK levels)
 *   - Specific subtopic tag for pinpoint keyword matching
 *   - Pedagogical diagnostic distractors (real student misconceptions, zero joke padding)
 *   - Step-by-step teacher-ready Pembahasan (`hint`)
 */
window.SorakEngine2000 = (() => {
  function shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function makeOpts(correctStr, diagnosticWrongs) {
    const set = new Set([String(correctStr)]);
    for (const w of diagnosticWrongs) {
      if (set.size >= 4) break;
      const ws = String(w);
      if (ws && ws !== String(correctStr)) set.add(ws);
    }
    let pad = 1;
    while (set.size < 4) {
      const n = Number(String(correctStr).replace(/[^\d.-]/g, ''));
      if (!Number.isNaN(n) && String(correctStr).trim() === String(n)) {
        const cand = String(n + pad * 2);
        if (!set.has(cand)) set.add(cand);
      } else {
        set.add(`${correctStr} (${pad})`);
      }
      pad++;
    }
    const opts = shuffle(Array.from(set));
    return { opts, ans: opts.indexOf(String(correctStr)) };
  }

  function fmtRp(n) { return `Rp ${Math.round(n).toLocaleString('id-ID')}`; }
  function rnd(min, max) { return min + Math.floor(Math.random() * (max - min + 1)); }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

  /* ==================== SMART STYLE & SUB-TOPIC SELECTOR ==================== */
  function scoreRelevance(item, tokens) {
    if (!tokens.length) return 0;
    const hay = `${item.subtopic || ''} ${item.q || ''} ${item.hint || ''}`.toLowerCase();
    let score = 0;
    for (const tk of tokens) {
      if (tk.length < 3) continue;
      if ((item.subtopic || '').toLowerCase().includes(tk)) score += 6;
      else if (hay.includes(tk)) score += 3;
    }
    return score;
  }

  function levelRank(lv) {
    const s = (lv || '').toUpperCase();
    if (s.includes('C5')) return 5;
    if (s.includes('C4') || s.includes('HOTS')) return 4;
    if (s.includes('C3')) return 3;
    if (s.includes('C2')) return 2;
    return 1;
  }

  function selectByStyleAndTopic(bank, topik, style, count) {
    const stop = new Set(['dan', 'atau', 'yang', 'dari', 'untuk', 'pada', 'bab', 'soal', 'ulangan', 'harian', 'latihan', 'uts', 'uas', 'pas', 'pts', 'review', 'ujian', 'semester', 'kuis', 'materi', 'kelas', 'dasar']);
    const tokens = String(topik || '').toLowerCase().split(/[^a-z0-9à-ÿ]+/).filter(w => w.length >= 3 && !stop.has(w));
    const st = (style || 'Kurikulum Merdeka').toLowerCase();
    const isHots = st.includes('hots') || st.includes('akm');
    const isUH = st.includes('ulangan');

    const annotated = shuffle(bank).map(item => ({
      item,
      rel: scoreRelevance(item, tokens),
      rank: levelRank(item.level)
    }));

    annotated.sort((a, b) => {
      if (b.rel !== a.rel) return b.rel - a.rel;
      if (isHots) return b.rank - a.rank;
      return 0;
    });

    let picked = annotated.slice(0, Math.min(count, annotated.length)).map(x => x.item);

    // For Ulangan Harian: sort smoothly from warm-up C2 -> C3 -> climax C4/C5!
    if (isUH) {
      picked = [...picked].sort((a, b) => levelRank(a.level) - levelRank(b.level));
    }
    return picked;
  }

  /* ==================== 1. PROCEDURAL 2000× MATEMATIKA ENGINE (SD · SMP · SMA · HOTS DIAGNOSTIC DISTRACTORS) ==================== */
  function generateRichMath(jenjang, topik, style, count = 30) {
    const j = (jenjang || '').toLowerCase();
    const t = (topik || '').toLowerCase();
    const isSMA = j.includes('sma');
    const isSMP = j.includes('smp');
    const isHots = (style || '').toLowerCase().includes('hots') || (style || '').toLowerCase().includes('akm');
    const out = [];
    const seen = new Set();

    const names = ['Rani', 'Budi', 'Siti', 'Dimas', 'Nadia', 'Raka', 'Putri', 'Bagas', 'Alya', 'Fajar'];
    const pickName = (i) => names[i % names.length];

    let tries = 0;
    while (out.length < count && tries < 600) {
      tries++;
      const idx = tries;
      const nm = pickName(idx);
      let item = null;

      if (isSMA) {
        const wantsTrig = /\b(trigonometri|sin|cos|tan|sudut|radian|kuadran)\b/.test(t);
        const wantsCalc = /\b(kalkulus|limit|turunan|diferensial|integral|gradien|stasioner)\b/.test(t);
        const wantsMat = /\b(matriks|matrix|determinan|vektor|vector)\b/.test(t);
        const wantsLog = /\b(logaritma|log|eksponen|pangkat)\b/.test(t);
        const wantsQuad = /\b(kuadrat|diskriminan|parabola|fungsi kuadrat)\b/.test(t);
        const wantsArit = /\b(aritmatika|aritmetika|barisan|deret|kombinatorika|peluang|permutasi|kombinasi)\b/.test(t);

        if (wantsTrig) {
          item = makeSMATrigItem(idx, nm, isHots);
        } else if (wantsCalc) {
          item = makeSMACalcItem(idx, nm, isHots);
        } else if (wantsMat) {
          item = makeSMAMatrixVecItem(idx, nm, isHots);
        } else if (wantsLog) {
          item = makeSMALogExpItem(idx, nm, isHots);
        } else if (wantsQuad) {
          item = makeSMAQuadItem(idx, nm, isHots);
        } else if (wantsArit) {
          item = makeSMASeriesProbItem(idx, nm, isHots);
        } else {
          const rot = idx % 6;
          if (rot === 0) item = makeSMASeriesProbItem(idx, nm, isHots);
          else if (rot === 1) item = makeSMAQuadItem(idx, nm, isHots);
          else if (rot === 2) item = makeSMALogExpItem(idx, nm, isHots);
          else if (rot === 3) item = makeSMATrigItem(idx, nm, isHots);
          else if (rot === 4) item = makeSMAMatrixVecItem(idx, nm, isHots);
          else item = makeSMACalcItem(idx, nm, isHots);
        }
      } else if (isSMP) {
        const wantsPyth = /\b(pythagoras|pitagoras|hipotenusa|bangun ruang|volume|kubus|balok|tabung|kerucut)\b/.test(t);
        const wantsStat = /\b(statistika|mean|median|modus|rata-rata|peluang)\b/.test(t);
        const wantsQuad = /\b(kuadrat|diskriminan)\b/.test(t);
        const wantsArit = /\b(aritmatika|aritmetika|barisan|deret|sosial|diskon|bunga|untung|rugi)\b/.test(t);
        const wantsPec = /\b(pecahan|persen|rasio|perbandingan)\b/.test(t);

        if (wantsPyth) item = makeSMPGeoPythItem(idx, nm, isHots);
        else if (wantsStat) item = makeSMPStatProbItem(idx, nm, isHots);
        else if (wantsQuad) item = makeSMAQuadItem(idx, nm, isHots);
        else if (wantsArit) item = makeSMPAritSocialItem(idx, nm, isHots);
        else if (wantsPec) item = makeSDFractionRatioItem(idx, nm, true);
        else {
          const rot = idx % 4;
          if (rot === 0) item = makeSMPAritSocialItem(idx, nm, isHots);
          else if (rot === 1) item = makeSMPGeoPythItem(idx, nm, isHots);
          else if (rot === 2) item = makeSMPStatProbItem(idx, nm, isHots);
          else item = makeSMPAlgebraItem(idx, nm, isHots);
        }
      } else {
        // SD (Kelas 1–6) — Rich AKM Word Problems + Multi-step Numerasi!
        const wantsPec = /\b(pecahan|persen|diskon|desimal|perbandingan|rasio)\b/.test(t);
        const wantsGeo = /\b(keliling|luas|bangun|persegi|segitiga|volume|kubus)\b/.test(t);
        const wantsArit = /\b(aritmatika|aritmetika|perkalian|pembagian|penjumlahan|pengurangan|fpb|kpk|pola)\b/.test(t);

        if (wantsPec) item = makeSDFractionRatioItem(idx, nm, false);
        else if (wantsGeo) item = makeSDGeoItem(idx, nm, isHots);
        else if (wantsArit) item = makeSDStoryArithItem(idx, nm, isHots);
        else {
          const rot = idx % 3;
          if (rot === 0) item = makeSDStoryArithItem(idx, nm, isHots);
          else if (rot === 1) item = makeSDFractionRatioItem(idx, nm, false);
          else item = makeSDGeoItem(idx, nm, isHots);
        }
      }

      if (item && !seen.has(item.q)) {
        seen.add(item.q);
        out.push(item);
      }
    }
    return isHots ? out.sort((a, b) => levelRank(b.level) - levelRank(a.level)) : out;
  }

  /* --- SD Generators (Contextual AKM Stories + Real Misconception Distractors) --- */
  function makeSDStoryArithItem(i, nm, isHots) {
    const kind = i % 6;
    if (kind === 0) {
      const box = 4 + (i % 7);
      const perBox = 6 + ((i * 3) % 7);
      const extra = 3 + (i % 6);
      const total = box * perBox + extra;
      const { opts, ans } = makeOpts(`${total} pensil`, [
        `${box * perBox} pensil`,           // lupa ditambah sisa
        `${(box + extra) * perBox} pensil`, // salah urutan operasi
        `${box + perBox + extra} pensil`    // menjumlah semua angka
      ]);
      return {
        q: `Koperasi sekolah menerima ${box} kotak pensil yang masing-masing berisi ${perBox} batang, ditambah ${extra} pensil cadangan di meja kasir. Berapa jumlah seluruh pensil di koperasi sekarang?`,
        opts, ans, level: 'C3 Aplikasi', subtopic: 'Operasi Campuran',
        hint: `Langkah 1: Hitung isi kotak = ${box} × ${perBox} = ${box * perBox} pensil. Langkah 2: Tambah cadangan = ${box * perBox} + ${extra} = ${total} pensil.`
      };
    }
    if (kind === 1) {
      const groups = 4 + (i % 6);
      const each = 5 + ((i * 2) % 8);
      const bought = groups * each + (i % 3) * groups;
      const share = bought / groups;
      const { opts, ans } = makeOpts(`${share} buku`, [
        `${share + 2} buku`,
        `${Math.max(2, share - 2)} buku`,
        `${bought - groups} buku`
      ]);
      return {
        q: `Bu Guru membawa ${bought} buku cerita untuk dibagikan sama rata ke ${groups} kelompok belajar kelas 5. Berapa banyak buku cerita yang diterima setiap kelompok?`,
        opts, ans, level: 'C3 Aplikasi', subtopic: 'Pembagian Adil',
        hint: `Pembagian sama rata: ${bought} ÷ ${groups} = ${share} buku per kelompok (cek balik: ${groups} × ${share} = ${bought}).`
      };
    }
    if (kind === 2) {
      // HOTS AKM: FPB / KPK Jadwal Piket!
      const pairs = [[3, 4, 12], [4, 6, 12], [3, 5, 15], [4, 5, 20], [6, 8, 24], [5, 6, 30], [6, 9, 18]];
      const [a, b, kpk] = pairs[i % pairs.length];
      const { opts, ans } = makeOpts(`${kpk} hari lagi`, [
        `${a + b} hari lagi`,            // salah menjumlahkan
        `${a * b === kpk ? kpk + a : a * b} hari lagi`, // langsung kali tanpa KPK
        `${Math.max(2, Math.floor(kpk / 2))} hari lagi`
      ]);
      return {
        q: `${nm} bertugas menyiram tanaman sekolah setiap ${a} hari sekali, sedangkan temannya bertugas setiap ${b} hari sekali. Jika hari ini mereka menyiram bersama, berapa hari lagi mereka akan menyiram bersama kembali?`,
        opts, ans, level: 'C4 HOTS', subtopic: 'KPK dalam Jadwal',
        hint: `Gunakan KPK (Kelipatan Persekutuan Terkecil) dari ${a} dan ${b}. Kelipatan persekutuan pertama keduanya adalah ${kpk}, sehingga mereka bertemu lagi ${kpk} hari kemudian.`
      };
    }
    if (kind === 3) {
      // HOTS AKM: Belanja & Kembalian 2 Barang
      const qty1 = 2 + (i % 4), p1 = (3 + (i % 4)) * 1000;
      const qty2 = 2 + ((i + 1) % 3), p2 = (2 + (i % 3)) * 1000;
      const spend = qty1 * p1 + qty2 * p2;
      const pay = Math.ceil((spend + 5000) / 10000) * 10000;
      const change = pay - spend;
      const { opts, ans } = makeOpts(fmtRp(change), [
        fmtRp(spend),                // malah jawab total belanja
        fmtRp(change + p1),          // lupa kali jumlah barang 1
        fmtRp(Math.max(1000, change - 2000))
      ]);
      return {
        q: `${nm} membeli ${qty1} buku tulis seharga ${fmtRp(p1)} per buku dan ${qty2} penggaris seharga ${fmtRp(p2)} per buah. Jika ${nm} membayar dengan uang ${fmtRp(pay)}, berapakah uang kembaliannya?`,
        opts, ans, level: 'C4 HOTS', subtopic: 'Aritmatika Uang',
        hint: `Total belanja = (${qty1} × ${fmtRp(p1)}) + (${qty2} × ${fmtRp(p2)}) = ${fmtRp(qty1 * p1)} + ${fmtRp(qty2 * p2)} = ${fmtRp(spend)}. Kembalian = ${fmtRp(pay)} − ${fmtRp(spend)} = ${fmtRp(change)}.`
      };
    }
    if (kind === 4) {
      // Pola Bilangan / Aritmatika SD
      const a = 4 + (i % 9), step = 3 + ((i * 2) % 6);
      const seq = [a, a + step, a + 2 * step, a + 3 * step];
      const next = a + 4 * step;
      const { opts, ans } = makeOpts(String(next), [
        String(next + step),
        String(a + 3 * step + 2),
        String(next - 1)
      ]);
      return {
        q: `Dalam lomba baris-berbaris, jumlah bendera pada tiap pos membentuk pola teratur: ${seq.join(', ')}, ... Jika pola tetap sama, berapa jumlah bendera pada pos ke-5?`,
        opts, ans, level: 'C3 Aplikasi', subtopic: 'Pola Bilangan',
        hint: `Selisih antar pos selalu bertambah +${step} (${seq[1]} − ${seq[0]} = ${step}). Maka pos ke-5 = ${seq[3]} + ${step} = ${next}.`
      };
    }
    // Kind 5: FPB Paket Bingkisan
    const fpbSets = [[12, 18, 6], [16, 24, 8], [15, 25, 5], [20, 30, 10], [18, 27, 9], [14, 21, 7]];
    const [x, y, fpb] = fpbSets[i % fpbSets.length];
    const { opts, ans } = makeOpts(`${fpb} bingkisan`, [
      `${fpb * 2} bingkisan`,
      `${Math.max(2, fpb - 2)} bingkisan`,
      `${x + y} bingkisan`
    ]);
    return {
      q: `Panitia bakti sosial kelas memiliki ${x} bungkus susu kotak dan ${y} bungkus roti. Keduanya akan dimasukkan ke kantong bingkisan dengan jumlah masing-masing sama banyak. Berapa jumlah terbanyak bingkisan yang bisa dibuat?`,
      opts, ans, level: 'C4 HOTS', subtopic: 'FPB dalam Bingkisan',
      hint: `Cari FPB (Faktor Persekutuan Terbesar) dari ${x} dan ${y}, yaitu ${fpb}. Setiap bingkisan mendapat ${x / fpb} susu dan ${y / fpb} roti secara adil.`
    };
  }

  function makeSDFractionRatioItem(i, nm, isSMP) {
    const kind = i % 4;
    if (kind === 0) {
      const den = pick([4, 5, 6, 8]);
      const num = rnd(1, den - 1);
      const total = den * rnd(3, 12);
      const used = (total / den) * num;
      const remain = total - used;
      const { opts, ans } = makeOpts(`${remain} buah`, [`${used} buah`, `${total - num} buah`, `${remain + den} buah`]);
      return {
        q: `${nm} memetik ${total} buah jeruk dari kebun. Sebanyak ${num}/${den} bagian dibagikan kepada tetangga, lalu sisanya disimpan di keranjang. Berapa banyak jeruk yang masih tersisa di keranjang?`,
        opts, ans, level: 'C4 HOTS', subtopic: 'Pecahan Kontekstual',
        hint: `Jeruk yang dibagikan = (${num}/${den}) × ${total} = ${used} buah. Sisa jeruk di keranjang = ${total} − ${used} = ${remain} buah.`
      };
    }
    if (kind === 1) {
      const price = rnd(3, 12) * 20000;
      const disc = pick([10, 15, 20, 25, 30, 40]);
      const cut = (price * disc) / 100;
      const finalP = price - cut;
      const { opts, ans } = makeOpts(fmtRp(finalP), [fmtRp(cut), fmtRp(price + cut), fmtRp(Math.max(5000, finalP - 5000))]);
      return {
        q: `Toko buku "Cerdas" memberikan potongan harga ${disc}% untuk tas sekolah berlabel ${fmtRp(price)}. Berapakah harga bersih yang harus dibayar ${nm} di kasir?`,
        opts, ans, level: 'C3 Aplikasi', subtopic: 'Persen & Diskon',
        hint: `Besar potongan = ${disc}% × ${fmtRp(price)} = ${fmtRp(cut)}. Harga bayar = ${fmtRp(price)} − ${fmtRp(cut)} = ${fmtRp(finalP)}.`
      };
    }
    if (kind === 2) {
      const r1 = rnd(2, 5), r2 = rnd(3, 7);
      const unit = rnd(3, 10);
      const total = (r1 + r2) * unit;
      const val1 = r1 * unit, val2 = r2 * unit;
      const { opts, ans } = makeOpts(`${val2} kelereng`, [
        `${val1 === val2 ? val2 + unit : val1} kelereng`,
        `${Math.round(total / r2)} kelereng`,
        `${val2 + unit * 2} kelereng`
      ]);
      return {
        q: `Perbandingan jumlah kelereng ${nm} dan Dito adalah ${r1} : ${r2}. Jika jumlah seluruh kelereng mereka berdua adalah ${total} butir, berapakah banyak kelereng milik Dito?`,
        opts, ans, level: 'C4 HOTS', subtopic: 'Perbandingan Senilai',
        hint: `Jumlah rasio = ${r1} + ${r2} = ${r1 + r2}. Nilai 1 bagian = ${total} ÷ ${r1 + r2} = ${unit}. Kelereng Dito = ${r2} × ${unit} = ${val2} kelereng.`
      };
    }
    const pairs = [[1, 2, 1, 4, '3/4', '2/6', '1/3', '5/4'], [1, 3, 1, 6, '1/2', '2/9', '2/6', '5/6'], [2, 3, 1, 6, '5/6', '3/9', '1/2', '3/6'], [3, 4, 1, 8, '7/8', '4/12', '5/8', '1/2'], [2, 5, 3, 10, '7/10', '5/15', '5/10', '9/10'], [1, 4, 3, 8, '5/8', '4/12', '1/2', '7/8']];
    const [a, b, c, d, ansStr, w1, w2, w3] = pick(pairs);
    const { opts, ans } = makeOpts(`${ansStr} liter`, [`${w1} liter`, `${w2} liter`, `${w3} liter`]);
    return {
      q: `Ibu menuangkan ${a}/${b} liter sirup mangga ke dalam teko, lalu menambahkan lagi ${c}/${d} liter air dingin. Berapa liter total minuman di dalam teko sekarang (dalam bentuk paling sederhana)?`,
      opts, ans, level: isSMP ? 'C3 Aplikasi' : 'C4 HOTS', subtopic: 'Pecahan Berbeda Penyebut',
      hint: `Samakan penyebutnya terlebih dahulu ke KPK(${b}, ${d}) = ${d}, lalu jumlahkan pembilangnya dan sederhanakan hingga diperoleh ${ansStr} liter.`
    };
  }

  function makeSDGeoItem(i, nm, isHots) {
    const kind = i % 3;
    if (kind === 0) {
      const p = rnd(10, 24), l = rnd(5, 14), laps = rnd(2, 5);
      const kel = 2 * (p + l);
      const total = kel * laps;
      const { opts, ans } = makeOpts(`${total} meter`, [`${p * l} meter`, `${(p + l) * laps} meter`, `${kel} meter`]);
      return {
        q: `Lapangan upacara sekolah berbentuk persegi panjang berukuran panjang ${p} m dan lebar ${l} m. Saat pemanasan olahraga, ${nm} berlari mengelilingi tepi lapangan sebanyak ${laps} putaran penuh. Berapa meter total jarak yang ditempuh ${nm}?`,
        opts, ans, level: 'C4 HOTS', subtopic: 'Keliling Persegi Panjang',
        hint: `Keliling 1 putaran = 2 × (${p} + ${l}) = ${kel} m. Karena berlari ${laps} putaran, total jarak = ${kel} × ${laps} = ${total} meter.`
      };
    }
    if (kind === 1) {
      const s = rnd(5, 18);
      const area = s * s;
      const { opts, ans } = makeOpts(`${area} m²`, [`${4 * s} m²`, `${2 * s} m²`, `${area + s} m²`]);
      return {
        q: `Sebuah taman bacaan berbentuk persegi memiliki keliling pagar sepanjang ${4 * s} meter. Jika seluruh permukaannya akan ditanami rumput sintetis, berapakah luas rumput yang dibutuhkan?`,
        opts, ans, level: 'C4 HOTS', subtopic: 'Keliling → Luas Persegi',
        hint: `Cari sisi dulu dari keliling: s = ${4 * s} ÷ 4 = ${s} m. Maka luas taman = s × s = ${s} × ${s} = ${area} m².`
      };
    }
    const p = rnd(6, 14), l = rnd(4, 9), t = rnd(4, 10);
    const fullVol = p * l * t;
    if (fullVol % 2 === 0) {
      const halfVol = fullVol / 2;
      const { opts, ans } = makeOpts(`${halfVol} liter`, [`${fullVol} liter`, `${p + l + t} liter`, `${2 * (p * l + p * t + l * t)} liter`]);
      return {
        q: `Akuarium kaca di kelas berbentuk balok berukuran panjang ${p} dm, lebar ${l} dm, dan tinggi ${t} dm. Jika akuarium hanya diisi air SETENGAH bagian saja agar ikan tidak melompat, berapa liter air yang diperlukan? (1 dm³ = 1 liter)`,
        opts, ans, level: 'C4 HOTS', subtopic: 'Volume Balok Kontekstual',
        hint: `Volume penuh = ${p} × ${l} × ${t} = ${fullVol} dm³ (liter). Karena diisi setengah, volume air = ½ × ${fullVol} = ${halfVol} liter.`
      };
    }
    const { opts, ans } = makeOpts(`${fullVol} cm³`, [`${2 * (p + l + t)} cm³`, `${p * l} cm³`, `${fullVol + p * l} cm³`]);
    return {
      q: `Kotak perkakas berbentuk balok memiliki panjang ${p} cm, lebar ${l} cm, dan tinggi ${t} cm. Berapakah kapasitas volume maksimum kotak tersebut?`,
      opts, ans, level: 'C3 Aplikasi', subtopic: 'Volume Balok',
      hint: `Volume balok = p × l × t = ${p} × ${l} × ${t} = ${fullVol} cm³.`
    };
  }

  /* --- SMP Generators --- */
  function makeSMPGeoPythItem(i, nm) {
    const triples = [[3, 4, 5], [5, 12, 13], [6, 8, 10], [8, 15, 17], [9, 12, 15], [12, 16, 20], [7, 24, 25], [10, 24, 26]];
    const kind = i % 3;
    if (kind === 0) {
      const [a, b, c] = pick(triples);
      const { opts, ans } = makeOpts(`${b} meter`, [`${c - a} meter`, `${c + a} meter`, `${a} meter`]);
      return {
        q: `Sebuah tangga sepanjang ${c} meter disandarkan miring pada tembok sekolah. Jika ujung bawah tangga berjarak ${a} meter dari kaki tembok, berapa tinggi tembok yang dicapai ujung atas tangga?`,
        opts, ans, level: 'C4 HOTS', subtopic: 'Aplikasi Teorema Pythagoras',
        hint: `Tangga adalah sisi miring (c = ${c}), jarak bawah a = ${a}. Tinggi b = √(c² − a²) = √(${c * c} − ${a * a}) = √${b * b} = ${b} meter.`
      };
    }
    if (kind === 1) {
      const [a, b, c] = pick(triples);
      const { opts, ans } = makeOpts(`${c} km`, [`${a + b} km`, `${Math.abs(b - a)} km`, `${c + 2} km`]);
      return {
        q: `Sebuah kapal nelayan berlayar ke arah Timur sejauh ${a} km, kemudian berbelok tegak lurus ke arah Utara sejauh ${b} km. Berapakah jarak terpendek (garis lurus) kapal sekarang dari pelabuhan awal?`,
        opts, ans, level: 'C4 HOTS', subtopic: 'Pythagoras Arah Mata Angin',
        hint: `Lintasan Timur–Utara membentuk sudut siku-siku 90°. Jarak terpendek = √(${a}² + ${b}²) = √(${a * a + b * b}) = ${c} km.`
      };
    }
    const r = pick([7, 14, 21]);
    const h = rnd(5, 18);
    const vol = (22 / 7) * r * r * h;
    const { opts, ans } = makeOpts(`${vol.toLocaleString('id-ID')} cm³`, [
      `${((22 / 7) * 2 * r * h).toLocaleString('id-ID')} cm³`,
      `${((22 / 7) * r * h).toLocaleString('id-ID')} cm³`,
      `${Math.round(vol / 2).toLocaleString('id-ID')} cm³`
    ]);
    return {
      q: `Sebuah kaleng cat berbentuk tabung memiliki jari-jari alas ${r} cm dan tinggi ${h} cm (gunakan π = 22/7). Berapakah volume maksimum cat yang dapat ditampung kaleng tersebut?`,
      opts, ans, level: 'C3 Aplikasi', subtopic: 'Volume Tabung',
      hint: `Volume tabung = π × r² × t = (22/7) × ${r} × ${r} × ${h} = ${vol.toLocaleString('id-ID')} cm³.`
    };
  }

  function makeSMPStatProbItem(i, nm) {
    const kind = i % 3;
    if (kind === 0) {
      const n = rnd(4, 9);
      const oldAvg = rnd(70, 84);
      const bump = pick([1, 2]);
      const newAvg = oldAvg + bump;
      const needed = newAvg * (n + 1) - oldAvg * n;
      const { opts, ans } = makeOpts(String(needed), [String(newAvg), String(oldAvg + bump * n), String(needed - 4)]);
      return {
        q: `Rata-rata nilai ulangan Matematika ${n} orang siswa adalah ${oldAvg}. Jika ${nm} mengikuti ulangan susulan dan nilai rata-rata gabungan seluruhnya naik menjadi ${newAvg}, berapakah nilai ulangan ${nm}?`,
        opts, ans, level: 'C4 HOTS', subtopic: 'Rata-Rata Gabungan',
        hint: `Jumlah awal (${n} siswa) = ${n} × ${oldAvg} = ${n * oldAvg}. Jumlah baru (${n + 1} siswa) = ${n + 1} × ${newAvg} = ${(n + 1) * newAvg}. Maka nilai ${nm} = ${(n + 1) * newAvg} − ${n * oldAvg} = ${needed}.`
      };
    }
    if (kind === 1) {
      const b = rnd(60, 82);
      const sorted = [b, b + 2, b + 4, b + 8, b + 10, b + 14];
      const med = (sorted[2] + sorted[3]) / 2;
      const raw = [sorted[4], sorted[1], sorted[5], sorted[0], sorted[3], sorted[2]];
      const { opts, ans } = makeOpts(String(med), [String(sorted[2]), String(sorted[3]), String((raw[2] + raw[3]) / 2)]);
      return {
        q: `Berikut adalah nilai praktikum 6 siswa kelas 8: ${raw.join(', ')}. Berapakah median (nilai tengah) dari data tersebut?`,
        opts, ans, level: 'C3 Aplikasi', subtopic: 'Median Data Genap',
        hint: `Urutkan dulu: ${sorted.join(', ')}. Karena jumlah data genap (6), median = rata-rata data ke-3 dan ke-4 = (${sorted[2]} + ${sorted[3]}) ÷ 2 = ${med}.`
      };
    }
    const red = rnd(2, 7), blue = rnd(3, 7), green = rnd(2, 6);
    const total = red + blue + green;
    const { opts, ans } = makeOpts(`${red}/${total}`, [`${blue}/${total}`, `${red}/${blue + green}`, `${total - red}/${total}`]);
    return {
      q: `Di dalam sebuah kotak undian terdapat ${red} bola merah, ${blue} bola biru, dan ${green} bola hijau berukuran identik. Jika 1 bola diambil secara acak tanpa melihat, berapakah peluang terambilnya bola berwarna merah?`,
      opts, ans, level: 'C3 Aplikasi', subtopic: 'Peluang Kejadian',
      hint: `Ruang sampel n(S) = ${red} + ${blue} + ${green} = ${total}. Kejadian merah n(A) = ${red}. Maka P(A) = n(A)/n(S) = ${red}/${total}.`
    };
  }

  function makeSMPAritSocialItem(i, nm) {
    const kind = i % 3;
    if (kind === 0) {
      const a = rnd(10, 22), b = rnd(2, 7), n = rnd(6, 14);
      const un = a + (n - 1) * b;
      const { opts, ans } = makeOpts(`${un} kursi`, [`${a + n * b} kursi`, `${a * n + b} kursi`, `${un - b} kursi`]);
      return {
        q: `Di sebuah gedung pertunjukan sekolah, baris terdepan berisi ${a} kursi, baris kedua ${a + b} kursi, baris ketiga ${a + 2 * b} kursi, dan seterusnya selalu bertambah tetap. Berapakah jumlah kursi pada baris ke-${n}?`,
        opts, ans, level: 'C4 HOTS', subtopic: 'Barisan Aritmatika',
        hint: `Diketahui a = ${a}, beda b = ${b}, n = ${n}. Rumus Un = a + (n − 1)b = ${a} + (${n - 1} × ${b}) = ${un} kursi.`
      };
    }
    if (kind === 1) {
      const beli = rnd(3, 12) * 50000;
      const pct = pick([10, 15, 20, 25, 30]);
      const jual = beli + (beli * pct) / 100;
      const { opts, ans } = makeOpts(`${pct}%`, [`${pct + 5}%`, `${Math.max(5, pct - 5)}%`, `${pct + 10}%`]);
      return {
        q: `Seorang pengrajin membeli bahan baku seharga ${fmtRp(beli)} lalu menjual seluruh hasil kerajinannya dengan total pemasukan ${fmtRp(jual)}. Berapakah persentase keuntungan yang diperoleh terhadap modal awal?`,
        opts, ans, level: 'C3 Aplikasi', subtopic: 'Aritmatika Sosial',
        hint: `Keuntungan = ${fmtRp(jual)} − ${fmtRp(beli)} = ${fmtRp(jual - beli)}. Persentase untung = (${fmtRp(jual - beli)} ÷ ${fmtRp(beli)}) × 100% = ${pct}%.`
      };
    }
    const modal = rnd(2, 8) * 1000000;
    const pair = pick([[6, 4], [8, 6], [9, 8], [12, 5], [12, 7], [6, 8], [10, 6]]);
    const [rate, months] = pair;
    const bunga = Math.round(modal * (rate / 100) * (months / 12));
    const total = modal + bunga;
    const { opts, ans } = makeOpts(fmtRp(total), [fmtRp(bunga), fmtRp(modal + (modal * rate) / 100), fmtRp(total + 50000)]);
    return {
      q: `${nm} menabung di koperasi sebesar ${fmtRp(modal)} dengan suku bunga tunggal ${rate}% per tahun. Berapakah jumlah total tabungan ${nm} setelah menabung selama ${months} bulan?`,
      opts, ans, level: 'C4 HOTS', subtopic: 'Bunga Tunggal',
      hint: `Bunga ${months} bulan = (${months}/12) × ${rate}% × ${fmtRp(modal)} = ${fmtRp(bunga)}. Total tabungan = ${fmtRp(modal)} + ${fmtRp(bunga)} = ${fmtRp(total)}.`
    };
  }

  function makeSMPAlgebraItem(i, nm) {
    const kind = i % 2;
    if (kind === 0) {
      const pBuku = rnd(4, 9) * 1000;
      const pPensil = rnd(2, 5) * 1000;
      const eq1 = 2 * pBuku + pPensil;
      const eq2 = pBuku + pPensil;
      const ask = 3 * pBuku + 2 * pPensil;
      const { opts, ans } = makeOpts(fmtRp(ask), [fmtRp(pBuku), fmtRp(2 * pBuku + 3 * pPensil), fmtRp(ask + 3000)]);
      return {
        q: `Di koperasi sekolah, harga 2 buku dan 1 pensil adalah ${fmtRp(eq1)}, sedangkan harga 1 buku dan 1 pensil adalah ${fmtRp(eq2)}. Jika ${nm} membeli 3 buku dan 2 pensil yang sama, berapa ia harus membayar?`,
        opts, ans, level: 'C4 HOTS', subtopic: 'SPLDV Kontekstual',
        hint: `Eliminasi: (2b + p) − (b + p) = ${fmtRp(eq1)} − ${fmtRp(eq2)} → 1 buku = ${fmtRp(pBuku)}, sehingga 1 pensil = ${fmtRp(pPensil)}. Jadi 3 buku + 2 pensil = ${fmtRp(ask)}.`
      };
    }
    const x1 = rnd(1, 6), y1 = rnd(1, 7), dx = rnd(2, 5);
    const m = pick([-4, -3, -2, 2, 3, 4, 5]);
    const x2 = x1 + dx, y2 = y1 + m * dx;
    const { opts, ans } = makeOpts(String(m), [String(-m), String(m + 1), String(dx)]);
    return {
      q: `Sebuah jalur pipa lurus pada denah koordinat menghubungkan titik A(${x1}, ${y1}) dan titik B(${x2}, ${y2}). Berapakah gradien (kemiringan) garis AB tersebut?`,
      opts, ans, level: 'C3 Aplikasi', subtopic: 'Gradien Persamaan Garis',
      hint: `Rumus gradien m = (y₂ − y₁) / (x₂ − x₁) = (${y2} − ${y1}) / (${x2} − ${x1}) = ${y2 - y1} / ${dx} = ${m}.`
    };
  }

  /* --- SMA Generators (SNBT / HOTS Level!) --- */
  function makeSMATrigItem(i, nm) {
    const kind = i % 6;
    if (kind === 0) {
      const dist = pick([10, 12, 14, 15, 18, 20, 24, 28, 30, 36]);
      const eye = pick([1.5, 1.6, 1.7]);
      if (i % 12 < 6) {
        const h = dist + eye;
        const { opts, ans } = makeOpts(`${h.toString().replace('.', ',')} m`, [
          `${dist} m`, `${(dist - eye).toString().replace('.', ',')} m`, `${(dist * 2).toString().replace('.', ',')} m`
        ]);
        return {
          q: `${nm} berdiri sejauh ${dist} m dari kaki tiang bendera dan memandang puncaknya dengan sudut elevasi 45°. Jika tinggi mata ${nm} dari tanah adalah ${eye.toString().replace('.', ',')} m, berapakah tinggi total tiang bendera tersebut?`,
          opts, ans, level: 'C4 HOTS', subtopic: 'Sudut Elevasi',
          hint: `tan 45° = (h − ${eye}) / ${dist} → h − ${eye} = ${dist}. Jangan lupa tambah tinggi mata pengamat: h = ${dist} + ${eye} = ${h.toString().replace('.', ',')} m.`
        };
      }
      const { opts, ans } = makeOpts(`${dist}√3 m`, [`${dist} m`, `${dist / 2}√3 m`, `${dist}√2 m`]);
      return {
        q: `Dari jarak horizontal ${dist} m dari dasar menara mercusuar (diukur dari permukaan tanah), sudut elevasi menuju puncak menara adalah 60°. Berapakah tinggi mercusuar tersebut?`,
        opts, ans, level: 'C4 HOTS', subtopic: 'Sudut Elevasi',
        hint: `Gunakan tan 60° = tinggi / jarak → √3 = t / ${dist} → t = ${dist}√3 m.`
      };
    }
    if (kind === 1) {
      const cases = [
        { q: 'Nilai eksak dari sin 150° + cos 240° − tan 135° adalah...', ans: '1', w: ['0', '-1', '2'], hint: 'sin 150° = +1/2 (K.II), cos 240° = −1/2 (K.III), tan 135° = −1 (K.II). Jadi 1/2 + (−1/2) − (−1) = 1.' },
        { q: 'Nilai eksak dari cos 120° + sin 210° + cos 300° adalah...', ans: '-1/2', w: ['1/2', '-3/2', '1/2 √3'], hint: 'cos 120° = −1/2, sin 210° = −1/2, cos 300° = +1/2. Total = −1/2.' },
        { q: 'Nilai dari sin 135° × cos 225° + tan 225° adalah...', ans: '1/2', w: ['3/2', '-1/2', '0'], hint: 'sin 135° = 1/2 √2, cos 225° = −1/2 √2 → −1/2. Lalu tan 225° = +1. Total = 1/2.' },
        { q: 'Diketahui sin α = 3/5 dengan α berada di Kuadran II (90° < α < 180°). Nilai cos α adalah...', ans: '-4/5', w: ['4/5', '-3/4', '3/4'], hint: 'Sisi samping = √(5² − 3²) = 4. Di Kuadran II kosinus NEGATIF → cos α = −4/5.' },
        { q: 'Diketahui tan β = 5/12 dengan β di Kuadran III. Nilai sin β adalah...', ans: '-5/13', w: ['5/13', '-12/13', '12/13'], hint: 'Miring = √(5² + 12²) = 13. Di Kuadran III sin negatif → −5/13.' }
      ];
      const c = pick(cases);
      const { opts, ans } = makeOpts(c.ans, c.w);
      return { q: c.q, opts, ans, level: 'C4 HOTS', subtopic: 'Sudut Berelasi & Kuadran', hint: c.hint };
    }
    if (kind === 2) {
      const triples = [[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25]];
      const [dep, sam, mir] = pick(triples);
      const num = 2 * dep * sam, den = mir * mir;
      const { opts, ans } = makeOpts(`${num}/${den}`, [`${dep * sam}/${den}`, `${2 * dep}/${mir}`, `${Math.abs(sam * sam - dep * dep)}/${den}`]);
      return {
        q: `Jika α adalah sudut lancip dengan sin α = ${dep}/${mir}, maka nilai dari sin 2α adalah...`,
        opts, ans, level: 'C4 HOTS', subtopic: 'Sudut Rangkap',
        hint: `Dari Pythagoras diperoleh cos α = ${sam}/${mir}. Rumus sudut rangkap: sin 2α = 2 · sin α · cos α = 2 × (${dep}/${mir}) × (${sam}/${mir}) = ${num}/${den}.`
      };
    }
    if (kind === 3) {
      const A = rnd(2, 9), k = pick([2, 3, 4, 6, 8, 9, 12]);
      const per = 360 / k;
      const { opts, ans } = makeOpts(`Amplitudo ${A} dan Periode ${per}°`, [
        `Amplitudo ${A} dan Periode ${360 * k}°`, `Amplitudo ${k} dan Periode ${per}°`, `Amplitudo ${A} dan Periode 360°`
      ]);
      return {
        q: `Simpangan gelombang harmonik dimodelkan dengan fungsi y = ${A} sin(${k}x). Nilai amplitudo dan periode satu gelombang penuh fungsi tersebut adalah...`,
        opts, ans, level: 'C3 Aplikasi', subtopic: 'Grafik Fungsi Trigonometri',
        hint: `Pada y = A sin(kx), amplitudo = |A| = ${A}, dan periode T = 360° / k = 360° / ${k} = ${per}°.`
      };
    }
    if (kind === 4) {
      const b = rnd(3, 12) * 2, c = rnd(3, 11) * 2;
      const a2 = b * b + c * c - b * c;
      const { opts, ans } = makeOpts(`√${a2} cm`, [`√${b * b + c * c} cm`, `√${b * b + c * c + b * c} cm`, `${b + c} cm`]);
      return {
        q: `Pada segitiga ABC, diketahui panjang sisi b = ${b} cm, c = ${c} cm, dan besar sudut apit ∠A = 60°. Menggunakan Aturan Kosinus, panjang sisi a di hadapan sudut A adalah...`,
        opts, ans, level: 'C4 HOTS', subtopic: 'Aturan Kosinus',
        hint: `Aturan Kosinus: a² = b² + c² − 2bc·cos 60° = ${b * b} + ${c * c} − ${b * c} = ${a2}, jadi a = √${a2} cm.`
      };
    }
    const degs = [[30, 'π/6 rad'], [45, 'π/4 rad'], [60, 'π/3 rad'], [120, '2π/3 rad'], [135, '3π/4 rad'], [150, '5π/6 rad'], [210, '7π/6 rad'], [240, '4π/3 rad'], [300, '5π/3 rad']];
    const [deg, radStr] = pick(degs);
    const { opts, ans } = makeOpts(radStr, ['π/2 rad', '3π/2 rad', '5π/4 rad', '2π/5 rad']);
    return {
      q: `Sudut putaran turbin sebesar ${deg}° jika dinyatakan dalam satuan radian (π rad = 180°) adalah...`,
      opts, ans, level: 'C2 Konsep', subtopic: 'Konversi Radian',
      hint: `Kalikan dengan π/180°: (${deg}° / 180°) × π = ${radStr}.`
    };
  }

  function makeSMACalcItem(i, nm) {
    const kind = i % 5;
    if (kind === 0) {
      // HOTS Fisika-Kalkulus: Kecepatan & Percepatan Sesaat dari s(t) = at³ - bt² + ct
      const a = rnd(2, 5), b = rnd(1, 6), c = rnd(2, 9), t0 = rnd(1, 3);
      const v = 3 * a * t0 * t0 - 2 * b * t0 + c;
      const { opts, ans } = makeOpts(`${v} m/s`, [
        `${a * t0 * t0 * t0 - b * t0 * t0 + c * t0} m/s`,
        `${6 * a * t0 - 2 * b} m/s`,
        `${v + 2 * b + 1} m/s`
      ]);
      return {
        q: `Posisi suatu partikel yang bergerak lurus dinyatakan oleh fungsi s(t) = ${a}t³ − ${b}t² + ${c}t (dalam meter). Berapakah kecepatan sesaat partikel v(t) = s'(t) pada saat t = ${t0} detik?`,
        opts, ans, level: 'C4 HOTS', subtopic: 'Aplikasi Turunan (Kecepatan)',
        hint: `Turunkan s(t) terhadap t: v(t) = ${3 * a}t² − ${2 * b}t + ${c}. Substitusi t = ${t0}: ${3 * a}(${t0 * t0}) − ${2 * b}(${t0}) + ${c} = ${v} m/s.`
      };
    }
    if (kind === 1) {
      // HOTS Optimasi Luas Maksimum (Pagar persegi panjang keliling K!)
      const s = rnd(5, 18);
      const K = s * 4;
      const maxA = s * s;
      const { opts, ans } = makeOpts(`${maxA} m²`, [
        `${maxA * 2} m²`,
        `${K * 2} m²`,
        `${(s - 2) * (s + 2)} m²`
      ]);
      return {
        q: `Pak Guru memiliki kawat pagar sepanjang ${K} meter untuk memagari kebun percobaan berbentuk persegi panjang. Menggunakan uji turunan pertama (L'(x) = 0), berapakah luas MAKSIMUM kebun yang dapat dipagari?`,
        opts, ans, level: 'C5 Evaluasi', subtopic: 'Optimasi Nilai Maksimum',
        hint: `Keliling 2(p + l) = ${K} → l = ${K / 2} − p. Luas L(p) = p(${K / 2} − p). Syarat maksimum L'(p) = ${K / 2} − 2p = 0 → p = ${s} m, l = ${s} m. Luas maks = ${s} × ${s} = ${maxA} m².`
      };
    }
    if (kind === 2) {
      // Limit Tak Hingga (x -> ∞) Rasional
      const a = rnd(2, 9), b = rnd(1, 9), c = rnd(1, 5);
      const num = a * c;
      const { opts, ans } = makeOpts(String(a), ['0', '∞', String(a + c)]);
      return {
        q: `Nilai dari lim (x → ∞) (${num}x² + ${b}x − 7) / (${c}x² − 4x + 9) adalah...`,
        opts, ans, level: 'C3 Aplikasi', subtopic: 'Limit Tak Hingga',
        hint: `Karena derajat pangkat tertinggi pembilang dan penyebut sama (x²), nilai limit adalah rasio koefisien pangkat tertingginya: ${num} / ${c} = ${a}.`
      };
    }
    if (kind === 3) {
      // Limit bentuk tak tentu 0/0 faktorisasi
      const r1 = rnd(2, 8), r2 = rnd(2, 9);
      const bCoef = r2 - r1;
      const bStr = bCoef === 0 ? '' : (bCoef > 0 ? `+ ${bCoef}x ` : `− ${Math.abs(bCoef)}x `);
      const { opts, ans } = makeOpts(String(r1 + r2), ['0', String(Math.abs(r2 - r1) || 1), String(r1 * r2)]);
      return {
        q: `Nilai dari lim (x → ${r1}) (x² ${bStr}− ${r1 * r2}) / (x − ${r1}) adalah...`,
        opts, ans, level: 'C4 HOTS', subtopic: 'Limit Bentuk Tak Tentu 0/0',
        hint: `Substitusi langsung menghasilkan 0/0. Faktorkan pembilang menjadi (x − ${r1})(x + ${r2}), coret (x − ${r1}), lalu substitusi x = ${r1} → ${r1} + ${r2} = ${r1 + r2}.`
      };
    }
    // Integral Tentu / Luas Daerah di Bawah Kurva!
    const a = rnd(1, 5), u = rnd(2, 5);
    const area = a * u * u * u;
    const { opts, ans } = makeOpts(`${area} satuan luas`, [
      `${3 * a * u * u} satuan luas`,
      `${area * 3} satuan luas`,
      `${Math.round(area / 2)} satuan luas`
    ]);
    return {
      q: `Luas daerah tertutup yang dibatasi oleh kurva y = ${3 * a}x², sumbu-X, garis x = 0, dan garis x = ${u} adalah...`,
      opts, ans, level: 'C4 HOTS', subtopic: 'Aplikasi Integral (Luas Kurva)',
      hint: `Luas = ∫₀^${u} ${3 * a}x² dx = [${a === 1 ? '' : a}x³]₀^${u} = ${a}(${u}³) − 0 = ${area} satuan luas.`
    };
  }

  function makeSMAMatrixVecItem(i, nm) {
    const kind = i % 5;
    if (kind === 0) {
      // Matriks Singular (det = 0 -> cari nilai k!)
      const d = rnd(2, 6), mul = rnd(1, 5), c = rnd(2, 8);
      const b = d * mul;
      const k = mul * c;
      const { opts, ans } = makeOpts(String(k), [String(-k), String(k + 2), String(b + c)]);
      return {
        q: `Matriks A = [[k, ${b}], [${c}, ${d}]] merupakan matriks SINGULAR (tidak memiliki invers). Nilai k yang memenuhi adalah...`,
        opts, ans, level: 'C4 HOTS', subtopic: 'Matriks Singular',
        hint: `Syarat matriks singular adalah det(A) = 0 → (k × ${d}) − (${b} × ${c}) = 0 → ${d}k = ${b * c} → k = ${k}.`
      };
    }
    if (kind === 1) {
      // Dua Vektor Tegak Lurus (u · v = 0 -> cari nilai p!)
      const x1 = rnd(2, 6), y1 = rnd(1, 6), mul = rnd(1, 4);
      const y2 = mul * x1;
      const p = -(y1 * mul);
      const { opts, ans } = makeOpts(String(p), [String(-p), String(p - 2), String(y1 + y2)]);
      return {
        q: `Diketahui vektor u = (${x1}, ${y1}) dan vektor v = (p, ${y2}) saling TEGAK LURUS. Nilai p yang memenuhi adalah...`,
        opts, ans, level: 'C4 HOTS', subtopic: 'Vektor Ortogonal',
        hint: `Dua vektor saling tegak lurus jika hasil kali titiknya u · v = 0 → ${x1}p + (${y1} × ${y2}) = 0 → ${x1}p = −${y1 * y2} → p = ${p}.`
      };
    }
    if (kind === 2) {
      const a = rnd(2, 9), b = rnd(1, 7), c = rnd(1, 6), d = rnd(2, 9);
      const det = a * d - b * c;
      const { opts, ans } = makeOpts(String(det), [String(a * d + b * c), String(b * c - a * d), String(a + d)]);
      return {
        q: `Determinan dari matriks transformasi M = [[${a}, ${b}], [${c}, ${d}]] yang digunakan untuk skala bidang adalah...`,
        opts, ans, level: 'C3 Aplikasi', subtopic: 'Determinan Matriks 2×2',
        hint: `det(M) = ad − bc = (${a} × ${d}) − (${b} × ${c}) = ${a * d} − ${b * c} = ${det}.`
      };
    }
    if (kind === 3) {
      // Dot Product 2 Vektor!
      const x1 = rnd(1, 8), y1 = rnd(1, 7), x2 = rnd(1, 7), y2 = rnd(1, 8);
      const dp = x1 * x2 + y1 * y2;
      const { opts, ans } = makeOpts(String(dp), [String(x1 * y2 + y1 * x2 + 1), String(dp - 4), String(x1 + y1 + x2 + y2)]);
      return {
        q: `Diketahui vektor gaya F = (${x1}, ${y1}) N dan vektor perpindahan s = (${x2}, ${y2}) m. Hasil perkalian titik (dot product) F · s adalah...`,
        opts, ans, level: 'C3 Aplikasi', subtopic: 'Dot Product Vektor',
        hint: `F · s = (${x1} × ${x2}) + (${y1} × ${y2}) = ${x1 * x2} + ${y1 * y2} = ${dp}.`
      };
    }
    const triples = [[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17], [9, 12, 15], [12, 16, 20], [7, 24, 25]];
    const [vx, vy, len] = pick(triples);
    const { opts, ans } = makeOpts(`${len} satuan`, [`${vx + vy} satuan`, `${Math.abs(vy - vx)} satuan`, `${len * 2} satuan`]);
    return {
      q: `Sebuah drone sekolah bergerak dari titik pangkal membentuk vektor perpindahan v = ${vx}i + ${vy}j. Berapakah besar (panjang) vektor perpindahan drone tersebut?`,
      opts, ans, level: 'C3 Aplikasi', subtopic: 'Modulus Vektor',
      hint: `Panjang vektor |v| = √(${vx}² + ${vy}²) = √(${vx * vx + vy * vy}) = ${len} satuan.`
    };
  }

  function makeSMALogExpItem(i, nm) {
    const kind = i % 4;
    if (kind === 0) {
      const n0 = pick([10, 15, 20, 25, 30, 40, 50]);
      const steps = rnd(3, 5);
      const interval = pick([15, 20, 30]);
      const totalMin = steps * interval;
      const finalN = n0 * Math.pow(2, steps);
      const { opts, ans } = makeOpts(`${finalN} bakteri`, [
        `${n0 * 2 * steps} bakteri`,
        `${n0 * Math.pow(2, steps - 1)} bakteri`,
        `${finalN * 2} bakteri`
      ]);
      return {
        q: `Dalam pengamatan laboratorium, koloni awal berisi ${n0} bakteri membelah diri menjadi 2 kali lipat setiap ${interval} menit. Berapakah jumlah bakteri setelah ${totalMin} menit?`,
        opts, ans, level: 'C4 HOTS', subtopic: 'Pertumbuhan Eksponensial',
        hint: `Banyak pembelahan n = ${totalMin} ÷ ${interval} = ${steps} kali. Jumlah akhir = ${n0} × 2^${steps} = ${finalN} bakteri.`
      };
    }
    if (kind === 1) {
      const bases = [[2, 3, 8, 3], [2, 5, 16, 4], [2, 7, 32, 5], [3, 2, 27, 3], [3, 5, 81, 4], [5, 3, 25, 2], [5, 2, 125, 3], [4, 3, 64, 3]];
      const [a, b, c, ansVal] = pick(bases);
      const { opts, ans } = makeOpts(String(ansVal), [String(ansVal + 1), String(Math.max(1, ansVal - 1)), String(b + ansVal)]);
      return {
        q: `Menggunakan sifat rantai logaritma, nilai eksak dari ^${a}log ${b} × ^${b}log ${c} adalah...`,
        opts, ans, level: 'C4 HOTS', subtopic: 'Sifat Rantai Logaritma',
        hint: `Sifat ^a log b × ^b log c = ^a log c. Maka hasilnya adalah ^${a}log ${c} = ${ansVal} (karena ${a}^${ansVal} = ${c}).`
      };
    }
    if (kind === 2) {
      const base = pick([2, 3, 5]);
      const x = rnd(2, 5), coef = 2, sub = base === 5 ? 3 : rnd(1, 3);
      const pwr = Math.min(base === 5 ? 4 : base === 3 ? 5 : 7, Math.max(2, coef * x - sub));
      const actualSub = coef * x - pwr;
      const rhs = Math.pow(base, pwr);
      const signStr = actualSub >= 0 ? `− ${actualSub}` : `+ ${Math.abs(actualSub)}`;
      const { opts, ans } = makeOpts(`x = ${x}`, [`x = ${x + 1}`, `x = ${pwr}`, `x = ${Math.max(1, x - 1)}`]);
      return {
        q: `Nilai x yang memenuhi persamaan eksponen ${base}^(${coef}x ${signStr}) = ${rhs} adalah...`,
        opts, ans, level: 'C3 Aplikasi', subtopic: 'Persamaan Eksponen',
        hint: `Ubah ruas kanan ke basis ${base}: ${rhs} = ${base}^${pwr}. Samakan pangkatnya: ${coef}x ${signStr} = ${pwr} → x = ${x}.`
      };
    }
    const b = pick([2, 3, 4, 5]);
    const p1 = rnd(2, 4), p2 = rnd(1, 3), p3 = rnd(1, 2);
    const ansVal = p1 + p2 - p3;
    const { opts, ans } = makeOpts(String(ansVal), [String(p1 + p2 + p3), String(ansVal + 2), String(Math.max(0, ansVal - 1))]);
    return {
      q: `Nilai dari ^${b}log ${Math.pow(b, p1)} + ^${b}log ${Math.pow(b, p2)} − ^${b}log ${Math.pow(b, p3)} adalah...`,
      opts, ans, level: 'C3 Aplikasi', subtopic: 'Sifat Operasi Logaritma',
      hint: `Evaluasi tiap suku: ${p1} + ${p2} − ${p3} = ${ansVal}.`
    };
  }

  function makeSMAQuadItem(i, nm) {
    const kind = i % 3;
    if (kind === 0) {
      // HOTS Fisika-Kuadrat: Tinggi Maksimum Bola Dilempar h(t) = -5t² + v0 t
      const v0 = [20, 30, 40, 50][i % 4];
      const tPeak = v0 / 10;
      const hMax = v0 * tPeak - 5 * tPeak * tPeak;
      const { opts, ans } = makeOpts(`${hMax} meter`, [
        `${tPeak} meter`,      // menjawab waktunya bukan tingginya!
        `${hMax * 2} meter`,
        `${v0} meter`
      ]);
      return {
        q: `Sebuah bola dilempar vertikal ke atas dengan lintasan ketinggian h(t) = ${v0}t − 5t² (meter). Berapakah ketinggian MAKSIMUM yang dapat dicapai bola tersebut?`,
        opts, ans, level: 'C4 HOTS', subtopic: 'Nilai Optimum Fungsi Kuadrat',
        hint: `Sumbu simetri (waktu puncak): t = −b/(2a) = −${v0}/(2 × −5) = ${tPeak} detik. Substitusi ke h(${tPeak}) = ${v0}(${tPeak}) − 5(${tPeak}²) = ${v0 * tPeak} − ${5 * tPeak * tPeak} = ${hMax} meter.`
      };
    }
    if (kind === 1) {
      // HOTS Ekspresi Simetris Akar: x₁² + x₂² = (x₁ + x₂)² - 2(x₁x₂)
      const r1 = 1 + (i % 5), r2 = 2 + ((i * 2) % 5);
      const sum = r1 + r2, prod = r1 * r2;
      const sqSum = sum * sum - 2 * prod;
      const { opts, ans } = makeOpts(String(sqSum), [
        String(sum * sum),           // lupa dikurangi 2 x1 x2!
        String(sum * sum + 2 * prod),// salah tanda +!
        String(sum + prod)
      ]);
      return {
        q: `Jika x₁ dan x₂ adalah akar-akar persamaan kuadrat x² − ${sum}x + ${prod} = 0, maka nilai dari x₁² + x₂² adalah...`,
        opts, ans, level: 'C4 HOTS', subtopic: 'Akar Simetris Kuadrat',
        hint: `Dari Vieta: x₁ + x₂ = ${sum} dan x₁·x₂ = ${prod}. Maka x₁² + x₂² = (x₁ + x₂)² − 2(x₁·x₂) = ${sum}² − 2(${prod}) = ${sum * sum} − ${2 * prod} = ${sqSum}.`
      };
    }
    // Diskriminan & Jenis Akar
    const b = 4 + (i % 5), c = 1 + (i % 4);
    const D = b * b - 4 * c;
    const { opts, ans } = makeOpts(`D = ${D} (Dua akar real berbeda)`, [
      `D = ${D} (Tidak punya akar real)`,
      `D = ${b * b + 4 * c} (Dua akar kembar)`,
      `D = 0 (Satu akar real kembar)`
    ]);
    return {
      q: `Analisis nilai diskriminan (D = b² − 4ac) serta jenis akar persamaan kuadrat x² + ${b}x + ${c} = 0 adalah...`,
      opts, ans, level: 'C3 Aplikasi', subtopic: 'Diskriminan Kuadrat',
      hint: `D = ${b}² − 4(1)(${c}) = ${b * b} − ${4 * c} = ${D}. Karena D > 0, persamaan memiliki dua akar real yang berbeda.`
    };
  }

  function makeSMASeriesProbItem(i, nm) {
    const kind = i % 4;
    if (kind === 0) {
      // Jumlah n Suku Pertama Deret Aritmatika (Sn) — Tabungan Berjenjang!
      const a = 10000 + (i % 4) * 5000;
      const b = 5000;
      const n = 6 + (i % 4) * 2; // genap agar selalu bulat
      const sn = (n / 2) * (2 * a + (n - 1) * b);
      const { opts, ans } = makeOpts(fmtRp(sn), [
        fmtRp(a + (n - 1) * b),     // malah jawab Un (bulan terakhir), bukan total Sn!
        fmtRp(sn + a),
        fmtRp(n * a)                // lupa kenaikan tiap bulan!
      ]);
      return {
        q: `${nm} menabung secara rutin untuk karya wisata: bulan pertama ${fmtRp(a)}, bulan kedua ${fmtRp(a + b)}, bulan ketiga ${fmtRp(a + 2 * b)}, dan selalu bertambah ${fmtRp(b)} tiap bulan. Berapakah TOTAL seluruh tabungan ${nm} setelah ${n} bulan?`,
        opts, ans, level: 'C4 HOTS', subtopic: 'Deret Aritmatika (Sn)',
        hint: `Gunakan rumus Sn = (n/2) × [2a + (n − 1)b] = (${n}/2) × [${2 * a} + ${(n - 1) * b}] = ${n / 2} × ${2 * a + (n - 1) * b} = ${fmtRp(sn)}.`
      };
    }
    if (kind === 1) {
      // HOTS Deret Geometri Tak Hingga: Pantulan Bola!
      const h0 = [4, 6, 8, 10, 12][i % 5];
      // rasio r = 1/2 -> panjang lintasan = h0 * (1+r)/(1-r) = 3 * h0!
      const total = 3 * h0;
      const { opts, ans } = makeOpts(`${total} meter`, [
        `${2 * h0} meter`,   // lupa menghitung lintasan naik-turun (hanya 1 arah)!
        `${h0 * 4} meter`,
        `${h0 * 1.5} meter`
      ]);
      return {
        q: `Sebuah bola dijatuhkan dari ketinggian ${h0} meter dan setiap kali menyentuh lantai memantul kembali setinggi 1/2 dari ketinggian sebelumnya hingga berhenti. Berapakah total panjang lintasan bola (turun dan naik) sampai berhenti?`,
        opts, ans, level: 'C5 Evaluasi', subtopic: 'Deret Geometri Tak Hingga',
        hint: `Rumus cepat lintasan pantulan bola: S = h₀ × (q + p) / (q − p) untuk rasio p/q = 1/2 → S = ${h0} × (2 + 1)/(2 − 1) = ${h0} × 3 = ${total} meter.`
      };
    }
    if (kind === 2) {
      // Permutasi vs Kombinasi Pemilihan Pengurus OSIS!
      const n = 5 + (i % 4);
      const isPerm = i % 2 === 0;
      if (isPerm) {
        const res = n * (n - 1) * (n - 2);
        const comb = res / 6;
        const { opts, ans } = makeOpts(`${res} susunan`, [
          `${comb} susunan`,    // jebakan: pakai kombinasi padahal jabatan berbeda (urutan penting)!
          `${n * 3} susunan`,
          `${n * (n - 1)} susunan`
        ]);
        return {
          q: `Dari ${n} calon pengurus OSIS akan dipilih 3 orang untuk menduduki jabatan Ketua, Sekretaris, dan Bendahara (tidak boleh rangkap). Banyaknya susunan pengurus berbeda yang mungkin terbentuk adalah...`,
          opts, ans, level: 'C4 HOTS', subtopic: 'Permutasi (Urutan Penting)',
          hint: `Karena jabatan berbeda (urutan diperhatikan), gunakan Permutasi P(${n}, 3) = ${n} × ${n - 1} × ${n - 2} = ${res} susunan.`
        };
      }
      const res = (n * (n - 1) * (n - 2)) / 6;
      const { opts, ans } = makeOpts(`${res} tim`, [
        `${res * 6} tim`,       // jebakan: pakai permutasi padahal tidak ada jabatan!
        `${n * 3} tim`,
        `${res + n} tim`
      ]);
      return {
        q: `Dari ${n} siswa berprestasi akan dipilih 3 orang secara acak untuk menjadi anggota tim olimpiade sekolah tanpa membedakan jabatan. Banyaknya cara memilih tim tersebut adalah...`,
        opts, ans, level: 'C4 HOTS', subtopic: 'Kombinasi',
        hint: `Karena urutan anggota tidak dibedakan, gunakan Kombinasi C(${n}, 3) = (${n} × ${n - 1} × ${n - 2}) / (3 × 2 × 1) = ${res} tim.`
      };
    }
    // Peluang 2 Dadu Dilempar Bersamaan
    const targets = [[7, '1/6', '7/36', '1/12', '5/36', 6], [9, '1/9', '1/6', '5/36', '1/12', 4], [10, '1/12', '1/9', '1/6', '1/36', 3]];
    const [sumT, ansStr, w1, w2, w3, cnt] = targets[i % targets.length];
    const { opts, ans } = makeOpts(ansStr, [w1, w2, w3]);
    return {
      q: `Dua buah dadu bermata enam yang seimbang dilempar bersamaan satu kali. Berapakah peluang munculnya mata dadu berjumlah tepat ${sumT}?`,
      opts, ans, level: 'C3 Aplikasi', subtopic: 'Peluang Ruang Sampel',
      hint: `Total ruang sampel 2 dadu = 6 × 6 = 36. Pasangan yang berjumlah ${sumT} ada ${cnt} kejadian, sehingga P = ${cnt}/36 = ${ansStr}.`
    };
  }

  /* ==================== 2. BANK HOTS & AKM SEMUA MATA PELAJARAN KURIKULUM MERDEKA ==================== */

  const ENGLISH_SMA_20 = [
    { q: 'Read the excerpt: "Although urban green parks require maintenance funding, studies show they reduce city temperatures by up to 3°C and lower residents\' stress levels." What is the author\'s main purpose?', opts: ['To argue that green parks bring vital ecological and mental benefits despite their costs', 'To complain about the high cost of maintaining city parks', 'To explain step-by-step how to plant trees in cities', 'To compare rural farms with urban office buildings'], ans: 0, level: 'C4 HOTS', subtopic: 'Reading Comprehension (Main Idea)', hint: 'Kata "Although ... studies show they reduce ..." menunjukkan argumen penulis bahwa manfaat ekologis dan psikologis taman kota jauh lebih penting daripada biayanya.' },
    { q: '"If the school committee ___ the solar panels earlier last year, the electricity bill would have dropped significantly." Choose the grammatically accurate Conditional Type 3 form.', opts: ['installed', 'had installed', 'would install', 'has installed'], ans: 1, level: 'C4 HOTS', subtopic: 'Conditional Sentence Type 3', hint: 'Conditional Type 3 (pengandaian masa lampau): If + Past Perfect (had + V3), S + would have + V3 → "had installed".' },
    { q: '"The annual science exhibition ___ by more than 1,500 students since it was first launched in 2022."', opts: ['has visited', 'has been visited', 'was visiting', 'is being visited'], ans: 1, level: 'C4 HOTS', subtopic: 'Passive Voice & Present Perfect', hint: 'Subjek "exhibition" dikenai pekerjaan (pasif) + penanda waktu "since 2022" (Present Perfect Passive: has been + V3).' },
    { q: '"___ the heavy monsoon rain, the outdoor robotics competition continued safely inside the main auditorium."', opts: ['Although', 'Despite', 'Because', 'Whereas'], ans: 1, level: 'C3 Aplikasi', subtopic: 'Conjunctions (Despite vs Although)', hint: '"the heavy monsoon rain" adalah frasa kata benda (noun phrase), bukan klausa (S+V), sehingga wajib memakai preposisi "Despite" (bukan Although).' },
    { q: 'Read: "The documentary painted an unbiased portrait of coastal fishermen adapting to climate shifts." The word "unbiased" is closest in meaning to...', opts: ['exaggerated', 'impartial and fair', 'outdated', 'emotionally dramatic'], ans: 1, level: 'C3 Aplikasi', subtopic: 'Vocabulary in Context', hint: 'Unbiased berarti objektif, tidak memihak, dan adil (impartial and fair).' },
    { q: 'Direct: "We will announce the scholarship winners tomorrow," said the principal. Which is the correct Reported Speech?', opts: ['The principal said that they will announce the scholarship winners tomorrow.', 'The principal said that they would announce the scholarship winners the following day.', 'The principal said that we would announce the scholarship winners yesterday.', 'The principal told that they announced the scholarship winners today.'], ans: 1, level: 'C4 HOTS', subtopic: 'Reported Speech', hint: 'Dalam Reported Speech lampau: "we" → "they", "will" → "would", dan "tomorrow" → "the following day / the next day".' },
    { q: 'Choose the sentence that contains NO grammatical error:', opts: ['Neither the students nor the teacher were informed about the schedule change.', 'Neither the students nor the teacher was informed about the schedule change.', 'Neither the students or the teacher was informed about the schedule change.', 'Either the students nor the teacher were informed about the schedule change.'], ans: 1, level: 'C5 Evaluasi', subtopic: 'Subject-Verb Agreement (Correlative)', hint: 'Pada "Neither ... nor ...", kata kerja mengikuti subjek yang PALING DEKAT ("the teacher" = tunggal → "was").' },
    { q: '"Our laboratory microscope broke yesterday, so the school is going to have it ___ before Monday\'s practical exam."', opts: ['repair', 'repairing', 'repaired', 'to repair'], ans: 2, level: 'C4 HOTS', subtopic: 'Causative (Have + Object + V3)', hint: 'Passive Causative: have/get + benda + V3 (menyuruh orang lain memperbaiki sesuatu) → "have it repaired".' },
    { q: 'Read: "While AI tools accelerate research drafts, students who copy outputs blindly risk losing their critical reasoning skills." What can be inferred from the sentence?', opts: ['AI should be banned completely from all schools', 'Critical thinking requires active student judgment rather than passive copying', 'Research drafts cannot be written without AI', 'Students who use AI always get higher grades'], ans: 1, level: 'C4 HOTS', subtopic: 'Reading Inference (SNBT)', hint: 'Teks tidak melarang AI, tetapi menekankan bahwa menyalin secara buta mengikis nalar kritis — artinya siswa perlu tetap berpikir aktif.' },
    { q: '"Not only ___ the regional debate trophy, but the team also earned the Best Speaker award."', opts: ['the team won', 'did the team win', 'won the team', 'the team did win'], ans: 1, level: 'C5 Evaluasi', subtopic: 'Negative Inversion', hint: 'Jika kalimat diawali ekspresi negatif seperti "Not only", terjadi inversi (Auxiliary + Subject + V1): "Not only did the team win...".' },
    { q: '"By the time the guest speaker arrived at 9 AM, the committee ___ all the microphones and projectors."', opts: ['tested', 'has tested', 'had tested', 'was testing'], ans: 2, level: 'C4 HOTS', subtopic: 'Past Perfect Tense', hint: 'Dua kejadian di masa lampau: yang selesai LEBIH DULU memakai Past Perfect (had + V3) sebelum kejadian kedua ("arrived").' },
    { q: 'Which sentence best expresses a polite, formal suggestion in an Analytical Exposition conclusion?', opts: ['The government had better fix trash now or else!', 'Therefore, local authorities ought to strengthen community recycling incentives.', 'I think recycling is kinda cool for everyone.', 'Recycling happened yesterday in many schools.'], ans: 1, level: 'C4 HOTS', subtopic: 'Hortatory / Exposition Tone', hint: 'Teks akademik/eksposisi formal menggunakan kata hubung logis ("Therefore") dan modal rekomendasi santun ("ought to").' },
    { q: '"The research paper ___ findings were cited globally was written by two Indonesian high schoolers."', opts: ['who', 'which', 'whose', 'whom'], ans: 2, level: 'C3 Aplikasi', subtopic: 'Relative Pronoun (Possessive)', hint: '"findings" adalah milik dari "research paper", sehingga kata ganti penghubung kepemilikan yang tepat adalah "whose".' },
    { q: 'Read: "Switching from single-use plastic bottles to refill stations cut campus plastic waste by 64% within one semester." What type of evidence is used here?', opts: ['Personal anecdote', 'Empirical statistical data', 'Mythological metaphor', 'Fictional dialogue'], ans: 1, level: 'C4 HOTS', subtopic: 'Textual Evidence Analysis', hint: 'Angka terukur "64% within one semester" merupakan bukti data statistik empiris.' },
    { q: '"I wish I ___ more time to review the chemistry notes before entering the exam hall today."', opts: ['have', 'had', 'will have', 'am having'], ans: 1, level: 'C4 HOTS', subtopic: 'Subjunctive Wish (Present)', hint: 'Harapan yang berlawanan dengan kenyataan saat ini ("today") menggunakan Past Simple setelah wish: "I wish I had...".' },
    { q: '"Had she known the deadline was moved forward, she ___ the essay two days earlier."', opts: ['would submit', 'would have submitted', 'submitted', 'will submit'], ans: 1, level: 'C5 Evaluasi', subtopic: 'Inverted Conditional Type 3', hint: '"Had she known..." adalah bentuk inversi dari "If she had known..." (Tipe 3), pasangannya adalah "would have + V3".' },
    { q: 'Choose the most natural collocation for an academic report: "The survey aims to ___ reliable data on adolescent sleep habits."', opts: ['make', 'collect', 'do', 'say'], ans: 1, level: 'C3 Aplikasi', subtopic: 'Academic Collocation', hint: 'Kolokasi baku bahasa Inggris akademik untuk data adalah "collect data" atau "gather data".' },
    { q: '"The number of digital literacy workshops in rural schools ___ increased remarkably this year."', opts: ['have', 'has', 'are', 'were'], ans: 1, level: 'C4 HOTS', subtopic: 'Subject-Verb Agreement (The Number Of)', hint: '"The number of + plural noun" dianggap TUNGGAL (merujuk pada angkanya), sehingga memakai "has". Bandingkan dengan "A number of" yang jamak.' }
  ];

  const ENGLISH_SMP_20 = [
    { q: 'Read the school notice: "Due to lab floor maintenance, all 8th-grade Science sessions on Thursday are moved to Room 204." What should 8th-grade students do on Thursday?', opts: ['Stay home because Science class is canceled', 'Attend their Science class in Room 204 instead of the lab', 'Help clean the laboratory floor', 'Move to another school building'], ans: 1, level: 'C3 Aplikasi', subtopic: 'Functional Text (Announcement)', hint: 'Pengumuman menyatakan kelas tidak diliburkan, melainkan dipindah (moved) ke Ruang 204 karena perbaikan lantai lab.' },
    { q: '"While Rani ___ her homework last night, the electricity suddenly went out."', opts: ['did', 'was doing', 'is doing', 'does'], ans: 1, level: 'C4 HOTS', subtopic: 'Past Continuous vs Simple Past', hint: 'Kejadian yang SEDANG berlangsung di masa lampau ("was doing") dipotong oleh kejadian singkat tiba-tiba ("went out").' },
    { q: 'Dialogue — Dito: "Our classroom looks really messy after the art project." Sinta: "___" Choose the best expression of offering help.', opts: ['Why did you make a mess?', 'Shall we sweep the floor and arrange the desks together?', 'I do not like painting at all.', 'The teacher was angry yesterday.'], ans: 1, level: 'C3 Aplikasi', subtopic: 'Functional Expression (Suggestion)', hint: '"Shall we ...?" adalah ajakan/saran sopan untuk bekerja sama menyelesaikan masalah.' },
    { q: '"Mount Jayawijaya is ___ mountain in Indonesia, reaching 4,884 meters above sea level."', opts: ['high', 'higher', 'the highest', 'most high'], ans: 2, level: 'C2 Konsep', subtopic: 'Superlative Degree', hint: 'Membandingkan satu gunung dengan seluruh gunung di Indonesia memakai Superlative untuk kata pendek (1 suku kata): "the highest".' },
    { q: 'Read the recipe step: "Stir the batter gently until no flour lumps remain, then pour it into a greased pan." Why must the pan be greased?', opts: ['To make the cake taste saltier', 'To prevent the cake from sticking to the pan', 'To cool down the oven quickly', 'To remove the flour lumps'], ans: 1, level: 'C4 HOTS', subtopic: 'Procedure Text Comprehension', hint: 'Loyang diolesi mentega/minyak ("greased") supaya adonan kue tidak lengket saat matang.' },
    { q: '"Students ___ wear safety goggles during chemistry experiments to protect their eyes."', opts: ['must', 'might not', 'used to', 'rarely'], ans: 0, level: 'C2 Konsep', subtopic: 'Modals of Obligation', hint: 'Aturan keselamatan wajib di laboratorium memakai modal keharusan kuat: "must".' },
    { q: '"Have you ever ___ Borobudur Temple with your family?" — "Yes, I went there two years ago."', opts: ['visit', 'visiting', 'visited', 'visits'], ans: 2, level: 'C3 Aplikasi', subtopic: 'Present Perfect Tense', hint: 'Pola kalimat tanya Present Perfect: Have/Has + Subject + ever + V3 ("visited").' },
    { q: 'Arrange the jumbled words into a meaningful sentence: (1) won — (2) last week — (3) our futsal team — (4) the district cup.', opts: ['3 - 1 - 4 - 2', '3 - 4 - 1 - 2', '2 - 1 - 3 - 4', '4 - 1 - 3 - 2'], ans: 0, level: 'C3 Aplikasi', subtopic: 'Sentence Structure (Recount)', hint: 'Pola S-V-O-Adverb of Time: "Our futsal team (3) won (1) the district cup (4) last week (2)."' },
    { q: '"My brother is much ___ at playing chess than I am, because he practices every afternoon."', opts: ['good', 'better', 'best', 'more good'], ans: 1, level: 'C3 Aplikasi', subtopic: 'Irregular Comparative', hint: 'Perbandingan dua orang ("than") dari kata sifat tak beraturan "good" adalah "better" (bukan more good).' },
    { q: 'Read: "Last Sunday, my class planted 40 mangrove seedlings along the beach. Even though our shoes got muddy, everyone felt proud." What kind of text is this?', opts: ['Procedure text', 'Recount text', 'Advertisement', 'Invitation card'], ans: 1, level: 'C3 Aplikasi', subtopic: 'Genre Identification (Recount)', hint: 'Menceritakan kembali pengalaman nyata yang sudah terjadi ("Last Sunday", kata kerja bentuk lampau) = Recount Text.' },
    { q: '"Look at those dark clouds! I think it ___ rain very soon."', opts: ['is going to', 'rained', 'was going to', 'rains'], ans: 0, level: 'C3 Aplikasi', subtopic: 'Future Prediction with Evidence', hint: 'Prediksi masa depan yang sudah ada bukti nyata di depan mata ("dark clouds") menggunakan "be going to".' },
    { q: 'What is the opposite meaning of "generous" in: "Budi is a generous friend who always shares his snacks"?', opts: ['Kind', 'Stingy / Selfish', 'Cheerful', 'Polite'], ans: 1, level: 'C3 Aplikasi', subtopic: 'Antonym in Context', hint: 'Generous = dermawan/suka berbagi; lawannya adalah stingy (pelit) atau selfish (egois).' },
    { q: '"My parents ___ in Surabaya since 2015, and they still enjoy living there today."', opts: ['lived', 'have lived', 'are living', 'live'], ans: 1, level: 'C4 HOTS', subtopic: 'Present Perfect (Since/For)', hint: 'Dimulai di masa lampau ("since 2015") dan masih berlanjut sampai sekarang ("still") memakai Present Perfect: "have lived".' },
    { q: '"Excuse me, could you tell me where the school library is?" — Which reply is most helpful?', opts: ['Go straight down this corridor and turn left past the teachers\' room.', 'The library has many interesting books.', 'I borrowed a novel yesterday.', 'Reading books is a good hobby.'], ans: 0, level: 'C3 Aplikasi', subtopic: 'Asking & Giving Directions', hint: 'Pertanyaan menanyakan arah lokasi, sehingga jawaban yang relevan adalah petunjuk arah langkah demi langkah.' },
    { q: '"The glass vase ___ by the cat while nobody was in the living room."', opts: ['broke', 'was broken', 'is breaking', 'breaks'], ans: 1, level: 'C4 HOTS', subtopic: 'Simple Past Passive', hint: 'Vas bunga tidak memecahkan dirinya sendiri (pasif lampau): was/were + V3 → "was broken".' }
  ];

  const ENGLISH_SD_18 = [
    { q: 'Dialogue — Teacher: "Good morning, class! How are you today?" Students: "___"', opts: ['Good morning, Miss! We are great, thank you.', 'Good night, Miss! See you tomorrow.', 'You are welcome, Miss.', 'My name is Budi.'], ans: 0, level: 'C2 Konsep', subtopic: 'Greetings & Responses', hint: 'Sapaan pagi "Good morning, how are you?" dijawab sopan dengan "Good morning! We are great, thank you."' },
    { q: 'Look at the clue: "I am a big gray animal. I have a long trunk and big ears. I love eating leaves." Who am I?', opts: ['Giraffe', 'Elephant', 'Rabbit', 'Monkey'], ans: 1, level: 'C3 Aplikasi', subtopic: 'Animals & Descriptions', hint: 'Long trunk (belalai panjang) dan big ears (telinga lebar) adalah ciri khas Gajah (Elephant).' },
    { q: '"Every morning at 06.30, Siti ___ her breakfast before walking to school."', opts: ['eat', 'eats', 'eating', 'ate'], ans: 1, level: 'C3 Aplikasi', subtopic: 'Simple Present (Daily Routine)', hint: 'Subjek tunggal "Siti" (She) pada kebiasaan rutin ("Every morning") menambahkan akhiran -s → "eats".' },
    { q: '"Look! The students ___ flying kites in the school field right now."', opts: ['is', 'am', 'are', 'was'], ans: 2, level: 'C3 Aplikasi', subtopic: 'Present Continuous', hint: '"The students" jamak (lebih dari satu) dan terjadi sekarang ("right now") → pakai "are".' },
    { q: 'On a school clock, the short hand points between 7 and 8, and the long hand points to 6. What time is it?', opts: ['Seven o\'clock', 'Half past seven (07.30)', 'A quarter past seven (07.15)', 'Half past eight (08.30)'], ans: 1, level: 'C4 HOTS', subtopic: 'Telling Time', hint: 'Jarum panjang di angka 6 berarti lewat 30 menit ("half past"), jarum pendek lewat angka 7 → Half past seven (07.30).' },
    { q: 'Rani has 12 red pencils and 8 blue pencils. How many pencils does she have altogether?', opts: ['Eighteen', 'Twenty', 'Twelve', 'Sixteen'], ans: 1, level: 'C3 Aplikasi', subtopic: 'Numbers & Counting', hint: '12 + 8 = 20. Dalam bahasa Inggris, 20 ditulis "Twenty".' },
    { q: 'Where do you go at school if you want to borrow a storybook silently?', opts: ['Canteen', 'Library', 'Parking lot', 'Basketball court'], ans: 1, level: 'C2 Konsep', subtopic: 'School Places', hint: 'Tempat meminjam dan membaca buku dengan tenang adalah Perpustakaan (Library).' },
    { q: '"My mother\'s brother always brings us snacks on Sunday. He is my ___."', opts: ['Aunt', 'Uncle', 'Cousin', 'Grandfather'], ans: 1, level: 'C3 Aplikasi', subtopic: 'Family Members', hint: 'Saudara laki-laki dari ibu atau ayah disebut Paman / Om (Uncle).' },
    { q: 'Yesterday was Wednesday. What day will TOMORROW be?', opts: ['Tuesday', 'Thursday', 'Friday', 'Monday'], ans: 2, level: 'C4 HOTS', subtopic: 'Days of the Week (Logic)', hint: 'Jika kemarin Rabu (Wednesday), maka hari ini Kamis (Thursday), sehingga besok (tomorrow) adalah Jumat (Friday)!' },
    { q: 'In art class, Budi mixes BLUE paint and YELLOW paint together. What new color does he get?', opts: ['Purple', 'Orange', 'Green', 'Pink'], ans: 2, level: 'C3 Aplikasi', subtopic: 'Colors Mixing', hint: 'Campuran warna primer Biru (Blue) + Kuning (Yellow) menghasilkan Hijau (Green).' },
    { q: '"It is raining heavily outside! Don\'t forget to bring your ___."', opts: ['Umbrella', 'Sunglasses', 'Pillow', 'Toothbrush'], ans: 0, level: 'C2 Konsep', subtopic: 'Weather & Daily Objects', hint: 'Saat hujan deras ("raining heavily"), kita membawa payung (Umbrella).' },
    { q: '"How many ___ are playing in the playground?" Choose the right plural noun.', opts: ['child', 'childs', 'children', 'childrens'], ans: 2, level: 'C3 Aplikasi', subtopic: 'Irregular Plural', hint: 'Bentuk jamak tak beraturan dari "child" (1 anak) adalah "children" (banyak anak).' },
    { q: '"___ do you live?" — "I live on Jalan Merdeka number 10."', opts: ['Who', 'Where', 'When', 'Why'], ans: 1, level: 'C2 Konsep', subtopic: 'WH-Questions', hint: 'Menanyakan alamat atau tempat tinggal menggunakan kata tanya "Where" (Di mana).' },
    { q: 'Sign on the classroom wall: "KEEP THE CLASSROOM CLEAN — THROW TRASH IN THE BIN." What does it mean?', opts: ['Draw pictures on the wall', 'Put garbage inside the trash bin', 'Run inside the classroom', 'Bring snacks to the library'], ans: 1, level: 'C3 Aplikasi', subtopic: 'Short Notice', hint: '"Throw trash in the bin" berarti membuang sampah pada tempat sampah.' },
    { q: '"Yesterday afternoon, my family ___ fried noodles at Grandma\'s house."', opts: ['eat', 'eats', 'ate', 'eating'], ans: 2, level: 'C3 Aplikasi', subtopic: 'Simple Past Tense', hint: 'Penanda waktu lampau "Yesterday" memakai kata kerja bentuk ke-2 (V2) dari eat yaitu "ate".' }
  ];

  const BHS_INDO_25 = [
    { q: 'Bacalah paragraf berikut: "(1) Sampah plastik di sekolah sering menumpuk setelah jam istirahat. (2) Padahal, kantin sebenarnya sudah menyediakan galon air isi ulang. (3) Jika setiap siswa membawa botol minum sendiri, timbulan sampah plastik bisa berkurang drastis. (4) Kebiasaan kecil ini berdampak besar bagi kelestarian lingkungan." Kalimat utama paragraf tersebut terletak pada kalimat nomor...', opts: ['(1)', '(2)', '(3)', '(4)'], ans: 0, level: 'C4 HOTS', subtopic: 'Kalimat Utama & Ide Pokok', hint: 'Kalimat (1) menyatakan masalah pokok yang dijelaskan dan dicarikan solusinya oleh kalimat (2)–(4) (paragraf deduktif).' },
    { q: 'Perhatikan kalimat berikut: "Para hadirin sekalian dimohon untuk segera duduk di tempat yang telah disediakan." Agar menjadi KALIMAT EFEKTIF sesuai EYD V, perbaikan paling tepat adalah...', opts: ['Hadirin dimohon duduk di tempat yang disediakan.', 'Para semua hadirin dimohon segera duduk di tempatnya.', 'Hadirin sekalian dimohon untuk duduk segera.', 'Para hadirin dimohon untuk duduk-duduk di tempatnya.'], ans: 0, level: 'C4 HOTS', subtopic: 'Kalimat Efektif', hint: 'Kata "para", "hadirin", dan "sekalian" sama-sama bermakna jamak sehingga mubazir (pleonasme). Cukup gunakan "Hadirin".' },
    { q: 'Manakah kelompok kata yang SELURUHNYA merupakan KATA BAKU menurut KBBI edisi terbaru?', opts: ['Apotek, kuitansi, analisis, praktik', 'Apotik, kwitansi, analisa, praktek', 'Apotek, kwitansi, aktifitas, ijazah', 'Nasihat, atlet, resiko, sekedar'], ans: 0, level: 'C3 Aplikasi', subtopic: 'Kata Baku KBBI', hint: 'Bentuk baku KBBI: apotek, kuitansi, analisis, praktik, aktivitas, risiko, sekadar.' },
    { q: 'Perhatikan kutipan puisi: "Angin malam berbisik lembut memeluk dedaunan yang mulai menggigil." Majas yang paling dominan digunakan pada larik tersebut adalah...', opts: ['Hiperbola', 'Personifikasi', 'Ironi', 'Litotes'], ans: 1, level: 'C4 HOTS', subtopic: 'Majas & Gaya Bahasa', hint: 'Personifikasi melekatkan sifat/perilaku manusia ("berbisik", "memeluk", "menggigil") pada benda mati/alam ("angin", "dedaunan").' },
    { q: 'Bacalah cuplikan cerpen: "Meski sepatunya mulai mengelupas di bagian ujung, Raka tetap tersenyum dan menyisihkan separuh uang jajannya untuk membeli buku tulis adiknya." Watak tokoh Raka yang tergambar secara tersirat adalah...', opts: ['Ceroboh dan boros', 'Penyayang, sederhana, dan rela berkorban', 'Pemalu dan mudah menyerah', 'Sombong terhadap adiknya'], ans: 1, level: 'C4 HOTS', subtopic: 'Unsur Intrinsik (Watak Tersirat)', hint: 'Tindakan menyisihkan uang jajan meski diri sendiri terbatas menunjukkan sifat penyayang dan rela berkorban.' },
    { q: 'Penulisan kata depan "di" yang TEPAT sesuai kaidah EYD V terdapat pada kalimat...', opts: ['Buku catatan sejarah itu tertinggal diruang kelas.', 'Lomba baca puisi tingkat kota akan di adakan di aula balai kota.', 'Lukisan karya siswa kelas 8 dipajang di dinding perpustakaan.', 'Surat undangan rapat sudah di kirim kemarin sore.'], ans: 2, level: 'C3 Aplikasi', subtopic: 'Penulisan Di (Imbuhan vs Kata Depan)', hint: '"dipajang" adalah awalan kata kerja pasif (ditulis serangkai), sedangkan "di dinding" adalah kata depan tempat (ditulis terpisah).' },
    { q: 'Perhatikan pantun berikut:\n"Pergi ke pasar membeli duku,\nJangan lupa membawa keranjang.\nRajinlah selalu membaca buku,\nAgar ilmu semakin panjang."\nBagian sampiran dan amanat pantun tersebut adalah...', opts: ['Baris 1–2 sampiran; amanatnya rajin membaca menambah wawasan', 'Baris 3–4 sampiran; amanatnya gemar belanja ke pasar', 'Baris 1–3 sampiran; amanatnya membawa keranjang belanja', 'Semua baris adalah isi tanpa sampiran'], ans: 0, level: 'C3 Aplikasi', subtopic: 'Pantun & Amanat', hint: 'Pada pantun bersajak a-b-a-b, baris 1–2 berfungsi sebagai sampiran pengantar rima, sedangkan baris 3–4 memuat isi/amanat.' },
    { q: 'Kalimat manakah yang menggunakan ungkapan (idiom) dengan makna yang TEPAT?', opts: ['Ayah pulang dari Yogyakarta membawa buah tangan berupa bakpia hangat.', 'Karena terlalu sombong, Riko dijuluki anak yang rendah hati.', 'Pencuri itu tertangkap merah karena rajin menolong tetangga.', 'Dina naik darah saat mendapat hadiah ulang tahun yang ia impikan.'], ans: 0, level: 'C3 Aplikasi', subtopic: 'Ungkapan & Idiom', hint: '"Buah tangan" = oleh-oleh (tepat). "Rendah hati" = tidak sombong, "naik darah" = marah.' },
    { q: 'Penggunaan huruf kapital yang 100% BENAR menurut EYD V adalah...', opts: ['Pada bulan Agustus, kami berwisata ke Danau Toba di Sumatera Utara.', 'Pada Bulan Agustus, kami berwisata ke danau Toba di Sumatera utara.', 'Paman membeli Jeruk Bali dan Pisang Ambon di Pasar Baru.', 'Presiden meresmikan jembatan itu bersama Gubernur jawa barat.'], ans: 0, level: 'C4 HOTS', subtopic: 'EYD V (Huruf Kapital)', hint: 'Nama bulan (Agustus) dan nama diri geografis (Danau Toba, Sumatera Utara) berhuruf kapital; kata umum "bulan" tidak kapital, dan nama buah seperti "jeruk bali" juga tidak kapital.' },
    { q: 'Perhatikan kalimat: "Bagus sekali tulisanmu, sampai-sampai aku butuh kaca pembesar dan penerjemah untuk membacanya." Majas yang terkandung dalam kalimat tersebut adalah...', opts: ['Metafora', 'Ironi', 'Simile', 'Eufemisme'], ans: 1, level: 'C4 HOTS', subtopic: 'Majas Sindiran (Ironi)', hint: 'Ironi menyampaikan sindiran halus dengan mengucapkan pujian yang berlawanan dari maksud sebenarnya.' },
    { q: 'Dalam teks negosiasi antara ketua OSIS dan pihak percetakan buku tahunan, tahap di mana kedua pihak saling menyampaikan tawaran harga hingga menemukan titik temu disebut...', opts: ['Orientasi', 'Penawaran (Tawar-menawar)', 'Abstraksi', 'Koda'], ans: 1, level: 'C3 Aplikasi', subtopic: 'Struktur Teks Negosiasi', hint: 'Struktur negosiasi: Orientasi → Pengajuan → Penawaran (inti tawar-menawar) → Persetujuan → Penutup.' },
    { q: 'Kutipan: "Aku menatap langit senja dari balik jendela kereta. Rasanya baru kemarin aku berpamitan kepada Ibu." Sudut pandang (point of view) penceritaan kutipan tersebut adalah...', opts: ['Orang pertama pelaku utama', 'Orang ketiga serba tahu', 'Orang ketiga pengamat', 'Orang kedua tunggal'], ans: 0, level: 'C3 Aplikasi', subtopic: 'Sudut Pandang Cerita', hint: 'Penggunaan kata ganti "aku" yang mengalami peristiwa secara langsung menandakan sudut pandang orang pertama pelaku utama.' },
    { q: 'Kata "mengesampingkan" berasal dari kata dasar "samping" yang mendapat imbuhan konfiks...', opts: ['me-kan', 'menge-kan', 'me- + ke- + -kan (meng- + ke-samping-kan)', 'di-kan'], ans: 2, level: 'C4 HOTS', subtopic: 'Morfologi & Imbuhan', hint: 'Bentuk baku KBBI: meng- + kesamping + -kan → "mengesampingkan" (huruf k luluh, bukan "mengenyampingkan").' },
    { q: 'Kalimat manakah yang merupakan FAKTA (bukan opini) dalam sebuah teks berita atau eksposisi?', opts: ['Makanan tradisional Indonesia adalah kuliner paling lezat di seluruh dunia.', 'Berdasarkan data BPS tahun 2025, tingkat literasi digital pelajar meningkat 12%.', 'Seharusnya setiap sekolah menambah jam istirahat menjadi satu jam penuh.', 'Film dokumenter itu tampaknya akan disukai oleh semua remaja.'], ans: 1, level: 'C4 HOTS', subtopic: 'Fakta vs Opini', hint: 'Fakta didukung data objektif terverifikasi ("data BPS", "12%"), bukan penilaian subjektif ("paling lezat", "seharusnya", "tampaknya").' },
    { q: 'Perhatikan kutipan teks prosedur: "Pastikan kabel sudah tercabut dari stopkontak sebelum membersihkan bilah kipas angin." Fungsi kalimat tersebut dalam teks prosedur adalah...', opts: ['Menambah hiasan bahasa', 'Memberikan peringatan keselamatan langkah kerja', 'Menjelaskan harga kipas angin', 'Menutup paragraf dengan kesimpulan'], ans: 1, level: 'C3 Aplikasi', subtopic: 'Teks Prosedur', hint: 'Kalimat imperatif tersebut berfungsi sebagai batasan/peringatan keselamatan agar pengguna terhindar dari sengatan listrik.' },
    { q: 'Dalam kalimat "Meskipun hujan turun sangat deras, para relawan tetap menyalurkan bantuan logistik ke pengungsian", kata "Meskipun" adalah konjungsi...', opts: ['Kausalitas (sebab-akibat)', 'Konsesif (pertentangan/pengakuan)', 'Temporal (urutan waktu)', 'Tujuan'], ans: 1, level: 'C4 HOTS', subtopic: 'Konjungsi Antarklausa', hint: '"Meskipun/walaupun" menyatakan hubungan konsesif: keadaan di klausa utama tetap terjadi walau ada hambatan.' },
    { q: 'Antonim yang paling tepat untuk kata "sporadis" dalam kalimat "Hujan turun secara sporadis di wilayah selatan" adalah...', opts: ['Jarang', 'Teratur / Merata (kontinu)', 'Acak', 'Singkat'], ans: 1, level: 'C4 HOTS', subtopic: 'Kosakata & Antonim', hint: 'Sporadis berarti kadang-kadang / tidak merata; lawannya adalah teratur, merata, atau kontinu.' },
    { q: 'Bacalah: "(1) Menanam pohon di halaman sekolah membantu menyerap karbon dioksida. (2) Selain itu, akarnya mampu menahan air hujan agar tidak langsung menjadi genangan. (3) Harga tas sekolah di toko seberang sedang diskon besar. (4) Oleh sebab itu, program sekolah hijau patut kita dukung bersama." Kalimat yang TIDAK PADU (sumbang) adalah nomor...', opts: ['(1)', '(2)', '(3)', '(4)'], ans: 2, level: 'C4 HOTS', subtopic: 'Koherensi Paragraf', hint: 'Kalimat (1), (2), dan (4) membahas manfaat penghijauan sekolah, sedangkan kalimat (3) melenceng membahas diskon tas.' }
  ];

  const PPKN_22 = [
    { q: 'Di sebuah sekolah, panitia pentas seni menghadapi perbedaan pendapat sengit antara dua konsep acara. Ketua panitia mengajak seluruh perwakilan kelas duduk bersama, mendengarkan argumen tiap pihak, lalu mengambil keputusan mufakat. Perilaku tersebut mencerminkan pengamalan Pancasila sila ke-...', opts: ['Sila ke-2', 'Sila ke-3', 'Sila ke-4', 'Sila ke-5'], ans: 2, level: 'C3 Aplikasi', subtopic: 'Pengamalan Pancasila', hint: 'Penyelesaian masalah bersama melalui musyawarah untuk mufakat merupakan inti Sila ke-4 (Kerakyatan yang Dipimpin oleh Hikmat Kebijaksanaan...).' },
    { q: 'Menurut UUD NRI Tahun 1945 hasil amandemen, lembaga negara yang berwenang menguji undang-undang terhadap Undang-Undang Dasar (judicial review) serta memutus sengketa hasil pemilu adalah...', opts: ['Mahkamah Agung (MA)', 'Mahkamah Konstitusi (MK)', 'Komisi Yudisial (KY)', 'Dewan Perwakilan Daerah (DPD)'], ans: 1, level: 'C4 HOTS', subtopic: 'Lembaga Negara & Konstitusi', hint: 'Pasal 24C UUD 1945 menetapkan MK berwenang menguji UU terhadap UUD dan memutus perselisihan hasil pemilu.' },
    { q: 'Siswa berhak menggunakan fasilitas perpustakaan dan laboratorium sekolah secara nyaman. Kewajiban yang SEIMBANG dan tidak terpisahkan dari hak tersebut adalah...', opts: ['Membawa pulang seluruh buku tanpa izin petugas', 'Menjaga kebersihan, merawat alat, dan menaati tata tertib ruangan', 'Meminta nilai tambahan setiap kali berkunjung', 'Melarang kelas lain memakai laboratorium'], ans: 1, level: 'C3 Aplikasi', subtopic: 'Keseimbangan Hak & Kewajiban', hint: 'Hak menikmati fasilitas umum selalu disertai kewajiban merawat dan menaati aturan agar hak siswa lain tetap terjaga.' },
    { q: 'Semboyan "Bhinneka Tunggal Ika" yang tertera pada pita Garuda Pancasila dikutip dari Kitab Sutasoma karya Mpu Tantular pada masa Majapahit. Makna strategisnya bagi generasi muda di era media sosial adalah...', opts: ['Menyeragamkan semua bahasa daerah menjadi satu logat saja', 'Merayakan keberagaman suku, agama, dan budaya sambil menolak ujaran kebencian pemecah belah', 'Membatasi pergaulan hanya dengan teman sedaerah', 'Menganggap budaya luar selalu lebih modern daripada budaya lokal'], ans: 1, level: 'C4 HOTS', subtopic: 'Bhinneka Tunggal Ika', hint: 'Keberagaman adalah kekuatan pemersatu, bukan alasan polarisasi; toleransi digital menjaga keutuhan NKRI.' },
    { q: 'Salah satu tujuan utama kebijakan Otonomi Daerah di Indonesia adalah memberikan kewenangan kepada pemerintah daerah untuk...', opts: ['Membuat undang-undang pertahanan militer dan mata uang sendiri', 'Mengatur serta mengembangkan potensi dan pelayanan publik daerah secara lebih cepat sesuai kebutuhan lokal', 'Memisahkan diri dari Negara Kesatuan Republik Indonesia', 'Menghapus kewajiban pajak nasional'], ans: 1, level: 'C4 HOTS', subtopic: 'Otonomi Daerah', hint: 'Pertahanan, moneter, politik luar negeri, agama, dan yustisi tetap kewenangan pusat; daerah mengelola pelayanan dan pembangunan lokal.' },
    { q: 'Ketika teman sekelas yang berbeda agama sedang merayakan hari besar keagamaannya, sikap yang mencerminkan Sila ke-1 sekaligus menjaga persatuan adalah...', opts: ['Memaksanya ikut acara kelompok sendiri', 'Menghormati, memberi ruang beribadah, dan menjaga ketenangan lingkungan', 'Menjauhinya sampai hari raya selesai', 'Memperdebatkan keyakinan masing-masing di grup kelas'], ans: 1, level: 'C3 Aplikasi', subtopic: 'Toleransi Beragama', hint: 'Kebebasan beragama dijamin Pasal 29 UUD 1945 dan diwujudkan melalui sikap saling menghormati.' },
    { q: 'Dalam tata urutan peraturan perundang-undangan Indonesia (UU No. 12 Tahun 2011), kedudukan tertinggi yang menjadi sumber hukum bagi seluruh peraturan di bawahnya adalah...', opts: ['Undang-Undang (UU)', 'Peraturan Pemerintah (PP)', 'UUD NRI Tahun 1945', 'Peraturan Daerah (Perda)'], ans: 2, level: 'C3 Aplikasi', subtopic: 'Hierarki Perundang-Undangan', hint: 'Hierarki tertinggi adalah UUD NRI Tahun 1945, sehingga tidak boleh ada peraturan di bawahnya yang bertentangan dengannya.' },
    { q: 'Manakah contoh penerapan NILAI KEADILAN SOSIAL (Sila ke-5) yang paling konkret di lingkungan sekolah?', opts: ['Membagi tugas proyek kelompok secara proporsional tanpa membebani satu orang saja', 'Memilih teman kelompok hanya dari yang paling populer', 'Mengerjakan ulangan bersama-sama secara sembunyi', 'Membiarkan fasilitas kelas rusak karena merasa bukan tanggung jawab pribadi'], ans: 0, level: 'C3 Aplikasi', subtopic: 'Keadilan Sosial', hint: 'Keadilan sosial berarti pembagian hak, peran, dan tanggung jawab secara adil dan proporsional.' },
    { q: 'Perbedaan mendasar antara NORMA HUKUM dengan norma kesopanan atau kebiasaan terletak pada...', opts: ['Norma hukum hanya berlaku di lingkungan sekolah', 'Norma hukum bersifat tertulis, dibuat lembaga berwenang, dan memiliki sanksi tegas yang memaksa', 'Norma hukum tidak memiliki sanksi apa pun', 'Norma kesopanan menjatuhkan hukuman penjara'], ans: 1, level: 'C3 Aplikasi', subtopic: 'Norma dalam Masyarakat', hint: 'Norma hukum ditegakkan aparat negara dengan sanksi tegas (denda/kurungan), sedangkan norma kesopanan bersanksi teguran sosial.' },
    { q: 'Prinsip Demokrasi Pancasila menekankan bahwa kebebasan berpendapat setiap warga negara di muka umum harus dilakukan dengan...', opts: ['Bebas mutlak tanpa memedulikan hak dan martabat orang lain', 'Bertanggung jawab, santun, berdasarkan fakta, serta menjaga ketertiban umum', 'Menyebarkan informasi yang belum tentu benar agar cepat viral', 'Hanya boleh dilakukan oleh pejabat pemerintah'], ans: 1, level: 'C4 HOTS', subtopic: 'Demokrasi & Kebebasan Berpendapat', hint: 'Pasal 28E dan 28J UUD 1945 menegaskan kebebasan berpendapat selalu diimbangi penghormatan terhadap hak asasi orang lain.' },
    { q: 'Contoh nyata kontribusi pelajar dalam upaya BELA NEGARA non-militer di masa damai sesuai Pasal 27 ayat (3) UUD 1945 adalah...', opts: ['Belajar tekun, berprestasi, melestarikan budaya lokal, dan memerangi hoaks', 'Hanya menunggu wajib militer saat perang terjadi', 'Menolak mempelajari perkembangan teknologi global', 'Melanggar aturan lalu lintas agar cepat sampai sekolah'], ans: 0, level: 'C4 HOTS', subtopic: 'Bela Negara', hint: 'Bela negara modern dilakukan sesuai profesi; bagi pelajar wujudnya adalah prestasi akademik, karakter, dan literasi digital.' },
    { q: 'Kasus perundungan (bullying) di sekolah merupakan pelanggaran terhadap prinsip Hak Asasi Manusia (HAM) sekaligus bertentangan langsung dengan Pancasila khususnya sila ke-...', opts: ['Sila ke-2 (Kemanusiaan yang Adil dan Beradab)', 'Sila ke-4 saja', 'Tidak berkaitan dengan Pancasila', 'Hanya aturan olahraga'], ans: 0, level: 'C3 Aplikasi', subtopic: 'HAM & Anti-Perundungan', hint: 'Sila ke-2 menjunjung tinggi harkat, martabat, dan kesetaraan setiap manusia — menolak segala bentuk kekerasan dan perundungan.' },
    { q: 'Bentuk negara Indonesia menurut Pasal 1 ayat (1) UUD NRI Tahun 1945 adalah Negara Kesatuan yang berbentuk Republik. Artinya kepala negara dipilih melalui...', opts: ['Garis keturunan kerajaan turun-temurun', 'Pemilihan umum secara demokratis oleh rakyat untuk masa jabatan tertentu', 'Penunjukan langsung negara lain', 'Undian tahunan'], ans: 1, level: 'C3 Aplikasi', subtopic: 'Bentuk Negara & Pemerintahan', hint: 'Bentuk pemerintahan Republik berarti kekuasaan tertinggi di tangan rakyat dan pemimpin dipilih secara berkala lewat pemilu.' },
    { q: 'Di lingkungan masyarakat multikultural, mengapa sikap "gotong royong" tetap relevan dipertahankan di era modern?', opts: ['Karena pekerjaan berat menjadi ringan, biaya efisien, dan ikatan solidaritas antarwarga menguat', 'Karena teknologi modern tidak berguna sama sekali', 'Karena hanya berlaku di pedesaan terpencil', 'Agar warga tidak perlu bekerja di kantor'], ans: 0, level: 'C3 Aplikasi', subtopic: 'Gotong Royong & Sosial', hint: 'Gotong royong membangun modal sosial (trust & solidaritas) yang menjaga ketangguhan komunitas di desa maupun kota.' }
  ];

  const IPAS_SD_HOTS_24 = [
    { q: 'Perhatikan rantai makanan di sawah: Padi → Tikus → Ular → Elang. Akibat perburuan liar, populasi ular sawah menurun drastis. Dampak paling mungkin yang dialami petani dalam 2 bulan berikutnya adalah...', opts: ['Panen padi meningkat karena sawah lebih aman', 'Populasi tikus meledak sehingga banyak tanaman padi rusak gagal panen', 'Populasi elang meningkat pesat karena tidak ada ular', 'Tanaman padi berubah menjadi pemangsa tikus'], ans: 1, level: 'C4 HOTS', subtopic: 'Rantai Makanan & Keseimbangan Ekosistem', hint: 'Ular adalah pemangsa utama tikus. Jika ular berkurang drastis, tikus berkembang biak tak terkendali dan merusak padi, sementara elang kehilangan makanan.' },
    { q: 'Siti menaruh dua tanaman identik: Pot A diletakkan di teras terkena sinar matahari dan disiram rutin, sedangkan Pot B dimasukkan ke lemari gelap tertutup rapat selama 5 hari. Setelah diamati, daun Pot B menguning dan layu karena...', opts: ['Pot B tidak dapat melakukan fotosintesis tanpa cahaya matahari sehingga gagal membuat makanan', 'Pot B kelebihan oksigen di dalam lemari', 'Pot B terlalu banyak menyerap air tanah', 'Daun berubah kuning untuk menarik serangga malam'], ans: 0, level: 'C4 HOTS', subtopic: 'Percobaan Fotosintesis', hint: 'Fotosintesis membutuhkan cahaya matahari, klorofil, air, dan CO₂. Tanpa cahaya, klorofil terurai dan tumbuhan kekurangan energi.' },
    { q: 'Mengapa bagian gagang wajan dan panci umumnya dibuat dari kayu atau plastik tebal, sedangkan bagian badannya dibuat dari aluminium atau baja?', opts: ['Kayu adalah konduktor panas tercepat, aluminium isolator', 'Aluminium (konduktor) cepat menghantarkan panas ke masakan, sedangkan kayu/plastik (isolator) menahan panas agar tangan tidak melepuh', 'Supaya wajan lebih berat saat diangkat', 'Karena plastik lebih tahan api langsung daripada baja'], ans: 1, level: 'C4 HOTS', subtopic: 'Konduktor & Isolator Kalor', hint: 'Konduktor (logam) cepat menyalurkan panas untuk memasak; Isolator (kayu/plastik) menghambat aliran panas ke pegangan.' },
    { q: 'Di sebuah kota padat, hampir seluruh tanah lapang ditutup beton dan aspal tanpa lubang resapan (biopori). Pada tahapan siklus air, proses apa yang paling terganggu sehingga memicu banjir saat hujan lebat?', opts: ['Evaporasi (penguapan air laut)', 'Kondensasi (pembentukan awan)', 'Infiltrasi (penyerapan air hujan ke dalam tanah)', 'Transpirasi daun'], ans: 2, level: 'C4 HOTS', subtopic: 'Siklus Air & Mitigasi Banjir', hint: 'Beton menghalangi Infiltrasi (meresapnya air ke pori tanah), sehingga air hujan menumpuk menjadi limpasan permukaan (banjir).' },
    { q: 'Saat pagi hari yang sejuk, Budi melihat banyak titik-titik air di bagian LUAR gelas berisi es teh manis padahal gelasnya tidak retak. Dari manakah asal titik-titik air tersebut?', opts: ['Air es merembes menembus pori-pori kaca', 'Uap air di udara sekitar gelas mendingin lalu mengalami kondensasi (mengembun) menjadi titik air', 'Es batu di dalam gelas melompat keluar', 'Air hujan yang tertinggal sejak malam'], ans: 1, level: 'C4 HOTS', subtopic: 'Perubahan Wujud (Mengembun)', hint: 'Udara di sekitar kita mengandung uap air tak terlihat. Saat menyentuh dinding gelas dingin, uap air mengembun (gas → cair).' },
    { q: 'Burung jalak sering hinggap di punggung kerbau untuk memakan kutu yang menempel di kulit kerbau. Mengapa hubungan keduanya disebut simbiosis MUTUALISME?', opts: ['Kerbau merasa kesakitan tetapi burung jalak kenyang', 'Keduanya sama-sama untung: burung jalak mendapat makanan, kerbau bebas dari kutu gatal', 'Burung jalak untung, kerbau tidak terpengaruh sama sekali', 'Keduanya berebut rumput di padang yang sama'], ans: 1, level: 'C3 Aplikasi', subtopic: 'Simbiosis Ekosistem', hint: 'Mutualisme = interaksi saling menguntungkan kedua belah pihak (+/+).' },
    { q: 'Mengapa permukaan sepatu sepak bola diberi pul (tonjolan) dan ban sepeda dibuat beralur-alur, bukan licin halus?', opts: ['Memperkecil gaya gravitasi bumi', 'Memperbesar gaya gesek agar kaki dan roda tidak mudah tergelincir di lapangan atau jalan basah', 'Supaya sepatu lebih ringan saat melompat', 'Memperbesar gaya magnet bumi'], ans: 1, level: 'C4 HOTS', subtopic: 'Gaya Gesek', hint: 'Permukaan kasar/beralur memperbesar gaya gesek sehingga cengkeraman pada tanah atau aspal menjadi kuat dan aman.' },
    { q: 'Jika posisi Bulan berada tepat di antara Matahari dan Bumi pada satu garis lurus, fenomena alam yang akan diamati penduduk di bagian Bumi yang terkena bayangan umbra Bulan adalah...', opts: ['Gerhana Bulan Total', 'Gerhana Matahari Total', 'Terjadinya musim salju', 'Bulan Purnama Super'], ans: 1, level: 'C4 HOTS', subtopic: 'Tata Surya & Gerhana', hint: 'Urutan Matahari – Bulan – Bumi membuat cahaya matahari terhalang Bulan sehingga terjadi Gerhana Matahari.' },
    { q: 'Kaktus yang hidup di gurun pasir gersang memiliki daun berbentuk duri tajam dan batang tebal berlapis lilin. Tujuan adaptasi morfologi tersebut adalah...', opts: ['Mempercepat penguapan air agar cepat dingin', 'Mengurangi penguapan air serta menyimpan cadangan air di batang', 'Menarik perhatian unta agar memakannya', 'Agar bisa mengapung di atas permukaan air'], ans: 1, level: 'C4 HOTS', subtopic: 'Adaptasi Tumbuhan', hint: 'Duri memperkecil luas permukaan penguapan, sedangkan batang tebal berlapis lilin menyimpan air dalam jangka panjang.' },
    { q: 'Perhatikan urutan daur hidup berikut: Telur → Larva (Jentik) → Pupa → Nyamuk Dewasa. Mengapa langkah "3M Plus" (menguras bak mandi minimal seminggu sekali) efektif memutus penyebaran DBD?', opts: ['Membunuh nyamuk dewasa yang sedang terbang di kamar', 'Memutus siklus pada fase jentik/larva sebelum sempat berubah menjadi nyamuk dewasa penular virus', 'Mengubah nyamuk menjadi metamorfosis tidak sempurna', 'Membuat air bak menjadi mendidih'], ans: 1, level: 'C4 HOTS', subtopic: 'Metamorfosis & Kesehatan', hint: 'Nyamuk mengalami metamorfosis sempurna dan bertelur di air tergenang; menguras rutin memutus tahap jentik sebelum jadi nyamuk dewasa.' },
    { q: 'Saat berkemah di pegunungan yang dingin, anak-anak Pramuka duduk melingkar di dekat api unggun dan tubuh mereka terasa hangat padahal udara bukan penghantar panas yang baik. Cara perpindahan panas utama dari api unggun ke tubuh mereka adalah...', opts: ['Konduksi melalui tanah', 'Radiasi (pancaran gelombang panas langsung tanpa perantara)', 'Konveksi melalui kayu bakar', 'Evaporasi udara'], ans: 1, level: 'C3 Aplikasi', subtopic: 'Perpindahan Kalor (Radiasi)', hint: 'Panas dari api unggun (dan matahari) merambat langsung ke samping melalui pancaran gelombang radiasi.' },
    { q: 'Daerah pegunungan di Indonesia memiliki tanah vulkanik subur dan sumber panas bumi melimpah. Energi alternatif ramah lingkungan yang paling cocok dikembangkan di wilayah tersebut adalah...', opts: ['PLTU Batu Bara', 'PLTP (Pembangkit Listrik Tenaga Panas Bumi / Geotermal)', 'Pembangkit Listrik Tenaga Pasang Surut Laut', 'Generator berbahan bakar solar'], ans: 1, level: 'C4 HOTS', subtopic: 'Energi Alternatif Terbarukan', hint: 'Wilayah gunung api aktif kaya uap panas bawah tanah yang ideal untuk Pembangkit Listrik Tenaga Panas Bumi (Geotermal).' },
    { q: 'Indonesia terletak di antara Benua Asia dan Australia serta Samudra Hindia dan Pasifik. Keuntungan strategis letak geografis tersebut bagi perekonomian Indonesia adalah...', opts: ['Indonesia memiliki empat musim termasuk musim salju', 'Indonesia berada di jalur perdagangan dan pelayaran internasional yang ramai', 'Indonesia tidak pernah mengalami gempa bumi', 'Seluruh wilayah Indonesia memiliki satu zona waktu saja'], ans: 1, level: 'C3 Aplikasi', subtopic: 'Letak Geografis Indonesia', hint: 'Posisi silang menjadikan pelabuhan dan selat Indonesia (seperti Selat Malaka) pusat lalu lintas perdagangan dunia.' },
    { q: 'Kapur barus (kamper) yang diletakkan di dalam lemari pakaian lama-kelamaan mengecil dan habis, sementara lemari menjadi wangi. Perubahan wujud benda yang terjadi adalah...', opts: ['Mencair (padat → cair)', 'Menyublim (padat → gas)', 'Mengembun (gas → cair)', 'Membeku (cair → padat)'], ans: 1, level: 'C3 Aplikasi', subtopic: 'Perubahan Wujud (Menyublim)', hint: 'Kapur barus berubah langsung dari wujud padat menjadi gas beraroma tanpa meleleh dulu — disebut menyublim.' },
    { q: 'Mengapa kita melihat kilat petir lebih dahulu di langit, baru beberapa detik kemudian mendengar suara gemuruh gunturnya padahal keduanya terjadi di titik yang sama?', opts: ['Suara guntur baru terbentuk setelah petir selesai', 'Kecepatan rambat cahaya (~300.000 km/s) jauh lebih cepat daripada kecepatan bunyi di udara (~340 m/s)', 'Awan menahan cahaya agar sampai lebih lambat', 'Telinga manusia hanya bekerja saat hujan reda'], ans: 1, level: 'C4 HOTS', subtopic: 'Sifat Cahaya & Bunyi', hint: 'Cahaya merambat hampir seketika (3×10⁸ m/s), sedangkan bunyi menempuh sekitar 340 meter per detik sehingga tiba belakangan.' },
    { q: 'Saat mengayuh sepeda menanjak bukit, energi kimia dari makanan yang kita sarapan pagi tadi berubah menjadi energi...', opts: ['Energi listrik menjadi energi bunyi', 'Energi gerak (otot/kinetik) dan energi potensial ketinggian', 'Energi nuklir menjadi energi cahaya', 'Energi magnet menjadi energi panas saja'], ans: 1, level: 'C3 Aplikasi', subtopic: 'Transformasi Energi', hint: 'Tubuh mengubah energi kimia makanan menjadi kerja otot (gerak sepeda) dan menambah energi potensial karena posisi makin tinggi.' }
  ];

  const FISIKA_HOTS_22 = [
    { q: 'Sebuah mobil bermassa 1.000 kg melaju 20 m/s lalu direm hingga berhenti sempurna dalam waktu 5 detik. Besar gaya pengereman rata-rata yang bekerja pada mobil tersebut adalah...', opts: ['2.000 N', '4.000 N', '5.000 N', '10.000 N'], ans: 1, level: 'C4 HOTS', subtopic: 'Hukum II Newton & GLBB', hint: 'Perlambatan a = (vₜ − v₀)/t = (0 − 20)/5 = −4 m/s². Besar gaya F = m × |a| = 1.000 × 4 = 4.000 N.' },
    { q: 'Sebuah rumah menggunakan 4 lampu LED masing-masing 15 Watt dan 1 kipas angin 40 Watt yang menyala bersama selama 10 jam setiap hari. Jika tarif listrik Rp 1.500 per kWh, berapa biaya listrik kedua alat tersebut selama 30 hari?', opts: ['Rp 30.000', 'Rp 45.000', 'Rp 60.000', 'Rp 90.000'], ans: 1, level: 'C4 HOTS', subtopic: 'Energi & Biaya Listrik PLN', hint: 'Daya total = (4×15) + 40 = 100 W = 0,1 kW. Energi 30 hari = 0,1 kW × 10 jam × 30 = 30 kWh. Biaya = 30 × Rp 1.500 = Rp 45.000.' },
    { q: 'Buah kelapa bermassa 2 kg jatuh bebas dari tangkai setinggi 20 meter (g = 10 m/s²). Dengan Hukum Kekekalan Energi Mekanik, berapakah kecepatan kelapa tepat sesaat sebelum menyentuh tanah?', opts: ['10 m/s', '20 m/s', '40 m/s', '200 m/s'], ans: 1, level: 'C4 HOTS', subtopic: 'Kekekalan Energi Mekanik', hint: 'Ep puncak = Ek dasar → mgh = ½mv² → v = √(2gh) = √(2 × 10 × 20) = √400 = 20 m/s.' },
    { q: 'Tiga buah resistor masing-masing 6 Ω, 6 Ω (dirangkai PARALEL), lalu hasilnya dirangkai SERI dengan resistor 5 Ω. Jika dihubungkan pada baterai 16 Volt, kuat arus utama yang mengalir adalah...', opts: ['1 Ampere', '2 Ampere', '4 Ampere', '8 Ampere'], ans: 1, level: 'C4 HOTS', subtopic: 'Rangkaian Listrik Campuran', hint: 'Hambatan paralel Rp = 6/2 = 3 Ω. Hambatan total R = 3 + 5 = 8 Ω. Arus I = V / R = 16 / 8 = 2 Ampere.' },
    { q: 'Mengapa kapal induk yang terbuat dari ribuan ton baja padat dapat mengapung di lautan, sedangkan sebuah paku baja kecil seberat 10 gram langsung tenggelam?', opts: ['Baja pada kapal lebih ringan daripada baja paku', 'Bentuk lambung kapal berongga udara besar sehingga massa jenis rata-rata kapal lebih kecil dari air laut dan gaya apung Archimedes mampu menopangnya', 'Air laut di tengah samudra tidak memiliki gaya gravitasi', 'Mesin kapal mendorong air ke atas terus-menerus'], ans: 1, level: 'C4 HOTS', subtopic: 'Hukum Archimedes', hint: 'Rongga udara lambung kapal memperbesar volume air yang dipindahkan sehingga gaya apung Fa = ρ·g·V_celup menyamai berat kapal.' },
    { q: 'Sebuah benda diletakkan 30 cm di depan cermin cekung yang memiliki jarak fokus f = 10 cm. Dimanakah letak bayangan yang terbentuk dan apa sifatnya?', opts: ['15 cm di depan cermin — nyata, terbalik, diperkecil', '15 cm di belakang cermin — maya, tegak, diperbesar', '20 cm di depan cermin — nyata, terbalik, sama besar', '60 cm di depan cermin — nyata, terbalik, diperbesar'], ans: 0, level: 'C4 HOTS', subtopic: 'Optik & Cermin Cekung', hint: '1/s\' = 1/f − 1/s = 1/10 − 1/30 = 2/30 → s\' = +15 cm (positif = nyata, terbalik di depan cermin). Perbesaran M = 15/30 = 0,5× (diperkecil).' },
    { q: 'Sebuah transformator ideal memiliki 200 lilitan primer dan 800 lilitan sekunder. Jika tegangan input primer 110 Volt AC, maka jenis trafo dan tegangan output sekundernya adalah...', opts: ['Step-down, 27,5 Volt', 'Step-up, 440 Volt', 'Step-up, 220 Volt', 'Step-down, 440 Volt'], ans: 1, level: 'C3 Aplikasi', subtopic: 'Transformator (Induksi EM)', hint: 'Ns > Np berarti trafo Step-up (penaik tegangan). Vs = (Ns/Np) × Vp = (800/200) × 110 = 4 × 110 = 440 Volt.' },
    { q: 'Air panas bermassa 200 g bersuhu 80°C dicampur dengan air dingin bermassa 200 g bersuhu 20°C dalam wadah terisolasi. Sesuai Asas Black, suhu akhir campuran adalah...', opts: ['40°C', '50°C', '60°C', '100°C'], ans: 1, level: 'C3 Aplikasi', subtopic: 'Kalor & Asas Black', hint: 'Karena massa dan kalor jenis kedua air sama, Q_lepas = Q_terima → 80 − T = T − 20 → 2T = 100 → T = 50°C.' },
    { q: 'Pada sistem dongkrak hidrolik bengkel, penampang kecil berluas 10 cm² ditekan dengan gaya 50 N. Berapa gaya angkat maksimum pada penampang besar berluas 200 cm²?', opts: ['100 N', '500 N', '1.000 N', '2.000 N'], ans: 2, level: 'C3 Aplikasi', subtopic: 'Hukum Pascal', hint: 'Hukum Pascal: F₁/A₁ = F₂/A₂ → 50/10 = F₂/200 → F₂ = 5 × 200 = 1.000 N.' },
    { q: 'Dua benda didorong dengan gaya sama besar 40 N, namun Benda A (2 kg) bergerak jauh lebih cepat daripada Benda B (8 kg). Perbandingan percepatan Benda A terhadap Benda B (a_A : a_B) adalah...', opts: ['1 : 4', '4 : 1', '1 : 2', '2 : 1'], ans: 1, level: 'C4 HOTS', subtopic: 'Hukum II Newton', hint: 'Percepatan berbanding terbalik dengan massa (a = F/m). a_A = 40/2 = 20 m/s²; a_B = 40/8 = 5 m/s² → rasio 20 : 5 = 4 : 1.' },
    { q: 'Ketika penumpang berdiri di dalam bus yang melaju kencang lalu sopir menginjak rem mendadak, tubuh penumpang terdorong ke depan. Fenomena ini merupakan bukti nyata...', opts: ['Hukum I Newton (Kelembaman / Inersia)', 'Hukum III Newton (Aksi-Reaksi)', 'Hukum Gravitasi Universal', 'Hukum Ohm'], ans: 0, level: 'C3 Aplikasi', subtopic: 'Hukum I Newton', hint: 'Tubuh penumpang cenderung mempertahankan keadaan gerak lurusnya ke depan saat bus berhenti mendadak (inersia).' },
    { q: 'Sebuah kapal survei memancarkan gelombang sonar ke dasar laut (cepat rambat bunyi di air laut = 1.500 m/s) dan menerima pantulannya 4 detik kemudian. Kedalaman dasar laut di titik tersebut adalah...', opts: ['1.500 meter', '3.000 meter', '6.000 meter', '750 meter'], ans: 1, level: 'C4 HOTS', subtopic: 'Gelombang Bunyi & Sonar', hint: 'Gelombang menempuh jarak bolak-balik (2s = v × t). Maka kedalaman s = (v × t) / 2 = (1.500 × 4) / 2 = 3.000 meter.' },
    { q: 'Seseorang penderita rabun jauh (miopi) hanya mampu melihat benda dengan jelas paling jauh 100 cm. Berapakah kekuatan lensa kacamata yang dibutuhkan agar bisa melihat benda jauh dengan normal?', opts: ['+1 Dioptri (Cembung)', '−1 Dioptri (Cekung)', '−2 Dioptri (Cekung)', '+2 Dioptri (Cembung)'], ans: 1, level: 'C4 HOTS', subtopic: 'Optik Mata (Miopi)', hint: 'Kekuatan lensa miopi P = −100 / PR(cm) = −100 / 100 = −1 Dioptri (lensa cekung/negatif).' },
    { q: 'Seorang atlet menarik pegas dengan gaya 30 N sehingga pegas bertambah panjang 6 cm (0,06 m). Sesuai Hukum Hooke, nilai konstanta kekakuan pegas (k) tersebut adalah...', opts: ['180 N/m', '500 N/m', '5 N/m', '300 N/m'], ans: 1, level: 'C3 Aplikasi', subtopic: 'Elastisitas & Hukum Hooke', hint: 'k = F / Δx = 30 N / 0,06 m = 500 N/m (hati-hati konversi 6 cm → 0,06 m!).' },
    { q: 'Sebuah lift bermassa total 500 kg bergerak dipercepat KE ATAS dengan percepatan 2 m/s² (g = 10 m/s²). Besar gaya tegangan tali penarik lift adalah...', opts: ['4.000 N', '5.000 N', '6.000 N', '1.000 N'], ans: 2, level: 'C4 HOTS', subtopic: 'Dinamika Lift (Hukum Newton)', hint: 'Lift dipercepat ke atas: T − mg = ma → T = m(g + a) = 500 × (10 + 2) = 6.000 N.' }
  ];

  const KIMIA_HOTS_20 = [
    { q: 'Diketahui larutan asam kuat HCl memiliki konsentrasi 0,001 M (10⁻³ M). Nilai pH larutan HCl tersebut adalah...', opts: ['1', '3', '11', '13'], ans: 1, level: 'C3 Aplikasi', subtopic: 'Asam Basa & pH', hint: 'HCl adalah asam kuat valensi 1: [H⁺] = 1 × 10⁻³ M → pH = −log(10⁻³) = 3.' },
    { q: 'Berapakah volume gas CO₂ yang diukur pada keadaan standar STP (0°C, 1 atm; Vm = 22,4 L/mol) jika terdapat 22 gram gas CO₂ (Ar C = 12, O = 16)?', opts: ['5,6 liter', '11,2 liter', '22,4 liter', '44,8 liter'], ans: 1, level: 'C4 HOTS', subtopic: 'Stoikiometri & Konsep Mol', hint: 'Mr CO₂ = 12 + 2(16) = 44. Mol n = 22/44 = 0,5 mol. Volume STP = 0,5 × 22,4 = 11,2 liter.' },
    { q: 'Dalam reaksi redoks: Zn(s) + 2HCl(aq) → ZnCl₂(aq) + H₂(g), spesi manakah yang mengalami OKSIDASI (kenaikan bilangan oksidasi)?', opts: ['Zn (dari 0 menjadi +2)', 'H⁺ (dari +1 menjadi 0)', 'Cl⁻ (tetap −1)', 'H₂O'], ans: 0, level: 'C4 HOTS', subtopic: 'Reaksi Redoks', hint: 'Biloks Zn naik dari 0 (unsur bebas) menjadi +2 dalam ZnCl₂ → Zn mengalami oksidasi (berperan sebagai reduktor).' },
    { q: 'Pada percobaan laju reaksi, 1 gram kepingan batu pualam (CaCO₃) bereaksi jauh lebih lambat dengan HCl dibandingkan 1 gram serbuk halus CaCO₃ pada suhu dan konsentrasi yang sama. Faktor penentu yang bekerja di sini adalah...', opts: ['Katalisator', 'Luas permukaan bidang sentuh', 'Tekanan gas', 'Perubahan entalpi'], ans: 1, level: 'C3 Aplikasi', subtopic: 'Laju Reaksi', hint: 'Serbuk halus memiliki total luas permukaan bidang sentuh jauh lebih besar sehingga frekuensi tumbukan efektif antarpartikel meningkat tajam.' },
    { q: 'Mengapa air (H₂O) memiliki titik didih relatif tinggi (100°C) dibandingkan H₂S (−60°C) padahal massa molekul Mr H₂O lebih kecil?', opts: ['H₂O berikatan ion sangat kuat', 'Antarmolekul H₂O terbentuk ikatan hidrogen yang sangat kuat karena keelektronegatifan tinggi atom O', 'H₂O adalah senyawa nonpolar', 'H₂S hanya ada di suhu kutub'], ans: 1, level: 'C4 HOTS', subtopic: 'Ikatan Kimia & Gaya Antarmolekul', hint: 'Ikatan hidrogen (antara H dengan F, O, atau N) jauh lebih kuat dari gaya dipol biasa, sehingga butuh energi kalor lebih besar untuk menguapkan air.' },
    { q: 'Unsur X memiliki nomor atom 17 (konfigurasi 1s² 2s² 2p⁶ 3s² 3p⁵). Letak unsur X pada Sistem Periodik Unsur dan kecenderungannya mencapai kestabilan oktet adalah...', opts: ['Golongan VIIA Periode 3; cenderung menangkap 1 elektron membentuk X⁻', 'Golongan VA Periode 3; cenderung melepas 3 elektron', 'Golongan IA Periode 4; cenderung melepas 1 elektron', 'Golongan VIIIA Periode 2; sudah stabil'], ans: 0, level: 'C4 HOTS', subtopic: 'Struktur Atom & Sistem Periodik', hint: 'Elektron valensi 3s² 3p⁵ = 7 (Golongan VIIA/Halogen, kulit terluar n=3 → Periode 3). Butuh 1 elektron lagi agar oktet (8) → ion X⁻.' },
    { q: 'Jika 100 mL larutan NaOH 0,4 M diencerkan dengan akuades hingga volume akhir menjadi 400 mL, berapakah konsentrasi (molaritas) larutan sekarang?', opts: ['0,1 M', '0,2 M', '0,8 M', '1,6 M'], ans: 0, level: 'C3 Aplikasi', subtopic: 'Molaritas & Pengenceran', hint: 'Rumus pengenceran M₁·V₁ = M₂·V₂ → 0,4 × 100 = M₂ × 400 → M₂ = 40 / 400 = 0,1 M.' },
    { q: 'Pada kesetimbangan reaksi eksoterm pembuatan amonia (Proses Haber-Bosch): N₂(g) + 3H₂(g) ⇌ 2NH₃(g) (ΔH = −92 kJ), agar produksi gas NH₃ bergeser KE KANAN (bertambah banyak), tekanan sistem harus...', opts: ['Diperbesar (volume diperkecil) agar bergeser ke jumlah koefisien gas lebih kecil', 'Diperkecil agar bergeser ke kiri', 'Dihapuskan dengan membuka tabung', 'Dipanaskan hingga suhu ekstrem'], ans: 0, level: 'C5 Evaluasi', subtopic: 'Kesetimbangan Le Chatelier', hint: 'Ruas kiri punya 1+3 = 4 mol gas, ruas kanan hanya 2 mol gas. Memperbesar tekanan menggeser kesetimbangan ke arah jumlah mol gas lebih kecil (kanan).' },
    { q: 'Darah manusia mampu mempertahankan pH stabil di kisaran 7,35–7,45 meski kita mengonsumsi makanan agak asam atau basa. Sifat kimia yang bekerja dalam darah tersebut adalah sistem...', opts: ['Elektrolisis', 'Larutan Penyangga (Buffer H₂CO₃ / HCO₃⁻)', 'Korosi logam', 'Destilasi bertingkat'], ans: 1, level: 'C4 HOTS', subtopic: 'Larutan Penyangga (Buffer)', hint: 'Sistem buffer asam lemah (H₂CO₃) dan basa konjugasinya (HCO₃⁻) menetralkan sedikit tambahan asam/basa agar pH darah tetap konstan.' },
    { q: 'Pada uji daya hantar listrik, Larutan A membuat lampu menyala terang dan banyak gelembung gas, Larutan B lampu mati namun ada sedikit gelembung, sedangkan Larutan C lampu mati dan tanpa gelembung. Contoh yang paling sesuai untuk A, B, C berturut-turut adalah...', opts: ['Gula, Garam dapur, Cuka', 'Garam dapur (NaCl), Asam cuka (CH₃COOH), Larutan gula (C₁₂H₂₂O₁₁)', 'Cuka, Gula, Asam klorida', 'Air murni, Alkohol, NaOH'], ans: 1, level: 'C4 HOTS', subtopic: 'Larutan Elektrolit', hint: 'NaCl = elektrolit kuat (terionisasi 100%), CH₃COOH = elektrolit lemah (sebagian), Gula = nonelektrolit (tidak terionisasi).' },
    { q: 'Pagar besi di daerah pantai berkarat jauh lebih cepat dibandingkan di pegunungan kering. Cara pencegahan korosi pada badan kapal laut dengan menempelkan lempeng logam Magnesium (Mg) yang lebih mudah teroksidasi disebut...', opts: ['Galvanisasi', 'Perlindungan Katodik (Anode Tumbal)', 'Pengecatan', 'Sublimasi'], ans: 1, level: 'C4 HOTS', subtopic: 'Elektrokimia & Korosi', hint: 'Potensial reduksi Mg lebih kecil dari Fe sehingga Mg "berkorban" teroksidasi lebih dulu melindungi besi (katode).' },
    { q: 'Rumus molekul C₄H₁₀ dan C₄H₈ berturut-turut termasuk golongan hidrokarbon...', opts: ['Alkana dan Alkena', 'Alkena dan Alkuna', 'Alkuna dan Alkana', 'Alkohol dan Eter'], ans: 0, level: 'C3 Aplikasi', subtopic: 'Hidrokarbon', hint: 'Alkana mengikuti rumus CnH2n+2 (C₄H₁₀ = butana); Alkena mengikuti CnH2n (C₄H₈ = butena).' },
    { q: 'Ketika padatan urea dilarutkan dalam gelas kimia berisi air, dinding gelas terasa DINGIN saat disentuh tangan. Reaksi pelarutan tersebut bersifat...', opts: ['Eksoterm (ΔH negatif) karena melepas panas ke lingkungan', 'Endoterm (ΔH positif) karena sistem menyerap kalor dari lingkungan', 'Isoterm tanpa pertukaran energi', 'Pembakaran sempurna'], ans: 1, level: 'C4 HOTS', subtopic: 'Termokimia (Endoterm/Eksoterm)', hint: 'Tangan merasakan dingin karena kalor dari lingkungan (gelas & air) diserap masuk ke dalam sistem reaksi → reaksi Endoterm (ΔH > 0).' },
    { q: 'Senyawa garam dapur NaCl terbentuk dari logam Natrium (Na) dan nonlogam Klorin (Cl) melalui serah terima elektron, sedangkan CO₂ terbentuk dari dua nonlogam (C dan O) melalui pemakaian bersama elektron. Jenis ikatan keduanya adalah...', opts: ['NaCl ikatan kovalen, CO₂ ikatan ion', 'NaCl ikatan ion, CO₂ ikatan kovalen', 'Keduanya ikatan logam', 'Keduanya ikatan hidrogen'], ans: 1, level: 'C3 Aplikasi', subtopic: 'Ikatan Ion vs Kovalen', hint: 'Logam + nonlogam (serah-terima elektron) = Ikatan Ion; sesama nonlogam (berbagi elektron) = Ikatan Kovalen.' }
  ];

  const BIOLOGI_HOTS_20 = [
    { q: 'Pada percobaan osmosis, potongan kentang segar yang direndam dalam larutan garam pekat (hipertonik) selama 45 menit menjadi lembek dan massanya menyusut. Mengapa hal tersebut terjadi?', opts: ['Garam masuk mendorong dinding sel hingga pecah', 'Air dari dalam sel kentang berdifusi keluar menuju larutan garam yang lebih pekat (plasmolisis)', 'Sel kentang membelah diri sangat cepat', 'Kentang menyerap air berlebihan hingga turgid'], ans: 1, level: 'C4 HOTS', subtopic: 'Transpor Membran (Osmosis)', hint: 'Osmosis mengalirkan air dari konsentrasi air tinggi (hipotonik dalam sel) ke konsentrasi zat terlarut pekat di luar sel sehingga sel kehilangan air dan lembek.' },
    { q: 'Hasil uji laboratorium urine seorang pasien menunjukkan positif mengandung GLUKOSA (uji Benedict berwarna merah bata) meskipun protein negatif. Bagian nefron ginjal yang kemungkinan besar mengalami gangguan adalah...', opts: ['Glomerulus (tahap filtrasi)', 'Tubulus kontortus proksimal (tahap reabsorpsi glukosa)', 'Uretra', 'Kantung kemih'], ans: 1, level: 'C5 Evaluasi', subtopic: 'Sistem Ekskresi (Uji Urine)', hint: 'Normalnya 100% glukosa diserap kembali (reabsorpsi) di Tubulus Kontortus Proksimal. Jika masih lolos ke urine, TKP atau kadar gula darah bermasalah.' },
    { q: 'Seorang ayah bergolongan darah A heterozigot (IᴬI⁰) menikah dengan ibu bergolongan darah B heterozigot (IᴮI⁰). Kemungkinan golongan darah anak-anak mereka adalah...', opts: ['Hanya A dan B', 'Hanya AB', 'Bisa A, B, AB, atau O (masing-masing peluang 25%)', 'Pasti O semua'], ans: 2, level: 'C4 HOTS', subtopic: 'Genetika Golongan Darah ABO', hint: 'Persilangan IᴬI⁰ × IᴮI⁰ menghasilkan genotipe IᴬIᴮ (AB), IᴬI⁰ (A), IᴮI⁰ (B), dan I⁰I⁰ (O) dengan rasio 1 : 1 : 1 : 1.' },
    { q: 'Dalam percobaan enzim katalase (ekstrak hati ayam + H₂O₂), tabung yang dipanaskan hingga 80°C tidak menghasilkan gelembung oksigen sama sekali. Penyebab ilmiah paling tepat adalah...', opts: ['H₂O₂ membeku di suhu 80°C', 'Enzim adalah protein yang mengalami DENATURASI (kerusakan struktur sisi aktif) pada suhu tinggi', 'Suhu tinggi memperbanyak jumlah enzim', 'Enzim berubah menjadi karbohidrat'], ans: 1, level: 'C4 HOTS', subtopic: 'Metabolisme & Kerja Enzim', hint: 'Enzim tersusun dari protein sensitif panas; di atas suhu optimum (~40°C), struktur 3D sisi aktifnya rusak permanen (denaturasi).' },
    { q: 'Pada proses fotosintesis di kloroplas, tahapan Reaksi Terang yang menghasilkan O₂, ATP, dan NADPH berlangsung di membran tilakoid (grana), sedangkan pengikatan CO₂ menjadi glukosa (Siklus Calvin) terjadi di...', opts: ['Stroma kloroplas', 'Mitokondria', 'Ribosom bebas', 'Dinding sel'], ans: 0, level: 'C3 Aplikasi', subtopic: 'Fotosintesis (Reaksi Terang & Gelap)', hint: 'Reaksi terang = Grana (tilakoid); Reaksi gelap / Siklus Calvin = Stroma (cairan dalam kloroplas).' },
    { q: 'Jika rantai DNA cetakan (template/antisense) memiliki urutan basa nitrogen 3\'-TAC-GGA-CTT-5\', maka urutan kodon pada mRNA hasil transkripsi adalah...', opts: ['5\'-ATG-CCT-GAA-3\'', '5\'-AUG-CCU-GAA-3\'', '5\'-UAC-GGA-CUU-3\'', '5\'-TUG-CCU-GTT-3\''], ans: 1, level: 'C4 HOTS', subtopic: 'Sintesis Protein (Transkripsi)', hint: 'Pasangan basa transkripsi DNA→mRNA: T→A, A→U (RNA memakai Urasil, bukan Timin!), C→G, G→C. Jadi TAC-GGA-CTT → AUG-CCU-GAA.' },
    { q: 'Persilangan kacang ercis biji bulat kuning heterozigot (BbKk × BbKk) sesuai Hukum II Mendel menghasilkan 160 tanaman F2. Perkiraan jumlah tanaman yang berfenotipe BULAT KUNING adalah...', opts: ['30 tanaman', '90 tanaman', '120 tanaman', '10 tanaman'], ans: 1, level: 'C4 HOTS', subtopic: 'Persilangan Dihibrid Mendel', hint: 'Rasio fenotipe dihibrid = 9 : 3 : 3 : 1 (total 16 bagian). Bulat kuning = (9/16) × 160 = 90 tanaman.' },
    { q: 'Mengapa dinding ruang BILIK KIRI jantung manusia jauh lebih tebal dan berotot dibandingkan bilik kanan maupun serambi?', opts: ['Karena bilik kiri hanya menerima darah dari paru-paru', 'Karena bilik kiri harus memompa darah kaya oksigen bertekanan tinggi ke seluruh tubuh melalui aorta', 'Karena bilik kiri menyimpan cadangan sel darah putih', 'Karena bilik kiri memompa darah menuju serambi kanan'], ans: 1, level: 'C4 HOTS', subtopic: 'Sistem Peredaran Darah', hint: 'Bilik kanan hanya memompa jarak dekat ke paru-paru, sedangkan bilik kiri memompa ke seluruh tubuh dari kepala hingga ujung kaki.' },
    { q: 'Pemberian VAKSIN yang mengandung patogen dilemahkan/mRNA kepada orang sehat agar tubuh membentuk antibodi dan sel memori sendiri termasuk jenis kekebalan...', opts: ['Kekebalan aktif buatan', 'Kekebalan pasif buatan', 'Kekebalan pasif alami', 'Antibiotik kimia'], ans: 0, level: 'C3 Aplikasi', subtopic: 'Sistem Imunitas', hint: 'Vaksin merangsang sistem imun membuat antibodi sendiri (aktif buatan). Pemberian serum antibodi siap pakai = pasif buatan.' },
    { q: 'Perbedaan utama antara pembelahan MITOSIS dan MEIOSIS adalah...', opts: ['Mitosis menghasilkan 4 sel haploid (n), Meiosis 2 sel diploid (2n)', 'Mitosis menghasilkan 2 sel anakan identik diploid (2n) untuk pertumbuhan, sedangkan Meiosis menghasilkan 4 gamet haploid (n) dengan variasi genetik', 'Mitosis hanya terjadi di sel kelamin', 'Meiosis tidak menggandakan kromosom'], ans: 1, level: 'C3 Aplikasi', subtopic: 'Pembelahan Sel (Mitosis & Meiosis)', hint: 'Mitosis = sel tubuh (2 sel identik 2n); Meiosis = pembentukan gamet (4 sel n + pindah silang pemicu variasi).' },
    { q: 'Teknologi penyisipan gen penghasil insulin manusia ke dalam plasmid bakteri E. coli sehingga bakteri mampu memproduksi hormon insulin secara massal untuk penderita diabetes termasuk...', opts: ['Bioteknologi konvensional fermentasi', 'Bioteknologi modern (Teknologi DNA Rekombinan)', 'Seleksi alam Darwin', 'Kloning embrio'], ans: 1, level: 'C3 Aplikasi', subtopic: 'Bioteknologi Modern', hint: 'Memanipulasi langsung susunan genetik DNA menggunakan plasmid vektor adalah prinsip DNA Rekombinan (bioteknologi modern).' },
    { q: 'Saat melakukan pernapasan perut (fase INSPIRASI / menghirup udara), urutan mekanisme yang benar adalah...', opts: ['Otot diafragma kontraksi (mendatar) → volume rongga dada membesar → tekanan udara paru mengecil → udara masuk', 'Otot diafragma relaksasi (melengkung ke atas) → tekanan paru membesar → udara masuk', 'Tulang rusuk turun → udara masuk otomatis', 'Paru-paru mengempis sehingga oksigen tersedot masuk'], ans: 0, level: 'C4 HOTS', subtopic: 'Sistem Pernapasan', hint: 'Udara mengalir dari tekanan tinggi (luar) ke tekanan rendah (paru-paru). Kontraksi diafragma memperbesar volume sehingga tekanan turun (Hukum Boyle).' },
    { q: 'Bakteri Rhizobium yang hidup bersimbiosis di bintil akar tanaman kacang-kacangan (Leguminosae) sangat menguntungkan petani karena mampu...', opts: ['Mengubah oksigen menjadi karbon dioksida', 'Menambat gas Nitrogen bebas (N₂) dari udara menjadi senyawa nitrat penyubur tanah', 'Memangsa seluruh cacing tanah', 'Menghasilkan klorofil tambahan'], ans: 1, level: 'C3 Aplikasi', subtopic: 'Daur Biogeokimia (Nitrogen)', hint: 'Tumbuhan tidak bisa menyerap N₂ udara secara langsung; Rhizobium memfiksasinya menjadi amonia/nitrat.' },
    { q: 'Pada respirasi seluler aerob dari 1 molekul glukosa, tahapan manakah yang menghasilkan jumlah energi ATP PALING BANYAK di membran dalam mitokondria?', opts: ['Glikolisis di sitoplasma', 'Dekarboksilasi oksidatif', 'Rantai Transpor Elektron (Fosforilasi Oksidatif)', 'Fermentasi asam laktat'], ans: 2, level: 'C4 HOTS', subtopic: 'Respirasi Seluler', hint: 'Glikolisis dan Siklus Krebs masing-masing hanya menghasilkan 2 ATP langsung, sedangkan Transpor Elektron mengubah NADH/FADH₂ menjadi ~32–34 ATP.' }
  ];

  const SEJARAH_HOTS_18 = [
    { q: 'Mengapa kebijakan POLITIK ETIS (Trilogi Van Deventer: Irigasi, Migrasi, Edukasi) yang awalnya diterapkan Belanda untuk kepentingan kolonial justru menjadi "senjata makan tuan" bagi penjajah?', opts: ['Karena program edukasi melahirkan golongan terpelajar bumiputra yang memiliki kesadaran nasional dan mendirikan organisasi pergerakan modern seperti Budi Utomo', 'Karena seluruh tentara Belanda pulang ke Eropa tahun 1901', 'Karena program irigasi gagal membangun saluran air', 'Karena VOC didirikan kembali setelah 1908'], ans: 0, level: 'C4 HOTS', subtopic: 'Politik Etis & Pergerakan Nasional', hint: 'Kaum terpelajar hasil pendidikan Politik Etis menyadari ketidakadilan kolonial dan mengubah strategi perjuangan dari perlawanan lokal menjadi pergerakan nasional modern.' },
    { q: 'Apa perbedaan strategis PALING MENDASAR antara perjuangan rakyat Indonesia sebelum tahun 1908 (seperti Perang Diponegoro & Pattimura) dibandingkan sesudah 1908?', opts: ['Sebelum 1908 menggunakan media sosial, sesudah 1908 pakai bambu runcing', 'Sebelum 1908 bersifat kedaerahan dan bergantung pada karisma pemimpin tunggal, sesudah 1908 terorganisasi modern, lintas daerah, dan memanfaatkan jalur diplomasi/pendidikan', 'Sesudah 1908 tidak ada lagi semangat kemerdekaan', 'Sebelum 1908 semua kerajaan Nusantara sudah bersatu dalam satu organisasi'], ans: 1, level: 'C4 HOTS', subtopic: 'Perbandingan Strategi Pergerakan', hint: 'Perjuangan pasca-1908 memiliki visi kebangsaan (Indonesia), struktur organisasi modern, dan kaderisasi yang tidak mati saat satu tokoh ditangkap.' },
    { q: 'Latar belakang utama Golongan Muda membawa Soekarno dan Hatta ke Rengasdengklok pada 16 Agustus 1945 adalah...', opts: ['Menjauhkan keduanya dari ancaman sekutu di Surabaya', 'Menjauhkan Soekarno–Hatta dari pengaruh Jepang agar Proklamasi Kemerdekaan segera diumumkan sebagai hasil perjuangan bangsa Indonesia sendiri, bukan hadiah Jepang', 'Menunggu persetujuan resmi dari Kaisar Hirohito', 'Memindahkan ibu kota negara ke Karawang'], ans: 1, level: 'C4 HOTS', subtopic: 'Peristiwa Rengasdengklok & Proklamasi', hint: 'Setelah Jepang menyerah kepada Sekutu (15 Agustus 1945), Golongan Muda mendesak proklamasi segera dilakukan di luar kerangka PPKI bentukan Jepang.' },
    { q: 'Kerajaan Sriwijaya (abad ke-7–13 M) berhasil menjadi pusat perdagangan maritim sekaligus pusat studi agama Buddha se-Asia Tenggara terutama karena faktor...', opts: ['Letaknya strategis menguasai jalur pelayaran Selat Malaka serta armada laut yang tangguh', 'Memiliki tambang berlian terbesar di Eropa', 'Terletak di puncak pegunungan salju', 'Menutup pelabuhannya dari seluruh pedagang asing'], ans: 0, level: 'C4 HOTS', subtopic: 'Kerajaan Maritim Sriwijaya', hint: 'Penguasaan Selat Malaka (jalur sutra laut antara India dan Tiongkok) menjadikan Sriwijaya pelabuhan transit sekaligus pusat keilmuan yang dicatat pendeta I-Tsing.' },
    { q: 'Peristiwa Konferensi Asia Afrika (KAA) di Bandung pada April 1955 melahirkan Dasasila Bandung. Dampak geopolitik terbesar KAA bagi dunia internasional saat itu adalah...', opts: ['Menyatukan seluruh negara Asia menjadi satu mata uang', 'Memperkuat solidaritas anti-kolonialisme bangsa Asia-Afrika dan menjadi cikal bakal lahirnya Gerakan Non-Blok di tengah Perang Dingin', 'Membubarkan Perserikatan Bangsa-Bangsa (PBB)', 'Memicu Perang Dunia II di Eropa'], ans: 1, level: 'C4 HOTS', subtopic: 'Konferensi Asia Afrika (KAA)', hint: 'Di tengah ketegangan Blok Barat vs Blok Timur, Indonesia memelopori politik bebas-aktif dan kemerdekaan bangsa-bangsa terjajah.' },
    { q: 'Dalam metode penelitian sejarah, langkah sejarawan memeriksa keaslian fisik arsip (kritik ekstern) serta menguji kebenaran isi kesaksiannya (kritik intern) disebut tahap...', opts: ['Heuristik', 'Verifikasi (Kritik Sumber)', 'Interpretasi', 'Historiografi'], ans: 1, level: 'C3 Aplikasi', subtopic: 'Metodologi Sejarah', hint: 'Urutan penelitian sejarah: Heuristik (pengumpulan sumber) → Verifikasi (kritik sumber) → Interpretasi (penafsiran) → Historiografi (penulisan).' },
    { q: 'Makna terpenting dari Deklarasi Djuanda pada 13 Desember 1957 bagi kedaulatan wilayah Indonesia adalah...', opts: ['Lautan di antara pulau-pulau Indonesia bukan lagi pemisah (perairan bebas), melainkan penghubung satu kesatuan wilayah Nusantara (Wawasan Nusantara)', 'Membagi wilayah Indonesia menjadi 3 negara bagian', 'Mengurangi batas laut teritorial menjadi 3 mil saja', 'Menyerahkan Selat Sunda kepada PBB'], ans: 0, level: 'C4 HOTS', subtopic: 'Deklarasi Djuanda & NKRI', hint: 'Deklarasi Djuanda menggantikan ordonansi kolonial 1939 dan kelak diakui dunia lewat UNCLOS 1982 sebagai Negara Kepulauan (Archipelagic State).' },
    { q: 'Peristiwa "Bandung Lautan Api" pada 24 Maret 1946 di mana pejuang dan warga membakar Bandung bagian selatan merupakan penerapan strategi...', opts: ['Bumi hangus agar infrastruktur kota tidak dimanfaatkan Sekutu/NICA sebagai markas militer', 'Penyerahan tanpa syarat kepada penjajah', 'Perjanjian damai perdagangan', 'Ekspansi wilayah ke luar Jawa'], ans: 0, level: 'C3 Aplikasi', subtopic: 'Mempertahankan Kemerdekaan', hint: 'Strategi bumi hangus dilakukan untuk melumpuhkan nilai taktis kota bagi lawan sembari mengungsikan warga.' },
    { q: 'Mengapa Sumpah Pemuda 28 Oktober 1928 dianggap sebagai tonggak krusial terbentuknya identitas kebangsaan Indonesia modern?', opts: ['Karena pertama kalinya wakil pemuda lintas suku/daerah meleburkan ego kedaerahan dalam satu ikrar tanah air, bangsa, dan bahasa persatuan Indonesia', 'Karena pada tanggal tersebut Belanda resmi menyerahkan kedaulatan', 'Karena Indonesia resmi merdeka pada 1928', 'Karena bahasa Melayu dilarang digunakan'], ans: 0, level: 'C4 HOTS', subtopic: 'Sumpah Pemuda 1928', hint: 'Jong Java, Jong Sumatranen Bond, Jong Celebes, dll. menyatukan identitas politik dan kultural sebagai bangsa Indonesia.' },
    { q: 'Hasil utama Konferensi Meja Bundar (KMB) di Den Haag pada akhir 1949 adalah...', opts: ['Belanda mengakui kedaulatan Indonesia (dalam bentuk RIS) secara resmi pada 27 Desember 1949', 'Indonesia kembali menjadi jajahan VOC', 'Jepang mengambil alih pemerintahan Kalimantan', 'Pembentukan BPUPKI di Jakarta'], ans: 0, level: 'C3 Aplikasi', subtopic: 'Diplomasi & KMB 1949', hint: 'KMB mengakhiri konflik bersenjata 1945–1949 dengan pengakuan kedaulatan penuh, walau masalah Irian Barat ditunda 1 tahun.' },
    { q: 'Mengapa Kerajaan Majapahit pada masa Raja Hayam Wuruk dan Mahapatih Gajah Mada mampu mencapai puncak kejayaan ekonomi dan budaya?', opts: ['Sinergi pertanian agraris subur di lembah Sungai Brantas dengan perdagangan maritim Nusantara serta toleransi Hindu–Buddha (Bhinneka Tunggal Ika)', 'Menghapus seluruh sistem pertanian di Jawa', 'Tidak menjalin hubungan diplomatik dengan negara mana pun', 'Bergantung penuh pada bantuan VOC'], ans: 0, level: 'C4 HOTS', subtopic: 'Kejayaan Majapahit', hint: 'Majapahit adalah kerajaan agraris-maritim sekaligus dengan armada kuat dan stabilitas politik-keagamaan.' },
    { q: 'Kebijakan Tanam Paksa (Cultuurstelsel, 1830) oleh Van den Bosch dilatarbelakangi oleh...', opts: ['Kas negara Belanda yang kosong akibat biaya besar Perang Diponegoro (1825–1830) dan Perang Kemerdekaan Belgia', 'Keinginan Belanda mensejahterakan petani kopi Jawa', 'Runtuhnya Kerajaan Sriwijaya', 'Berakhirnya Perang Dunia II'], ans: 0, level: 'C4 HOTS', subtopic: 'Kolonialisme & Tanam Paksa', hint: 'Belanda mengeksploitasi tanah dan tenaga petani Jawa untuk komoditas ekspor (kopi, gula, nila) demi menutup defisit anggaran negara.' }
  ];

  const EKO_GEO_SOS_HOTS_18 = [
    { q: 'Setelah lulus SMA, Raka memiliki 3 pilihan: bekerja di kafe (gaji Rp 2.500.000/bln), jadi admin toko daring (gaji Rp 3.200.000/bln), atau melanjutkan kuliah penuh waktu. Jika Raka memilih KULIAH, berapakah biaya peluang (opportunity cost) per bulannya?', opts: ['Rp 5.700.000', 'Rp 3.200.000', 'Rp 2.500.000', 'Rp 700.000'], ans: 1, level: 'C4 HOTS', subtopic: 'Biaya Peluang (Opportunity Cost)', hint: 'Biaya peluang adalah nilai SATU alternatif terbaik yang dikorbankan (bukan dijumlah semua!). Di antara 2,5 juta dan 3,2 juta, alternatif terbaik yang dilepas adalah Rp 3.200.000.' },
    { q: 'Ketika laju inflasi nasional melonjak tinggi akibat jumlah uang beredar terlalu banyak, kebijakan MONETER kontraktif yang paling tepat diambil oleh Bank Indonesia (BI) adalah...', opts: ['Menaikkan suku bunga acuan (BI Rate) dan menjual surat berharga negara (SBI/SRBI)', 'Menurunkan suku bunga menjadi 0% dan mencetak uang baru', 'Menurunkan tarif pajak penghasilan (kebijakan fiskal)', 'Menambah subsidi belanja proyek negara'], ans: 0, level: 'C4 HOTS', subtopic: 'Kebijakan Moneter & Inflasi', hint: 'Menaikkan suku bunga mendorong masyarakat menabung dan menahan pinjaman sehingga jumlah uang beredar berkurang dan inflasi mereda.' },
    { q: 'Pada peta topografi berskala 1 : 250.000, jarak lurus antara Kota A dan Kota B terukur 6 cm. Jika mobil melaju rata-rata 60 km/jam tanpa macet, berapa waktu tempuh dari Kota A ke Kota B?', opts: ['15 menit', '30 menit', '1 jam', '2,5 jam'], ans: 0, level: 'C4 HOTS', subtopic: 'Skala Peta & Numerasi Geografi', hint: 'Jarak sebenarnya = 6 × 250.000 cm = 1.500.000 cm = 15 km. Waktu tempuh = 15 km ÷ 60 km/jam = 0,25 jam = 15 menit.' },
    { q: 'Indonesia terletak di pertemuan tiga lempeng tektonik besar (Indo-Australia, Eurasia, Pasifik). Selain risiko gempa dan gunung api, dampak POSITIF geologisnya bagi masyarakat Indonesia adalah...', opts: ['Tanah vulkanik sangat subur, kekayaan mineral tambang, dan potensi energi panas bumi (geotermal)', 'Indonesia bebas dari hujan sepanjang tahun', 'Seluruh pantai Indonesia berupa es abadi', 'Tidak terjadi perubahan musim'], ans: 0, level: 'C4 HOTS', subtopic: 'Litosfer & Ring of Fire', hint: 'Aktivitas vulkanisme menghasilkan mineral penyubur tanah pertanian dan cadangan energi panas bumi raksasa.' },
    { q: 'Menjelang Hari Raya, permintaan masyarakat terhadap daging sapi melonjak tajam sedangkan pasokan peternak tetap. Berdasarkan mekanisme pasar, kurva permintaan bergeser ke kanan sehingga...', opts: ['Harga keseimbangan turun dan jumlah terjual turun', 'Harga keseimbangan naik dan jumlah keseimbangan bertambah', 'Harga selalu tetap tidak terpengaruh', 'Pasar otomatis berubah menjadi monopoli'], ans: 1, level: 'C4 HOTS', subtopic: 'Keseimbangan Pasar (Demand-Supply)', hint: 'Pergeseran kurva permintaan ke kanan (demand naik, supply tetap) mendorong harga keseimbangan (P) dan kuantitas (Q) naik.' },
    { q: 'Mengapa pesawat terbang komersial jarak jauh umumnya memilih jalur jelajah di bagian bawah lapisan STRATOSFER, bukan di tengah lapisan Troposfer?', opts: ['Stratosfer memiliki banyak awan badai dan hujan petir', 'Stratosfer udaranya relatif tenang, stabil, dan bebas turbulensi cuaca hujan/awan tebal', 'Stratosfer tidak memiliki gravitasi sama sekali', 'Stratosfer lebih dekat dengan permukaan laut'], ans: 1, level: 'C4 HOTS', subtopic: 'Lapisan Atmosfer', hint: 'Fenomena cuaca (awan kumulonimbus, badai, hujan) terjadi di Troposfer; terbang di batas bawah Stratosfer lebih stabil dan hemat bahan bakar.' },
    { q: 'Seorang anak petani desa bekerja keras hingga berhasil menjadi dokter spesialis di rumah sakit kota. Dalam kajian sosiologi, peristiwa ini merupakan contoh...', opts: ['Mobilitas sosial horizontal', 'Mobilitas vertikal naik antargenerasi (social climbing)', 'Mobilitas vertikal turun', 'Etnosentrisme budaya'], ans: 1, level: 'C3 Aplikasi', subtopic: 'Mobilitas Sosial', hint: 'Terjadi peningkatan status sosial ekonomi dibandingkan generasi orang tuanya → mobilitas vertikal naik antargenerasi.' },
    { q: 'Indonesia diproyeksikan mengalami BONUS DEMOGRAFI (proporsi penduduk usia produktif 15–64 tahun sangat tinggi). Syarat kunci agar bonus demografi menjadi berkah ekonomi — bukan beban pengangguran — adalah...', opts: ['Meningkatkan kualitas pendidikan, keterampilan vokasi, kesehatan, dan penciptaan lapangan kerja', 'Menghentikan seluruh pembangunan sekolah dan kampus', 'Melarang inovasi teknologi digital', 'Mengurangi fasilitas kesehatan masyarakat'], ans: 0, level: 'C5 Evaluasi', subtopic: 'Dinamika Kependudukan', hint: 'Usia produktif hanya menghasilkan pertumbuhan PDB tinggi jika diiringi SDM terampil dan ketersediaan lapangan kerja.' },
    { q: 'Menara Masjid Kudus yang memadukan bentuk candi bercorak Hindu-Jawa dengan fungsi rumah ibadah Islam merupakan contoh nyata proses sosial...', opts: ['Asimilasi (menghilangkan ciri budaya lama sepenuhnya)', 'Akulturasi (perpaduan dua budaya tanpa menghilangkan ciri khas budaya asli)', 'Segregasi sosial', 'Disintegrasi'], ans: 1, level: 'C3 Aplikasi', subtopic: 'Akulturasi vs Asimilasi', hint: 'Akulturasi menyerap unsur budaya baru sambil mempertahankan identitas lokal; asimilasi melebur hingga ciri lama hilang.' },
    { q: 'Perbedaan fungsi utama antara Bank Indonesia (BI) dan Otoritas Jasa Keuangan (OJK) adalah...', opts: ['BI mengatur kebijakan moneter dan stabilitas nilai Rupiah; OJK mengawasi operasional lembaga perbankan, asuransi, fintech, dan pasar modal', 'OJK mencetak uang kertas; BI mengawasi koperasi sekolah', 'Keduanya melayani tabungan harian siswa', 'BI mengatur pajak APBN; OJK mengatur perdagangan luar negeri'], ans: 0, level: 'C3 Aplikasi', subtopic: 'Lembaga Keuangan (BI vs OJK)', hint: 'BI = Bank Sentral (kebijakan moneter & sistem pembayaran); OJK = pengawas sektor jasa keuangan (mikroprudensial).' },
    { q: 'Perbedaan fauna khas di Pulau Kalimantan (Orangutan, Gajah — tipe Asiatis) dengan Pulau Sulawesi (Anoa, Babirusa — tipe Peralihan) dipisahkan secara biogeografis oleh...', opts: ['Garis Khatulistiwa', 'Garis Wallace', 'Garis Weber', 'Garis Meridian Greenwich'], ans: 1, level: 'C3 Aplikasi', subtopic: 'Biogeografi Indonesia', hint: 'Garis Wallace memisahkan wilayah Barat (Asiatis) dan Tengah (Peralihan); Garis Weber memisahkan Tengah dan Timur (Australis).' },
    { q: 'Ketika pemerintah menaikkan anggaran pembangunan infrastruktur dan menyalurkan bantuan langsung tunai untuk menggerakkan ekonomi yang lesu, instrumen tersebut termasuk kebijakan...', opts: ['Kebijakan Fiskal Ekspansif', 'Kebijakan Moneter Kontraktif', 'Kebijakan Proteksi Tarif', 'Devaluasi'], ans: 0, level: 'C4 HOTS', subtopic: 'Kebijakan Fiskal (APBN)', hint: 'Pengaturan belanja negara (G) dan pajak (T) lewat APBN oleh pemerintah adalah Kebijakan Fiskal; menambah belanja = ekspansif.' }
  ];

  const PAI_HOTS_18 = [
    { q: 'Budi menemukan dompet berisi uang dan kartu identitas di halaman sekolah saat tidak ada satu pun orang melihat. Ia langsung menyerahkannya ke ruang guru agar dikembalikan ke pemiliknya. Perilaku Budi mencerminkan integrasi sifat terpuji...', opts: ['Jujur (Siddiq) dan Amanah disertai keyakinan Allah Maha Melihat (Al-Basir)', 'Riya agar dipuji di upacara bendera', 'Takabur dan ingin pamer', 'Hasad terhadap pemilik dompet'], ans: 0, level: 'C4 HOTS', subtopic: 'Akhlak Terpuji & Asmaul Husna', hint: 'Integritas saat tidak diawasi manusia (ihsan) berakar dari keimanan bahwa Allah Al-Basir (Maha Melihat) dan sifat Siddiq–Amanah.' },
    { q: 'Pak Hasan memiliki simpanan emas murni 100 gram (melebihi nisab 85 gram) dan telah tersimpan selama 1 tahun penuh (haul). Jika harga emas Rp 1.500.000/gram, berapakah Zakat Mal (2,5%) yang wajib ia keluarkan?', opts: ['Rp 1.500.000', 'Rp 3.750.000', 'Rp 7.500.000', 'Rp 15.000.000'], ans: 1, level: 'C4 HOTS', subtopic: 'Fiqih Zakat Mal', hint: 'Total harta = 100 × Rp 1.500.000 = Rp 150.000.000. Zakat Mal 2,5% = 2,5/100 × Rp 150.000.000 = Rp 3.750.000.' },
    { q: 'Dalam ilmu Tajwid, apabila Nun Sukun (نْ) atau Tanwin bertemu dengan salah satu huruf ي، ن، م، و (yanmu), maka hukum bacaannya disebut...', opts: ['Izhar Halqi (dibaca jelas)', 'Idgham Bighunnah (dimasukkan dengan dengung)', 'Iqlab (berubah menjadi bunyi mim)', 'Qalqalah Kubra'], ans: 1, level: 'C3 Aplikasi', subtopic: 'Hukum Tajwid', hint: 'Huruf Idgham Bighunnah disingkat يَنْمُو (ya, nun, mim, wau) — dibaca melebur disertai dengung 2 harakat.' },
    { q: 'Di grup WhatsApp sekolah beredar pesan berantai yang menjelekkan seseorang tanpa sumber jelas. Berdasarkan prinsip tabayyun dalam QS. Al-Hujurat ayat 6, langkah pertama yang wajib dilakukan seorang muslim adalah...', opts: ['Langsung meneruskan (forward) agar teman lain cepat tahu', 'Memeriksa dan meneliti kebenaran sumber berita terlebih dahulu sebelum menyebarkannya', 'Menambahkan komentar sindiran supaya ramai', 'Menyimpannya lalu menceritakan ke semua kelas'], ans: 1, level: 'C4 HOTS', subtopic: 'Etika Digital & Tabayyun', hint: 'Tabayyun (klarifikasi/cek fakta) mencegah fitnah, ghibah, dan penyebaran hoaks yang merugikan orang lain.' },
    { q: 'Piagam Madinah yang disusun Nabi Muhammad SAW mengatur kerukunan, kebebasan beragama, dan gotong royong pertahanan antara kaum Muslimin, Yahudi, dan berbagai kabilah di Madinah. Nilai utama yang dapat diteladani untuk Indonesia adalah...', opts: ['Tasamuh (toleransi), keadilan hukum, dan persatuan warga lintas keyakinan', 'Isolasi sosial dari kelompok berbeda', 'Dominasi satu suku di atas suku lain', 'Penghapusan seluruh perjanjian sosial'], ans: 0, level: 'C4 HOTS', subtopic: 'Sirah & Toleransi (Tasamuh)', hint: 'Piagam Madinah menjadi konstitusi masyarakat majemuk pertama yang menjunjung toleransi dan persamaan hak warga.' },
    { q: 'Setelah belajar sungguh-sungguh, berdiskusi dengan guru, dan menjaga kesehatan sebelum ujian, Siti berdoa dan menyerahkan hasil akhirnya kepada Allah SWT. Sikap tersebut menunjukkan keseimbangan antara...', opts: ['Putus asa dan malas', 'Ikhtiar (usaha maksimal) dan Tawakal (berserah diri)', 'Riya dan sum\'ah', 'Takabur dan ujub'], ans: 1, level: 'C3 Aplikasi', subtopic: 'Ikhtiar & Tawakal', hint: 'Tawakal yang benar bukan pasrah tanpa usaha, melainkan berserah diri setelah melakukan ikhtiar optimal.' },
    { q: 'Perbedaan mendasar antara Zakat Fitrah dengan Zakat Mal adalah...', opts: ['Zakat Fitrah wajib bagi setiap muslim menjelang Idulfitri untuk menyucikan jiwa, sedangkan Zakat Mal wajib atas harta tertentu yang mencapai nisab dan haul', 'Zakat Fitrah hanya untuk orang kaya raya saja', 'Zakat Mal hanya boleh dibayar dengan beras', 'Keduanya tidak memiliki mustahik (penerima)'], ans: 0, level: 'C3 Aplikasi', subtopic: 'Fiqih Zakat', hint: 'Zakat Fitrah melekat pada jiwa tiap individu di bulan Ramadan; Zakat Mal melekat pada kepemilikan harta yang mencapai batas nisab & haul.' },
    { q: 'Ketika seorang siswa rajin bersedekah di kelas namun hatinya selalu berharap dipuji sebagai siswa paling dermawan dan kecewa jika tidak ada yang melihat, ia terjebak pada penyakit hati...', opts: ['Ikhlas', 'Riya', 'Tawaduk', 'Qanaah'], ans: 1, level: 'C3 Aplikasi', subtopic: 'Akhlak Mazmumah (Riya)', hint: 'Riya adalah melakukan amal kebaikan demi mendapat pujian manusia, bukan mengharap ridha Allah.' },
    { q: 'Dalam perjalanan Isra Mikraj dari Masjidil Haram ke Masjidil Aqsa lalu ke Sidratulmuntaha, ibadah pokok yang diperintahkan langsung kepada Nabi Muhammad SAW tanpa perantara malaikat adalah...', opts: ['Puasa sunnah Senin-Kamis', 'Salat fardu lima waktu', 'Zakat pertanian', 'Akad jual beli'], ans: 1, level: 'C2 Konsep', subtopic: 'Isra Mikraj & Salat', hint: 'Perintah salat 5 waktu diterima langsung saat Mikraj, menunjukkan kedudukannya sebagai tiang agama.' },
    { q: 'Sikap merasa cukup, bersyukur atas rezeki halal yang diperoleh, dan tidak iri melihat barang mewah milik teman disebut...', opts: ['Qanaah', 'Tamak', 'Hasad', 'Ghibah'], ans: 0, level: 'C3 Aplikasi', subtopic: 'Akhlak Terpuji (Qanaah)', hint: 'Qanaah menumbuhkan ketenangan batin dan mencegah perilaku konsumtif maupun iri dengki (hasad).' },
    { q: 'Apabila seseorang sedang dalam perjalanan jauh (musafir) yang memenuhi syarat syariat dan kesulitan menemukan air bersih untuk berwudu, keringanan (rukhsah) bersuci yang diperbolehkan adalah...', opts: ['Tayamum menggunakan debu/tanah suci', 'Meninggalkan salat sepenuhnya', 'Menggunakan tinta tulis', 'Menunggu hingga minggu depan'], ans: 0, level: 'C3 Aplikasi', subtopic: 'Thaharah (Wudu & Tayamum)', hint: 'Islam memberi kemudahan (rukhsah) berupa tayamum ketika tidak ada air atau kondisi sakit yang tidak boleh terkena air.' },
    { q: 'Berbakti kepada orang tua (Birrul Walidain) ketika mereka masih hidup diwujudkan melalui sikap berikut, KECUALI...', opts: ['Berkata lemah lembut dan tidak membentak (ah)', 'Membantu pekerjaan rumah sesuai kemampuan', 'Mendoakan kesehatan dan keberkahan mereka', 'Mengikuti perintah yang melanggar larangan Allah dengan meninggalkan salat'], ans: 3, level: 'C4 HOTS', subtopic: 'Birrul Walidain', hint: 'Ketaatan kepada orang tua sangat mulia, namun sesuai QS. Luqman:15 tidak boleh menaati perintah bermaksiat sambil tetap bergaul secara santun.' }
  ];

  const INFORMATIKA_HOTS_18 = [
    { q: 'Perhatikan pseudocode berikut:\n  total = 0\n  untuk i = 1 sampai 4:\n    jika i mod 2 == 0: total = total + (i * 3)\n    lainnya: total = total + i\nBerapakah nilai akhir variabel "total" setelah perulangan selesai?', opts: ['10', '22', '18', '24'], ans: 1, level: 'C4 HOTS', subtopic: 'Tracing Algoritma & Loop', hint: 'Trace per langkah: i=1 (ganjil) → +1 (total=1); i=2 (genap) → +6 (total=7); i=3 (ganjil) → +3 (total=10); i=4 (genap) → +12 (total=22).' },
    { q: 'Angka desimal 13 jika dikonversi ke dalam sistem bilangan BINER (basis 2) 4-bit adalah...', opts: ['1011', '1101', '1110', '1001'], ans: 1, level: 'C3 Aplikasi', subtopic: 'Bilangan Biner', hint: '13 = 8 + 4 + 0 + 1 = (1×2³) + (1×2²) + (0×2¹) + (1×2⁰) = 1101₂.' },
    { q: 'Di Microsoft Excel, sel B2 berisi nilai siswa (82). Guru ingin sel C2 otomatis menampilkan "Tuntas" jika nilai minimal 75 dan "Remedial" jika di bawah 75. Rumus yang tepat adalah...', opts: ['=SUM(B2>=75;"Tuntas";"Remedial")', '=IF(B2>=75,"Tuntas","Remedial")', '=AVERAGE(B2,75,"Tuntas")', '=COUNTIF(B2,"Tuntas")'], ans: 1, level: 'C3 Aplikasi', subtopic: 'Fungsi Logika Excel (IF)', hint: 'Sintaks percabangan Excel: =IF(kondisi, nilai_jika_benar, nilai_jika_salah) → =IF(B2>=75,"Tuntas","Remedial").' },
    { q: 'Kamu ingin mencari satu nama siswa tertentu di dalam daftar 1.024 nama yang SUDAH TERURUT alfabetis (A–Z). Jika menggunakan Binary Search (pencarian bagi dua), berapa jumlah maksimal perbandingan yang dibutuhkan?', opts: ['512 kali', '1.024 kali', '10 kali (karena 2¹⁰ = 1.024)', '100 kali'], ans: 2, level: 'C4 HOTS', subtopic: 'Berpikir Komputasional (Binary Search)', hint: 'Binary Search membelah ruang pencarian menjadi separuh di setiap langkah: log₂(1.024) = 10 langkah maksimal — jauh lebih cepat dari Linear Search!' },
    { q: 'Tumpukan piring di kantin di mana piring yang paling akhir diletakkan di atas adalah piring yang pertama diambil menerapkan struktur data...', opts: ['Queue (Antrean — FIFO)', 'Stack (Tumpukan — LIFO)', 'Graph', 'Spreadsheet'], ans: 1, level: 'C3 Aplikasi', subtopic: 'Struktur Data (Stack vs Queue)', hint: 'Stack = Last-In First-Out (LIFO). Antrean loket tiket = Queue (First-In First-Out / FIFO).' },
    { q: 'Dalam gerbang logika digital, jika A = TRUE (1) dan B = FALSE (0), berapakah hasil ekspresi logika: (A OR B) AND (NOT B)?', opts: ['TRUE (1)', 'FALSE (0)', 'Error sintaks', 'Null'], ans: 0, level: 'C4 HOTS', subtopic: 'Logika Boolean', hint: '(1 OR 0) = 1; (NOT 0) = 1; maka (1 AND 1) = TRUE (1).' },
    { q: 'Seorang siswa menerima email bertuliskan "Akun bank orang tuamu diblokir, klik bit.ly/verif-cepat sekarang dan masukkan PIN serta kode OTP!" Serangan siber jenis apa ini dan apa tindakan teraman?', opts: ['Phishing & Social Engineering — jangan klik tautan, jangan pernah bagikan OTP, langsung hapus/laporkan', 'Update sistem operasi resmi — segera masukkan OTP', 'Enkripsi HTTPS — aman diisi', 'Kompresi file ZIP'], ans: 0, level: 'C4 HOTS', subtopic: 'Keamanan Siber (Phishing & OTP)', hint: 'Pihak bank resmi tidak pernah meminta PIN atau kode OTP melalui tautan pesan mendesak (ciri khas Phishing).' },
    { q: 'Pada penulisan rumus Excel =B2*$E$1, tanda dolar ($) pada $E$1 disebut referensi absolut yang berfungsi agar...', opts: ['Hasil angka otomatis berubah menjadi mata uang Dollar AS', 'Alamat sel E1 tetap terkunci tidak ikut bergeser saat rumus disalin (drag) ke baris di bawahnya', 'Sel E1 terhapus otomatis', 'Rumus menghitung rata-rata seluruh kolom'], ans: 1, level: 'C4 HOTS', subtopic: 'Referensi Absolut Excel', hint: 'Referensi absolut ($E$1) mengunci kolom dan baris (misalnya tarif diskon/pajak tetap) ketika rumus disalin ke sel lain.' },
    { q: 'Dalam pengembangan halaman web modern, pembagian peran paling tepat antara HTML, CSS, dan JavaScript adalah...', opts: ['HTML mengatur struktur/konten, CSS mengatur tampilan/gaya visual, JavaScript mengatur logika dan interaktivitas', 'HTML mengatur warna saja, CSS membuat database, JavaScript hanya untuk cetak PDF', 'Ketiganya hanya dipakai untuk mengedit foto', 'CSS wajib dipakai tanpa HTML'], ans: 0, level: 'C3 Aplikasi', subtopic: 'Dasar Pemrograman Web', hint: 'Analogi rumah: HTML = kerangka & dinding, CSS = cat & interior, JavaScript = listrik & pintu otomatis.' },
    { q: 'Mengapa mengaktifkan Two-Factor Authentication (2FA) membuat akun email atau media sosial jauh lebih aman meski kata sandi bocor?', opts: ['Karena akun tidak lagi memerlukan kata sandi', 'Karena penyerang tetap membutuhkan verifikasi kedua (kode aplikasi autentikator / kunci fisik) yang hanya dimiliki pemilik asli', 'Karena 2FA mempercepat koneksi Wi-Fi', 'Karena 2FA mengubah semua pesan menjadi bahasa biner'], ans: 1, level: 'C3 Aplikasi', subtopic: 'Autentikasi & Keamanan Akun', hint: '2FA menambahkan lapisan pertahanan kedua ("sesuatu yang kamu tahu" + "sesuatu yang kamu miliki").' },
    { q: 'Pada diagram alir (Flowchart), simbol BELAH KETUPAT (Diamond) digunakan khusus untuk menggambarkan proses...', opts: ['Mulai atau Selesai program', 'Pengambilan keputusan / percabangan kondisi (Ya / Tidak)', 'Input data dari keyboard', 'Tampilan cetak ke layar'], ans: 1, level: 'C2 Konsep', subtopic: 'Flowchart & Algoritma', hint: 'Oval = Terminator (Start/End), Persegi panjang = Proses, Jajar genjang = Input/Output, Belah ketupat = Decision (Percabangan).' },
    { q: 'Mengapa saat kita membuka banyak tab browser sekaligus di laptop dengan RAM kecil kinerja menjadi sangat lambat?', opts: ['Karena RAM (memori kerja sementara) penuh sehingga sistem terpaksa memindahkan data ke penyimpanan disk yang jauh lebih lambat', 'Karena ukuran layar monitor menyusut', 'Karena keyboard kehabisan baterai', 'Karena HTML tidak mendukung lebih dari 2 tab'], ans: 0, level: 'C4 HOTS', subtopic: 'Arsitektur Komputer (RAM & CPU)', hint: 'RAM menyimpan data aplikasi aktif berkecepatan tinggi; jika penuh, OS melakukan swapping ke SSD/HDD yang latensinya jauh lebih tinggi.' }
  ];

  const TK_SMART_16 = [
    { q: '🍎🍌🍎🍌🍎 ___ — Lihat pola gambarnya! Buah apa yang tepat untuk melengkapi titik-titik?', opts: ['🍌 Pisang', '🍎 Apel', '🍇 Anggur', '🍉 Semangka'], ans: 0, level: 'Logika Anak', subtopic: 'Pola Gambar', hint: 'Polanya bergantian: Apel, Pisang, Apel, Pisang, Apel, lalu Pisang!' },
    { q: '🔍 Mana benda yang TIDAK sama kelompoknya dengan yang lain: 🍎 Apel, 🍌 Pisang, 🚗 Mobil, 🍓 Stroberi?', opts: ['🍎 Apel', '🍌 Pisang', '🚗 Mobil', '🍓 Stroberi'], ans: 2, level: 'Logika Anak', subtopic: 'Pengelompokan Benda', hint: 'Apel, pisang, dan stroberi adalah buah yang bisa dimakan, sedangkan mobil adalah kendaraan!' },
    { q: '🦒 Jerapah sangat TINGGI, sedangkan 🐇 Kelinci bertubuh...', opts: ['Lebih Pendek / Kecil', 'Lebih Besar dari Gajah', 'Setinggi Gedung', 'Sepanjang Kereta'], ans: 0, level: 'Logika Anak', subtopic: 'Perbandingan Ukuran', hint: 'Lawan kata tinggi adalah pendek — kelinci jauh lebih kecil dan pendek dari jerapah.' },
    { q: '☀️ Matahari bersinar cerah, ayam berkokok, dan kita berangkat ke sekolah. Itu tandanya waktu...', opts: ['Pagi Hari', 'Tengah Malam', 'Waktu Tidur Malam', 'Saat Bintang Keluar'], ans: 0, level: 'Mengenal', subtopic: 'Mengenal Waktu', hint: 'Matahari terbit dan berangkat sekolah terjadi di pagi hari!' },
    { q: '🤝 Temanmu lupa membawa krayon saat lomba mewarnai dan terlihat sedih. Sikap anak hebat adalah...', opts: ['Meminjamkan krayon kita bersama-sama', 'Menertawakan teman', 'Menyembunyikan semua krayon', 'Pergi menjauh'], ans: 0, level: 'Kreatif', subtopic: 'Empati & Berbagi', hint: 'Berbagi alat gambar membuat teman senang dan persahabatan makin erat!' },
    { q: '🐘 Gajah di kebun binatang makan 3 pisang 🍌🍌🍌, lalu penjaga memberi 2 pisang lagi 🍌🍌. Sekarang ada berapa pisang semuanya?', opts: ['4 Pisang', '5 Pisang', '6 Pisang', '3 Pisang'], ans: 1, level: 'Logika Anak', subtopic: 'Cerita Berhitung', hint: 'Hitung bareng yuk: 1, 2, 3, tambah 4, 5! Totalnya 5 pisang!' },
    { q: '🚦 Saat berjalan bersama Ibu di zebra cross dan lampu penyeberangan pejalan kaki menyala HIJAU, artinya kita boleh...', opts: ['Menyeberang pelan sambil menggandeng Ibu', 'Berlari ke tengah jalan saat lampu merah', 'Duduk bermain di tengah jalan', 'Menutup mata saat jalan'], ans: 0, level: 'Mengenal', subtopic: 'Keselamatan Jalan', hint: 'Lampu hijau pejalan kaki berarti aman menyeberang sambil tetap menggandeng tangan orang tua!' },
    { q: '🫧 Jika warna MERAH 🔴 dan KUNING 🟡 dicampur saat melukis dengan cat air, akan berubah jadi warna...', opts: ['Oranye / Jingga 🟠', 'Hitam ⚫', 'Putih ⚪', 'Biru 🔵'], ans: 0, level: 'Kreatif', subtopic: 'Eksperimen Warna', hint: 'Merah dicampur Kuning menjadi warna Oranye cerah seperti buah jeruk!' },
    { q: '🐝 Hewan kecil bersayap yang rajin hinggap di bunga dan menghasilkan MADU manis adalah...', opts: ['Lebah', 'Ikan', 'Kucing', 'Kura-kura'], ans: 0, level: 'Mengenal', subtopic: 'Mengenal Hewan', hint: 'Lebah mengumpulkan nektar bunga lalu mengolahnya menjadi madu!' },
    { q: '🌱 Agar tanaman bunga di pot depan kelas tumbuh segar dan tidak layu, kita harus rutin...', opts: ['Menyiram air secukupnya dan memberi sinar matahari', 'Menutupnya dengan kardus gelap', 'Menyiramnya dengan lem kertas', 'Memetik semua daunnya'], ans: 0, level: 'Logika Anak', subtopic: 'Merawat Alam', hint: 'Tanaman butuh air dan sinar matahari supaya tumbuh subur dan berbunga!' }
  ];

  /* ==================== PUBLIC ROUTER: 2000× QUALITY RESOLVER ==================== */
  function generateUpgraded({ jenjang, mapel, topik, count = 30, style = 'Kurikulum Merdeka', fallbackPools = {} }) {
    const j = (jenjang || '').toLowerCase();
    const m = (mapel || '').toLowerCase();
    const t = (topik || '').toLowerCase().trim();
    const isTK = j.includes('tk') || j.includes('paud') || m.includes('paud') || m.includes('tk');
    const isSD = j.includes('sd');
    const isSMP = j.includes('smp');
    const isSMA = j.includes('sma');
    const styleLabel = (style || '').toLowerCase().includes('hots') ? 'Mode HOTS / AKM' : (style || 'Kurikulum Merdeka');

    // 1. TK / PAUD — Blend playful visual + logic questions!
    if (isTK) {
      if (m.includes('inggris')) return null; // handled cleanly by TK_ENGLISH_20
      if (m.includes('berhitung') || (/\b(hitung|berhitung|angka|tambah|kurang|jumlah)\b/.test(t) && !/hewan|warna/.test(t))) return null;
      if (m.includes('pai') || m.includes('agama')) {
        const merged = [...PAI_HOTS_18.slice(0, 6), ...(fallbackPools.pai || [])];
        return { questions: selectByStyleAndTopic(merged, topik, style, count), source: 'offline-smart', label: `PAUD / TK · ${styleLabel}` };
      }
      if (!t || /\b(hewan|binatang|suara|warna|bentuk|bangun|huruf|abjad|kebiasaan|sopan|buah|kendaraan|mengenal|tematik|ulangan|latihan|pola|logika)\b/.test(t)) {
        const base = (fallbackPools.tk || []).map(x => ({ level: 'Mengenal', subtopic: 'Tematik TK', ...x }));
        const merged = [...TK_SMART_16, ...base];
        return { questions: selectByStyleAndTopic(merged, topik, style, count), source: 'offline-smart', label: `Visual & Logika TK` };
      }
      return null;
    }

    // 2. MATEMATIKA (All Branches, Procedural 2000× HOTS + AKM + Diagnostic Distractors!)
    const isMathTopic = /\b(matematika|aritmatika|aritmetika|perkalian|pembagian|penjumlahan|pengurangan|pecahan|persen|diskon|perbandingan|rasio|keliling|luas|volume|kubus|balok|tabung|pythagoras|pitagoras|aljabar|persamaan|spldv|gradien|statistika|mean|median|modus|peluang|trigonometri|sin|cos|tan|sudut|radian|kuadran|kalkulus|limit|turunan|diferensial|integral|matriks|matrix|determinan|vektor|vector|logaritma|log|eksponen|pangkat|kuadrat|diskriminan|barisan|deret|permutasi|kombinasi|fpb|kpk|pola|bilangan|bangun)\b/.test(t);
    const isGeneric = !t || /\b(ulangan|latihan|uts|uas|pas|pts|review|ujian|semester|bab\s*\d+|kuis)\b/.test(t);
    if (m.includes('matematika') && (isMathTopic || isGeneric)) {
      const qs = generateRichMath(jenjang, topik, style, count);
      if (qs.length) return { questions: qs, source: 'offline-smart', label: `Matematika ${isSMA ? 'SMA' : isSMP ? 'SMP' : 'SD'} · ${styleLabel}` };
    }

    // 3. BAHASA INGGRIS — STRICTLY TIERED BY JENJANG (SD != SMP != SMA!)
    if (m.includes('inggris') && (isGeneric || /\b(vocab|vocabulary|grammar|tenses|simple present|past tense|conditional|passive|reading|dialog|colors|animals|daily|recount|narrative|procedure|reported|english|inggris)\b/.test(t))) {
      const primary = isSMA ? ENGLISH_SMA_20 : isSMP ? ENGLISH_SMP_20 : ENGLISH_SD_18;
      const secondary = isSMA ? ENGLISH_SMP_20 : isSMP ? ENGLISH_SMA_20.slice(0, 12) : (fallbackPools.english || []).map(x => ({ level: 'C2 Konsep', subtopic: 'Basic English', ...x }));
      const merged = [...primary, ...secondary];
      return { questions: selectByStyleAndTopic(merged, topik, style, count), source: 'offline-smart', label: `Bahasa Inggris ${isSMA ? 'SMA (SNBT/HOTS)' : isSMP ? 'SMP' : 'SD'} · ${styleLabel}` };
    }

    // 4. BAHASA INDONESIA — PURE, ZERO PPKN CONTAMINATION!
    if (m.includes('bahasa indonesia') && (isGeneric || /\b(kata baku|kbbi|imbuhan|majas|kalimat|sinonim|antonim|pantun|protagonis|amanat|sastra|teks|eyd|ide pokok|paragraf|negosiasi|prosedur|eksposisi|fakta|opini)\b/.test(t))) {
      const legacyIndo = (fallbackPools.bhsIndo || []).map(x => ({ level: 'C2 Konsep', subtopic: 'Bahasa Indonesia', ...x }));
      const merged = [...BHS_INDO_25, ...legacyIndo];
      return { questions: selectByStyleAndTopic(merged, topik, style, count), source: 'offline-smart', label: `Bahasa Indonesia · ${styleLabel}` };
    }

    // 5. PENDIDIKAN PANCASILA (PPKn) — PURE, ZERO BAHASA INDONESIA MIXING!
    if ((m.includes('pancasila') || m.includes('ppkn')) && (isGeneric || /\b(pancasila|uud|konstitusi|bhinneka|budaya|ppkn|gotong royong|hak|kewajiban|toleransi|demokrasi|norma|ham|otonomi|bela negara|sila|lembaga)\b/.test(t))) {
      const legacyPpkn = (fallbackPools.ppkn || []).map(x => ({ level: 'C2 Konsep', subtopic: 'Pendidikan Pancasila', ...x }));
      const merged = isSD ? [...legacyPpkn.slice(0, 8), ...PPKN_22, ...legacyPpkn.slice(8)] : [...PPKN_22, ...legacyPpkn];
      return { questions: selectByStyleAndTopic(merged, topik, style, count), source: 'offline-smart', label: `Pendidikan Pancasila · ${styleLabel}` };
    }

    // 6. IPAS SD — HIGH-RIGOR AKM STIMULUS!
    if ((m === 'ipas' || (isSD && m.includes('ipa'))) && (isGeneric || /\b(ekosistem|siklus air|energi|rantai makanan|fotosintesis|gaya|panas|kalor|tumbuhan|hewan|metamorfosis|tata surya|planet|gerhana|simbiosis|wujud|adaptasi|bunyi|cahaya|geografis)\b/.test(t))) {
      const legacyIpas = (fallbackPools.ipas || []).map(x => ({ level: 'C2 Konsep', subtopic: 'IPAS SD', ...x }));
      const merged = [...IPAS_SD_HOTS_24, ...legacyIpas];
      return { questions: selectByStyleAndTopic(merged, topik, style, count), source: 'offline-smart', label: `IPAS SD · ${styleLabel}` };
    }

    // 7. FISIKA / KIMIA / BIOLOGI / IPA TERPADU
    const wantsFisika = m === 'fisika' || /\b(fisika|glb|glbb|newton|usaha|daya|energi kinetik|energi potensial|listrik|ohm|resistor|gelombang|optik|cermin|lensa|kalor|tekanan|archimedes|pascal|momentum|magnet|trafo|hooke|sonar|lift)\b/.test(t);
    const wantsKimia = m === 'kimia' || /\b(kimia|atom|unsur|periodik|asam|basa|ph|ikatan kimia|kovalen|ikatan ion|mol|stoikiometri|redoks|oksidasi|alkana|alkena|alkuna|korosi|katalis|elektrolit|larutan|eksoterm|endoterm|buffer|penyangga|kesetimbangan|molaritas)\b/.test(t);
    const wantsBiologi = m === 'biologi' || /\b(biologi|sel|mitokondria|dna|rna|mitosis|meiosis|mendel|genetika|xilem|floem|enzim|pencernaan|pernapasan|jantung|darah|ginjal|ekskresi|hormon|virus|bakteri|otak|bioteknologi|ekologi|osmosis|fotosintesis|respirasi|imunitas|vaksin)\b/.test(t);

    if (wantsFisika && !wantsKimia && !wantsBiologi) {
      const legacy = (fallbackPools.fisika || []).map(x => ({ level: 'C2 Konsep', subtopic: 'Fisika', ...x }));
      return { questions: selectByStyleAndTopic([...FISIKA_HOTS_22, ...legacy], topik, style, count), source: 'offline-smart', label: `Fisika · ${styleLabel}` };
    }
    if (wantsKimia && !wantsFisika && !wantsBiologi) {
      const legacy = (fallbackPools.kimia || []).map(x => ({ level: 'C2 Konsep', subtopic: 'Kimia', ...x }));
      return { questions: selectByStyleAndTopic([...KIMIA_HOTS_20, ...legacy], topik, style, count), source: 'offline-smart', label: `Kimia · ${styleLabel}` };
    }
    if (wantsBiologi && !wantsFisika && !wantsKimia) {
      const legacy = (fallbackPools.biologi || []).map(x => ({ level: 'C2 Konsep', subtopic: 'Biologi', ...x }));
      return { questions: selectByStyleAndTopic([...BIOLOGI_HOTS_20, ...legacy], topik, style, count), source: 'offline-smart', label: `Biologi · ${styleLabel}` };
    }
    if (m.includes('ipa terpadu') && (isGeneric || wantsFisika || wantsKimia || wantsBiologi)) {
      const merged = [...FISIKA_HOTS_22.slice(0, 12), ...BIOLOGI_HOTS_20.slice(0, 12), ...KIMIA_HOTS_20.slice(0, 10)];
      return { questions: selectByStyleAndTopic(merged, topik, style, count), source: 'offline-smart', label: `IPA Terpadu SMP · ${styleLabel}` };
    }

    // 8. SEJARAH / EKONOMI-GEOGRAFI-SOSIOLOGI / IPS TERPADU
    const wantsSej = m === 'sejarah' || /\b(sejarah|kerajaan|kutai|tarumanegara|sriwijaya|majapahit|mataram|demak|voc|diponegoro|pattimura|tanam paksa|politik etis|budi utomo|sumpah pemuda|bpupki|rengasdengklok|proklamasi|pahlawan|kmb|kaa|asean|djuanda|bandung lautan api|kemerdekaan)\b/.test(t);
    const wantsEko = m.includes('ekonomi') || m.includes('geografi') || /\b(ekonomi|geografi|sosiologi|kelangkaan|permintaan|penawaran|inflasi|deflasi|bank sentral|bank indonesia|ojk|koperasi|pajak|apbn|monopoli|fiskal|moneter|litosfer|atmosfer|troposfer|stratosfer|peta|skala|bujur|wallace|cincin api|urbanisasi|interaksi sosial|norma|mobilitas|akulturasi|demografi|biaya peluang|pdb|gdp)\b/.test(t);

    if (wantsSej && !wantsEko) {
      const legacy = (fallbackPools.sejarah || []).map(x => ({ level: 'C2 Konsep', subtopic: 'Sejarah', ...x }));
      return { questions: selectByStyleAndTopic([...SEJARAH_HOTS_18, ...legacy], topik, style, count), source: 'offline-smart', label: `Sejarah · ${styleLabel}` };
    }
    if (wantsEko && !wantsSej) {
      const legacy = (fallbackPools.ekogeo || []).map(x => ({ level: 'C2 Konsep', subtopic: 'Ekonomi & Geografi', ...x }));
      return { questions: selectByStyleAndTopic([...EKO_GEO_SOS_HOTS_18, ...legacy], topik, style, count), source: 'offline-smart', label: `Ekonomi, Geografi & Sosiologi · ${styleLabel}` };
    }
    if (m.includes('ips terpadu') && (isGeneric || wantsSej || wantsEko)) {
      const merged = [...SEJARAH_HOTS_18, ...EKO_GEO_SOS_HOTS_18];
      return { questions: selectByStyleAndTopic(merged, topik, style, count), source: 'offline-smart', label: `IPS Terpadu SMP · ${styleLabel}` };
    }

    // 9. PAI & BUDI PEKERTI
    if ((m.includes('pai') || m.includes('agama')) && (isGeneric || /\b(pai|agama|islam|rukun iman|rukun islam|asmaul husna|akhlak|budi pekerti|jujur|amanah|zakat|salat|sholat|wudu|tayamum|puasa|al-qur'?an|nabi|rasul|toleransi|tasamuh|birrul|tajwid|fiqih|isra mikraj|lailatul qadar|tabayyun|qanaah|riya|tawakal|ikhtiar|madinah)\b/.test(t))) {
      const legacy = (fallbackPools.pai || []).map(x => ({ level: 'C2 Konsep', subtopic: 'PAI & Budi Pekerti', ...x }));
      return { questions: selectByStyleAndTopic([...PAI_HOTS_18, ...legacy], topik, style, count), source: 'offline-smart', label: `PAI & Budi Pekerti · ${styleLabel}` };
    }

    // 10. INFORMATIKA / TIK (BEBRAS & COMPUTATIONAL THINKING!)
    if (m.includes('informatika') && (isGeneric || /\b(informatika|tik|komputer|coding|koding|pemrograman|algoritma|flowchart|biner|excel|html|css|internet|phishing|hardware|software|hoaks|cpu|ram|jaringan|cybersecurity|shortcut|stack|queue|binary search|boolean|2fa)\b/.test(t))) {
      const legacy = (fallbackPools.informatika || []).map(x => ({ level: 'C2 Konsep', subtopic: 'Informatika', ...x }));
      return { questions: selectByStyleAndTopic([...INFORMATIKA_HOTS_18, ...legacy], topik, style, count), source: 'offline-smart', label: `Informatika (Bebras/HOTS) · ${styleLabel}` };
    }

    return null;
  }

  /* Helper: Compute Bloom's Taxonomy Quality Summary for Studio Soal UI */
  function summarizeCognitiveProfile(questions) {
    const arr = Array.isArray(questions) ? questions : [];
    const total = arr.length || 1;
    let c2 = 0, c3 = 0, hots = 0;
    arr.forEach(q => {
      const lv = String(q.level || '').toUpperCase();
      if (lv.includes('C4') || lv.includes('C5') || lv.includes('HOTS') || lv.includes('KREATIF')) hots++;
      else if (lv.includes('C3') || lv.includes('LOGIKA')) c3++;
      else c2++;
    });
    return {
      c2, c3, hots,
      c2Pct: Math.round((c2 / total) * 100),
      c3Pct: Math.round((c3 / total) * 100),
      hotsPct: Math.round((hots / total) * 100)
    };
  }

  return { generateUpgraded, summarizeCognitiveProfile };
})();
