/* SorakIN. — 10 Instant Procedural & Curated Indonesian Curriculum Subject Engines (Zero API Key Needed!)
 * Covers: Trigonometri, Matriks & Vektor, Logaritma & Eksponen, Persamaan Kuadrat, Fisika, Kimia,
 * Biologi, Sejarah, Ekonomi/Geografi/Sosiologi, PAI & Budi Pekerti, Informatika + Smart Teacher Notes Parser.
 */
window.SorakCurriculum = (() => {
  function shuffle(arr) { return [...arr].sort(() => Math.random() - 0.5); }

  function makeNumOpts(ans, deltas) {
    const set = new Set([ans]);
    for (const d of deltas) {
      if (set.size >= 4) break;
      const v = ans + d;
      if (v !== ans) set.add(v);
    }
    let f = ans + 1;
    while (set.size < 4) set.add(f++);
    const opts = shuffle(Array.from(set)).map(String);
    return { opts, ans: opts.indexOf(String(ans)) };
  }

  /* ==================== 1. TRIGONOMETRI (30 SOAL AKURAT SMA/SMK) ==================== */
  const TRIG_CURATED = [
    { q: 'Nilai dari sin 30° adalah...', opts: ['1/2', '1/2 √2', '1/2 √3', '1'], ans: 0, hint: 'Sudut istimewa: sin 30° = 1/2.' },
    { q: 'Nilai dari cos 60° adalah...', opts: ['0', '1/2', '1/2 √2', '1/2 √3'], ans: 1, hint: 'cos 60° = sin 30° = 1/2.' },
    { q: 'Nilai dari tan 45° adalah...', opts: ['0', '1/3 √3', '1', '√3'], ans: 2, hint: 'tan 45° = sin 45° / cos 45° = 1.' },
    { q: 'Nilai dari sin 45° adalah...', opts: ['1/2', '1/2 √2', '1/2 √3', '1'], ans: 1, hint: 'Sudut istimewa: sin 45° = cos 45° = 1/2 √2.' },
    { q: 'Nilai dari cos 30° adalah...', opts: ['1/2', '1/2 √2', '1/2 √3', '1'], ans: 2, hint: 'Sudut istimewa: cos 30° = 1/2 √3.' },
    { q: 'Nilai dari tan 60° adalah...', opts: ['1/3 √3', '1', '√3', '2'], ans: 2, hint: 'tan 60° = (1/2 √3) / (1/2) = √3.' },
    { q: 'Nilai dari tan 30° adalah...', opts: ['1/3 √3', '1/2', '1', '√3'], ans: 0, hint: 'tan 30° = 1/√3 = 1/3 √3.' },
    { q: 'Nilai dari sin 90° adalah...', opts: ['0', '1/2', '1/2 √3', '1'], ans: 3, hint: 'Nilai maksimum sinus adalah 1 pada sudut 90°.' },
    { q: 'Nilai dari cos 0° adalah...', opts: ['0', '1/2', '1', '-1'], ans: 2, hint: 'Nilai maksimum kosinus adalah 1 pada sudut 0°.' },
    { q: 'Nilai dari cos 90° adalah...', opts: ['0', '1/2', '1', '-1'], ans: 0, hint: 'cos 90° = 0.' },
    { q: 'Identitas trigonometri dasar sin²θ + cos²θ selalu bernilai...', opts: ['0', '1', '2', 'tan θ'], ans: 1, hint: 'Identitas Pythagoras: sin²θ + cos²θ = 1.' },
    { q: 'Pada segitiga siku-siku, perbandingan sin α adalah...', opts: ['Depan / Miring', 'Samping / Miring', 'Depan / Samping', 'Miring / Depan'], ans: 0, hint: 'Ingat jembatan keledai: SinDeMi (Depan/Miring).' },
    { q: 'Pada segitiga siku-siku, perbandingan cos α adalah...', opts: ['Depan / Miring', 'Samping / Miring', 'Depan / Samping', 'Miring / Samping'], ans: 1, hint: 'Ingat jembatan keledai: CoSaMi (Samping/Miring).' },
    { q: 'Pada segitiga siku-siku, perbandingan tan α adalah...', opts: ['Depan / Miring', 'Samping / Miring', 'Depan / Samping', 'Samping / Depan'], ans: 2, hint: 'Ingat jembatan keledai: TanDeSa (Depan/Samping).' },
    { q: 'Besar sudut 180° jika diubah ke satuan radian adalah...', opts: ['π/2 rad', 'π rad', '2π rad', 'π/3 rad'], ans: 1, hint: '180° = π radian.' },
    { q: 'Besar sudut 90° dalam satuan radian adalah...', opts: ['π/6 rad', 'π/4 rad', 'π/3 rad', 'π/2 rad'], ans: 3, hint: '90° = 90/180 × π = π/2 rad.' },
    { q: 'Besar sudut 60° dalam satuan radian adalah...', opts: ['π/6 rad', 'π/4 rad', 'π/3 rad', 'π/2 rad'], ans: 2, hint: '60° = 60/180 × π = π/3 rad.' },
    { q: 'Besar sudut 45° dalam satuan radian adalah...', opts: ['π/6 rad', 'π/4 rad', 'π/3 rad', '2π/3 rad'], ans: 1, hint: '45° = 45/180 × π = π/4 rad.' },
    { q: 'Besar sudut 30° dalam satuan radian adalah...', opts: ['π/6 rad', 'π/4 rad', 'π/3 rad', 'π/2 rad'], ans: 0, hint: '30° = 30/180 × π = π/6 rad.' },
    { q: 'Di Kuadran II (90° < θ < 180°), fungsi trigonometri yang bernilai POSITIF adalah...', opts: ['Sinus & Kosekan', 'Kosinus & Sekan', 'Tangen & Kotangen', 'Semua negatif'], ans: 0, hint: 'Ingat: Semua (I) - Sindikat (II: Sin) - Tangan (III: Tan) - Kosong (IV: Cos).' },
    { q: 'Di Kuadran III (180° < θ < 270°), fungsi yang bernilai POSITIF adalah...', opts: ['Sinus', 'Kosinus', 'Tangen & Kotangen', 'Sekan'], ans: 2, hint: 'Kuadran III hanya Tangen dan Kotangen yang positif.' },
    { q: 'Di Kuadran IV (270° < θ < 360°), fungsi yang bernilai POSITIF adalah...', opts: ['Sinus', 'Tangen', 'Kosinus & Sekan', 'Kosekan'], ans: 2, hint: 'Kuadran IV hanya Kosinus dan Sekan yang positif.' },
    { q: 'Nilai dari sin 150° adalah...', opts: ['1/2', '-1/2', '1/2 √3', '-1/2 √3'], ans: 0, hint: 'sin 150° = sin(180° − 30°) = sin 30° = 1/2 (Kuadran II positif).' },
    { q: 'Nilai dari cos 120° adalah...', opts: ['1/2', '-1/2', '1/2 √3', '-1/2 √3'], ans: 1, hint: 'cos 120° = −cos 60° = −1/2 (Kuadran II kosinus negatif).' },
    { q: 'Nilai dari sin 30° + cos 60° adalah...', opts: ['1/2', '1', '√2', '2'], ans: 1, hint: '1/2 + 1/2 = 1.' },
    { q: 'Nilai dari 2 × sin 30° × cos 30° sama dengan nilai...', opts: ['sin 60°', 'cos 60°', 'tan 30°', 'sin 90°'], ans: 0, hint: 'Rumus sudut rangkap: sin 2α = 2 sin α cos α → sin 60°.' },
    { q: 'Segitiga siku-siku memiliki sisi depan 3 cm dan sisi samping 4 cm. Nilai sin α adalah...', opts: ['3/5', '4/5', '3/4', '5/3'], ans: 0, hint: 'Miring = √(3²+4²) = 5, maka sin α = depan/miring = 3/5.' },
    { q: 'Segitiga siku-siku memiliki sisi depan 5 cm dan miring 13 cm. Nilai cos α adalah...', opts: ['5/13', '12/13', '5/12', '13/12'], ans: 1, hint: 'Samping = √(13²−5²) = 12, maka cos α = 12/13.' },
    { q: 'Kebalikan dari cos θ (yaitu 1 / cos θ) disebut...', opts: ['cosec θ', 'sec θ', 'cot θ', 'tan θ'], ans: 1, hint: 'sec θ = 1/cos θ; cosec θ = 1/sin θ; cot θ = 1/tan θ.' },
    { q: 'Nilai dari sin 180° + cos 180° adalah...', opts: ['1', '0', '-1', '2'], ans: 2, hint: 'sin 180° = 0 dan cos 180° = −1, jadi 0 + (−1) = −1.' }
  ];

  function generateTrigonometriSet(count = 30) {
    return shuffle(TRIG_CURATED).slice(0, Math.min(count, TRIG_CURATED.length));
  }

  /* ==================== 2. MATRIKS & VEKTOR (30 SOAL PROCEDURAL) ==================== */
  function generateMatrixVectorSet(count = 30) {
    const out = [];
    const seen = new Set();
    let tries = 0;
    while (out.length < count && tries < 260) {
      tries++;
      const kind = tries % 5;
      let q, ans, deltas, hint;
      if (kind === 0) {
        const a = 2 + (tries % 6), b = 1 + ((tries * 2) % 5), c = 1 + ((tries * 3) % 4), d = 2 + ((tries * 5) % 6);
        ans = a * d - b * c;
        q = `Determinan matriks A = [[${a}, ${b}], [${c}, ${d}]] adalah...`;
        deltas = [2, -2, b * c - a * d, a * d + b * c - ans];
        hint = `det(A) = (${a}×${d}) − (${b}×${c}) = ${a * d} − ${b * c} = ${ans}.`;
      } else if (kind === 1) {
        const x1 = 1 + (tries % 6), y1 = 2 + ((tries * 2) % 5);
        const x2 = 2 + ((tries * 3) % 5), y2 = 1 + ((tries * 4) % 6);
        ans = x1 * x2 + y1 * y2;
        q = `Hasil perkalian titik (dot product) vektor u = (${x1}, ${y1}) dan v = (${x2}, ${y2}) adalah...`;
        deltas = [3, -3, 6, -5];
        hint = `u · v = (${x1}×${x2}) + (${y1}×${y2}) = ${x1 * x2} + ${y1 * y2} = ${ans}.`;
      } else if (kind === 2) {
        const k = 2 + (tries % 4), a = 3 + ((tries * 2) % 7);
        ans = k * a;
        q = `Jika elemen baris 1 kolom 1 matriks P adalah ${a}, maka elemen yang sama pada matriks ${k}P adalah...`;
        deltas = [k, -k, a, k + 2];
        hint = `Perkalian skalar matriks: kalikan elemen dengan ${k} → ${k} × ${a} = ${ans}.`;
      } else if (kind === 3) {
        const triples = [[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17], [9, 12, 15]];
        const [vx, vy, len] = triples[tries % triples.length];
        ans = len;
        q = `Panjang (modulus) vektor v = (${vx}, ${vy}) adalah...`;
        deltas = [2, -1, 4, vx + vy - len];
        hint = `|v| = √(${vx}² + ${vy}²) = √${vx * vx + vy * vy} = ${len}.`;
      } else {
        const a = 2 + (tries % 8), d = 3 + ((tries * 3) % 7), b = 1 + (tries % 5), c = 2 + (tries % 4);
        ans = a + d;
        q = `Jumlah elemen diagonal utama (trace) matriks [[${a}, ${b}], [${c}, ${d}]] adalah...`;
        deltas = [2, -2, (b + c) - ans, 5];
        hint = `Trace matriks = penjumlahan diagonal utama = ${a} + ${d} = ${ans}.`;
      }
      if (seen.has(q)) continue;
      seen.add(q);
      const { opts, ans: ansIdx } = makeNumOpts(ans, deltas);
      out.push({ q, opts, ans: ansIdx, hint });
    }
    return out;
  }

  /* ==================== 3. LOGARITMA & EKSPONEN (30+ SOAL PROCEDURAL UNIK) ==================== */
  function generateLogExpSet(count = 30) {
    const out = [];
    const seen = new Set();
    const bases = [2, 3, 4, 5, 6, 7, 10];
    let tries = 0;
    while (out.length < count && tries < 600) {
      tries++;
      const kind = tries % 5;
      let q, ans, deltas, hint;
      if (kind === 0) {
        const b = bases[Math.floor(Math.random() * bases.length)];
        const e = b >= 6 ? 1 + Math.floor(Math.random() * 3) : 1 + Math.floor(Math.random() * 5);
        const val = Math.pow(b, e);
        ans = e;
        q = `Nilai dari logaritma ^${b}log ${val} adalah...`;
        deltas = [1, -1, 2, 3];
        hint = `Karena ${b}^${e} = ${val}, maka ^${b}log ${val} = ${e}.`;
      } else if (kind === 1) {
        const b = [2, 3, 4, 5][Math.floor(Math.random() * 4)];
        const e1 = 1 + Math.floor(Math.random() * 4);
        const e2 = 1 + Math.floor(Math.random() * 4);
        const v1 = Math.pow(b, e1), v2 = Math.pow(b, e2);
        ans = e1 + e2;
        q = `Nilai dari ^${b}log ${v1} + ^${b}log ${v2} adalah...`;
        deltas = [1, -1, 2, 3];
        hint = `Sifat logaritma: ${e1} + ${e2} = ${ans}.`;
      } else if (kind === 2) {
        const b = [2, 3, 4, 5][Math.floor(Math.random() * 4)];
        const e1 = 3 + Math.floor(Math.random() * 3);
        const e2 = 1 + Math.floor(Math.random() * (e1 - 1));
        const v1 = Math.pow(b, e1), v2 = Math.pow(b, e2);
        ans = e1 - e2;
        q = `Nilai dari ^${b}log ${v1} − ^${b}log ${v2} adalah...`;
        deltas = [1, 2, -1, 3];
        hint = `Sifat pengurangan logaritma: ${e1} − ${e2} = ${ans}.`;
      } else if (kind === 3) {
        const base = [2, 3, 4, 5, 6][Math.floor(Math.random() * 5)];
        const p1 = 2 + Math.floor(Math.random() * 4);
        const p2 = 1 + Math.floor(Math.random() * (p1 - 1));
        ans = Math.pow(base, p1 - p2);
        q = `Hasil dari ${base}^${p1} : ${base}^${p2} adalah...`;
        deltas = [base, -base, 2, 4];
        hint = `Sifat eksponen: ${base}^(${p1}−${p2}) = ${base}^${p1 - p2} = ${ans}.`;
      } else {
        const n = 2 + Math.floor(Math.random() * 14);
        ans = n;
        q = `Nilai dari √${n * n} + 3^0 − 1 adalah...`;
        deltas = [1, -1, 2, -2];
        hint = `√${n * n} = ${n}, dan 3^0 = 1, jadi ${n} + 1 − 1 = ${n}.`;
      }
      if (seen.has(q)) continue;
      seen.add(q);
      const { opts, ans: ansIdx } = makeNumOpts(ans, deltas);
      out.push({ q, opts, ans: ansIdx, hint });
    }
    return out;
  }

  /* ==================== 4. PERSAMAAN KUADRAT & FUNGSI (30 SOAL PROCEDURAL) ==================== */
  function generateQuadraticSet(count = 30) {
    const out = [];
    const seen = new Set();
    let tries = 0;
    while (out.length < count && tries < 260) {
      tries++;
      const kind = tries % 4;
      let q, ans, deltas, hint;
      const r1 = 1 + (tries % 6), r2 = 2 + ((tries * 3) % 6);
      const b = -(r1 + r2), c = r1 * r2;
      if (kind === 0) {
        ans = r1 + r2;
        q = `Jika x₁ dan x₂ akar-akar persamaan x² − ${r1 + r2}x + ${c} = 0, maka nilai x₁ + x₂ adalah...`;
        deltas = [2, -2, c - ans, 1];
        hint = `Rumus jumlah akar: x₁ + x₂ = −b/a = ${ans}.`;
      } else if (kind === 1) {
        ans = c;
        q = `Jika x₁ dan x₂ akar-akar persamaan x² − ${r1 + r2}x + ${c} = 0, maka nilai x₁ × x₂ adalah...`;
        deltas = [2, -2, (r1 + r2) - ans, 4];
        hint = `Rumus hasil kali akar: x₁ × x₂ = c/a = ${c}.`;
      } else if (kind === 2) {
        const bb = 4 + (tries % 5), cc = 1 + (tries % 4);
        ans = bb * bb - 4 * cc;
        q = `Nilai diskriminan (D = b² − 4ac) dari persamaan x² + ${bb}x + ${cc} = 0 adalah...`;
        deltas = [4, -4, 8, -2];
        hint = `D = ${bb}² − 4(1)(${cc}) = ${bb * bb} − ${4 * cc} = ${ans}.`;
      } else {
        const a = 1 + (tries % 3), x = 2 + ((tries * 2) % 5), k = 1 + (tries % 6);
        ans = a * x * x + k;
        q = `Diketahui fungsi f(x) = ${a === 1 ? '' : a}x² + ${k}. Nilai dari f(${x}) adalah...`;
        deltas = [3, -3, 6, -2];
        hint = `Substitusi x = ${x}: ${a}(${x}²) + ${k} = ${a * x * x} + ${k} = ${ans}.`;
      }
      if (seen.has(q)) continue;
      seen.add(q);
      const { opts, ans: ansIdx } = makeNumOpts(ans, deltas);
      out.push({ q, opts, ans: ansIdx, hint });
    }
    return out;
  }

  /* ==================== 5. FISIKA (30 SOAL SMP/SMA) ==================== */
  const FISIKA_30 = [
    { q: 'Mobil melaju konstan 20 m/s selama 15 detik. Jarak yang ditempuh mobil adalah...', opts: ['150 m', '250 m', '300 m', '350 m'], ans: 2, hint: 'GLB: s = v × t = 20 × 15 = 300 m.' },
    { q: 'Benda bermassa 4 kg didorong dengan percepatan 3 m/s². Besar gaya (F) yang bekerja adalah...', opts: ['7 N', '12 N', '16 N', '24 N'], ans: 1, hint: 'Hukum II Newton: F = m × a = 4 × 3 = 12 N.' },
    { q: 'Satuan Internasional (SI) untuk gaya adalah...', opts: ['Joule', 'Watt', 'Newton', 'Pascal'], ans: 2, hint: 'Gaya diukur dalam Newton (N).' },
    { q: 'Satuan SI untuk usaha dan energi adalah...', opts: ['Newton', 'Joule', 'Watt', 'Volt'], ans: 1, hint: 'Usaha (W) dan Energi bersatuan Joule (J).' },
    { q: 'Benda bermassa 2 kg bergerak dengan kecepatan 6 m/s. Energi kinetiknya adalah...', opts: ['12 J', '24 J', '36 J', '72 J'], ans: 2, hint: 'Ek = 1/2 × m × v² = 1/2 × 2 × 36 = 36 J.' },
    { q: 'Buah kelapa 2 kg berada di ketinggian 5 m (g = 10 m/s²). Energi potensialnya adalah...', opts: ['10 J', '50 J', '100 J', '200 J'], ans: 2, hint: 'Ep = m × g × h = 2 × 10 × 5 = 100 J.' },
    { q: 'Gaya 25 N memindahkan meja sejauh 4 meter searah gaya. Usaha yang dilakukan adalah...', opts: ['29 J', '50 J', '100 J', '125 J'], ans: 2, hint: 'W = F × s = 25 × 4 = 100 J.' },
    { q: 'Usaha 600 J dilakukan dalam waktu 12 detik. Daya (P) yang dihasilkan adalah...', opts: ['25 Watt', '50 Watt', '72 Watt', '120 Watt'], ans: 1, hint: 'P = W / t = 600 / 12 = 50 Watt.' },
    { q: 'Hukum I Newton dikenal juga sebagai hukum...', opts: ['Aksi-Reaksi', 'Kelembaman (Inersia)', 'Gravitasi', 'Kekekalan Energi'], ans: 1, hint: 'Benda cenderung mempertahankan keadaan diam atau gerak lurus beraturannya.' },
    { q: 'Resistor 6 Ω dialiri arus listrik 2 A. Tegangan listrik pada ujung-ujung resistor adalah...', opts: ['3 V', '8 V', '12 V', '18 V'], ans: 2, hint: 'Hukum Ohm: V = I × R = 2 × 6 = 12 Volt.' },
    { q: 'Dua resistor 4 Ω dan 6 Ω dirangkai SERI. Hambatan totalnya adalah...', opts: ['2,4 Ω', '5 Ω', '10 Ω', '24 Ω'], ans: 2, hint: 'Rangkaian seri: Rtotal = R1 + R2 = 4 + 6 = 10 Ω.' },
    { q: 'Dua resistor identik 6 Ω dan 6 Ω dirangkai PARALEL. Hambatan penggantinya adalah...', opts: ['2 Ω', '3 Ω', '6 Ω', '12 Ω'], ans: 1, hint: '1/Rp = 1/6 + 1/6 = 2/6 → Rp = 3 Ω.' },
    { q: 'Lampu 12 Volt mengalirkan arus 0,5 Ampere. Daya listrik lampu tersebut adalah...', opts: ['3 Watt', '6 Watt', '12 Watt', '24 Watt'], ans: 1, hint: 'P = V × I = 12 × 0,5 = 6 Watt.' },
    { q: 'Suhu 25°C jika diubah ke skala Kelvin menjadi...', opts: ['248 K', '273 K', '298 K', '318 K'], ans: 2, hint: 'K = °C + 273 = 25 + 273 = 298 K.' },
    { q: 'Gelombang memiliki frekuensi 50 Hz dan panjang gelombang 2 m. Cepat rambatnya adalah...', opts: ['25 m/s', '52 m/s', '100 m/s', '200 m/s'], ans: 2, hint: 'v = f × λ = 50 × 2 = 100 m/s.' },
    { q: 'Jika periode getaran (T) adalah 0,25 detik, maka frekuensinya (f) adalah...', opts: ['2 Hz', '4 Hz', '8 Hz', '25 Hz'], ans: 1, hint: 'f = 1 / T = 1 / 0,25 = 4 Hz.' },
    { q: 'Bunyi yang frekuensinya di atas 20.000 Hz dan didengar kelelawar disebut...', opts: ['Infrasonik', 'Audiosonik', 'Ultrasonik', 'Supersonik'], ans: 2, hint: 'Manusia mendengar audiosonik (20–20.000 Hz); di atasnya ultrasonik.' },
    { q: 'Cermin yang digunakan pada kaca spion kendaraan agar jangkauan pandang luas adalah...', opts: ['Cermin datar', 'Cermin cekung', 'Cermin cembung', 'Lensa cekung'], ans: 2, hint: 'Cermin cembung menghasilkan bayangan maya, tegak, diperkecil.' },
    { q: 'Cacat mata rabun jauh (miopi) dapat ditolong dengan kacamata berlensa...', opts: ['Cembung (+)', 'Cekung (−)', 'Silindris', 'Datar'], ans: 1, hint: 'Lensa cekung (negatif/divergen) membantu memfokuskan bayangan tepat di retina.' },
    { q: 'Gaya 100 N menekan bidang seluas 2 m². Besar tekanan yang dihasilkan adalah...', opts: ['25 Pa', '50 Pa', '100 Pa', '200 Pa'], ans: 1, hint: 'P = F / A = 100 / 2 = 50 Pascal.' },
    { q: 'Kapal laut baja bisa mengapung di air karena prinsip hukum...', opts: ['Pascal', 'Archimedes', 'Hooke', 'Boyle'], ans: 1, hint: 'Gaya apung ke atas sama dengan berat zat cair yang dipindahkan.' },
    { q: 'Benda jatuh bebas dari ketinggian tanpa kecepatan awal mengalami percepatan...', opts: ['Nol', 'Gravitasi (g)', 'Negatif', 'Berubah-ubah'], ans: 1, hint: 'Gerak jatuh bebas adalah GLBB dipercepat dengan a = g.' },
    { q: 'Alat untuk mengukur kuat arus listrik dalam suatu rangkaian adalah...', opts: ['Voltmeter', 'Amperemeter', 'Ohmmeter', 'Barometer'], ans: 1, hint: 'Amperemeter dipasang seri untuk mengukur arus (Ampere).' },
    { q: 'Perpindahan kalor pada air mendidih yang disertai aliran partikel air disebut...', opts: ['Konduksi', 'Konveksi', 'Radiasi', 'Sublimasi'], ans: 1, hint: 'Konveksi terjadi pada zat cair dan gas melalui aliran partikel.' },
    { q: 'Besar kecepatan cahaya di ruang hampa adalah sekitar...', opts: ['340 m/s', '3 × 10⁵ m/s', '3 × 10⁸ m/s', '3 × 10¹⁰ m/s'], ans: 2, hint: 'c ≈ 300.000 km/s = 3 × 10⁸ m/s.' },
    { q: 'Besaran berikut yang termasuk besaran VEKTOR (memiliki besar dan arah) adalah...', opts: ['Massa', 'Waktu', 'Kecepatan', 'Suhu'], ans: 2, hint: 'Kecepatan dan gaya punya arah; massa, waktu, dan suhu adalah skalar.' },
    { q: 'Rumus Hukum Hooke pada pegas yang ditarik gaya F dengan konstanta k adalah...', opts: ['F = k / Δx', 'F = k × Δx', 'F = 1/2 k × Δx', 'F = k × Δx²'], ans: 1, hint: 'Gaya pegas sebanding dengan pertambahan panjang: F = k · Δx.' },
    { q: 'Kutub magnet yang sejenis (Utara dengan Utara) jika didekatkan akan...', opts: ['Tarik-menarik', 'Tolak-menolak', 'Diam saja', 'Menghilang'], ans: 1, hint: 'Kutub senama tolak-menolak; tidak senama tarik-menarik.' },
    { q: 'Transformator (trafo) yang berfungsi menaikkan tegangan listrik AC disebut...', opts: ['Step-down', 'Step-up', 'Resistor', 'Kapasitor'], ans: 1, hint: 'Trafo step-up memiliki jumlah lilitan sekunder lebih banyak dari primer.' },
    { q: 'Bola 0,5 kg melaju 10 m/s. Besar momentum (p = m × v) bola tersebut adalah...', opts: ['2 kg·m/s', '5 kg·m/s', '10 kg·m/s', '20 kg·m/s'], ans: 1, hint: 'p = m × v = 0,5 × 10 = 5 kg·m/s.' }
  ];

  /* ==================== 6. KIMIA (30 SOAL SMP/SMA) ==================== */
  const KIMIA_30 = [
    { q: 'Lambang kimia untuk unsur Emas (Aurum) adalah...', opts: ['Ag', 'Au', 'Fe', 'Cu'], ans: 1, hint: 'Au = Aurum (Emas); Ag = Argentum (Perak).' },
    { q: 'Lambang kimia untuk unsur Besi (Ferrum) adalah...', opts: ['Be', 'Fe', 'B', 'Pb'], ans: 1, hint: 'Fe berasal dari bahasa Latin Ferrum.' },
    { q: 'Rumus kimia garam dapur (Natrium Klorida) adalah...', opts: ['NaOH', 'NaCl', 'HCl', 'KCl'], ans: 1, hint: 'Natrium (Na) + Klorida (Cl) = NaCl.' },
    { q: 'Rumus kimia air murni adalah...', opts: ['H₂O', 'CO₂', 'O₂', 'H₂O₂'], ans: 0, hint: 'Terdiri dari 2 atom Hidrogen dan 1 atom Oksigen.' },
    { q: 'Partikel penyusun atom yang bermuatan POSITIF adalah...', opts: ['Elektron', 'Proton', 'Neutron', 'Positron'], ans: 1, hint: 'Proton (+), Elektron (−), Neutron (netral).' },
    { q: 'Partikel atom yang mengelilingi inti atom dan bermuatan NEGATIF adalah...', opts: ['Proton', 'Neutron', 'Elektron', 'Nukleon'], ans: 2, hint: 'Elektron bergerak di kulit atom.' },
    { q: 'Larutan dengan nilai pH = 3 bersifat...', opts: ['Asam', 'Basa', 'Netral', 'Buffer'], ans: 0, hint: 'pH < 7 asam, pH = 7 netral, pH > 7 basa.' },
    { q: 'Larutan basa (pH > 7) akan mengubah kertas lakmus merah menjadi warna...', opts: ['Merah', 'Biru', 'Kuning', 'Putih'], ans: 1, hint: 'Basa → Biru; Asam → Merah.' },
    { q: 'Ikatan kimia yang terbentuk karena serah-terima elektron antara logam dan nonlogam adalah...', opts: ['Ikatan Kovalen', 'Ikatan Ion', 'Ikatan Hidrogen', 'Ikatan Logam'], ans: 1, hint: 'Contoh ikatan ion adalah NaCl (Na⁺ dan Cl⁻).' },
    { q: 'Ikatan kimia yang terbentuk melalui pemakaian bersama pasangan elektron disebut...', opts: ['Ikatan Ion', 'Ikatan Kovalen', 'Ikatan Van der Waals', 'Ikatan Elektrostatik'], ans: 1, hint: 'Umumnya terjadi antar unsur nonlogam seperti H₂O dan CH₄.' },
    { q: 'Gas mulia golongan VIIIA bersifat sangat stabil karena memiliki elektron valensi...', opts: ['2 (He) atau 8 (oktet)', '1 elektron', '4 elektron', '7 elektron'], ans: 0, hint: 'Aturan duplet (2) dan oktet (8) membuat gas mulia stabil.' },
    { q: 'Massa molekul relatif (Mr) dari H₂O (Ar H = 1, O = 16) adalah...', opts: ['17', '18', '20', '34'], ans: 1, hint: 'Mr H₂O = (2 × 1) + 16 = 18.' },
    { q: 'Massa molekul relatif (Mr) dari CO₂ (Ar C = 12, O = 16) adalah...', opts: ['28', '32', '44', '48'], ans: 2, hint: 'Mr CO₂ = 12 + (2 × 16) = 44.' },
    { q: 'Jumlah mol dalam 36 gram air (Mr H₂O = 18) adalah...', opts: ['1 mol', '2 mol', '3 mol', '4 mol'], ans: 1, hint: 'n = massa / Mr = 36 / 18 = 2 mol.' },
    { q: 'Hukum Kekekalan Massa ("Massa zat sebelum dan sesudah reaksi sama") dicetuskan oleh...', opts: ['Dalton', 'Lavoisier', 'Avogadro', 'Proust'], ans: 1, hint: 'Antoine Lavoisier dikenal sebagai Bapak Kimia Modern.' },
    { q: 'Reaksi pelepasan elektron atau kenaikan bilangan oksidasi disebut...', opts: ['Reduksi', 'Oksidasi', 'Netralisasi', 'Hidrolisis'], ans: 1, hint: 'Oksidasi = naik biloks / lepas elektron; Reduksi = turun biloks.' },
    { q: 'Senyawa hidrokarbon jenuh berikatan tunggal (CnH2n+2) seperti metana (CH₄) termasuk...', opts: ['Alkana', 'Alkena', 'Alkuna', 'Alkohol'], ans: 0, hint: 'Alkana tunggal, Alkena rangkap dua, Alkuna rangkap tiga.' },
    { q: 'Rumus kimia Asam Sulfat yang biasa dipakai pada aki kendaraan adalah...', opts: ['HCl', 'HNO₃', 'H₂SO₄', 'CH₃COOH'], ans: 2, hint: 'H₂SO₄ adalah asam kuat pembentuk elektrolit aki.' },
    { q: 'Asam cuka yang sering digunakan di dapur memiliki rumus kimia...', opts: ['HCl', 'CH₃COOH', 'NaOH', 'NH₃'], ans: 1, hint: 'Asam asetat / asam etanoat (CH₃COOH).' },
    { q: 'Gas utama yang menyusun sekitar 78% atmosfer bumi adalah...', opts: ['Oksigen (O₂)', 'Karbon dioksida (CO₂)', 'Nitrogen (N₂)', 'Argon (Ar)'], ans: 2, hint: 'Atmosfer bumi didominasi Nitrogen (~78%) lalu Oksigen (~21%).' },
    { q: 'Peristiwa berkaratnya besi (Fe) akibat bereaksi dengan oksigen dan air disebut...', opts: ['Sublimasi', 'Korosi', 'Destilasi', 'Fermentasi'], ans: 1, hint: 'Korosi adalah proses oksidasi logam menjadi oksidanya.' },
    { q: 'Zat yang mempercepat laju reaksi kimia tanpa ikut habis bereaksi disebut...', opts: ['Katalis', 'Inhibitor', 'Solven', 'Indikator'], ans: 0, hint: 'Katalis menurunkan energi aktivasi reaksi.' },
    { q: 'Larutan yang dapat menghantarkan arus listrik dengan sangat baik disebut...', opts: ['Nonelektrolit', 'Elektrolit kuat', 'Koloid', 'Suspensi'], ans: 1, hint: 'Elektrolit kuat terionisasi sempurna dalam air (contoh NaCl, HCl).' },
    { q: 'Metode pemisahan campuran berdasarkan perbedaan titik didih disebut...', opts: ['Filtrasi', 'Destilasi (Penyulingan)', 'Kromatografi', 'Sublimasi'], ans: 1, hint: 'Destilasi dipakai pada pemisahan fraksi minyak bumi dan air murni.' },
    { q: 'Reaksi yang melepaskan kalor ke lingkungan (suhu lingkungan naik) disebut reaksi...', opts: ['Endoterm', 'Eksoterm', 'Isoterm', 'Reversibel'], ans: 1, hint: 'Ekso = keluar (melepas panas); Endo = masuk (menyerap panas).' },
    { q: 'Unsur Karbon (C) memiliki nomor atom 6. Konfigurasi elektronnya adalah...', opts: ['2, 4', '2, 6', '2, 8', '4, 2'], ans: 0, hint: 'Kulit K maksimal 2 elektron, sisanya 4 elektron di kulit L.' },
    { q: 'Bilangan Avogadro yang menyatakan jumlah partikel dalam 1 mol zat adalah...', opts: ['6,02 × 10²³', '3,14 × 10⁸', '9,8 × 10¹⁰', '1,6 × 10⁻¹⁹'], ans: 0, hint: '1 mol = 6,02 × 10²³ partikel.' },
    { q: 'Proses reaksi antara Asam dan Basa yang menghasilkan Garam dan Air disebut...', opts: ['Oksidasi', 'Netralisasi', 'Saponifikasi', 'Polimerisasi'], ans: 1, hint: 'Asam + Basa → Garam + Air.' },
    { q: 'Lambang kimia untuk unsur Kalium (Potassium) adalah...', opts: ['Ka', 'K', 'P', 'Ca'], ans: 1, hint: 'K berasal dari Kalium; Ca adalah Kalsium.' },
    { q: 'Unsur yang berwujud cair pada suhu kamar dan biasa dipakai pada termometer adalah...', opts: ['Besi (Fe)', 'Raksa / Merkuri (Hg)', 'Aluminium (Al)', 'Seng (Zn)'], ans: 1, hint: 'Hg (Hydrargyrum) adalah satu-satunya logam cair di suhu ruang.' }
  ];

  /* ==================== 7. BIOLOGI (30 SOAL SMP/SMA) ==================== */
  const BIOLOGI_30 = [
    { q: 'Organel sel yang berfungsi sebagai pusat penghasil energi (ATP) adalah...', opts: ['Ribosom', 'Mitokondria', 'Lisosom', 'Badan Golgi'], ans: 1, hint: 'Mitokondria dijuluki powerhouse of the cell.' },
    { q: 'Organel sel yang berfungsi sebagai tempat sintesis protein adalah...', opts: ['Ribosom', 'Vakuola', 'Kloroplas', 'Sentrosom'], ans: 0, hint: 'Ribosom menerjemahkan kode mRNA menjadi rantai protein.' },
    { q: 'Bagian sel yang hanya ada pada sel tumbuhan dan memberi bentuk kaku adalah...', opts: ['Membran sel', 'Dinding sel', 'Nukleus', 'Mitokondria'], ans: 1, hint: 'Dinding sel tumbuhan tersusun dari selulosa.' },
    { q: 'Molekul pembawa informasi genetik pewarisan sifat pada makhluk hidup adalah...', opts: ['ATP', 'DNA', 'Glukosa', 'Hemoglobin'], ans: 1, hint: 'DNA (Deoxyribonucleic Acid) berbentuk heliks ganda.' },
    { q: 'Pembelahan sel yang menghasilkan 2 sel anakan identik dengan induk (2n) disebut...', opts: ['Meiosis', 'Mitosis', 'Amitosis', 'Fertilisasi'], ans: 1, hint: 'Mitosis terjadi pada sel tubuh untuk pertumbuhan dan perbaikan.' },
    { q: 'Pembelahan reduksi yang menghasilkan sel kelamin (gamet) haploid (n) adalah...', opts: ['Mitosis', 'Meiosis', 'Fragmentasi', 'Tunas'], ans: 1, hint: 'Meiosis menghasilkan 4 sel anakan dengan separuh kromosom induk.' },
    { q: 'Bapak Genetika yang melakukan percobaan persilangan kacang ercis adalah...', opts: ['Charles Darwin', 'Gregor Mendel', 'Louis Pasteur', 'Robert Hooke'], ans: 1, hint: 'Gregor Mendel merumuskan Hukum I & II Mendel.' },
    { q: 'Jaringan tumbuhan yang mengangkut air dan mineral dari akar ke daun adalah...', opts: ['Floem', 'Xilem', 'Epidermis', 'Kambium'], ans: 1, hint: 'Xilem mengangkut air dari bawah ke atas; Floem mengedarkan hasil fotosintesis.' },
    { q: 'Jaringan pengangkut hasil fotosintesis dari daun ke seluruh tubuh tumbuhan adalah...', opts: ['Xilem', 'Floem', 'Sklerenkim', 'Stomata'], ans: 1, hint: 'Floem = pembuluh tapis pengedar makanan tumbuhan.' },
    { q: 'Mulut daun tempat pertukaran gas CO₂ dan O₂ pada tumbuhan disebut...', opts: ['Klorofil', 'Stomata', 'Lentisel', 'Kutikula'], ans: 1, hint: 'Stomata banyak terletak di permukaan bawah daun.' },
    { q: 'Enzim amilase/ptialin di mulut berfungsi mengubah amilum menjadi...', opts: ['Asam amino', 'Maltosa / Glukosa', 'Asam lemak', 'Pepton'], ans: 1, hint: 'Pencernaan kimiawi karbohidrat dimulai sejak di mulut.' },
    { q: 'Enzim pepsin di lambung berfungsi memecah protein menjadi...', opts: ['Glukosa', 'Pepton', 'Gliserol', 'Maltosa'], ans: 1, hint: 'Pepsin bekerja optimal dalam suasana asam (HCl) lambung.' },
    { q: 'Bagian paru-paru tempat berlangsungnya pertukaran gas O₂ dan CO₂ adalah...', opts: ['Trakea', 'Bronkus', 'Alveolus', 'Laring'], ans: 2, hint: 'Alveolus berupa gelembung tipis kaya kapiler darah.' },
    { q: 'Komponen darah yang berfungsi mengangkut oksigen berkat kandungan hemoglobin adalah...', opts: ['Leukosit', 'Eritrosit (Sel darah merah)', 'Trombosit', 'Plasma darah'], ans: 1, hint: 'Hemoglobin dalam eritrosit mengikat oksigen.' },
    { q: 'Komponen darah yang berperan dalam proses pembekuan darah saat luka adalah...', opts: ['Eritrosit', 'Leukosit', 'Trombosit (Keping darah)', 'Limfosit'], ans: 2, hint: 'Trombosit mengeluarkan trombokinase untuk membentuk benang fibrin.' },
    { q: 'Ruang jantung yang bertugas memompa darah kaya oksigen ke seluruh tubuh adalah...', opts: ['Serambi kanan', 'Bilik kanan', 'Serambi kiri', 'Bilik kiri'], ans: 3, hint: 'Bilik kiri berdinding paling tebal karena memompa ke seluruh tubuh.' },
    { q: 'Organ ekskresi utama manusia yang menyaring darah menghasilkan urine adalah...', opts: ['Hati', 'Ginjal', 'Paru-paru', 'Kulit'], ans: 1, hint: 'Unit fungsional penyaring pada ginjal disebut nefron.' },
    { q: 'Proses penyaringan darah pertama kali pada glomerulus ginjal disebut...', opts: ['Filtrasi', 'Reabsorpsi', 'Augmentasi', 'Sekresi'], ans: 0, hint: 'Urutan pembentukan urine: Filtrasi → Reabsorpsi → Augmentasi.' },
    { q: 'Hormon yang dihasilkan pankreas untuk menurunkan kadar gula darah adalah...', opts: ['Adrenalin', 'Insulin', 'Tiroksin', 'Estrogen'], ans: 1, hint: 'Kekurangan insulin menyebabkan diabetes melitus.' },
    { q: 'Virus hanya dapat berkembang biak ketika berada di dalam...', opts: ['Air murni', 'Sel hidup inang', 'Udara bebas', 'Tanah kering'], ans: 1, hint: 'Virus adalah parasit obligat intraseluler.' },
    { q: 'Ilmuwan yang pertama kali menemukan dan menamai "sel" lewat sayatan gabus adalah...', opts: ['Robert Hooke', 'Charles Darwin', 'Carl Linnaeus', 'Gregor Mendel'], ans: 0, hint: 'Robert Hooke mengamati ruang kecil (cellula) pada tahun 1665.' },
    { q: 'Sistem penamaan ilmiah dua kata (Binomial Nomenklatur) diperkenalkan oleh...', opts: ['Darwin', 'Carolus Linnaeus', 'Lamarck', 'Pasteur'], ans: 1, hint: 'Kata pertama Genus (kapital), kata kedua spesies (huruf kecil).' },
    { q: 'Penulisan nama ilmiah padi (Oryza sativa) yang benar adalah...', opts: ['Oryza Sativa', 'oryza sativa', 'Oryza sativa', 'ORYZA SATIVA'], ans: 2, hint: 'Genus diawali huruf kapital, penunjuk spesies huruf kecil (dicetak miring).' },
    { q: 'Persilangan dua sifat beda (dihibrid) Mendel menghasilkan rasio fenotipe F2...', opts: ['3 : 1', '1 : 2 : 1', '9 : 3 : 3 : 1', '1 : 1'], ans: 2, hint: 'Monohibrid 3:1; Dihibrid 9:3:3:1.' },
    { q: 'Jamur (Fungi) tidak dapat berfotosintesis karena tidak memiliki...', opts: ['Dinding sel', 'Klorofil', 'Inti sel', 'Spora'], ans: 1, hint: 'Jamur bersifat heterotrof (saprofit/parasit).' },
    { q: 'Bakteri Rhizobium pada bintil akar kacang-kacangan bermanfaat mengikat gas...', opts: ['Oksigen', 'Nitrogen', 'Karbon monoksida', 'Metana'], ans: 1, hint: 'Mengubah N₂ udara menjadi senyawa nitrat penyubur tanah.' },
    { q: 'Penyakit tulang keropos akibat kekurangan kalsium dan vitamin D disebut...', opts: ['Skoliosis', 'Osteoporosis', 'Rakhitis', 'Artritis'], ans: 1, hint: 'Osteoporosis menurunkan kepadatan massa tulang.' },
    { q: 'Bagian otak yang mengatur keseimbangan tubuh dan koordinasi gerak adalah...', opts: ['Otak besar', 'Otak kecil (Serebelum)', 'Sumsum lanjutan', 'Hipotalamus'], ans: 1, hint: 'Serebelum menjaga postur dan keseimbangan gerak.' },
    { q: 'Penggunaan bakteri Lactobacillus dalam pembuatan yoghurt termasuk bioteknologi...', opts: ['Konvensional', 'Modern', 'Rekayasa genetika', 'Kloning'], ans: 0, hint: 'Memanfaatkan fermentasi mikroorganisme secara langsung.' },
    { q: 'Piramida ekologi selalu menempatkan kelompok berikut di dasar (paling banyak)...', opts: ['Konsumen puncak', 'Konsumen II', 'Produsen (Tumbuhan)', 'Karnivora'], ans: 2, hint: 'Produsen adalah sumber energi utama seluruh rantai makanan.' }
  ];

  /* ==================== 8. SEJARAH INDONESIA & DUNIA (30 SOAL) ==================== */
  const SEJARAH_30 = [
    { q: 'Kerajaan bercorak Hindu tertua di Indonesia yang terletak di Kalimantan Timur adalah...', opts: ['Tarumanegara', 'Kutai', 'Majapahit', 'Singasari'], ans: 1, hint: 'Berdiri abad ke-4 M dengan peninggalan 7 Prasasti Yupa.' },
    { q: 'Raja terkenal Kerajaan Kutai yang dermawan menghadiahkan 20.000 ekor sapi adalah...', opts: ['Kudungga', 'Aswawarman', 'Mulawarman', 'Purnawarman'], ans: 2, hint: 'Tercatat pada Prasasti Yupa.' },
    { q: 'Kerajaan Hindu tertua di Pulau Jawa (Jawa Barat) dengan Raja Purnawarman adalah...', opts: ['Tarumanegara', 'Mataram Kuno', 'Kediri', 'Sunda'], ans: 0, hint: 'Peninggalannya antara lain Prasasti Ciaruteun dan Prasasti Tugu.' },
    { q: 'Kerajaan maritim Buddha terbesar di Nusantara yang berpusat di Palembang adalah...', opts: ['Majapahit', 'Sriwijaya', 'Kalingga', 'Samudra Pasai'], ans: 1, hint: 'Sriwijaya menguasai jalur perdagangan Selat Malaka.' },
    { q: 'Candi Borobudur dibangun pada masa Dinasti Syailendra dari Kerajaan...', opts: ['Majapahit', 'Mataram Kuno', 'Singasari', 'Sriwijaya'], ans: 1, hint: 'Terletak di Magelang, Jawa Tengah, candi Buddha terbesar di dunia.' },
    { q: 'Pendiri Kerajaan Majapahit pada tahun 1293 adalah...', opts: ['Hayam Wuruk', 'Raden Wijaya', 'Gajah Mada', 'Ken Arok'], ans: 1, hint: 'Raden Wijaya bergelar Kertarajasa Jayawardhana.' },
    { q: 'Sumpah Palapa untuk menyatukan Nusantara diucapkan oleh Mahapatih...', opts: ['Gajah Mada', 'Arya Wiraraja', 'Nambi', 'Ranggalawe'], ans: 0, hint: 'Masa keemasan Majapahit bersama Raja Hayam Wuruk.' },
    { q: 'Kerajaan Islam pertama di Nusantara yang terletak di Aceh adalah...', opts: ['Demak', 'Samudra Pasai', 'Ternate', 'Banten'], ans: 1, hint: 'Didirikan Sultan Malik Al-Saleh pada abad ke-13.' },
    { q: 'Kerajaan Islam pertama di Pulau Jawa yang didirikan Raden Patah adalah...', opts: ['Mataram Islam', 'Demak', 'Cirebon', 'Banten'], ans: 1, hint: 'Peninggalan terkenal: Masjid Agung Demak.' },
    { q: 'Kongsi dagang Belanda yang memonopoli rempah-rempah di Nusantara sejak 1602 adalah...', opts: ['EIC', 'VOC', 'NICA', 'KNIL'], ans: 1, hint: 'Vereenigde Oostindische Compagnie.' },
    { q: 'Sistem Tanam Paksa (Cultuurstelsel) pada tahun 1830 dicetuskan oleh Gubernur Jenderal...', opts: ['Daendels', 'Raffles', 'Johannes van den Bosch', 'J.P. Coen'], ans: 2, hint: 'Mewajibkan rakyat menyisihkan tanah untuk tanaman ekspor.' },
    { q: 'Perang Diponegoro (Perang Jawa) berlangsung pada tahun...', opts: ['1817–1820', '1825–1830', '1833–1837', '1873–1904'], ans: 1, hint: 'Dipimpin Pangeran Diponegoro selama 5 tahun dan menguras kas Belanda.' },
    { q: 'Pahlawan nasional dari Maluku yang memimpin perlawanan tahun 1817 adalah...', opts: ['Imam Bonjol', 'Pattimura', 'Sultan Hasanuddin', 'Teuku Umar'], ans: 1, hint: 'Thomas Matulessy alias Kapitan Pattimura.' },
    { q: 'Julukan "Ayam Jantan dari Timur" diberikan Belanda kepada pahlawan dari Makassar yaitu...', opts: ['Sultan Baabullah', 'Sultan Hasanuddin', 'Pangeran Antasari', 'Sisingamangaraja XII'], ans: 1, hint: 'Raja Gowa yang gigih menentang monopoli VOC.' },
    { q: 'Organisasi pergerakan nasional modern pertama yang berdiri 20 Mei 1908 adalah...', opts: ['Sarekat Islam', 'Budi Utomo', 'Indische Partij', 'Muhammadiyah'], ans: 1, hint: 'Diperingati sebagai Hari Kebangkitan Nasional.' },
    { q: 'Tiga Serangkai pendiri Indische Partij adalah Douwes Dekker, Cipto Mangunkusumo, dan...', opts: ['Moh. Hatta', 'Suwardi Suryaningrat (Ki Hajar Dewantara)', 'HOS Tjokroaminoto', 'Sutan Sjahrir'], ans: 1, hint: 'Suwardi Suryaningrat kemudian dikenal sebagai Ki Hajar Dewantara.' },
    { q: 'Kongres Pemuda II yang melahirkan ikrar Sumpah Pemuda berlangsung pada tanggal...', opts: ['20 Mei 1908', '28 Oktober 1928', '1 Juni 1945', '17 Agustus 1945'], ans: 1, hint: 'Satu tanah air, satu bangsa, satu bahasa: Indonesia.' },
    { q: 'Lagu "Indonesia Raya" pertama kali diperdengarkan dengan biola oleh W.R. Supratman saat...', opts: ['Proklamasi 1945', 'Kongres Pemuda II (1928)', 'Sidang BPUPKI', 'Konferensi Asia Afrika'], ans: 1, hint: 'Diperdengarkan pada penutupan Kongres Pemuda II.' },
    { q: 'Badan bentukan Jepang yang merumuskan dasar negara Pancasila adalah...', opts: ['PETA', 'BPUPKI', 'KNIP', 'TKR'], ans: 1, hint: 'Badan Penyelidik Usaha-usaha Persiapan Kemerdekaan Indonesia.' },
    { q: 'Peristiwa golongan muda membawa Soekarno-Hatta keluar Jakarta sebelum Proklamasi disebut...', opts: ['Peristiwa 10 November', 'Peristiwa Rengasdengklok', 'Bandung Lautan Api', 'Serangan Umum 1 Maret'], ans: 1, hint: 'Terjadi 16 Agustus 1945 agar Proklamasi bebas dari pengaruh Jepang.' },
    { q: 'Teks Proklamasi Kemerdekaan Indonesia dirumuskan di rumah perwira Jepang bernama...', opts: ['Jenderal Terauchi', 'Laksamana Tadashi Maeda', 'Kumakichi Harada', 'Hitoshi Imamura'], ans: 1, hint: 'Jl. Imam Bonjol No. 1, Jakarta.' },
    { q: 'Naskah Proklamasi Kemerdekaan Indonesia diketik rapi oleh...', opts: ['Ahmad Soebardjo', 'Sayuti Melik', 'Sukarni', 'B.M. Diah'], ans: 1, hint: 'Konsep asli ditulis tangan oleh Ir. Soekarno.' },
    { q: 'Bendera Pusaka Merah Putih yang dikibarkan 17 Agustus 1945 dijahit oleh...', opts: ['R.A. Kartini', 'Ibu Fatmawati', 'Dewi Sartika', 'Cut Nyak Dien'], ans: 1, hint: 'Ibu Fatmawati Soekarno menjahit Sang Saka Merah Putih.' },
    { q: 'Pertempuran heroik 10 November 1945 yang diperingati sebagai Hari Pahlawan terjadi di...', opts: ['Semarang', 'Bandung', 'Surabaya', 'Medan'], ans: 2, hint: 'Bung Tomo membakar semangat arek-arek Suroboyo lewat radio.' },
    { q: 'Konferensi yang mengakui kedaulatan Indonesia oleh Belanda tahun 1949 adalah...', opts: ['Perjanjian Linggarjati', 'Perjanjian Renville', 'Konferensi Meja Bundar (KMB)', 'Deklarasi Bangkok'], ans: 2, hint: 'Diselenggarakan di Den Haag, Belanda.' },
    { q: 'Konferensi Asia Afrika (KAA) yang melahirkan Dasasila Bandung diadakan pada tahun...', opts: ['1949', '1955', '1965', '1967'], ans: 1, hint: 'Di Gedung Merdeka Bandung, April 1955.' },
    { q: 'ASEAN didirikan di Bangkok pada 8 Agustus 1967 oleh berapa negara pendiri?', opts: ['3 negara', '5 negara', '7 negara', '10 negara'], ans: 1, hint: 'Indonesia, Malaysia, Singapura, Thailand, dan Filipina.' },
    { q: 'Peristiwa pembakaran Kota Bandung bagian selatan pada 24 Maret 1946 dikenal sebagai...', opts: ['Palagan Ambarawa', 'Bandung Lautan Api', 'Puputan Margarana', 'Medan Area'], ans: 1, hint: 'Dilakukan agar Sekutu tidak memanfaatkan Bandung sebagai markas.' },
    { q: 'Bapak Koperasi Indonesia sekaligus Wakil Presiden RI pertama adalah...', opts: ['Sutan Sjahrir', 'Drs. Mohammad Hatta', 'Adam Malik', 'Sri Sultan HB IX'], ans: 1, hint: 'Bung Hatta mendampingi Bung Karno sebagai proklamator.' },
    { q: 'Perang Dunia II berakhir di kawasan Asia-Pasifik setelah Jepang menyerah pada bulan...', opts: ['Mei 1945', 'Agustus 1945', 'November 1945', 'Januari 1946'], ans: 1, hint: 'Jepang menyerah 15 Agustus 1945, membuka jalan Proklamasi RI.' }
  ];

  /* ==================== 9. EKONOMI, GEOGRAFI & SOSIOLOGI (30 SOAL) ==================== */
  const EKONOMI_GEO_30 = [
    { q: 'Masalah pokok ekonomi karena kebutuhan manusia tak terbatas sedangkan alat pemuas terbatas disebut...', opts: ['Inflasi', 'Kelangkaan (Scarcity)', 'Monopoli', 'Deflasi'], ans: 1, hint: 'Kelangkaan memaksa manusia menentukan skala prioritas.' },
    { q: 'Menurut hukum permintaan, jika harga barang NAIK maka jumlah barang yang diminta cenderung...', opts: ['Naik', 'Turun', 'Tetap', 'Berlipat ganda'], ans: 1, hint: 'Dengan asumsi ceteris paribus (faktor lain tetap).' },
    { q: 'Menurut hukum penawaran, jika harga barang NAIK maka jumlah yang ditawarkan produsen...', opts: ['Ikut naik', 'Turun', 'Nol', 'Menghilang'], ans: 0, hint: 'Harga tinggi memotivasi produsen menawarkan lebih banyak barang.' },
    { q: 'Kenaikan harga barang dan jasa secara umum dan terus-menerus disebut...', opts: ['Deflasi', 'Inflasi', 'Devaluasi', 'Resesi'], ans: 1, hint: 'Inflasi menurunkan daya beli uang.' },
    { q: 'Lembaga yang bertugas menjaga kestabilan nilai tukar Rupiah sebagai Bank Sentral RI adalah...', opts: ['OJK', 'Bank Indonesia (BI)', 'LPS', 'Bappenas'], ans: 1, hint: 'BI memegang otoritas kebijakan moneter di Indonesia.' },
    { q: 'Lembaga independen yang mengawasi bank, asuransi, dan pasar modal di Indonesia adalah...', opts: ['OJK (Otoritas Jasa Keuangan)', 'BPK', 'KPK', 'KPU'], ans: 0, hint: 'OJK mengawasi seluruh sektor jasa keuangan.' },
    { q: 'Badan usaha yang berasas kekeluargaan sesuai UUD 1945 Pasal 33 adalah...', opts: ['PT', 'Koperasi', 'CV', 'Firma'], ans: 1, hint: 'Koperasi bertujuan menyejahterakan anggotanya.' },
    { q: 'Biaya yang dikorbankan karena memilih satu alternatif terbaik dibanding alternatif lain disebut...', opts: ['Biaya tetap', 'Biaya peluang (Opportunity cost)', 'Biaya variabel', 'Biaya produksi'], ans: 1, hint: 'Nilai pilihan terbaik yang tidak jadi diambil.' },
    { q: 'Kegiatan menambah nilai guna suatu barang atau jasa disebut...', opts: ['Konsumsi', 'Distribusi', 'Produksi', 'Investasi'], ans: 2, hint: 'Contoh: kayu diolah menjadi meja.' },
    { q: 'Pasar di mana hanya terdapat SATU penjual yang menguasai seluruh penawaran disebut pasar...', opts: ['Persaingan sempurna', 'Monopoli', 'Oligopoli', 'Monopsoni'], ans: 1, hint: 'Mono = satu; Poli = penjual.' },
    { q: 'Kebijakan pemerintah mengatur penerimaan pajak dan belanja negara (APBN) disebut kebijakan...', opts: ['Moneter', 'Fiskal', 'Perdagangan', 'Industri'], ans: 1, hint: 'Fiskal diatur pemerintah/Kemenkeu; Moneter diatur Bank Indonesia.' },
    { q: 'Pajak yang dibebankan langsung pada setiap pembelian barang/jasa kena pajak adalah...', opts: ['PPh', 'PPN', 'PBB', 'Bea Masuk'], ans: 1, hint: 'PPN = Pajak Pertambahan Nilai.' },
    { q: 'Lapisan batuan kerak bumi yang paling luar disebut...', opts: ['Atmosfer', 'Hidrosfer', 'Litosfer', 'Biosfer'], ans: 2, hint: 'Litos = batuan; Hidro = air; Atmos = udara.' },
    { q: 'Lapisan atmosfer tempat terjadinya cuaca (hujan, awan, angin) adalah...', opts: ['Troposfer', 'Stratosfer', 'Mesosfer', 'Termosfer'], ans: 0, hint: 'Troposfer adalah lapisan atmosfer paling bawah.' },
    { q: 'Lapisan ozon (O₃) yang melindungi bumi dari sinar ultraviolet berada di lapisan...', opts: ['Troposfer', 'Stratosfer', 'Exosfer', 'Ionosfer'], ans: 1, hint: 'Stratosfer terletak di atas troposfer.' },
    { q: 'Pada peta berskala 1 : 500.000, jarak 4 cm di peta sama dengan jarak sebenarnya...', opts: ['2 km', '20 km', '200 km', '50 km'], ans: 1, hint: '4 × 500.000 cm = 2.000.000 cm = 20 km.' },
    { q: 'Indonesia terbagi menjadi 3 zona waktu (WIB, WITA, WIT) akibat letak...', opts: ['Geografis', 'Astronomis (Garis Bujur)', 'Geologis', 'Maritim'], ans: 1, hint: 'Rentang bujur 95° BT – 141° BT (46° / 15° ≈ 3 zona waktu).' },
    { q: 'Garis khayal pemisah fauna Asiatis dan Peralihan di Indonesia adalah Garis...', opts: ['Wallace', 'Weber', 'Khatulistiwa', 'Balik Utara'], ans: 0, hint: 'Garis Wallace melintas antara Kalimantan-Sulawesi & Bali-Lombok.' },
    { q: 'Indonesia rawan gempa bumi dan punya banyak gunung api karena berada di jalur...', opts: ['Ring of Fire (Cincin Api Pasifik)', 'Kutub Selatan', 'Gurun Sahara', 'Sabuk Es'], ans: 0, hint: 'Pertemuan 3 lempeng tektonik aktif: Indo-Australia, Eurasia, Pasifik.' },
    { q: 'Perpindahan penduduk dari desa ke kota untuk mencari pekerjaan disebut...', opts: ['Transmigrasi', 'Urbanisasi', 'Emigrasi', 'Remigrasi'], ans: 1, hint: 'Urban = kota.' },
    { q: 'Angin yang bertiup dari laut menuju darat pada siang hari disebut...', opts: ['Angin darat', 'Angin laut', 'Angin muson', 'Angin fohn'], ans: 1, hint: 'Dinamai sesuai arah datangnya angin.' },
    { q: 'Syarat utama terjadinya interaksi sosial menurut sosiologi adalah kontak sosial dan...', opts: ['Konflik', 'Komunikasi', 'Kompetisi', 'Dominasi'], ans: 1, hint: 'Interaksi sosial butuh kontak + komunikasi.' },
    { q: 'Kerja bakti membersihkan selokan kampung bersama-sama merupakan bentuk interaksi...', opts: ['Asosiatif (Kerja sama)', 'Disosiatif', 'Kontravensi', 'Konflik'], ans: 0, hint: 'Asosiatif mengarah pada persatuan dan harmoni.' },
    { q: 'Norma masyarakat yang sanksinya paling tegas berupa denda atau penjara adalah norma...', opts: ['Kesopanan', 'Kebiasaan', 'Hukum', 'Kesusilaan'], ans: 2, hint: 'Norma hukum bersifat tertulis dan memaksa.' },
    { q: 'Naiknya status sosial seseorang dari karyawan menjadi manajer disebut mobilitas sosial...', opts: ['Horizontal', 'Vertikal naik (Social climbing)', 'Vertikal turun', 'Geografis'], ans: 1, hint: 'Social climbing adalah perpindahan ke strata lebih tinggi.' },
    { q: 'Lembaga sosial pertama dan utama tempat anak belajar nilai serta sopan santun adalah...', opts: ['Sekolah', 'Keluarga', 'Media massa', 'Pasar'], ans: 1, hint: 'Keluarga adalah agen sosialisasi primer.' },
    { q: 'Sikap menilai kebudayaan suku sendiri paling unggul dibanding suku lain disebut...', opts: ['Toleransi', 'Etnosentrisme', 'Akulturasi', 'Asimilasi'], ans: 1, hint: 'Etnosentrisme berlebihan dapat memicu perpecahan.' },
    { q: 'Percampuran dua budaya yang menghasilkan budaya baru tanpa menghilangkan unsur asli disebut...', opts: ['Asimilasi', 'Akulturasi', 'Konflik', 'Segregasi'], ans: 1, hint: 'Contoh akulturasi: Menara Masjid Kudus bercorak Hindu-Jawa.' },
    { q: 'Nilai total barang dan jasa akhir yang diproduksi di dalam wilayah suatu negara dalam 1 tahun adalah...', opts: ['PDB / GDP', 'Inflasi', 'APBN', 'Kurs'], ans: 0, hint: 'Produk Domestik Bruto (Gross Domestic Product).' },
    { q: 'Batas wilayah laut teritorial Indonesia yang diukur dari garis pangkal pantai adalah...', opts: ['3 mil laut', '12 mil laut', '200 mil laut', '50 mil laut'], ans: 1, hint: 'Laut teritorial 12 mil laut; ZEE sejauh 200 mil laut.' }
  ];

  /* ==================== 10. PAI & BUDI PEKERTI + INFORMATIKA (25 + 25 SOAL) ==================== */
  const PAI_25 = [
    { q: 'Jumlah Rukun Iman dalam ajaran Islam adalah...', opts: ['4 perkara', '5 perkara', '6 perkara', '7 perkara'], ans: 2, hint: 'Iman kepada Allah, Malaikat, Kitab, Rasul, Hari Kiamat, dan Qada-Qadar.' },
    { q: 'Jumlah Rukun Islam yang wajib diamalkan umat Islam adalah...', opts: ['3 perkara', '5 perkara', '6 perkara', '10 perkara'], ans: 1, hint: 'Syahadat, Salat, Zakat, Puasa Ramadan, dan Haji bila mampu.' },
    { q: 'Rukun Islam yang pertama adalah mengucapkan...', opts: ['Dua kalimat syahadat', 'Takbir', 'Istigfar', 'Hamdalah'], ans: 0, hint: 'Kesaksian tiada Tuhan selain Allah dan Nabi Muhammad utusan Allah.' },
    { q: 'Malaikat yang bertugas menyampaikan wahyu kepada para nabi dan rasul adalah...', opts: ['Mikail', 'Jibril', 'Israfil', 'Izrail'], ans: 1, hint: 'Malaikat Jibril membawa wahyu Al-Qur\'an.' },
    { q: 'Asmaul Husna "Ar-Rahman" memiliki arti Allah Maha...', opts: ['Pengasih', 'Mengetahui', 'Mendengar', 'Melihat'], ans: 0, hint: 'Ar-Rahman = Maha Pengasih; Ar-Rahim = Maha Penyayang.' },
    { q: 'Asmaul Husna "Al-Alim" berarti Allah Maha...', opts: ['Besar', 'Mengetahui', 'Adil', 'Kuat'], ans: 1, hint: 'Ilmu Allah meliputi segala sesuatu.' },
    { q: 'Sikap berkata dan berbuat sesuai kenyataan tanpa berbohong disebut...', opts: ['Amanah', 'Jujur (Siddiq)', 'Sabar', 'Tawaduk'], ans: 1, hint: 'Kejujuran adalah sifat wajib para rasul (Siddiq).' },
    { q: 'Sifat dapat dipercaya dalam menjalankan tugas atau titipan disebut...', opts: ['Amanah', 'Fatanah', 'Tablig', 'Qanaah'], ans: 0, hint: 'Nabi Muhammad SAW bergelar Al-Amin (yang dapat dipercaya).' },
    { q: 'Berbakti, menyayangi, dan berkata sopan kepada kedua orang tua disebut...', opts: ['Birrul Walidain', 'Silaturahmi', 'Tawakal', 'Istikamah'], ans: 0, hint: 'Ridha Allah tergantung pada ridha orang tua.' },
    { q: 'Berserah diri kepada Allah setelah berusaha sungguh-sungguh disebut...', opts: ['Ikhtiar', 'Tawakal', 'Syukur', 'Sabar'], ans: 1, hint: 'Usaha (ikhtiar) terlebih dahulu, lalu tawakal.' },
    { q: 'Sikap rendah hati dan tidak sombong dalam Islam disebut...', opts: ['Takabur', 'Tawaduk', 'Riya', 'Hasad'], ans: 1, hint: 'Lawan dari tawaduk adalah takabur (sombong).' },
    { q: 'Kitab suci yang diturunkan kepada Nabi Muhammad SAW sebagai penyempurna adalah...', opts: ['Taurat', 'Zabur', 'Injil', 'Al-Qur\'an'], ans: 3, hint: 'Al-Qur\'an diturunkan secara berangsur-angsur selama ~23 tahun.' },
    { q: 'Salat fardu yang dikerjakan sebanyak 4 rakaat pada siang hari adalah salat...', opts: ['Subuh', 'Zuhur', 'Magrib', 'Witir'], ans: 1, hint: 'Subuh 2, Zuhur 4, Asar 4, Magrib 3, Isya 4 rakaat.' },
    { q: 'Zakat yang wajib dikeluarkan menjelang Hari Raya Idulfitri berupa makanan pokok adalah...', opts: ['Zakat Mal', 'Zakat Fitrah', 'Infak', 'Wakaf'], ans: 1, hint: 'Zakat fitrah menyucikan jiwa dan membantu fakir miskin.' },
    { q: 'Menghormati teman yang berbeda agama saat beribadah merupakan wujud sikap...', opts: ['Toleransi (Tasamuh)', 'Egois', 'Acuh tak acuh', 'Sombong'], ans: 0, hint: 'Tasamuh menjaga kerukunan hidup bermasyarakat.' },
    { q: 'Perbuatan baik yang dilakukan hanya demi dipuji orang lain disebut...', opts: ['Ikhlas', 'Riya', 'Dermawan', 'Zuhud'], ans: 1, hint: 'Riya dapat menghapus pahala amal kebaikan.' },
    { q: 'Malam yang lebih baik dari seribu bulan pada bulan Ramadan disebut...', opts: ['Nuzulul Qur\'an', 'Lailatul Qadar', 'Isra Mikraj', 'Asyura'], ans: 1, hint: 'Terdapat pada sepuluh malam terakhir bulan Ramadan.' },
    { q: 'Berterima kasih atas segala nikmat yang diberikan Tuhan disebut...', opts: ['Syukur', 'Kufur', 'Sabar', 'Qanaah'], ans: 0, hint: 'Bersyukur membuat hati tenang dan nikmat bertambah.' },
    { q: 'Membersihkan diri dari hadas kecil sebelum melaksanakan salat dilakukan dengan...', opts: ['Wudu', 'Istinja', 'Zikir', 'Doa'], ans: 0, hint: 'Jika tidak ada air, dapat diganti dengan tayamum.' },
    { q: 'Kisah perjalanan malam Nabi Muhammad SAW dari Masjidil Haram ke Masjidil Aqsa lalu Sidratulmuntaha disebut...', opts: ['Hijrah', 'Isra Mikraj', 'Fathu Makkah', 'Haji Wada'], ans: 1, hint: 'Peristiwa diturunkannya perintah salat 5 waktu.' }
  ];

  const INFORMATIKA_25 = [
    { q: 'Otak komputer yang memproses semua instruksi dan perhitungan disebut...', opts: ['RAM', 'CPU (Processor)', 'Hard Disk', 'Monitor'], ans: 1, hint: 'Central Processing Unit.' },
    { q: 'Memori sementara komputer yang menyimpan data program saat sedang berjalan adalah...', opts: ['ROM', 'RAM', 'Flashdisk', 'Printer'], ans: 1, hint: 'Random Access Memory bersifat volatil (hilang saat mati).' },
    { q: 'Perangkat keras (hardware) berikut yang termasuk perangkat INPUT adalah...', opts: ['Monitor', 'Speaker', 'Keyboard & Mouse', 'Printer'], ans: 2, hint: 'Keyboard dan mouse memasukkan perintah pengguna ke komputer.' },
    { q: 'Sistem bilangan biner yang dipahami komputer hanya terdiri dari angka...', opts: ['0 dan 1', '1 dan 2', '0 sampai 9', 'A sampai F'], ans: 0, hint: 'Biner (basis 2) menggunakan bit 0 (mati) dan 1 (nyala).' },
    { q: 'Angka desimal 5 jika diubah ke bilangan biner adalah...', opts: ['100', '101', '110', '111'], ans: 1, hint: '5 = (1×4) + (0×2) + (1×1) = 101.' },
    { q: 'Urutan langkah-langkah logis dan sistematis untuk menyelesaikan masalah disebut...', opts: ['Hardware', 'Algoritma', 'Browser', 'Modem'], ans: 1, hint: 'Algoritma adalah pondasi pemrograman.' },
    { q: 'Diagram alur yang memvisualisasikan langkah algoritma dengan simbol bangun datar disebut...', opts: ['Mindmap', 'Flowchart', 'Spreadsheet', 'Database'], ans: 1, hint: 'Oval = mulai/selesai, belah ketupat = keputusan (if).' },
    { q: 'Rumus di Microsoft Excel untuk menjumlahkan nilai dari sel A1 sampai A10 adalah...', opts: ['=AVERAGE(A1:A10)', '=SUM(A1:A10)', '=MAX(A1:A10)', '=COUNT(A1:A10)'], ans: 1, hint: 'SUM = penjumlahan total.' },
    { q: 'Rumus di Excel untuk menghitung nilai RATA-RATA dari B1 sampai B10 adalah...', opts: ['=SUM(B1:B10)', '=AVERAGE(B1:B10)', '=MIN(B1:B10)', '=IF(B1:B10)'], ans: 1, hint: 'AVERAGE menghitung rata-rata aritmetika.' },
    { q: 'Bahasa markup standar untuk menyusun struktur halaman web adalah...', opts: ['HTML', 'SQL', 'MP3', 'PDF'], ans: 0, hint: 'HyperText Markup Language.' },
    { q: 'Bahasa yang digunakan untuk mengatur warna, font, dan tata letak halaman web adalah...', opts: ['HTML', 'CSS', 'BIOS', 'ZIP'], ans: 1, hint: 'Cascading Style Sheets.' },
    { q: 'Tombol pintasan (shortcut) keyboard untuk menyalin (Copy) teks adalah...', opts: ['Ctrl + V', 'Ctrl + C', 'Ctrl + X', 'Ctrl + Z'], ans: 1, hint: 'Ctrl+C Copy, Ctrl+V Paste, Ctrl+Z Undo.' },
    { q: 'Upaya penipuan melalui tautan palsu untuk mencuri kata sandi atau data bank disebut...', opts: ['Coding', 'Phishing', 'Rendering', 'Streaming'], ans: 1, hint: 'Selalu cek alamat situs asli dan jangan klik tautan mencurigakan.' },
    { q: 'Contoh kata sandi (password) yang paling kuat dan aman adalah...', opts: ['12345678', 'tanggal lahir', 'K3las!Sorak#26', 'qwerty'], ans: 2, hint: 'Gabungkan huruf besar, kecil, angka, dan simbol.' },
    { q: '1 Kilobyte (KB) dalam sistem biner komputer setara dengan...', opts: ['100 Byte', '512 Byte', '1024 Byte', '2048 Byte'], ans: 2, hint: '2¹⁰ = 1024 Byte.' },
    { q: 'Perangkat lunak sistem utama yang mengelola seluruh perangkat keras komputer adalah...', opts: ['Sistem Operasi (OS)', 'Pengolah Kata', 'Browser', 'Game'], ans: 0, hint: 'Contoh OS: Windows, Android, macOS, Linux.' },
    { q: 'Protokol internet aman yang mengenkripsi data antara browser dan situs web ditandai...', opts: ['HTTP', 'HTTPS (ikon gembok)', 'FTP', 'TXT'], ans: 1, hint: 'Huruf S berarti Secure (terenkripsi).' },
    { q: 'Struktur kendali pemrograman untuk mengulang perintah berkali-kali disebut...', opts: ['Variabel', 'Perulangan (Loop)', 'Komentar', 'Array'], ans: 1, hint: 'Contoh: for loop dan while loop.' },
    { q: 'Kepanjangan dari WWW dalam alamat situs internet adalah...', opts: ['World Wide Web', 'Wide World Wire', 'Web Window World', 'Wireless Web Work'], ans: 0, hint: 'Diciptakan oleh Tim Berners-Lee.' },
    { q: 'Tindakan menyebarkan berita bohong di media sosial tanpa cek fakta disebut menyebar...', opts: ['Hoaks', 'Open Source', 'Cloud', 'Backup'], ans: 0, hint: 'Selalu saring sebelum sharing!' }
  ];

  /* ==================== SMART CLIENT-SIDE TEACHER NOTES -> PLAYABLE QUIZ PARSER ==================== */
  function parseTeacherNotesToQuiz(rawText, topik = 'Materi Kelas', count = 15) {
    const lines = String(rawText || '').split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    if (!lines.length) return [];

    // Format A: Term = Definition / Term : Definition / Term - Definition (Instant Vocabulary / Concept Quiz!)
    const pairs = [];
    for (const ln of lines) {
      const clean = ln.replace(/^[\d•\-*]+[\.\)]\s*/, '');
      const match = clean.match(/^(.{2,65}?)\s*(?:=|:|adalah|yaitu|artinya)\s*(.{3,140})$/i);
      if (match) {
        pairs.push({ term: match[1].trim(), def: match[2].trim().replace(/\.$/, '') });
      }
    }

    if (pairs.length >= 4) {
      const qs = [];
      pairs.slice(0, count).forEach((p, idx) => {
        const distractors = shuffle(pairs.filter((_, j) => j !== idx).map(x => x.term)).slice(0, 3);
        const opts = shuffle([p.term, ...distractors]);
        qs.push({
          q: `Dalam materi ${topik}, yang dimaksud dengan "${p.def}" adalah...`,
          opts,
          ans: opts.indexOf(p.term),
          hint: `${p.term} = ${p.def}.`
        });
      });
      return qs;
    }

    // Format B: Bullet sentences / plain paragraph -> Fill-in-the-blank keyword recall quiz!
    const sentences = String(rawText || '')
      .split(/[\n\.!?]+/)
      .map(s => s.trim())
      .filter(s => s.length >= 18);

    const stopWords = new Set(['yang', 'adalah', 'dengan', 'untuk', 'dalam', 'pada', 'dari', 'atau', 'akan', 'oleh', 'sebagai', 'dapat', 'karena', 'sehingga', 'merupakan', 'antara', 'seperti', 'tersebut', 'bisa', 'juga', 'lebih', 'sangat', 'harus', 'tidak']);
    const vocabPool = [];
    sentences.forEach(s => {
      s.split(/\s+/).forEach(w => {
        const cw = w.replace(/[^a-zA-Z0-9À-ÿ\-]/g, '');
        if (cw.length >= 5 && !stopWords.has(cw.toLowerCase()) && !vocabPool.includes(cw)) vocabPool.push(cw);
      });
    });

    const out = [];
    for (const s of sentences) {
      if (out.length >= count) break;
      const words = s.split(/\s+/).map(w => w.replace(/[^a-zA-Z0-9À-ÿ\-]/g, '')).filter(w => w.length >= 5 && !stopWords.has(w.toLowerCase()));
      if (!words.length) continue;
      const target = words[Math.floor(words.length / 2)];
      const others = shuffle(vocabPool.filter(w => w.toLowerCase() !== target.toLowerCase())).slice(0, 3);
      while (others.length < 3) others.push(`Konsep ${others.length + 1}`);
      const opts = shuffle([target, ...others]);
      const blanked = s.replace(new RegExp(`\\b${target}\\b`), '_____');
      out.push({
        q: `Lengkapi pernyataan tentang ${topik}: "${blanked}."`,
        opts,
        ans: opts.indexOf(target),
        hint: `Kalimat lengkap: ${s}.`
      });
    }
    return out;
  }

  function matchExtraSubject({ jenjang, mapel, topik, count = 30 }) {
    const t = (topik || '').toLowerCase().trim();
    const m = (mapel || '').toLowerCase();

    // Word-boundary (\b) regexes prevent substring collisions (e.g. "aritmatika" != "tik", "grammar" != "ram", "budaya" != "daya")
    if (/\b(trigonometri|sin|cos|tan|sinus|cosinus|kosinus|tangen|radian|kuadran)\b/.test(t)) {
      return { questions: generateTrigonometriSet(count), source: 'offline-smart', label: 'Bank Trigonometri' };
    }
    if (/\b(matriks|matrix|determinan|vektor|vector|transpose|dot product)\b/.test(t)) {
      return { questions: generateMatrixVectorSet(count), source: 'offline-smart', label: 'Bank Matriks & Vektor' };
    }
    if (/\b(logaritma|log|eksponen|perpangkatan|akar kuadrat)\b/.test(t)) {
      return { questions: generateLogExpSet(count), source: 'offline-smart', label: 'Bank Logaritma & Eksponen' };
    }
    if (/\b(kuadrat|diskriminan|fungsi kuadrat|parabola|polinomial|suku banyak)\b/.test(t)) {
      return { questions: generateQuadraticSet(count), source: 'offline-smart', label: 'Bank Persamaan Kuadrat' };
    }
    if (/\b(fisika|glb|glbb|kinematika|dinamika|newton|usaha|daya|energi kinetik|energi potensial|listrik|ohm|resistor|gelombang|optik|cermin|lensa|kalor|tekanan|archimedes|momentum|magnet|trafo|transformator)\b/.test(t)) {
      return { questions: shuffle(FISIKA_30).slice(0, Math.min(count, FISIKA_30.length)), source: 'offline-smart', label: 'Bank Fisika' };
    }
    if (/\b(kimia|atom|unsur|periodik|asam|basa|ph|ikatan kimia|kovalen|ikatan ion|mol|stoikiometri|redoks|oksidasi|alkana|alkena|alkuna|korosi|katalis|elektrolit|larutan|eksoterm|endoterm)\b/.test(t)) {
      return { questions: shuffle(KIMIA_30).slice(0, Math.min(count, KIMIA_30.length)), source: 'offline-smart', label: 'Bank Kimia' };
    }
    if (/\b(biologi|sel|mitokondria|dna|rna|mitosis|meiosis|mendel|genetika|xilem|floem|enzim|pencernaan|pernapasan|jantung|darah|ginjal|ekskresi|hormon|virus|bakteri|otak|bioteknologi|ekologi)\b/.test(t)) {
      return { questions: shuffle(BIOLOGI_30).slice(0, Math.min(count, BIOLOGI_30.length)), source: 'offline-smart', label: 'Bank Biologi' };
    }
    if (/\b(sejarah|kerajaan|kutai|tarumanegara|sriwijaya|majapahit|mataram|demak|voc|diponegoro|pattimura|tanam paksa|budi utomo|sumpah pemuda|bpupki|rengasdengklok|proklamasi|pahlawan|kmb|kaa|asean|perang dunia|kemerdekaan)\b/.test(t)) {
      return { questions: shuffle(SEJARAH_30).slice(0, Math.min(count, SEJARAH_30.length)), source: 'offline-smart', label: 'Bank Sejarah' };
    }
    if (/\b(ekonomi|geografi|sosiologi|kelangkaan|permintaan|penawaran|inflasi|deflasi|bank sentral|bank indonesia|ojk|koperasi|pajak|apbn|monopoli|fiskal|moneter|litosfer|atmosfer|troposfer|stratosfer|peta|skala|bujur|wallace|cincin api|urbanisasi|interaksi sosial|norma|mobilitas sosial|akulturasi|pdb|gdp)\b/.test(t)) {
      return { questions: shuffle(EKONOMI_GEO_30).slice(0, Math.min(count, EKONOMI_GEO_30.length)), source: 'offline-smart', label: 'Bank Ekonomi, Geografi & Sosiologi' };
    }
    if (/\b(pai|agama|islam|rukun iman|rukun islam|asmaul husna|akhlak|budi pekerti|jujur|amanah|zakat|salat|sholat|wudu|wudhu|puasa|al-qur'?an|nabi|rasul|toleransi|tasamuh|birrul|tajwid|fiqih|isra mikraj|lailatul qadar|doa|sopan santun)\b/.test(t)) {
      return { questions: shuffle(PAI_25).slice(0, Math.min(count, PAI_25.length)), source: 'offline-smart', label: 'Bank PAI & Budi Pekerti' };
    }
    if (/\b(informatika|tik|komputer|coding|koding|pemrograman|algoritma|flowchart|biner|excel|html|css|internet|phishing|hardware|software|hoaks|cpu|ram|jaringan komputer|cybersecurity|shortcut)\b/.test(t)) {
      return { questions: shuffle(INFORMATIKA_25).slice(0, Math.min(count, INFORMATIKA_25.length)), source: 'offline-smart', label: 'Bank Informatika & TIK' };
    }

    // Generic exam/review phrases ("Ulangan Harian", "Latihan UTS", "Review Bab 1") -> match by chosen Mapel!
    const isGeneric = !t || /\b(ulangan|latihan|uts|uas|pas|pts|review|ujian|semester|bab\s*\d+|kuis)\b/.test(t);
    if (isGeneric) {
      if (m === 'fisika') return { questions: shuffle(FISIKA_30).slice(0, Math.min(count, FISIKA_30.length)), source: 'offline-smart', label: 'Bank Fisika' };
      if (m === 'kimia') return { questions: shuffle(KIMIA_30).slice(0, Math.min(count, KIMIA_30.length)), source: 'offline-smart', label: 'Bank Kimia' };
      if (m === 'biologi') return { questions: shuffle(BIOLOGI_30).slice(0, Math.min(count, BIOLOGI_30.length)), source: 'offline-smart', label: 'Bank Biologi' };
      if (m === 'sejarah') return { questions: shuffle(SEJARAH_30).slice(0, Math.min(count, SEJARAH_30.length)), source: 'offline-smart', label: 'Bank Sejarah' };
      if (m.includes('ekonomi') || m.includes('geografi')) return { questions: shuffle(EKONOMI_GEO_30).slice(0, Math.min(count, EKONOMI_GEO_30.length)), source: 'offline-smart', label: 'Bank Ekonomi, Geografi & Sosiologi' };
      if (m.includes('pai') || m.includes('agama')) return { questions: shuffle(PAI_25).slice(0, Math.min(count, PAI_25.length)), source: 'offline-smart', label: 'Bank PAI & Budi Pekerti' };
      if (m.includes('informatika')) return { questions: shuffle(INFORMATIKA_25).slice(0, Math.min(count, INFORMATIKA_25.length)), source: 'offline-smart', label: 'Bank Informatika & TIK' };
    }
    return null;
  }

  function getRawPools() {
    return {
      fisika: FISIKA_30,
      kimia: KIMIA_30,
      biologi: BIOLOGI_30,
      sejarah: SEJARAH_30,
      ekogeo: EKONOMI_GEO_30,
      pai: PAI_25,
      informatika: INFORMATIKA_25
    };
  }

  return { matchExtraSubject, parseTeacherNotesToQuiz, getRawPools };
})();
