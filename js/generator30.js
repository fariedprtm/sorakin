/* Sorak.id — 30-Question Automatic Indonesian School Generator (SD, SMP, SMA)
 * Zero negative distractors on SD positive math; full multi-topic balancing; 100% offline-capable + optional AI proxy.
 */
const SorakGenerator = (() => {
  /* ==================== 30 SOAL SUPER CUTE VISUAL PAUD / TK (HEWAN · WARNA · ANGKA · KEBIASAAN BAIK) ==================== */
  const TK_PAUD_30 = [
    { q: '🐱 Hewan lucu yang bersuara "Meong" adalah...', opts: ['Kucing', 'Bebek', 'Sapi', 'Ayam'], ans: 0, hint: 'Kucing suka bermain dan bersuara meong!' },
    { q: '🐄 Hewan yang menghasilkan susu segar dan bersuara "Mooo" adalah...', opts: ['Kambing', 'Sapi', 'Kuda', 'Kelinci'], ans: 1, hint: 'Sapi menghasilkan susu yang sehat untuk tulang kita.' },
    { q: '🐘 Hewan besar yang punya belalai panjang dan telinga lebar adalah...', opts: ['Jerapah', 'Harimau', 'Gajah', 'Zebra'], ans: 2, hint: 'Gajah memakai belalai panjangnya untuk minum air.' },
    { q: '🦆 Hewan yang suka berenang di kolam dan bersuara "Kwek-kwek" adalah...', opts: ['Bebek', 'Kucing', 'Burung Hantu', 'Kambing'], ans: 0, hint: 'Bebek punya kaki berselaput untuk berenang.' },
    { q: '🦒 Hewan yang lehernya paling panjang untuk makan daun tinggi adalah...', opts: ['Singa', 'Jerapah', 'Monyet', 'Gajah'], ans: 1, hint: 'Jerapah bisa menjangkau daun di puncak pohon.' },
    { q: '🐓 Hewan yang berkokok "Kukuruyuk" saat matahari terbit adalah...', opts: ['Bebek', 'Ayam Jantan', 'Kucing', 'Katak'], ans: 1, hint: 'Ayam jantan membangunkan kita di pagi hari.' },
    { q: '🐇 Hewan bertelinga panjang yang suka melompat dan makan wortel adalah...', opts: ['Kelinci', 'Kura-kura', 'Sapi', 'Ikan'], ans: 0, hint: 'Kelinci melompat lincah dan sangat suka wortel.' },
    { q: '🐟 Hewan yang hidup di dalam air dan berenang pakai sirip adalah...', opts: ['Burung', 'Kucing', 'Ikan', 'Kupu-kupu'], ans: 2, hint: 'Ikan bernapas di dalam air menggunakan insang.' },
    { q: '🦋 Serangga cantik bersayap warna-warni yang hinggap di bunga adalah...', opts: ['Semut', 'Kupu-kupu', 'Nyamuk', 'Lalat'], ans: 1, hint: 'Kupu-kupu berasal dari ulat lalu kepompong.' },
    { q: '🐵 Hewan pintar yang suka memanjat pohon dan makan pisang adalah...', opts: ['Monyet', 'Gajah', 'Ikan', 'Bebek'], ans: 0, hint: 'Monyet sangat lincah bergelantungan di dahan.' },
    { q: '🔴 Warna bendera Indonesia bagian atas adalah...', opts: ['Biru', 'Merah', 'Kuning', 'Hijau'], ans: 1, hint: 'Bendera Indonesia berwarna Merah di atas, Putih di bawah.' },
    { q: '🍌 Buah pisang yang sudah matang berwarna...', opts: ['Kuning', 'Ungu', 'Hitam', 'Biru'], ans: 0, hint: 'Pisang matang berwarna kuning cerah dan manis.' },
    { q: '🍃 Daun pohon yang segar di taman berwarna...', opts: ['Merah', 'Hijau', 'Cokelat', 'Oranye'], ans: 1, hint: 'Daun segar berwarna hijau.' },
    { q: '☀️ Bentuk matahari dan bola sepak adalah...', opts: ['Segitiga', 'Kotak', 'Lingkaran / Bulat', 'Bintang'], ans: 2, hint: 'Bola dan matahari berbentuk bulat / lingkaran.' },
    { q: '🍕 Satu potong pizza biasanya berbentuk...', opts: ['Segitiga', 'Lingkaran', 'Persegi Panjang', 'Oval'], ans: 0, hint: 'Potongan pizza punya 3 sisi lurus membentuk segitiga.' },
    { q: '📘 Buku tulis dan pintu kelas berbentuk...', opts: ['Bulat', 'Persegi Panjang', 'Segitiga', 'Bintang'], ans: 1, hint: 'Buku dan pintu punya 4 sudut siku-siku.' },
    { q: '🍎🍎 + 🍎 = Berapa jumlah semua buah apelnya?', opts: ['2 Apel', '3 Apel', '4 Apel', '5 Apel'], ans: 1, hint: 'Yuk hitung bersama: 1, 2, lalu tambah 1 jadi 3 apel!' },
    { q: '⭐⭐ + ⭐⭐ = Berapa jumlah semua bintangnya?', opts: ['3 Bintang', '4 Bintang', '5 Bintang', '6 Bintang'], ans: 1, hint: '2 bintang ditambah 2 bintang sama dengan 4 bintang.' },
    { q: '🎈🎈🎈 + 🎈🎈 = Berapa jumlah semua balonnya?', opts: ['4 Balon', '5 Balon', '6 Balon', '3 Balon'], ans: 1, hint: '3 balon ditambah 2 balon sama dengan 5 balon!' },
    { q: '🍓🍓🍓🍓 − 🍓 = Sisa berapa buah stroberinya?', opts: ['2 Stroberi', '3 Stroberi', '4 Stroberi', '1 Stroberi'], ans: 1, hint: '4 stroberi dimakan 1, sisanya 3 stroberi.' },
    { q: '🔢 Angka yang datang tepat sesudah angka 5 adalah...', opts: ['4', '6', '7', '8'], ans: 1, hint: 'Urutan berhitung: 1, 2, 3, 4, 5, lalu 6!' },
    { q: '🔤 Huruf pertama untuk kata "BOLA" adalah...', opts: ['A', 'B', 'C', 'D'], ans: 1, hint: 'B-O-L-A diawali huruf B!' },
    { q: '🔤 Huruf pertama untuk kata "APEL" adalah...', opts: ['A', 'E', 'I', 'O'], ans: 0, hint: 'A-P-E-L diawali huruf A!' },
    { q: '🧼 Sebelum makan, anak pintar harus mencuci...', opts: ['Sepatu', 'Tangan', 'Tas', 'Bantal'], ans: 1, hint: 'Cuci tangan pakai sabun supaya kuman hilang!' },
    { q: '🎁 Kalau diberi hadiah atau dibantu teman, kita mengucapkan...', opts: ['Terima kasih', 'Permisi', 'Sampai jumpa', 'Halo'], ans: 0, hint: 'Ucapkan "Terima kasih" sebagai tanda syukur dan sopan.' },
    { q: '🙏 Kalau tidak sengaja menjatuhkan pensil teman, kita mengucapkan...', opts: ['Selamat pagi', 'Maaf ya', 'Hore', 'Dadah'], ans: 1, hint: 'Anak hebat berani meminta maaf saat berbuat salah.' },
    { q: '🗑️ Bungkus jajanan yang sudah habis harus dibuang ke...', opts: ['Lantai', 'Kolong meja', 'Tempat sampah', 'Halaman'], ans: 2, hint: 'Buang sampah di tempatnya agar kelas bersih!' },
    { q: '🦷 Supaya gigi tetap putih dan tidak sakit, kita rajin...', opts: ['Makan permen terus', 'Gosok gigi', 'Minum es', 'Tidur larut'], ans: 1, hint: 'Gosok gigi pagi setelah sarapan dan malam sebelum tidur.' },
    { q: '🌧️ Saat langit mendung dan turun hujan, kita memakai...', opts: ['Kacamata hitam', 'Payung atau jas hujan', 'Topi pantai', 'Sandal tipis'], ans: 1, hint: 'Payung dan jas hujan melindungi kita agar tidak basah.' },
    { q: '🚗 Kendaraan yang berjalan di atas rel panjang adalah...', opts: ['Mobil', 'Kereta Api', 'Perahu', 'Pesawat'], ans: 1, hint: 'Kereta api berjalan di rel dan berbunyi tut-tut-tut!' }
  ];

  const IPAS_SD_30 = [
    { q: 'Dalam rantai makanan sawah, tumbuhan padi berperan sebagai...', opts: ['Produsen', 'Konsumen I', 'Konsumen II', 'Pengurai'], ans: 0, hint: 'Padi membuat makanannya sendiri lewat fotosintesis.' },
    { q: 'Hewan pemakan tumbuhan saja seperti sapi dan kambing disebut...', opts: ['Karnivora', 'Herbivora', 'Omnivora', 'Insektivora'], ans: 1, hint: 'Herbivora memakan daun, rumput, atau buah.' },
    { q: 'Hubungan lebah dan bunga yang saling menguntungkan adalah simbiosis...', opts: ['Parasitisme', 'Komensalisme', 'Mutualisme', 'Kompetisi'], ans: 2, hint: 'Keduanya sama-sama memperoleh keuntungan.' },
    { q: 'Jamur dan bakteri pengurai sisa makhluk hidup disebut...', opts: ['Predator', 'Produsen', 'Dekomposer', 'Herbivora'], ans: 2, hint: 'Mengubah sisa organik menjadi zat hara tanah.' },
    { q: 'Proses tumbuhan hijau membuat makanan dengan cahaya matahari disebut...', opts: ['Respirasi', 'Fotosintesis', 'Evaporasi', 'Adaptasi'], ans: 1, hint: 'Memerlukan air, CO2, klorofil, dan cahaya.' },
    { q: 'Zat hijau daun yang berfungsi menangkap cahaya matahari bernama...', opts: ['Stomata', 'Klorofil', 'Xilem', 'Floem'], ans: 1, hint: 'Klorofil memberi warna hijau pada daun.' },
    { q: 'Bagian tumbuhan yang menyerap air dan mineral dari tanah adalah...', opts: ['Batang', 'Daun', 'Akar', 'Bunga'], ans: 2, hint: 'Akar juga menopang tumbuhan agar kokoh.' },
    { q: 'Contoh hubungan simbiosis parasitisme (satu untung, satu rugi) adalah...', opts: ['Kerbau dan jalak', 'Ikan remora dan hiu', 'Benalu dan pohon mangga', 'Lebah dan bunga'], ans: 2, hint: 'Benalu menyerap sari makanan dari inangnya.' },
    { q: 'Hubungan ikan remora dan ikan hiu termasuk simbiosis...', opts: ['Mutualisme', 'Komensalisme', 'Parasitisme', 'Predasi'], ans: 1, hint: 'Remora terlindungi, hiu tidak dirugikan.' },
    { q: 'Jika populasi ular sawah menurun drastis, maka jumlah tikus akan...', opts: ['Menurun', 'Meningkat pesat', 'Tetap stabil', 'Punah'], ans: 1, hint: 'Pemangsa alami tikus berkurang.' },
    { q: 'Hewan yang memakan daging maupun tumbuhan seperti ayam disebut...', opts: ['Herbivora', 'Karnivora', 'Omnivora', 'Detritivora'], ans: 2, hint: 'Omni berarti segala/semua.' },
    { q: 'Perubahan wujud benda dari cair menjadi gas disebut...', opts: ['Mencair', 'Membeku', 'Menguap', 'Menyublim'], ans: 2, hint: 'Contohnya air mendidih menjadi uap.' },
    { q: 'Kapur barus di dalam lemari makin lama mengecil karena mengalami...', opts: ['Mengembun', 'Menyublim', 'Mengkristal', 'Mencair'], ans: 1, hint: 'Padat langsung berubah menjadi gas.' },
    { q: 'Titik-titik air di bagian luar gelas berisi es terjadi karena proses...', opts: ['Menguap', 'Mengembun', 'Membeku', 'Menyublim'], ans: 1, hint: 'Uap air di udara mendingin menjadi cair.' },
    { q: 'Tahapan siklus air saat air laut naik menjadi uap karena panas matahari disebut...', opts: ['Kondensasi', 'Presipitasi', 'Evaporasi', 'Infiltrasi'], ans: 2, hint: 'Evaporasi adalah penguapan air.' },
    { q: 'Perpindahan panas melalui zat perantara tanpa diikuti perpindahan zatnya disebut...', opts: ['Konduksi', 'Konveksi', 'Radiasi', 'Isolasi'], ans: 0, hint: 'Contohnya ujung sendok logam ikut panas.' },
    { q: 'Panas matahari sampai ke bumi melalui ruang hampa dengan cara...', opts: ['Konduksi', 'Konveksi', 'Radiasi', 'Resonansi'], ans: 2, hint: 'Radiasi tidak memerlukan zat perantara.' },
    { q: 'Benda yang menghantarkan panas dengan baik seperti besi dan aluminium disebut...', opts: ['Isolator', 'Konduktor', 'Resistor', 'Reflektor'], ans: 1, hint: 'Dipakai untuk panci dan wajan.' },
    { q: 'Alat pernapasan utama pada ikan adalah...', opts: ['Paru-paru', 'Trakea', 'Insang', 'Kulit'], ans: 2, hint: 'Menyaring oksigen terlarut di air.' },
    { q: 'Serangga seperti belalang dan kupu-kupu bernapas menggunakan...', opts: ['Insang', 'Trakea', 'Paru-paru', 'Pundi udara'], ans: 1, hint: 'Saluran halus di sisi tubuh serangga.' },
    { q: 'Urutan metamorfosis sempurna pada kupu-kupu yang benar adalah...', opts: ['Telur → Ulat → Kepompong → Kupu-kupu', 'Telur → Nimfa → Kupu-kupu', 'Ulat → Telur → Kepompong → Kupu-kupu', 'Telur → Kepompong → Ulat → Kupu-kupu'], ans: 0, hint: 'Memiliki 4 tahap jelas termasuk kepompong.' },
    { q: 'Hewan berikut yang mengalami metamorfosis tidak sempurna adalah...', opts: ['Nyamuk', 'Katak', 'Belalang', 'Lalat'], ans: 2, hint: 'Belalang tidak melewati fase kepompong.' },
    { q: 'Planet terbesar dalam tata surya kita adalah...', opts: ['Saturnus', 'Jupiter', 'Neptunus', 'Mars'], ans: 1, hint: 'Planet gas raksasa urutan ke-5 dari matahari.' },
    { q: 'Planet yang dijuluki "Planet Merah" adalah...', opts: ['Venus', 'Merkurius', 'Mars', 'Uranus'], ans: 2, hint: 'Permukaannya kaya oksida besi.' },
    { q: 'Terjadinya siang dan malam di bumi disebabkan oleh...', opts: ['Revolusi bumi', 'Rotasi bumi', 'Revolusi bulan', 'Gerhana matahari'], ans: 1, hint: 'Bumi berputar pada porosnya selama 24 jam.' },
    { q: 'Pergantian musim di belahan bumi disebabkan oleh...', opts: ['Rotasi bumi', 'Revolusi bumi mengelilingi matahari', 'Pasang surut laut', 'Rotasi bulan'], ans: 1, hint: 'Membutuhkan waktu 365,25 hari.' },
    { q: 'Gaya yang menyebabkan buah apel jatuh ke bawah menuju tanah adalah gaya...', opts: ['Gesek', 'Magnet', 'Gravitasi', 'Pegas'], ans: 2, hint: 'Gaya tarik bumi terhadap benda.' },
    { q: 'Permukaan ban mobil dibuat beralur untuk memperbesar gaya...', opts: ['Gravitasi', 'Gesek', 'Listrik', 'Otot'], ans: 1, hint: 'Supaya kendaraan tidak mudah tergelincir.' },
    { q: 'Sumber energi alternatif dari panas dalam perut bumi disebut...', opts: ['Biomassa', 'Geotermal', 'Hidro', 'Surya'], ans: 1, hint: 'Geo = bumi, termal = panas.' },
    { q: 'Bagian telinga yang berfungsi menangkap gelombang suara dari luar adalah...', opts: ['Rumah siput', 'Daun telinga', 'Tulang sanggurdi', 'Saluran Eustachius'], ans: 1, hint: 'Terletak di bagian telinga luar.' }
  ];

  const PPKN_BHS_SD_30 = [
    { q: 'Lambang sila pertama Pancasila adalah...', opts: ['Rantai Emas', 'Bintang Emas', 'Pohon Beringin', 'Kepala Banteng'], ans: 1, hint: 'Ketuhanan Yang Maha Esa.' },
    { q: 'Lambang sila kedua Pancasila ("Kemanusiaan yang Adil dan Beradab") adalah...', opts: ['Bintang', 'Rantai Emas', 'Padi dan Kapas', 'Pohon Beringin'], ans: 1, hint: 'Mata rantai persegi dan bulat saling berkaitan.' },
    { q: 'Lambang sila ketiga Pancasila ("Persatuan Indonesia") adalah...', opts: ['Pohon Beringin', 'Kepala Banteng', 'Padi dan Kapas', 'Rantai Emas'], ans: 0, hint: 'Pohon besar tempat berteduh bersama.' },
    { q: 'Bermusyawarah memilih ketua kelas sesuai pengamalan Pancasila sila ke-...', opts: ['Sila ke-2', 'Sila ke-3', 'Sila ke-4', 'Sila ke-5'], ans: 2, hint: 'Lambangnya Kepala Banteng.' },
    { q: 'Lambang sila kelima Pancasila adalah...', opts: ['Bintang', 'Padi dan Kapas', 'Rantai Emas', 'Pohon Beringin'], ans: 1, hint: 'Melambangkan pangan dan sandang.' },
    { q: 'Arti semboyan "Bhinneka Tunggal Ika" adalah...', opts: ['Bersatu kita teguh', 'Berbeda-beda tetapi tetap satu jua', 'Maju terus pantang mundur', 'Cinta tanah air'], ans: 1, hint: 'Diambil dari Kitab Sutasoma.' },
    { q: 'Hari Kemerdekaan Republik Indonesia diperingati setiap tanggal...', opts: ['1 Juni', '17 Agustus', '28 Oktober', '10 November'], ans: 1, hint: 'Proklamasi tahun 1945.' },
    { q: 'Hari Sumpah Pemuda diperingati setiap tanggal...', opts: ['20 Mei', '17 Agustus', '28 Oktober', '2 Mei'], ans: 2, hint: 'Sumpah Pemuda tahun 1928.' },
    { q: 'Rumah adat "Rumah Gadang" berasal dari provinsi...', opts: ['Sumatera Barat', 'Jawa Tengah', 'Sulawesi Selatan', 'Bali'], ans: 0, hint: 'Khas suku Minangkabau.' },
    { q: 'Tari Kecak adalah kesenian tradisional terkenal dari daerah...', opts: ['Yogyakarta', 'Aceh', 'Bali', 'Papua'], ans: 2, hint: 'Pulau Dewata.' },
    { q: 'Lagu kebangsaan "Indonesia Raya" diciptakan oleh...', opts: ['Ismail Marzuki', 'W.R. Supratman', 'Ibu Sud', 'H. Mutahar'], ans: 1, hint: 'Wage Rudolf Supratman.' },
    { q: 'Sikap menghargai perbedaan agama dan budaya disebut...', opts: ['Egois', 'Toleransi', 'Individualisme', 'Kompetisi'], ans: 1, hint: 'Kunci kerukunan bangsa.' },
    { q: 'Sesuatu yang mutlak menjadi milik kita sejak lahir disebut...', opts: ['Kewajiban', 'Hak', 'Aturan', 'Sanksi'], ans: 1, hint: 'Contohnya hak mendapat pendidikan.' },
    { q: 'Melaksanakan piket kelas sesuai jadwal merupakan contoh...', opts: ['Hak siswa', 'Kewajiban siswa', 'Hadiah siswa', 'Hobi siswa'], ans: 1, hint: 'Harus dikerjakan dengan tanggung jawab.' },
    { q: 'Sinonim (persamaan kata) dari kata "rajin" adalah...', opts: ['Malas', 'Giat', 'Lambat', 'Lelah'], ans: 1, hint: 'Giat belajar = rajin belajar.' },
    { q: 'Antonim (lawan kata) dari kata "hemat" adalah...', opts: ['Irit', 'Boros', 'Cermat', 'Teliti'], ans: 1, hint: 'Boros berarti membelanjakan berlebihan.' },
    { q: 'Kalimat yang berisi gagasan utama dalam suatu paragraf disebut...', opts: ['Kalimat penjelas', 'Kalimat utama', 'Kalimat tanya', 'Kalimat perintah'], ans: 1, hint: 'Menjadi inti pembahasan paragraf.' },
    { q: 'Tanda baca yang tepat untuk mengakhiri kalimat tanya adalah...', opts: ['Tanda titik (.)', 'Tanda seru (!)', 'Tanda tanya (?)', 'Tanda koma (,)'], ans: 2, hint: 'Dipakai setelah kata tanya.' },
    { q: 'Kata "di" pada kalimat "Buku itu diletakkan di meja" berfungsi sebagai...', opts: ['Awalan kata kerja', 'Kata depan tempat', 'Kata sambung', 'Kata sifat'], ans: 1, hint: 'Ditulis terpisah karena menunjukkan tempat.' },
    { q: 'Tokoh yang berwatak baik dalam sebuah cerita disebut tokoh...', opts: ['Antagonis', 'Protagonis', 'Figuran', 'Narator'], ans: 1, hint: 'Protagonis adalah tokoh berwatak positif.' },
    { q: 'Pesan moral yang ingin disampaikan pengarang dalam cerita disebut...', opts: ['Alur', 'Latar', 'Amanat', 'Tema'], ans: 2, hint: 'Pelajaran baik yang bisa dipetik.' },
    { q: 'Penggunaan huruf kapital yang paling tepat terdapat pada kalimat...', opts: ['ibu pergi ke pasar bandung.', 'Ibu pergi ke Pasar Bandung.', 'Ibu Pergi Ke pasar bandung.', 'ibu Pergi ke Pasar Bandung.'], ans: 1, hint: 'Kapital di awal kalimat dan nama tempat.' },
    { q: 'Kata baku yang benar menurut KBBI adalah...', opts: ['Apotik', 'Apotek', 'Aktifitas', 'Praktek'], ans: 1, hint: 'Baku: apotek, aktivitas, praktik.' },
    { q: 'Penulisan kata baku menurut KBBI untuk bukti pembayaran adalah...', opts: ['Kwitansi', 'Kuitansi', 'Kwitasi', 'Kuwitansi'], ans: 1, hint: 'Sesuai KBBI baku: Kuitansi.' },
    { q: 'Arti ungkapan "buah tangan" adalah...', opts: ['Hasil karya', 'Oleh-oleh', 'Anak kandung', 'Makanan manis'], ans: 1, hint: 'Ayah membawa buah tangan dari Surabaya.' },
    { q: 'Arti ungkapan "rendah hati" adalah...', opts: ['Minder', 'Tidak sombong', 'Pemarah', 'Suka pamer'], ans: 1, hint: 'Berbeda dengan rendah diri (minder).' },
    { q: 'Puisi lama 4 baris bersajak a-b-a-b disebut...', opts: ['Gurindam', 'Pantun', 'Syair', 'Puisi bebas'], ans: 1, hint: 'Baris 1-2 sampiran, baris 3-4 isi.' },
    { q: 'Baris pertama dan kedua pada pantun disebut...', opts: ['Isi', 'Sampiran', 'Bait', 'Rima'], ans: 1, hint: 'Pengantar bunyi sebelum isi pantun.' },
    { q: 'Alat musik tradisional "Angklung" berasal dari provinsi...', opts: ['Jawa Barat', 'Jawa Timur', 'Sumatera Utara', 'Kalimantan Barat'], ans: 0, hint: 'Terbuat dari bambu, diakui UNESCO.' },
    { q: 'Bapak Pendidikan Nasional Indonesia adalah...', opts: ['Ki Hajar Dewantara', 'Moh. Hatta', 'Jenderal Sudirman', 'R.A. Kartini'], ans: 0, hint: 'Semboyan: Ing Ngarso Sung Tulodo.' }
  ];

  const ENGLISH_30 = [
    { q: 'What is the English word for "Semangka"?', opts: ['Pineapple', 'Watermelon', 'Strawberry', 'Avocado'], ans: 1, hint: 'Water + Melon.' },
    { q: 'How do you say "Selamat Pagi" in English?', opts: ['Good Night', 'Good Evening', 'Good Morning', 'Good Afternoon'], ans: 2, hint: 'Morning = pagi.' },
    { q: 'A person who teaches students at school is a...', opts: ['Doctor', 'Teacher', 'Driver', 'Farmer'], ans: 1, hint: 'Teach = mengajar.' },
    { q: 'What does "Butterfly" mean in Bahasa Indonesia?', opts: ['Capung', 'Lebah', 'Kupu-kupu', 'Semut'], ans: 2, hint: 'Serangga bersayap warna-warni.' },
    { q: '"She ___ to school every day." Choose the correct verb.', opts: ['go', 'goes', 'going', 'gone'], ans: 1, hint: 'Simple Present untuk He/She/It ditambah -es.' },
    { q: 'What is the opposite (lawan kata) of "Big"?', opts: ['Tall', 'Small', 'Long', 'Fast'], ans: 1, hint: 'Big = besar, Small = kecil.' },
    { q: 'What is the opposite of "Hot"?', opts: ['Warm', 'Cold', 'Dry', 'Bright'], ans: 1, hint: 'Hot = panas, Cold = dingin.' },
    { q: 'How do you write the number 15 in English?', opts: ['Fifty', 'Fifteen', 'Five', 'Fourteen'], ans: 1, hint: 'Belasan diakhiri -teen.' },
    { q: 'How do you write the number 40 in English?', opts: ['Fourty', 'Forty', 'Fourteen', 'Four'], ans: 1, hint: 'Ejaan baku tanpa huruf u: Forty.' },
    { q: '"I have two ___." Choose the correct plural noun.', opts: ['book', 'books', 'bookes', 'booking'], ans: 1, hint: 'Jamak reguler ditambah -s.' },
    { q: 'The plural form of "Child" (anak) is...', opts: ['Childs', 'Childes', 'Children', 'Childrens'], ans: 2, hint: 'Irregular plural: Child → Children.' },
    { q: 'Which day comes after Wednesday?', opts: ['Tuesday', 'Thursday', 'Friday', 'Monday'], ans: 1, hint: 'Rabu → Kamis (Thursday).' },
    { q: 'Which month comes before October?', opts: ['August', 'September', 'November', 'December'], ans: 1, hint: 'Bulan ke-9.' },
    { q: '"Thank you very much!" — Polite response:', opts: ['You are welcome', 'I am fine', 'See you', 'Excuse me'], ans: 0, hint: 'Artinya: Sama-sama.' },
    { q: 'A place where we borrow and read books is a...', opts: ['Hospital', 'Library', 'Kitchen', 'Market'], ans: 1, hint: 'Perpustakaan = Library.' },
    { q: 'Where do we buy medicine when we are sick?', opts: ['Bakery', 'Pharmacy', 'Station', 'Cinema'], ans: 1, hint: 'Apotek = Pharmacy.' },
    { q: '"They ___ playing football right now."', opts: ['is', 'am', 'are', 'was'], ans: 2, hint: 'Subjek They memakai are.' },
    { q: '"Yesterday, I ___ fried rice for dinner."', opts: ['eat', 'eats', 'ate', 'eating'], ans: 2, hint: 'Past tense dari eat adalah ate.' },
    { q: 'What color do you get when you mix Blue and Yellow?', opts: ['Purple', 'Orange', 'Green', 'Brown'], ans: 2, hint: 'Biru + Kuning = Hijau (Green).' },
    { q: 'Which animal is known as "The King of the Jungle"?', opts: ['Elephant', 'Lion', 'Rabbit', 'Zebra'], ans: 1, hint: 'Singa = Lion.' },
    { q: '"My mother\'s sister is my..."', opts: ['Uncle', 'Aunt', 'Cousin', 'Grandmother'], ans: 1, hint: 'Bibi / Tante = Aunt.' },
    { q: '"My father\'s brother is my..."', opts: ['Uncle', 'Nephew', 'Brother', 'Grandfather'], ans: 0, hint: 'Paman / Om = Uncle.' },
    { q: 'What do you use to cut paper?', opts: ['Ruler', 'Eraser', 'Scissors', 'Pencil'], ans: 2, hint: 'Gunting = Scissors.' },
    { q: 'What do you wear on your feet before shoes?', opts: ['Hat', 'Gloves', 'Socks', 'Belt'], ans: 2, hint: 'Kaos kaki = Socks.' },
    { q: '"___ is your name?" Choose the right WH-word.', opts: ['Who', 'What', 'Where', 'When'], ans: 1, hint: 'What is your name?' },
    { q: '"___ do you live?" Choose the right WH-word.', opts: ['When', 'Where', 'Why', 'Which'], ans: 1, hint: 'Menanyakan tempat tinggal = Where.' },
    { q: 'Synonym of "Happy" is...', opts: ['Sad', 'Angry', 'Glad', 'Tired'], ans: 2, hint: 'Glad = senang/bahagia.' },
    { q: 'What does "Delicious" mean?', opts: ['Pahit', 'Pedas', 'Lezat / Enak', 'Asin'], ans: 2, hint: 'Dipakai untuk memuji makanan.' },
    { q: '"Please ___ the door, it is raining outside."', opts: ['close', 'eat', 'drink', 'jump'], ans: 0, hint: 'Close = tutup.' },
    { q: 'What time is "Half past seven"?', opts: ['07.15', '07.30', '06.30', '07.45'], ans: 1, hint: 'Half past = lewat 30 menit.' }
  ];

  const SMP_IPA_IPS_30 = [
    { q: 'Satuan Internasional (SI) untuk besaran massa adalah...', opts: ['Gram', 'Kilogram', 'Newton', 'Meter'], ans: 1, hint: '7 besaran pokok: massa = kilogram (kg).' },
    { q: 'Alat ukur yang paling teliti untuk mengukur diameter kawat tipis adalah...', opts: ['Mistar', 'Meteran', 'Mikrometer sekrup', 'Neraca pegas'], ans: 2, hint: 'Ketelitian mikrometer sekrup mencapai 0,01 mm.' },
    { q: 'Rumus kecepatan rata-rata (v) dalam Fisika adalah...', opts: ['v = s × t', 'v = s / t', 'v = t / s', 'v = m × a'], ans: 1, hint: 'Jarak (s) dibagi waktu (t).' },
    { q: 'Hukum II Newton dirumuskan secara matematis sebagai...', opts: ['F = m / a', 'F = m × a', 'F = v / t', 'W = F × s'], ans: 1, hint: 'Gaya = massa × percepatan.' },
    { q: 'Organel sel yang berfungsi sebagai pusat penghasil energi adalah...', opts: ['Ribosom', 'Mitokondria', 'Vakuola', 'Lisosom'], ans: 1, hint: 'Dijuluki powerhouse of the cell.' },
    { q: 'Bagian sel yang hanya dimiliki sel tumbuhan dan tidak dimiliki sel hewan adalah...', opts: ['Membran sel', 'Inti sel', 'Dinding sel & Kloroplas', 'Sitoplasma'], ans: 2, hint: 'Membuat tumbuhan kaku dan bisa fotosintesis.' },
    { q: 'Enzim ptialin di rongga mulut mengubah amilum menjadi...', opts: ['Asam amino', 'Maltosa / Glukosa', 'Asam lemak', 'Pepton'], ans: 1, hint: 'Nasi terasa manis jika dikunyah lama.' },
    { q: 'Pembuluh darah yang mengalirkan darah keluar dari jantung disebut...', opts: ['Vena', 'Arteri (Nadi)', 'Kapiler', 'Limfa'], ans: 1, hint: 'Denyutnya terasa kuat di pergelangan tangan.' },
    { q: 'Larutan yang mengubah kertas lakmus biru menjadi merah bersifat...', opts: ['Basa', 'Asam', 'Netral', 'Garam'], ans: 1, hint: 'Asam → merah; Basa → biru.' },
    { q: 'Nilai pH untuk air murni yang bersifat netral adalah...', opts: ['1', '5', '7', '14'], ans: 2, hint: 'pH < 7 asam, pH = 7 netral, pH > 7 basa.' },
    { q: 'Lambang kimia untuk unsur Natrium (Sodium) adalah...', opts: ['N', 'Na', 'Nt', 'Nm'], ans: 1, hint: 'Garam dapur = NaCl.' },
    { q: 'Perubahan zat yang menghasilkan zat baru seperti kayu dibakar disebut perubahan...', opts: ['Fisika', 'Kimia', 'Wujud', 'Bentuk'], ans: 1, hint: 'Tidak mudah kembali ke wujud semula.' },
    { q: 'Bunyi tidak dapat merambat melalui...', opts: ['Zat padat', 'Zat cair', 'Udara', 'Ruang hampa'], ans: 3, hint: 'Bunyi membutuhkan medium perambatan.' },
    { q: 'Hukum Ohm menyatakan hubungan tegangan (V), arus (I), dan hambatan (R) yaitu...', opts: ['V = I × R', 'V = I / R', 'I = V × R', 'R = V × I'], ans: 0, hint: 'Satuan hambatan adalah Ohm.' },
    { q: 'Pemasangan lampu di rumah umumnya dirangkai secara...', opts: ['Seri', 'Paralel', 'Campuran seri', 'Terbuka'], ans: 1, hint: 'Jika 1 lampu mati, lampu lain tetap menyala.' },
    { q: 'Letak astronomis Indonesia berada pada...', opts: ['6° LU – 11° LS dan 95° BT – 141° BT', '6° LS – 11° LU dan 95° BB – 141° BB', '10° LU – 20° LS dan 90° BT – 150° BT', '0° – 15° LS dan 100° BT – 140° BT'], ans: 0, hint: 'Indonesia beriklim tropis & 3 zona waktu.' },
    { q: 'Dua samudra yang mengapit wilayah Indonesia adalah...', opts: ['Atlantik & Hindia', 'Hindia & Pasifik', 'Arktik & Pasifik', 'Atlantik & Pasifik'], ans: 1, hint: 'Letak geografis silang dunia.' },
    { q: 'Garis khayal yang memisahkan fauna tipe Asiatis dan Peralihan adalah garis...', opts: ['Weber', 'Wallace', 'Khatulistiwa', 'Meridian'], ans: 1, hint: 'Wallace di barat antara Kalimantan dan Sulawesi.' },
    { q: 'Kerajaan Hindu tertua di Indonesia yang terletak di Kalimantan Timur adalah...', opts: ['Tarumanegara', 'Kutai', 'Majapahit', 'Sriwijaya'], ans: 1, hint: 'Peninggalannya Prasasti Yupa.' },
    { q: 'Kerajaan maritim Buddha terbesar di Nusantara yang berpusat di Sumatera adalah...', opts: ['Mataram Kuno', 'Singasari', 'Sriwijaya', 'Samudra Pasai'], ans: 2, hint: 'Jaya di jalur pelayaran Selat Malaka.' },
    { q: 'Patih Kerajaan Majapahit yang mengucapkan Sumpah Palapa adalah...', opts: ['Ken Arok', 'Gajah Mada', 'Hayam Wuruk', 'Raden Wijaya'], ans: 1, hint: 'Bertekad menyatukan Nusantara.' },
    { q: 'Organisasi pergerakan nasional modern pertama berdiri 20 Mei 1908 adalah...', opts: ['Sarekat Islam', 'Budi Utomo', 'Indische Partij', 'PNI'], ans: 1, hint: 'Diperingati sebagai Hari Kebangkitan Nasional.' },
    { q: 'Teks Proklamasi Kemerdekaan Indonesia diketik oleh...', opts: ['Ahmad Soebardjo', 'Sayuti Melik', 'B.M. Diah', 'Sukarni'], ans: 1, hint: 'Konsep ditulis tangan Bung Karno.' },
    { q: 'Menurut hukum permintaan, jika harga barang naik maka jumlah yang diminta...', opts: ['Ikut naik', 'Cenderung turun', 'Tetap tak berubah', 'Tak terbatas'], ans: 1, hint: 'Dengan asumsi ceteris paribus.' },
    { q: 'Kegiatan menyalurkan barang dari produsen ke konsumen disebut...', opts: ['Produksi', 'Distribusi', 'Konsumsi', 'Investasi'], ans: 1, hint: 'Pelakunya disebut distributor.' },
    { q: 'ASEAN didirikan pada 8 Agustus 1967 melalui...', opts: ['Deklarasi Djuanda', 'Deklarasi Bangkok', 'Konferensi Asia Afrika', 'Perjanjian Linggarjati'], ans: 1, hint: 'Ditandatangani 5 negara pendiri.' },
    { q: 'Benua terluas di permukaan bumi adalah Benua...', opts: ['Afrika', 'Amerika', 'Asia', 'Eropa'], ans: 2, hint: 'Mencakup hampir 30% daratan bumi.' },
    { q: 'Proses interaksi sosial yang mengarah pada persatuan disebut proses...', opts: ['Disosiatif', 'Asosiatif', 'Konfliktual', 'Kompetitif'], ans: 1, hint: 'Lawan dari disosiatif.' },
    { q: 'Perpindahan penduduk dari desa ke kota disebut...', opts: ['Transmigrasi', 'Urbanisasi', 'Imigrasi', 'Emigrasi'], ans: 1, hint: 'Urban = perkotaan.' },
    { q: 'Badan usaha berasas kekeluargaan sesuai UUD 1945 pasal 33 adalah...', opts: ['Perseroan Terbatas', 'Koperasi', 'Firma', 'CV'], ans: 1, hint: 'Bapak Koperasi Indonesia: Bung Hatta.' }
  ];

  function generateMathSet(jenjang, topik, count = 30) {
    const isSMP = jenjang.includes('SMP');
    const isSMA = jenjang.includes('SMA');
    const lower = (topik || '').toLowerCase();
    const out = [];
    const seen = new Set();

    let attempts = 0;
    while (out.length < count && attempts < 360) {
      attempts++;
      let q = '', correct = 0, hint = '';

      if (isSMA) {
        const kind = out.length % 4;
        if (kind === 0) {
          const x = 2 + Math.floor(Math.random() * 11);
          const a = 2 + Math.floor(Math.random() * 6);
          const b = 3 + Math.floor(Math.random() * 15);
          const c = a * x + b;
          q = `Tentukan nilai x yang memenuhi persamaan ${a}x + ${b} = ${c}.`;
          correct = x;
          hint = `${a}x = ${c - b}, maka x = ${x}.`;
        } else if (kind === 1) {
          const a = 2 + Math.floor(Math.random() * 8);
          const b = 2 + Math.floor(Math.random() * 6);
          const n = 5 + Math.floor(Math.random() * 8);
          correct = a + (n - 1) * b;
          q = `Barisan aritmatika memiliki suku pertama ${a} dan beda ${b}. Suku ke-${n} adalah...`;
          hint = `Un = ${a} + ${n - 1}×${b} = ${correct}.`;
        } else if (kind === 2) {
          const base = 2 + Math.floor(Math.random() * 5);
          const p = 2 + Math.floor(Math.random() * 3);
          const add = 5 + Math.floor(Math.random() * 20);
          correct = Math.pow(base, p) + add;
          q = `Hasil dari ${base}^${p} + ${add} adalah...`;
          hint = `${base}^${p} = ${Math.pow(base, p)}, lalu ditambah ${add} = ${correct}.`;
        } else {
          const price = (2 + Math.floor(Math.random() * 8)) * 50000;
          const disc = [10, 20, 25, 30][Math.floor(Math.random() * 4)];
          correct = price - (price * disc) / 100;
          q = `Barang seharga Rp ${price.toLocaleString('id-ID')} didiskon ${disc}%. Harga setelah diskon adalah...`;
          hint = `Potongan ${disc}% = Rp ${((price * disc) / 100).toLocaleString('id-ID')}.`;
        }
      } else if (isSMP) {
        const kind = out.length % 4;
        if (kind === 0) {
          const a = -(5 + Math.floor(Math.random() * 25));
          const b = 8 + Math.floor(Math.random() * 30);
          correct = a + b;
          q = `Hasil operasi bilangan bulat (${a}) + ${b} adalah...`;
          hint = `Penjumlahan bilangan negatif dan positif.`;
        } else if (kind === 1) {
          const x = 2 + Math.floor(Math.random() * 9);
          const a = 2 + Math.floor(Math.random() * 5);
          const b = 1 + Math.floor(Math.random() * 10);
          correct = x;
          q = `Jika ${a}x − ${b} = ${a * x - b}, maka nilai x adalah...`;
          hint = `${a}x = ${a * x}, jadi x = ${x}.`;
        } else if (kind === 2) {
          const alas = (2 + Math.floor(Math.random() * 9)) * 2;
          const tinggi = 3 + Math.floor(Math.random() * 10);
          correct = (alas * tinggi) / 2;
          q = `Luas segitiga dengan alas ${alas} cm dan tinggi ${tinggi} cm adalah... cm²`;
          hint = `Luas = ½ × ${alas} × ${tinggi} = ${correct}.`;
        } else {
          const a = 3 + Math.floor(Math.random() * 9);
          const b = 2 + Math.floor(Math.random() * 8);
          const c = 5 + Math.floor(Math.random() * 20);
          correct = a * b + c;
          q = `Hasil dari ${c} + ${a} × ${b} adalah...`;
          hint = `Dahulukan perkalian: ${a} × ${b} = ${a * b}, lalu tambah ${c}.`;
        }
      } else {
        const wantsMul = lower.includes('kali');
        const wantsDiv = lower.includes('bagi');
        const wantsAdd = lower.includes('tambah') || lower.includes('jumlah');
        const wantsPerim = lower.includes('keliling') || lower.includes('bangun');
        const modes = [];
        if (wantsMul) modes.push(0);
        if (wantsDiv) modes.push(1);
        if (wantsAdd) modes.push(2);
        if (wantsPerim) modes.push(3);
        const active = modes.length ? modes : [0, 1, 2, 3];
        const mode = active[out.length % active.length];

        if (mode === 0) {
          const a = 2 + Math.floor(Math.random() * 9);
          const b = 2 + Math.floor(Math.random() * 9);
          correct = a * b;
          q = `Berapakah hasil dari ${a} × ${b} ?`;
          hint = `Konsep perkalian SD: ${b} dijumlahkan sebanyak ${a} kali = ${correct}.`;
        } else if (mode === 1) {
          const b = 2 + Math.floor(Math.random() * 8);
          const ans = 2 + Math.floor(Math.random() * 10);
          const a = b * ans;
          correct = ans;
          q = `Berapakah hasil pembagian ${a} ÷ ${b} ?`;
          hint = `Karena ${b} × ${ans} = ${a}.`;
        } else if (mode === 2) {
          const a = 15 + Math.floor(Math.random() * 75);
          const b = 12 + Math.floor(Math.random() * 65);
          correct = a + b;
          q = `Hasil penjumlahan dari ${a} + ${b} adalah...`;
          hint = `Jumlahkan satuan dulu, lalu puluhan.`;
        } else {
          const s = 3 + Math.floor(Math.random() * 14);
          correct = s * 4;
          q = `Keliling bangun persegi dengan panjang sisi ${s} cm adalah... cm`;
          hint = `Keliling persegi = 4 × ${s} = ${correct} cm.`;
        }
      }

      if (seen.has(q)) continue;
      seen.add(q);

      const isRp = q.includes('Rp ');
      const allowNeg = isSMP && correct < 0;
      const step = isRp ? 25000 : (Math.abs(correct) > 40 ? 5 : 1);
      const set = new Set([correct]);
      let guard = 0;
      while (set.size < 4 && guard < 80) {
        guard++;
        const offset = (1 + Math.floor(Math.random() * 5)) * step * (Math.random() < 0.5 ? 1 : -1);
        let cand = correct + offset;
        if (isRp) cand = Math.max(25000, cand);
        else if (!allowNeg) cand = Math.max(1, cand);
        if (cand !== correct) set.add(cand);
      }
      const opts = Array.from(set).sort(() => Math.random() - 0.5).map(v => isRp ? `Rp ${v.toLocaleString('id-ID')}` : String(v));
      const correctStr = isRp ? `Rp ${correct.toLocaleString('id-ID')}` : String(correct);
      out.push({ q, opts, ans: opts.indexOf(correctStr), hint });
    }
    return out;
  }

  /* ==================== DEDICATED TOPIC-EXACT PROCEDURAL ENGINES (KALKULUS, PYTHAGORAS, STATISTIKA, PECAHAN, ALJABAR) ==================== */
  function buildNumOpts(correct, allowNeg = true, stepOverride = null) {
    const step = stepOverride || (Math.abs(correct) > 35 ? 2 : 1);
    const set = new Set([correct]);
    let g = 0;
    while (set.size < 4 && g < 80) {
      g++;
      const delta = (1 + Math.floor(Math.random() * 5)) * step * (Math.random() < 0.5 ? 1 : -1);
      const cand = allowNeg ? correct + delta : Math.max(1, correct + delta);
      if (cand !== correct) set.add(cand);
    }
    const opts = Array.from(set).sort(() => Math.random() - 0.5).map(String);
    return { opts, ans: opts.indexOf(String(correct)) };
  }

  function shuffleUniqueOpts(correctStr, wrongs) {
    const set = new Set([correctStr]);
    for (const w of wrongs) {
      if (set.size >= 4) break;
      if (w && w !== correctStr) set.add(w);
    }
    let k = 1;
    while (set.size < 4) { set.add(`${correctStr} + ${k++}`); }
    const opts = Array.from(set).sort(() => Math.random() - 0.5);
    return { opts, ans: opts.indexOf(correctStr) };
  }

  function generateCalculusSet(topik, count = 30) {
    const t = (topik || '').toLowerCase();
    const wantsLimit = t.includes('limit');
    const wantsDeriv = t.includes('turunan') || t.includes('diferensial') || t.includes('gradien');
    const wantsInteg = t.includes('integral');
    const modes = [];
    if (wantsLimit) modes.push(0, 1);
    if (wantsDeriv) modes.push(2, 3);
    if (wantsInteg) modes.push(4, 5);
    const active = modes.length ? modes : [0, 1, 2, 3, 4, 5];

    const out = [];
    const seen = new Set();
    let tries = 0;

    while (out.length < count && tries < 500) {
      tries++;
      const mode = active[out.length % active.length];
      let item = null;

      if (mode === 0) {
        // Limit substitusi langsung polinomial linear/kuadrat
        const a = 2 + Math.floor(Math.random() * 5);
        const b = 1 + Math.floor(Math.random() * 9);
        const c = 1 + Math.floor(Math.random() * 6);
        const ansVal = a * c + b;
        const q = `Nilai dari lim (x → ${c}) (${a}x + ${b}) adalah...`;
        const { opts, ans } = buildNumOpts(ansVal, false);
        item = { q, opts, ans, hint: `Substitusi langsung x = ${c}: ${a}(${c}) + ${b} = ${ansVal}.` };
      } else if (mode === 1) {
        // Limit bentuk tak tentu 0/0 dengan faktorisasi (x^2 - a^2)/(x - a)
        const a = 2 + Math.floor(Math.random() * 11);
        const ansVal = 2 * a;
        const q = `Nilai dari lim (x → ${a}) (x² − ${a * a}) / (x − ${a}) adalah...`;
        const { opts, ans } = buildNumOpts(ansVal, false);
        item = { q, opts, ans, hint: `Faktorkan pembilang: (x − ${a})(x + ${a}) / (x − ${a}) = x + ${a}. Saat x → ${a}, hasilnya ${a} + ${a} = ${ansVal}.` };
      } else if (mode === 2) {
        // Turunan pertama f'(x) fungsi kuadrat f(x) = ax^2 + bx + c
        const a = 2 + Math.floor(Math.random() * 6);
        const b = 2 + Math.floor(Math.random() * 9);
        const c = 1 + Math.floor(Math.random() * 12);
        const q = `Turunan pertama f'(x) dari f(x) = ${a}x² + ${b}x + ${c} adalah...`;
        const correctStr = `${2 * a}x + ${b}`;
        const { opts, ans } = shuffleUniqueOpts(correctStr, [
          `${a}x + ${b}`,
          `${2 * a}x + ${c}`,
          `${2 * a}x² + ${b}`,
          `${a * 2 + 1}x + ${b}`
        ]);
        item = { q, opts, ans, hint: `Aturan pangkat d/dx(axⁿ) = n·axⁿ⁻¹: turunan ${a}x² adalah ${2 * a}x, turunan ${b}x adalah ${b}, konstanta ${c} menjadi 0.` };
      } else if (mode === 3) {
        // Nilai turunan f'(x0) / gradien garis singgung kurva
        const a = 1 + Math.floor(Math.random() * 4);
        const b = 1 + Math.floor(Math.random() * 7);
        const x0 = 1 + Math.floor(Math.random() * 5);
        const ansVal = 2 * a * x0 + b;
        const aTerm = a === 1 ? 'x²' : `${a}x²`;
        const q = `Diketahui f(x) = ${aTerm} + ${b}x. Gradien garis singgung kurva (nilai f'(${x0})) di x = ${x0} adalah...`;
        const { opts, ans } = buildNumOpts(ansVal, false);
        item = { q, opts, ans, hint: `f'(x) = ${2 * a}x + ${b}. Substitusi x = ${x0}: ${2 * a}(${x0}) + ${b} = ${ansVal}.` };
      } else if (mode === 4) {
        // Integral tak tentu ∫ (2ax + b) dx
        const a = 1 + Math.floor(Math.random() * 6);
        const b = 2 + Math.floor(Math.random() * 9);
        const aTerm = a === 1 ? 'x²' : `${a}x²`;
        const q = `Hasil integral tak tentu ∫ (${2 * a}x + ${b}) dx adalah...`;
        const correctStr = `${aTerm} + ${b}x + C`;
        const { opts, ans } = shuffleUniqueOpts(correctStr, [
          `${2 * a}x² + ${b}x + C`,
          `${aTerm} + ${b} + C`,
          `${a + 1}x² + ${b}x + C`,
          `${2 * a}x + ${b} + C`
        ]);
        item = { q, opts, ans, hint: `Integral ${2 * a}x adalah ${aTerm}, integral ${b} adalah ${b}x, ditambah konstanta C.` };
      } else {
        // Integral tentu ∫_0^u (2a x) dx = a u^2
        const a = 1 + Math.floor(Math.random() * 4);
        const u = 2 + Math.floor(Math.random() * 5);
        const ansVal = a * u * u;
        const q = `Nilai integral tentu ∫₀^${u} ${2 * a}x dx adalah...`;
        const { opts, ans } = buildNumOpts(ansVal, false, 2);
        item = { q, opts, ans, hint: `Antiturunan ${2 * a}x adalah ${a === 1 ? 'x²' : a + 'x²'}. Evaluasi dari 0 ke ${u}: ${a}(${u}²) − 0 = ${ansVal}.` };
      }

      if (item && !seen.has(item.q)) {
        seen.add(item.q);
        out.push(item);
      }
    }
    return out;
  }

  function generatePythagorasGeoSet(count = 30) {
    const baseTriples = [[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25], [6, 8, 10], [9, 12, 15], [12, 16, 20], [10, 24, 26]];
    const out = [];
    const seen = new Set();
    let tries = 0;
    while (out.length < count && tries < 360) {
      tries++;
      const kind = out.length % 3;
      let item = null;
      if (kind === 0) {
        const [a0, b0, c0] = baseTriples[tries % baseTriples.length];
        const k = 1 + (Math.floor(tries / baseTriples.length) % 3);
        const a = a0 * k, b = b0 * k, c = c0 * k;
        const q = `Segitiga siku-siku memiliki panjang sisi penyiku ${a} cm dan ${b} cm. Panjang sisi miring (hipotenusa) adalah... cm`;
        const { opts, ans } = buildNumOpts(c, false);
        item = { q, opts, ans, hint: `Teorema Pythagoras: √(${a}² + ${b}²) = √(${a * a + b * b}) = ${c} cm.` };
      } else if (kind === 1) {
        const s = 3 + (tries % 12);
        const vol = s * s * s;
        const q = `Volume kubus dengan panjang rusuk ${s} cm adalah... cm³`;
        const { opts, ans } = buildNumOpts(vol, false, s > 6 ? 10 : 5);
        item = { q, opts, ans, hint: `Volume kubus = s³ = ${s} × ${s} × ${s} = ${vol} cm³.` };
      } else {
        const p = 6 + (tries % 10), l = 4 + ((tries * 2) % 7), t = 3 + (tries % 6);
        const vol = p * l * t;
        const q = `Sebuah balok berukuran panjang ${p} cm, lebar ${l} cm, dan tinggi ${t} cm. Volumenya adalah... cm³`;
        const { opts, ans } = buildNumOpts(vol, false, 12);
        item = { q, opts, ans, hint: `Volume balok = p × l × t = ${p} × ${l} × ${t} = ${vol} cm³.` };
      }
      if (item && !seen.has(item.q)) { seen.add(item.q); out.push(item); }
    }
    return out;
  }

  function generateStatistikaSet(count = 30) {
    const out = [];
    const seen = new Set();
    let tries = 0;
    while (out.length < count && tries < 360) {
      tries++;
      const kind = out.length % 3;
      let item = null;
      if (kind === 0) {
        const avg = 65 + Math.floor(Math.random() * 25);
        const d1 = 2 + Math.floor(Math.random() * 8);
        const d2 = 1 + Math.floor(Math.random() * 6);
        const nums = [avg - d1, avg + d2, avg, avg + d1, avg - d2];
        const q = `Nilai rata-rata (mean) dari data ulangan: ${nums.join(', ')} adalah...`;
        const { opts, ans } = buildNumOpts(avg, false);
        item = { q, opts, ans, hint: `Jumlah semua data = ${avg * 5}, dibagi 5 = ${avg}.` };
      } else if (kind === 1) {
        const base = 5 + Math.floor(Math.random() * 12);
        const sorted = [base, base + 2, base + 4, base + 7, base + 10];
        const shuffled = [sorted[2], sorted[0], sorted[4], sorted[1], sorted[3]];
        const q = `Median (nilai tengah) dari data: ${shuffled.join(', ')} adalah...`;
        const { opts, ans } = buildNumOpts(sorted[2], false);
        item = { q, opts, ans, hint: `Urutkan dulu: ${sorted.join(', ')}. Nilai tengahnya adalah ${sorted[2]}.` };
      } else {
        const mode = 70 + Math.floor(Math.random() * 20);
        const a = mode - 5, b = mode + 5, c = mode - 10;
        const arr = [a, mode, b, mode, c, mode, b];
        const q = `Modus (nilai yang paling sering muncul) dari data: ${arr.join(', ')} adalah...`;
        const { opts, ans } = buildNumOpts(mode, false, 5);
        item = { q, opts, ans, hint: `Nilai ${mode} muncul paling banyak (3 kali).` };
      }
      if (item && !seen.has(item.q)) { seen.add(item.q); out.push(item); }
    }
    return out;
  }

  function generatePecahanPersenSet(count = 30) {
    const out = [];
    const seen = new Set();
    let tries = 0;
    while (out.length < count && tries < 360) {
      tries++;
      const kind = out.length % 3;
      let item = null;
      if (kind === 0) {
        const pct = [10, 15, 20, 25, 30, 40, 50][tries % 7];
        const base = (2 + (tries % 9)) * 20;
        const val = (pct * base) / 100;
        const q = `Hasil dari ${pct}% dari ${base} adalah...`;
        const { opts, ans } = buildNumOpts(val, false);
        item = { q, opts, ans, hint: `${pct}/100 × ${base} = ${val}.` };
      } else if (kind === 1) {
        const den = [4, 5, 6, 8, 10][tries % 5];
        const a = 1 + (tries % (den - 2));
        const b = 1 + ((tries * 2) % (den - 1));
        const num = a + b;
        const q = `Hasil penjumlahan pecahan ${a}/${den} + ${b}/${den} adalah...`;
        const correctStr = `${num}/${den}`;
        const { opts, ans } = shuffleUniqueOpts(correctStr, [`${num + 1}/${den}`, `${Math.max(1, num - 1)}/${den}`, `${num}/${den * 2}`, `${a * b}/${den}`]);
        item = { q, opts, ans, hint: `Penyebut sudah sama (${den}), cukup jumlahkan pembilang: ${a} + ${b} = ${num}.` };
      } else {
        const price = (2 + (tries % 8)) * 20000;
        const disc = [10, 20, 25, 50][tries % 4];
        const finalPrice = price - (price * disc) / 100;
        const q = `Harga buku Rp ${price.toLocaleString('id-ID')} mendapat diskon ${disc}%. Harga yang harus dibayar adalah...`;
        const set = new Set([finalPrice]);
        [10000, -10000, 20000, -5000, 15000].forEach(d => { if (set.size < 4 && finalPrice + d > 5000) set.add(finalPrice + d); });
        const opts = Array.from(set).sort(() => Math.random() - 0.5).map(v => `Rp ${v.toLocaleString('id-ID')}`);
        const cStr = `Rp ${finalPrice.toLocaleString('id-ID')}`;
        item = { q, opts, ans: opts.indexOf(cStr), hint: `Potongan ${disc}% = Rp ${((price * disc) / 100).toLocaleString('id-ID')}, sisa Rp ${finalPrice.toLocaleString('id-ID')}.` };
      }
      if (item && !seen.has(item.q)) { seen.add(item.q); out.push(item); }
    }
    return out;
  }

  /* ==================== REAL LIVE GEMINI AI ENGINE (GOOGLE AI STUDIO KEY OR CLOUDFLARE WORKER PROXY) ==================== */
  const AI_CFG_KEY = 'sorakin_ai_config_v4';

  function getAIConfig() {
    try {
      const raw = localStorage.getItem(AI_CFG_KEY);
      if (raw) return { apiKey: '', workerUrl: '', model: 'gemini-2.5-flash', ...JSON.parse(raw) };
    } catch {}
    return { apiKey: '', workerUrl: '', model: 'gemini-2.5-flash' };
  }

  function saveAIConfig(partial) {
    const cur = { ...getAIConfig(), ...partial };
    try { localStorage.setItem(AI_CFG_KEY, JSON.stringify(cur)); } catch {}
    return cur;
  }

  function hasLiveAI() {
    const cfg = getAIConfig();
    return Boolean((cfg.apiKey && cfg.apiKey.trim()) || (cfg.workerUrl && cfg.workerUrl.trim()));
  }

  async function callLiveGemini({ jenjang, mapel, topik, count, style }) {
    const cfg = getAIConfig();
    const prompt = [
      `Kamu adalah penulis soal profesional Kurikulum Merdeka, ANBK/AKM, dan SNBT Indonesia.`,
      `Buatkan tepat ${count} soal pilihan ganda BERKUALITAS TINGGI (bukan hafalan dangkal!) sesuai spesifikasi:`,
      `- Jenjang: ${jenjang}`,
      `- Mata Pelajaran: ${mapel}`,
      `- Topik / Instruksi Khusus Guru: "${topik}"`,
      `- Gaya Soal: ${style || 'Kurikulum Merdeka'}`,
      ``,
      `Aturan wajib standar mutu tertinggi:`,
      `1. Bahasa Indonesia baku sesuai EYD V & KBBI (kecuali jika topik Bahasa Inggris — sesuaikan tingkat kesulitan dengan jenjang ${jenjang}!).`,
      `2. Gunakan konteks nyata/stimulus AKM/cerita pendek yang bermakna; hindari pertanyaan hafalan 5 kata yang dangkal.`,
      `3. Jika Gaya Soal adalah "Latihan HOTS / AKM", minimal 70% soal wajib level C4 Analisis / C5 Evaluasi (penalaran multi-langkah).`,
      `4. Setiap soal memiliki tepat 4 pilihan jawaban ("opts" tanpa prefix A./B./C./D.) dengan pengecoh diagnostik realistis (miskonsepsi umum siswa, bukan pilihan asal-asalan).`,
      `5. "ans" adalah indeks jawaban benar (0, 1, 2, atau 3) yang 100% terverifikasi akurat.`,
      `6. "level" wajib salah satu dari: "C2 Konsep", "C3 Aplikasi", "C4 HOTS", "C5 Evaluasi".`,
      `7. "subtopic" adalah sub-bab spesifik (2-4 kata).`,
      `8. "hint" adalah pembahasan runtut langkah demi langkah yang siap dibacakan guru di kelas.`
    ].join('\n');

    // Mode 1: Production Cloudflare Worker Proxy (API key safe on server!)
    if (cfg.workerUrl && cfg.workerUrl.trim()) {
      const res = await fetch(cfg.workerUrl.trim(), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jenjang, mapel, topik, count, style })
      });
      if (!res.ok) throw new Error(`Worker HTTP ${res.status}`);
      const data = await res.json();
      const parsed = validateQuestions(data.questions || data);
      if (parsed.length) return { questions: parsed.slice(0, count), source: 'ai-worker', modelUsed: data.model || 'Gemini Live' };
      throw new Error('Format respons worker tidak valid.');
    }

    // Mode 2: Direct Google AI Studio Gemini REST API (Free / Developer Testing)
    const key = (cfg.apiKey || '').trim();
    if (!key) throw new Error('NO_KEY');

    const modelsToTry = [cfg.model || 'gemini-2.5-flash', 'gemini-2.5-flash-lite'];
    let lastErr = null;

    for (const modelName of modelsToTry) {
      try {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelName)}:generateContent?key=${encodeURIComponent(key)}`;
        const body = {
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.7,
            responseMimeType: 'application/json',
            responseSchema: {
              type: 'ARRAY',
              items: {
                type: 'OBJECT',
                properties: {
                  q: { type: 'STRING' },
                  opts: { type: 'ARRAY', items: { type: 'STRING' } },
                  ans: { type: 'INTEGER' },
                  hint: { type: 'STRING' },
                  level: { type: 'STRING' },
                  subtopic: { type: 'STRING' }
                },
                required: ['q', 'opts', 'ans', 'hint']
              }
            }
          }
        };

        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body)
        });
        if (!res.ok) {
          const errJson = await res.json().catch(() => ({}));
          throw new Error(errJson?.error?.message || `HTTP ${res.status}`);
        }
        const json = await res.json();
        const rawText = json?.candidates?.[0]?.content?.parts?.[0]?.text || '[]';
        const cleaned = rawText.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
        const arr = JSON.parse(cleaned);
        const valid = validateQuestions(arr);
        if (valid.length >= Math.min(3, count)) {
          return { questions: valid.slice(0, count), source: 'gemini-live', modelUsed: modelName };
        }
        throw new Error('Hasil AI kurang lengkap.');
      } catch (e) {
        lastErr = e;
      }
    }
    throw lastErr || new Error('Gagal menghubungi Gemini API.');
  }

  function validateQuestions(arr) {
    if (!Array.isArray(arr)) return [];
    const seen = new Set();
    const out = [];
    for (const item of arr) {
      if (!item || typeof item.q !== 'string' || !Array.isArray(item.opts) || item.opts.length < 4) continue;
      const qClean = item.q.trim();
      const opts = item.opts.slice(0, 4).map(o => String(o).replace(/^[A-D]\.\s*/i, '').trim());
      const ans = Number(item.ans);
      if (!qClean || seen.has(qClean) || Number.isNaN(ans) || ans < 0 || ans > 3) continue;
      seen.add(qClean);
      out.push({
        q: qClean,
        opts,
        ans,
        hint: String(item.hint || '').trim(),
        level: String(item.level || 'C3 Aplikasi').trim(),
        subtopic: String(item.subtopic || '').trim()
      });
    }
    return out;
  }

  /* ==================== SMART CASCADING JENJANG -> MATA PELAJARAN KURIKULUM MERDEKA MATRIX ==================== */
  const JENJANG_MAPELS = {
    'TK / PAUD': [
      { value: 'PAUD / TK', label: 'Tematik PAUD / TK (Hewan, Warna & Kebiasaan)', placeholder: 'Contoh: Mengenal Hewan, Warna & Bentuk', sample: 'Mengenal Hewan, Warna & Bentuk', chips: ['Suara Hewan', 'Warna & Bentuk', 'Kebiasaan Baik', 'Mengenal Huruf'] },
      { value: 'Berhitung TK', label: 'Berhitung & Angka Visual (1–10)', placeholder: 'Contoh: Berhitung Buah 1–10', sample: 'Berhitung Lucu 1–10', chips: ['Berhitung Lucu 1–10', 'Tambah Buah', 'Kurang Balon'] },
      { value: 'Bahasa Inggris TK', label: 'Bahasa Inggris Anak (Colors & Animals)', placeholder: 'Contoh: Colors, Animals & Greetings', sample: 'Colors, Animals & Greetings', chips: ['Colors & Animals', 'Greetings', 'Numbers 1–5'] },
      { value: 'PAI & Budi Pekerti', label: 'Agama & Budi Pekerti Anak', placeholder: 'Contoh: Akhlak Baik, Sopan Santun & Rukun Islam', sample: 'Akhlak Baik & Rukun Islam', chips: ['Akhlak Baik', 'Rukun Islam', 'Rukun Iman'] }
    ],
    'SD (Kelas 1–6)': [
      { value: 'IPAS', label: 'IPAS (IPA & IPS SD)', placeholder: 'Contoh: Rantai Makanan / Siklus Air', sample: 'Ekosistem, Siklus Air & Energi', chips: ['Rantai Makanan', 'Siklus Air', 'Fotosintesis', 'Tata Surya'] },
      { value: 'Matematika', label: 'Matematika', placeholder: 'Contoh: Perkalian, Pecahan / Aritmatika', sample: 'Perkalian, Pembagian & Pecahan', chips: ['Perkalian & Pembagian', 'Pecahan & Persen', 'Aritmatika', 'Keliling Bangun'] },
      { value: 'Bahasa Indonesia', label: 'Bahasa Indonesia', placeholder: 'Contoh: Kata Baku KBBI, Pantun & Sinonim', sample: 'Kata Baku, Pantun & Kalimat Utama', chips: ['Kata Baku KBBI', 'Pantun', 'Sinonim & Antonim', 'Kalimat Utama'] },
      { value: 'Pendidikan Pancasila', label: 'Pendidikan Pancasila (PPKn)', placeholder: 'Contoh: Lambang Pancasila & Bhinneka Tunggal Ika', sample: 'Pancasila, Budaya & Kewajiban', chips: ['Lambang Pancasila', 'Bhinneka Tunggal Ika', 'Budaya Nusantara', 'Hak & Kewajiban'] },
      { value: 'Bahasa Inggris', label: 'Bahasa Inggris', placeholder: 'Contoh: Vocabulary, Colors & Simple Present', sample: 'Vocabulary & Simple Present', chips: ['Vocabulary', 'Simple Present', 'Colors & Animals', 'Daily Activities'] },
      { value: 'PAI & Budi Pekerti', label: 'PAI & Budi Pekerti', placeholder: 'Contoh: Rukun Iman, Rukun Islam & Akhlak', sample: 'Rukun Iman, Rukun Islam & Akhlak', chips: ['Rukun Iman', 'Rukun Islam', 'Asmaul Husna', 'Akhlak Terpuji'] }
    ],
    'SMP (Kelas 7–9)': [
      { value: 'Matematika', label: 'Matematika', placeholder: 'Contoh: Pythagoras, Bilangan Bulat & Statistika', sample: 'Pythagoras, Aljabar & Statistika', chips: ['Pythagoras', 'Statistika', 'Persamaan Kuadrat', 'Aritmatika'] },
      { value: 'IPA Terpadu', label: 'IPA Terpadu (Fisika, Biologi & Kimia Dasar)', placeholder: 'Contoh: Hukum Newton, Sel & Asam Basa', sample: 'Hukum Newton, Sel & Asam Basa', chips: ['Hukum Newton', 'Sel & Organel', 'Asam & Basa', 'Listrik & Hukum Ohm'] },
      { value: 'IPS Terpadu', label: 'IPS Terpadu (Sejarah, Geografi & Ekonomi)', placeholder: 'Contoh: Kerajaan Nusantara, ASEAN & Permintaan', sample: 'Kerajaan Nusantara, ASEAN & Ekonomi', chips: ['Kerajaan Nusantara', 'Proklamasi', 'Permintaan & Penawaran', 'ASEAN'] },
      { value: 'Bahasa Indonesia', label: 'Bahasa Indonesia', placeholder: 'Contoh: Kata Baku KBBI, Pantun & Unsur Cerita', sample: 'Kata Baku, Majas & Unsur Cerita', chips: ['Kata Baku KBBI', 'Unsur Cerita', 'Pantun', 'Kalimat Utama'] },
      { value: 'Bahasa Inggris', label: 'Bahasa Inggris', placeholder: 'Contoh: Tenses, Grammar & Vocabulary', sample: 'Tenses, Grammar & Vocabulary', chips: ['Tenses', 'Grammar', 'Vocabulary', 'Simple Present'] },
      { value: 'Pendidikan Pancasila', label: 'Pendidikan Pancasila (PPKn)', placeholder: 'Contoh: Pancasila, Norma & Toleransi', sample: 'Pancasila, Hak & Kewajiban', chips: ['Pancasila', 'Toleransi', 'Hak & Kewajiban', 'Bhinneka Tunggal Ika'] },
      { value: 'PAI & Budi Pekerti', label: 'PAI & Budi Pekerti', placeholder: 'Contoh: Asmaul Husna, Salat & Toleransi', sample: 'Asmaul Husna, Zakat & Akhlak', chips: ['Asmaul Husna', 'Zakat & Salat', 'Toleransi', 'Isra Mikraj'] },
      { value: 'Informatika', label: 'Informatika / TIK', placeholder: 'Contoh: Algoritma, Flowchart & Bilangan Biner', sample: 'Algoritma, Flowchart & Excel', chips: ['Algoritma', 'Flowchart', 'Bilangan Biner', 'Rumus Excel'] }
    ],
    'SMA (Kelas 10–12)': [
      { value: 'Matematika', label: 'Matematika', placeholder: 'Contoh: Trigonometri, Kalkulus, Matriks & Logaritma', sample: 'Trigonometri & Sudut Istimewa', chips: ['Trigonometri', 'Kalkulus Dasar', 'Matriks & Vektor', 'Logaritma'] },
      { value: 'Fisika', label: 'Fisika', placeholder: 'Contoh: Hukum Newton, Listrik Dinamis & Optik', sample: 'Hukum Newton, Energi & Listrik', chips: ['Hukum Newton', 'Listrik & Hukum Ohm', 'Energi & Usaha', 'Optik & Gelombang'] },
      { value: 'Kimia', label: 'Kimia', placeholder: 'Contoh: Struktur Atom, Ikatan Kimia & Stoikiometri', sample: 'Ikatan Kimia, pH & Stoikiometri', chips: ['Ikatan Kimia', 'Stoikiometri', 'Asam Basa & pH', 'Redoks'] },
      { value: 'Biologi', label: 'Biologi', placeholder: 'Contoh: Sel, Genetika Mendel & Sistem Organ', sample: 'Sel, Genetika Mendel & Organ', chips: ['Sel & Mitokondria', 'Genetika Mendel', 'Mitosis & Meiosis', 'Sistem Organ'] },
      { value: 'Bahasa Inggris', label: 'Bahasa Inggris', placeholder: 'Contoh: Tenses, Grammar & Vocabulary', sample: 'Tenses, Grammar & Vocabulary', chips: ['Tenses', 'Grammar', 'Vocabulary', 'Past Tense'] },
      { value: 'Bahasa Indonesia', label: 'Bahasa Indonesia', placeholder: 'Contoh: Kata Baku KBBI, Kalimat Utama & Sastra', sample: 'Kata Baku KBBI & Unsur Sastra', chips: ['Kata Baku KBBI', 'Kalimat Utama', 'Unsur Sastra', 'Sinonim & Antonim'] },
      { value: 'Sejarah', label: 'Sejarah', placeholder: 'Contoh: Kerajaan Nusantara, Sumpah Pemuda & Proklamasi', sample: 'Kerajaan Nusantara & Proklamasi', chips: ['Kerajaan Majapahit', 'Sumpah Pemuda', 'Proklamasi 1945', 'Konferensi Meja Bundar'] },
      { value: 'Ekonomi & Geografi', label: 'Ekonomi, Geografi & Sosiologi', placeholder: 'Contoh: Inflasi, Bank Sentral, Litosfer & Mobilitas', sample: 'Inflasi, Geografi & Sosiologi', chips: ['Inflasi & Bank Sentral', 'Litosfer & Atmosfer', 'Mobilitas Sosial', 'Kebijakan Fiskal'] },
      { value: 'Pendidikan Pancasila', label: 'Pendidikan Pancasila (PPKn)', placeholder: 'Contoh: Pancasila, Demokrasi & Toleransi', sample: 'Pancasila, Budaya & Toleransi', chips: ['Pancasila', 'Toleransi', 'Bhinneka Tunggal Ika', 'Hak & Kewajiban'] },
      { value: 'PAI & Budi Pekerti', label: 'PAI & Budi Pekerti', placeholder: 'Contoh: Akhlak, Zakat, Isra Mikraj & Tasamuh', sample: 'Akhlak, Tasamuh & Isra Mikraj', chips: ['Akhlak & Tasamuh', 'Zakat & Ibadah', 'Isra Mikraj', 'Asmaul Husna'] },
      { value: 'Informatika', label: 'Informatika / TIK', placeholder: 'Contoh: Algoritma, HTML/CSS & Keamanan Siber', sample: 'Algoritma, HTML/CSS & Phishing', chips: ['Algoritma', 'HTML & CSS', 'Phishing & Keamanan', 'Bilangan Biner'] }
    ]
  };

  function getMapelsForJenjang(jenjang) {
    if (JENJANG_MAPELS[jenjang]) return JENJANG_MAPELS[jenjang];
    const j = (jenjang || '').toLowerCase();
    if (j.includes('tk') || j.includes('paud')) return JENJANG_MAPELS['TK / PAUD'];
    if (j.includes('smp')) return JENJANG_MAPELS['SMP (Kelas 7–9)'];
    if (j.includes('sma')) return JENJANG_MAPELS['SMA (Kelas 10–12)'];
    return JENJANG_MAPELS['SD (Kelas 1–6)'];
  }

  function getPlaceholderFor(jenjang, mapel) {
    const list = getMapelsForJenjang(jenjang);
    const found = list.find(x => x.value === mapel) || list[0];
    return found ? found.placeholder : 'Contoh: Perkalian / Rantai Makanan';
  }

  function getTopicChipsFor(jenjang, mapel) {
    const list = getMapelsForJenjang(jenjang);
    const found = list.find(x => x.value === mapel) || list[0];
    return (found && found.chips) ? found.chips : [];
  }

  /* Cute Visual English Bank Specifically for TK / PAUD (Colors, Animals, Numbers, Greetings!) */
  const TK_ENGLISH_20 = [
    { q: '🐱 Apa bahasa Inggris-nya hewan "Kucing"?', opts: ['Dog', 'Cat', 'Bird', 'Fish'], ans: 1, hint: 'Cat = Kucing!' },
    { q: '🐶 Apa bahasa Inggris-nya hewan "Anjing"?', opts: ['Cat', 'Cow', 'Dog', 'Duck'], ans: 2, hint: 'Dog = Anjing!' },
    { q: '🦆 Apa bahasa Inggris-nya hewan "Bebek"?', opts: ['Duck', 'Chicken', 'Fish', 'Goat'], ans: 0, hint: 'Duck berbunyi quack-quack!' },
    { q: '🐟 Apa bahasa Inggris-nya hewan "Ikan"?', opts: ['Bird', 'Fish', 'Cat', 'Lion'], ans: 1, hint: 'Fish berenang di dalam air!' },
    { q: '🍎 Buah "Apel" berwarna merah. Apa bahasa Inggris warna "Merah"?', opts: ['Blue', 'Yellow', 'Red', 'Green'], ans: 2, hint: 'Red = Merah!' },
    { q: '🍌 Pisang matang berwarna kuning. Apa bahasa Inggris warna "Kuning"?', opts: ['Yellow', 'Red', 'Black', 'Purple'], ans: 0, hint: 'Yellow = Kuning!' },
    { q: '🌊 Air laut dan langit cerah berwarna biru. Bahasa Inggris "Biru" adalah...', opts: ['Green', 'White', 'Blue', 'Orange'], ans: 2, hint: 'Blue = Biru!' },
    { q: '🍃 Daun pohon berwarna hijau. Bahasa Inggris "Hijau" adalah...', opts: ['Pink', 'Green', 'Brown', 'Red'], ans: 1, hint: 'Green = Hijau!' },
    { q: '☀️ Saat bangun pagi kita menyapa teman dengan...', opts: ['Good Night', 'Good Morning', 'Bye-bye', 'Thank You'], ans: 1, hint: 'Good Morning = Selamat Pagi!' },
    { q: '🙏 Kalau dibantu teman atau diberi kue, kita bilang...', opts: ['Sorry', 'Hello', 'Thank You', 'Good Night'], ans: 2, hint: 'Thank You = Terima Kasih!' },
    { q: '🌙 Sebelum tidur malam, kita mengucapkan...', opts: ['Good Morning', 'Good Night', 'Good Afternoon', 'Welcome'], ans: 1, hint: 'Good Night = Selamat Malam!' },
    { q: '1️⃣ Angka "Satu" dalam bahasa Inggris adalah...', opts: ['Two', 'One', 'Three', 'Five'], ans: 1, hint: 'One = 1!' },
    { q: '2️⃣ Angka "Dua" dalam bahasa Inggris adalah...', opts: ['One', 'Four', 'Two', 'Six'], ans: 2, hint: 'Two = 2!' },
    { q: '3️⃣ Angka "Tiga" dalam bahasa Inggris adalah...', opts: ['Three', 'Two', 'Five', 'Ten'], ans: 0, hint: 'Three = 3!' },
    { q: '5️⃣ Angka "Lima" dalam bahasa Inggris adalah...', opts: ['Four', 'Five', 'Seven', 'Nine'], ans: 1, hint: 'Five = 5 (lima jari tangan kita)!' },
    { q: '🐘 Hewan besar "Gajah" dalam bahasa Inggris disebut...', opts: ['Rabbit', 'Elephant', 'Monkey', 'Ant'], ans: 1, hint: 'Elephant punya belalai panjang!' },
    { q: '🦋 Hewan cantik "Kupu-kupu" dalam bahasa Inggris adalah...', opts: ['Bee', 'Butterfly', 'Frog', 'Duck'], ans: 1, hint: 'Butterfly terbang di taman bunga!' },
    { q: '📘 "Buku" dalam bahasa Inggris adalah...', opts: ['Bag', 'Pencil', 'Book', 'Table'], ans: 2, hint: 'Book = Buku!' },
    { q: '☀️ "Matahari" dalam bahasa Inggris adalah...', opts: ['Moon', 'Star', 'Sun', 'Cloud'], ans: 2, hint: 'Sun = Matahari!' },
    { q: '⭐ "Bintang" yang berkedip di langit malam dalam bahasa Inggris adalah...', opts: ['Sun', 'Star', 'Rain', 'Tree'], ans: 1, hint: 'Twinkle twinkle little Star!' }
  ];

  /* ==================== PENJAGA AKAL SEHAT KURIKULUM (2D JENJANG × MAPEL × TOPIK SANITY GUARDRAIL!) ==================== */
  function mapelToDomain(mapel) {
    const m = (mapel || '').toLowerCase();
    if (m.includes('berhitung tk')) return 'berhitung_tk';
    if (m.includes('inggris tk')) return 'inggris_tk';
    if (m.includes('paud') || m.includes('tk')) return 'paud_tk';
    if (m.includes('matematika')) return 'matematika';
    if (m.includes('inggris')) return 'inggris';
    if (m === 'fisika') return 'fisika';
    if (m === 'kimia') return 'kimia';
    if (m === 'biologi') return 'biologi';
    if (m === 'sejarah') return 'sejarah';
    if (m.includes('ekonomi') || m.includes('geografi')) return 'ekonomi_geo';
    if (m === 'ipas') return 'ipas';
    if (m.includes('ipa & ips') || m.includes('ipa dan ips')) return 'ipa_ips';
    if (m.includes('ipa terpadu') || m === 'ipa') return 'ipa';
    if (m.includes('ips terpadu') || m === 'ips') return 'ips';
    if (m.includes('ppkn & b. indonesia')) return 'ppkn_indo';
    if (m.includes('bahasa indonesia')) return 'bahasa_indo';
    if (m.includes('pancasila') || m.includes('ppkn')) return 'ppkn';
    if (m.includes('pai') || m.includes('agama')) return 'pai';
    if (m.includes('informatika')) return 'informatika';
    return 'general';
  }

  function detectTopicDomain(t) {
    // Check compound Economics phrases first so "Biaya Peluang" (Opportunity Cost) never collides with Math "Peluang" (Probability)!
    if (/\b(biaya peluang|ekonomi|geografi|sosiologi|inflasi|deflasi|hukum permintaan|hukum penawaran|kelangkaan|monopoli|kebijakan fiskal|kebijakan moneter|bank sentral|ojk|apbn|pdb|gdp|litosfer|atmosfer|troposfer|stratosfer|garis wallace|cincin api|ring of fire|lempeng tektonik|urbanisasi|mobilitas sosial|etnosentrisme|akulturasi)\b/.test(t)) return 'ekonomi_geo';
    if (/\b(aritmatika|aritmetika|aljabar|trigonometri|sin|cos|tan|sinus|cosinus|kosinus|tangen|logaritma|log|matriks|matrix|vektor|vector|kalkulus|turunan|diferensial|integral|limit|pythagoras|pitagoras|pecahan|perkalian|pembagian|penjumlahan|pengurangan|persamaan kuadrat|diskriminan|statistika|mean|median|modus|peluang|fpb|kpk|eksponen|barisan|deret|polinomial|bangun datar|bangun ruang|volume kubus|keliling persegi|bilangan bulat|persen|diskon)\b/.test(t)) return 'matematika';
    if (/\b(tenses|simple present|past tense|present continuous|future tense|passive voice|vocabulary|vocab|grammar|narrative text|recount text|procedure text|conditional sentence|reading comprehension|pronoun|adjective|verb|adverb|irregular verb|english|bahasa inggris|greetings)\b/.test(t)) return 'inggris';
    if (/\b(fisika|hukum newton|kinematika|dinamika|glb|glbb|hukum ohm|resistor|rangkaian listrik|listrik dinamis|listrik statis|energi kinetik|energi potensial|archimedes|hukum hooke|momentum|impuls|gelombang|optik|cermin cekung|lensa cembung|termodinamika|kuantum|relativitas|transformator|trafo|medan magnet)\b/.test(t)) return 'fisika';
    if (/\b(kimia|stoikiometri|tabel periodik|struktur atom|konfigurasi elektron|ikatan kimia|ikatan kovalen|ikatan ion|asam basa|larutan elektrolit|redoks|oksidasi|reduksi|hidrokarbon|alkana|alkena|alkuna|bilangan avogadro|massa molekul|korosi|eksoterm|endoterm|reaksi kimia)\b/.test(t)) return 'kimia';
    if (/\b(biologi|fotosintesis|mitokondria|ribosom|kloroplas|pembelahan sel|mitosis|meiosis|genetika|mendel|dna|rna|xilem|floem|stomata|enzim|sistem pencernaan|sistem pernapasan|sistem ekskresi|peredaran darah|nefron|alveolus|rantai makanan|ekosistem|metamorfosis|simbiosis|bioteknologi)\b/.test(t)) return 'biologi';
    if (/\b(sejarah|proklamasi|kemerdekaan|majapahit|sriwijaya|kerajaan kutai|tarumanegara|tanam paksa|cultuurstelsel|voc|diponegoro|pattimura|sumpah pemuda|budi utomo|bpupki|rengasdengklok|perang dunia|konferensi meja bundar|konferensi asia afrika|bandung lautan api|kolonialisme|penjajahan)\b/.test(t)) return 'sejarah';
    if (/\b(pai|rukun iman|rukun islam|asmaul husna|syahadat|salat|sholat|wudu|wudhu|zakat|puasa ramadan|lailatul qadar|isra mikraj|birrul walidain|tawakal|tawaduk|tasamuh|tajwid|fiqih|sirah nabawiyah|al-qur'?an|hadits|hadis|akhlak|malaikat jibril)\b/.test(t)) return 'pai';
    if (/\b(informatika|tik|algoritma|flowchart|bilangan biner|heksadesimal|pemrograman|coding|koding|html|css|javascript|python|basis data|sql|phishing|cybersecurity|hardware|software|perangkat keras|sistem operasi|jaringan komputer|cpu|ram|microsoft excel|shortcut keyboard)\b/.test(t)) return 'informatika';
    if (/\b(pancasila|uud 1945|bhinneka tunggal ika|sila pertama|sila kedua|sila ketiga|sila keempat|sila kelima|demokrasi|hak asasi manusia|otonomi daerah|gotong royong)\b/.test(t)) return 'ppkn';
    if (/\b(pantun|majas|sinonim|antonim|kata baku|kbbi|kalimat utama|kalimat efektif|ide pokok|imbuhan|teks eksposisi|teks deskripsi|teks negosiasi|eyd|puisi lama|protagonis|antagonis|amanat cerita)\b/.test(t)) return 'bahasa_indo';
    return null;
  }

  function isDomainCompatible(mapelDom, topicDom) {
    if (!topicDom || mapelDom === 'general') return true;
    if (mapelDom === topicDom) return true;
    if (mapelDom === 'ipas') return ['biologi', 'fisika', 'sejarah', 'ekonomi_geo'].includes(topicDom);
    if (mapelDom === 'ipa') return ['fisika', 'kimia', 'biologi'].includes(topicDom);
    if (mapelDom === 'ips') return ['sejarah', 'ekonomi_geo'].includes(topicDom);
    if (mapelDom === 'ipa_ips') return ['fisika', 'kimia', 'biologi', 'sejarah', 'ekonomi_geo'].includes(topicDom);
    if (mapelDom === 'ppkn_indo') return ['ppkn', 'bahasa_indo'].includes(topicDom);
    if (mapelDom === 'inggris_tk') return topicDom === 'inggris';
    return false;
  }

  function resolveBestDestinationForDomain(topicDom, currentJenjang) {
    const isSD = currentJenjang.includes('SD');
    const isSMP = currentJenjang.includes('SMP');
    const isSMA = currentJenjang.includes('SMA');
    const labels = {
      matematika: 'Matematika',
      inggris: 'Bahasa Inggris',
      fisika: isSMA ? 'Fisika' : isSMP ? 'IPA Terpadu' : 'IPAS',
      kimia: isSMA ? 'Kimia' : 'IPA Terpadu',
      biologi: isSMA ? 'Biologi' : isSMP ? 'IPA Terpadu' : 'IPAS',
      sejarah: isSMA ? 'Sejarah' : isSMP ? 'IPS Terpadu' : 'IPAS',
      ekonomi_geo: isSMA ? 'Ekonomi & Geografi' : isSMP ? 'IPS Terpadu' : 'IPAS',
      pai: 'PAI & Budi Pekerti',
      informatika: 'Informatika',
      ppkn: 'Pendidikan Pancasila',
      bahasa_indo: 'Bahasa Indonesia'
    };
    let targetJenjang = currentJenjang;
    if (topicDom === 'informatika' && isSD) targetJenjang = 'SMP (Kelas 7–9)';
    if (topicDom === 'kimia' && isSD) targetJenjang = 'SMP (Kelas 7–9)';
    if (currentJenjang.includes('TK')) {
      targetJenjang = (topicDom === 'informatika' || topicDom === 'kimia' || topicDom === 'fisika') ? 'SMP (Kelas 7–9)' : 'SD (Kelas 1–6)';
    }
    const targetMapel = labels[topicDom] || 'Matematika';
    // Ensure targetMapel actually exists in targetJenjang's dropdown!
    const validList = getMapelsForJenjang(targetJenjang);
    const exact = validList.find(x => x.value === targetMapel);
    return {
      jenjang: targetJenjang,
      mapel: exact ? exact.value : validList[0].value,
      displayName: exact ? exact.value : targetMapel
    };
  }

  /* ==================== SMART FALLBACK-ONLY FUZZY TYPO ENGINE (EXACT ALWAYS WINS FIRST!) ==================== */
  // Only distinctive 5+ char stems are eligible as fuzzy correction TARGETS so short words ("tata","kata","baik","dasar") are NEVER hijacked!
  const FUZZY_CURRICULUM_DICT = [
    'pythagoras', 'trigonometri', 'matriks', 'vektor', 'kalkulus', 'logaritma', 'eksponen', 'statistika',
    'aljabar', 'aritmatika', 'aritmetika', 'pecahan', 'perkalian', 'pembagian', 'penjumlahan', 'pengurangan', 'keliling',
    'volume', 'kuadrat', 'persamaan', 'barisan', 'deret', 'peluang', 'polinomial', 'turunan', 'integral', 'limit',
    'bilangan', 'bangun', 'kubus', 'segitiga', 'persegi', 'lingkaran', 'tabung', 'kerucut',
    'persen', 'diskon', 'perbandingan', 'desimal', 'pangkat', 'diskriminan', 'gradien',
    'fotosintesis', 'ekosistem', 'metamorfosis', 'simbiosis', 'mitokondria', 'klorofil', 'stomata', 'genetika',
    'mendel', 'osmosis', 'enzim', 'pencernaan', 'pernapasan', 'ekskresi', 'bioteknologi', 'biologi', 'tumbuhan',
    'organel', 'jaringan', 'sistem', 'jantung', 'ginjal', 'rangka', 'bakteri', 'rantai', 'makanan',
    'gravitasi', 'newton', 'kinematika', 'dinamika', 'listrik', 'magnet', 'gelombang', 'optik', 'termodinamika',
    'archimedes', 'momentum', 'energi', 'fisika', 'kalor', 'siklus', 'surya', 'planet', 'gerhana', 'tekanan', 'cahaya', 'cermin', 'lensa',
    'kimia', 'stoikiometri', 'periodik', 'elektron', 'ikatan', 'kovalen', 'elektrolit', 'redoks', 'hidrokarbon', 'molaritas',
    'senyawa', 'campuran', 'larutan', 'reaksi', 'korosi', 'struktur',
    'sejarah', 'proklamasi', 'kemerdekaan', 'majapahit', 'sriwijaya', 'diponegoro', 'kolonialisme', 'rengasdengklok',
    'kerajaan', 'nusantara', 'sumpah', 'pemuda', 'pahlawan', 'republik', 'politik',
    'ekonomi', 'geografi', 'sosiologi', 'inflasi', 'deflasi', 'permintaan', 'penawaran', 'kelangkaan', 'monopoli',
    'litosfer', 'atmosfer', 'wallace', 'urbanisasi', 'mobilitas', 'sentral', 'koperasi',
    'fiskal', 'moneter', 'interaksi', 'sosial', 'konflik', 'integrasi',
    'pancasila', 'bhinneka', 'demokrasi', 'toleransi', 'budaya', 'kewajiban', 'gotong', 'royong', 'otonomi',
    'informatika', 'algoritma', 'flowchart', 'biner', 'pemrograman', 'coding', 'python', 'javascript', 'phishing', 'excel',
    'komputer', 'perangkat', 'keamanan', 'siber', 'binary', 'stack',
    'vocabulary', 'grammar', 'tenses', 'present', 'continuous', 'passive', 'narrative', 'recount', 'procedure', 'english',
    'colors', 'animals', 'greetings', 'numbers', 'activities', 'simple', 'future', 'conditional', 'pronoun', 'adjective',
    'sinonim', 'antonim', 'pantun', 'majas', 'kalimat', 'imbuhan', 'eksposisi', 'deskripsi', 'protagonis', 'amanat',
    'bahasa', 'indonesia', 'efektif', 'sastra', 'cerita', 'puisi', 'syair', 'dialog', 'negosiasi',
    'thaharah', 'akhlak', 'tajwid', 'zakat', 'salat', 'sholat', 'puasa', 'ramadan', 'rukun', 'asmaul', 'husna',
    'malaikat', 'kiamat', 'mikraj', 'hijrah', 'fikih', 'fiqih', 'tasamuh', 'tawakal', 'tawaduk',
    'hewan', 'binatang', 'warna', 'bentuk', 'huruf', 'berhitung', 'kebiasaan', 'kendaraan', 'suara', 'mengenal', 'dinosaurus'
  ];

  const FUZZY_EVERYDAY_DICT = [
    'kucing', 'anjing', 'kambing', 'kelinci', 'gajah', 'jerapah', 'monyet', 'burung', 'cicak', 'kodok', 'katak',
    'singa', 'harimau', 'buaya', 'tikus', 'semut', 'nyamuk', 'bebek',
    'lompat', 'melompat', 'berlari', 'tidur', 'makan', 'minum', 'terbang', 'joget', 'nyanyi', 'nangis', 'ketawa',
    'goreng', 'bakso', 'seblak', 'cilok', 'rendang', 'martabak', 'bantal', 'guling', 'kasur', 'sandal', 'sepatu',
    'mobil', 'motor', 'balap', 'rusak', 'bolong', 'ngantuk', 'lapar', 'futsal', 'badminton',
    'kontol', 'ngentot', 'goblok', 'tolol', 'bangsat', 'bajingan', 'jancok', 'skibidi', 'sigma', 'pacaran', 'mantan'
  ];

  // Valid everyday Indonesian words that must NEVER be mutated by fuzzy matching!
  const SAFE_VALID_WORDS = new Set([
    ...FUZZY_CURRICULUM_DICT, ...FUZZY_EVERYDAY_DICT,
    'tata', 'kata', 'data', 'baik', 'bank', 'dasar', 'datar', 'tambah', 'kurang', 'tanah', 'balon', 'balok',
    'tense', 'utama', 'baku', 'kbbi', 'sila', 'adat', 'teks', 'gaya', 'suhu', 'atom', 'asam', 'basa', 'peta',
    'iman', 'nabi', 'buah', 'sifat', 'laut', 'past', 'daya', 'usaha', 'hukum', 'bunyi', 'rumus', 'organ', 'sel',
    'air', 'api', 'bumi', 'bulan', 'mata', 'hari', 'pagi', 'siang', 'malam', 'anak', 'guru', 'kelas', 'soal',
    'bab', 'dan', 'atau', 'yang', 'dari', 'untuk', 'pada', 'dengan', 'dalam', 'budi', 'pekerti', 'islam', 'agama',
    'wujud', 'benda', 'cair', 'padat', 'panas', 'dingin', 'gerak', 'cepat', 'lambat', 'besar', 'kecil', 'tinggi',
    'pendek', 'panjang', 'lebar', 'luas', 'ruang', 'sudut', 'garis', 'titik', 'angka', 'angka', 'huruf', 'abjad',
    'sopan', 'santun', 'jujur', 'amanah', 'sabar', 'syukur', 'ikhlas', 'salim', 'doa', 'wudu', 'wudhu', 'najis',
    'asin', 'manis', 'pedas', 'pahit', 'tawar', 'payau', 'babi', 'sapi', 'ayam', 'ikan', 'ular', 'kopi', 'nasi', 'boba'
  ]);

  function levenshtein(a, b) {
    const m = a.length, n = b.length;
    if (Math.abs(m - n) > 2) return 3;
    let prev = Array.from({ length: n + 1 }, (_, j) => j);
    for (let i = 1; i <= m; i++) {
      const curr = [i];
      let rowMin = i;
      for (let j = 1; j <= n; j++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        const v = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
        curr.push(v);
        if (v < rowMin) rowMin = v;
      }
      if (rowMin > 2) return 3;
      prev = curr;
    }
    return prev[n];
  }

  function fuzzyNormalizeTopic(raw) {
    const clean = String(raw || '').trim();
    if (!clean) return { normalized: '', pretty: '', corrections: [], hasCurriculumFix: false };
    const tokens = clean.split(/\s+/);
    const corrections = [];
    const fixedTokens = tokens.map(tok => {
      const bare = tok.toLowerCase().replace(/^[^a-z0-9]+|[^a-z0-9]+$/g, '');
      // NEVER touch short words (< 5 chars), numbers, or already-valid Indonesian words!
      if (bare.length < 5 || SAFE_VALID_WORDS.has(bare) || /\d/.test(bare)) return tok;
      let best = null, bestDist = 3, bestIsCur = false;
      const maxAllowCur = bare.length <= 6 ? 1 : 2;
      // 1. Check Curriculum dictionary FIRST (strict same-first-letter for distance 2, or edit dist 1)
      for (const cand of FUZZY_CURRICULUM_DICT) {
        if (Math.abs(cand.length - bare.length) > maxAllowCur) continue;
        const d = levenshtein(bare, cand);
        if (d <= maxAllowCur && cand[0] === bare[0] && d < bestDist) {
          bestDist = d; best = cand; bestIsCur = true;
          if (d === 1) break;
        }
      }
      // 2. Fallback: check Everyday/Banter dictionary (strict edit distance = 1 & same first letter!)
      if (!best) {
        for (const cand of FUZZY_EVERYDAY_DICT) {
          if (Math.abs(cand.length - bare.length) > 1) continue;
          const d = levenshtein(bare, cand);
          if (d === 1 && cand[0] === bare[0]) {
            bestDist = 1; best = cand; bestIsCur = false;
            break;
          }
        }
      }
      if (best && best !== bare) {
        corrections.push({ from: bare, to: best, isCurriculum: bestIsCur });
        return tok.replace(new RegExp(bare, 'i'), best);
      }
      return tok;
    });
    const normalized = fixedTokens.join(' ').toLowerCase();
    const pretty = fixedTokens.map(w => w.length > 2 ? (w[0].toUpperCase() + w.slice(1)) : w).join(' ');
    return {
      normalized,
      pretty,
      corrections,
      hasCurriculumFix: corrections.some(c => c.isCurriculum)
    };
  }

  function isGibberishInput(t) {
    const letters = t.replace(/[^a-z]/g, '');
    if (letters.length <= 2 && !/^(sd|tk|pa|ph|si|ui|ip|os|ai)$/i.test(letters)) return true;
    const words = t.split(/\s+/).filter(w => /^[a-z]+$/.test(w));
    if (!words.length) return false;
    // All words lack vowels (e.g. "xjn", "kltp", "bcdfg", "qwrt") except known acronyms
    const knownAcronyms = /^(fpb|kpk|glb|glbb|pkn|ppkn|tik|cpu|ram|sql|html|css|dna|rna|stp|pdb|gdp|ojk|apbn|kmb|kaa|voc|pni|ham|uud|kbbi|eyd|pts|pas|uts|uas|ips|ipa|pai|tk|sd|smp|sma|ph|si|sbn|bps)$/i;
    const allNoVowel = words.every(w => w.length >= 3 && !/[aiueoy]/.test(w) && !knownAcronyms.test(w));
    if (allNoVowel) return true;
    // Consonant run >= 5 chars inside any word
    if (words.some(w => /[bcdfghjklmnpqrstvwxz]{5,}/i.test(w))) return true;
    return false;
  }

  function detectCurriculumMismatch(jenjang, mapel, topik) {
    const j = (jenjang || '').toLowerCase();
    const rawT = (topik || '').toLowerCase().trim();
    const cleanTopik = (topik || '').trim();
    if (!rawT) return null;

    const fuzzy = fuzzyNormalizeTopic(cleanTopik);
    const t = fuzzy.normalized || rawT;
    const hadTypo = fuzzy.corrections.length > 0;
    const prettyFix = fuzzy.pretty || cleanTopik;

    const isTK = j.includes('tk') || j.includes('paud');
    const isSD = j.includes('sd');
    const isSMP = j.includes('smp');
    const isSMA = j.includes('sma');
    const shortJ = isTK ? 'TK' : isSD ? 'SD' : isSMP ? 'SMP' : 'SMA';

    const curMapels = getMapelsForJenjang(jenjang);
    const curMeta = curMapels.find(x => x.value === mapel) || curMapels[0];
    const mapelNice = mapel || curMeta.value;

    // 1. Smart Context-Aware Indonesian Banter / Profanity / Gibberish / Out-of-Context Humor Handler!
    const mapelDomPre = mapelToDomain(mapel);
    const isLegitFikih = mapelDomPre === 'pai' && /\b(najis|mughallazah|mugholadzoh|thaharah|taharah|fikih|fiqih|bersuci|halal|haram)\b/.test(t);
    const isLegitBioAnimal = ['biologi', 'ipas', 'ipa', 'ipa_ips', 'paud_tk', 'inggris_tk'].includes(mapelDomPre)
      && /\b(klasifikasi|mamalia|vertebrata|karnivora|omnivora|herbivora|anatomi|habitat|suara hewan|mengenal hewan|adaptasi|rantai makanan)\b/.test(t);

    const altFun = isTK
      ? { j: 'TK / PAUD', m: 'PAUD / TK', t: 'Mengenal Hewan, Warna & Berhitung 1–10', lbl: 'Coba Soal Lucu Anak TK' }
      : { j: jenjang, m: curMeta.value, t: curMeta.sample, lbl: `Buat Soal ${mapelNice} (${curMeta.sample})` };

    const explicitSlur = /\b(kontol|kntl|memek|mmk|ngentot|entot|jancok|jancuk|cok|goblok|tolol|bego|bodoh|tai|taik|bajingan|bangsat|bgst|bgsd|brengsek|pantek|perek|lonte|kimak|fuck|shit|bitch|dick|asshole|wtf|bokep|porno|colmek|coli)\b/.test(t);
    const animalBanter = /\b(babi|anjing|anjg|anjir|njir|asu|celeng|kampret|monyet)\b/.test(t);
    const dualAnimalCombo = /\b(babi|anjing|asu|monyet)\b.*\b(anjing|babi|asu|monyet|najis|lu|lo|kau|banget)\b/.test(t);
    const memeOrNonsense = /\b(skibidi|sigma|rizz|gyatt|mlbb|mobile legends|free fire|pubg|valorant|genshin|roblox|pacaran|mantan|gebetan|jodoh|pinjol|judol|slot gacor|galau|jomblo|bucin|mager|gabut|bokek|wkwk+|haha+|hehe+|asdf+|qwerty|zxcv|tes|test|cek|halo|hai|anjay)\b/.test(t)
      || /^[0-9\s!?.]+$/.test(rawT)
      || /(.)\1{4,}/.test(rawT);

    if (explicitSlur) {
      return {
        kind: 'prank',
        sticker: 'teacher-wink',
        badge: 'Hahahaha Santai Dulu Bos! 😅',
        headline: `Hahahaha bisa aja kamu — "${cleanTopik}" jangan naik ke proyektor kelas dong!`,
        subcopy: 'Ketahuan nih lagi ngetes seberapa cerdas SorakIN nangkap candaan. Yuk masukkin bab pelajaran beneran biar langsung keluar 30 soal HOTS siap main!',
        primaryBtn: null,
        altBtn: { label: altFun.lbl, jenjang: altFun.j, mapel: altFun.m, topik: altFun.t }
      };
    }

    if (animalBanter && (!isLegitFikih && !isLegitBioAnimal || dualAnimalCombo)) {
      const mentionsNajis = /\bnajis\b/.test(t);
      return {
        kind: 'prank',
        sticker: 'teacher-wink',
        badge: 'Waduh, Ketahuan Iseng! 😂',
        headline: `Hahahaha bisa aja kamu — "${cleanTopik}" mah bukan bab ulangan, bestie!`,
        subcopy: mentionsNajis
          ? 'Secara kamus emang ada di dunia nyata, tapi kalau masuk proyektor IPAS bisa bikin ruang guru auto heboh! Kalau beneran mau bahas materi fikih Thaharah/Najis, pindah ke PAI ya — atau klik topik seru di bawah!'
          : 'Iya iya, secara kamus emang nama hewan sih, tapi kalau digabung begini di jam pelajaran bisa-bisa ruang guru langsung heboh. Yuk masukkin topik beneran biar kelasnya pecah!',
        primaryBtn: mentionsNajis
          ? { label: 'Pindah ke PAI (Thaharah & Najis) →', jenjang, mapel: 'PAI & Budi Pekerti', topik: 'PAI Rukun Iman, Thaharah & Akhlak' }
          : null,
        altBtn: { label: altFun.lbl, jenjang: altFun.j, mapel: altFun.m, topik: altFun.t }
      };
    }

    if (memeOrNonsense || isGibberishInput(rawT)) {
      return {
        kind: 'prank',
        sticker: 'teacher-wink',
        badge: 'Hayo Lagi Cek Ombak Ya? 👀',
        headline: `Hahahaha "${cleanTopik}" belum masuk silabus Kurikulum Merdeka nih!`,
        subcopy: 'Santai, ketahuan lagi iseng ngetes keyboard atau cek ombak kan? Ketik satu topik beneran atau klik tombol di bawah buat langsung cobain keseruannya.',
        primaryBtn: { label: `${altFun.lbl} →`, jenjang: altFun.j, mapel: altFun.m, topik: altFun.t },
        altBtn: null
      };
    }

    // 1.5 SMART OUT-OF-CONTEXT & TYPO-RESILIENT EVERYDAY DETECTOR!
    // Catches: "Air asin" on TK, "Kucing lompat" / typo "Kuving lompet" on SMP Matematika, "Nasi goreng", "Es teh", etc.
    const isAirAsinTopic = /\b(air asin|air laut|salinitas|air tawar|air payau)\b/.test(t);
    if (isAirAsinTopic && isTK) {
      return {
        kind: 'out-of-context',
        sticker: 'mapel-confused',
        badge: 'Topik Kurang Pas untuk TK · Penjaga Kurikulum',
        headline: `Wah, "${cleanTopik}" lebih cocok jadi bahasan IPAS SD tentang Sifat Air & Air Laut nih!`,
        subcopy: 'Untuk anak TK / PAUD, materinya lebih seru seputar Mengenal Hewan, Warna, Bentuk, atau Berhitung 1–10. Mau pindah ke IPAS SD (Siklus Air) atau langsung buat tema khusus TK?',
        primaryBtn: { label: 'Pindah ke IPAS SD (Siklus Air & Air Laut) →', jenjang: 'SD (Kelas 1–6)', mapel: 'IPAS', topik: 'Siklus Air & Sifat Air' },
        altBtn: { label: 'Buat Tema Seru Khusus TK (Hewan & Warna)', jenjang: 'TK / PAUD', mapel: 'PAUD / TK', topik: 'Mengenal Hewan, Warna & Bentuk' },
        allowManualNotesTopic: cleanTopik
      };
    }

    const hasAnimalWord = /\b(kucing|ayam|bebek|sapi|kambing|kelinci|gajah|jerapah|burung|ikan|cicak|kodok|katak|ular|singa|harimau|buaya|tikus|semut|nyamuk)\b/.test(t);
    const hasSillyAction = /\b(lompat|melompat|lari|berlari|tidur|makan|minum|terbang|joget|nyanyi|nangis|ketawa|main|bolong|rusak|balap|gila|ngantuk|lapar|haus|jalan)\b/.test(t);
    const hasCasualFoodOrObj = /\b(nasi goreng|mie goreng|mie ayam|bakso|seblak|cilok|martabak|sate|rendang|es teh|kopi susu|boba|bantal|guling|kasur|sandal|sepatu|hp rusak|mobil balap|motor balap|tidur siang|main futsal)\b/.test(t);

    if ((hasAnimalWord && hasSillyAction) || hasCasualFoodOrObj) {
      const typoLead = hadTypo
        ? `Eh, maksud kamu "${prettyFix}" kan? Masa ${mapelNice} ${shortJ} bahas itu sih!`
        : `Hahahaha "${cleanTopik}" belum masuk silabus ${mapelNice} ${shortJ} nih!`;
      const typoSub = hadTypo
        ? `Meskipun sempat typo "${cleanTopik}", kami langsung ngeh maksudnya "${prettyFix}" — tapi di kelas ${mapelNice} ${shortJ} belum ada bab soal gituan! Yuk pilih topik ${mapelNice} beneran di bawah:`
        : `Kebayang nggak kalau pas ulangan ${mapelNice} ${shortJ} muridnya disuruh ngerjain soal "${cleanTopik}"? Yuk pilih bab ${mapelNice} beneran di bawah biar kelasnya langsung pecah!`;
      return {
        kind: 'out-of-context',
        sticker: 'teacher-wink',
        badge: hadTypo ? 'Typo Kebaca & di Luar Silabus! 😂' : `Topik di Luar Silabus ${mapelNice} 😅`,
        headline: typoLead,
        subcopy: typoSub,
        primaryBtn: { label: `Buat Soal ${mapelNice} (${curMeta.sample}) →`, jenjang, mapel: curMeta.value, topik: curMeta.sample },
        altBtn: hasAnimalWord && !isTK
          ? { label: 'Atau Coba Tema Hewan Lucu (TK / PAUD)', jenjang: 'TK / PAUD', mapel: 'PAUD / TK', topik: 'Mengenal Hewan, Warna & Bentuk' }
          : null,
        allowManualNotesTopic: cleanTopik
      };
    }

    // Standalone animal name typed into non-Bio/non-TK/non-English subject (e.g. "Kucing" in Matematika / Informatika / Sejarah!)
    if (hasAnimalWord && !['paud_tk', 'inggris_tk', 'inggris', 'biologi', 'ipas', 'ipa', 'ipa_ips'].includes(mapelDomPre) && !detectTopicDomain(t)) {
      return {
        kind: 'out-of-context',
        sticker: 'mapel-confused',
        badge: hadTypo ? 'Typo Kebaca & Salah Kamar Mapel!' : 'Topik di Luar Mapel Ini',
        headline: hadTypo
          ? `Maksud kamu "${prettyFix}"? Hewan bukan materi ${mapelNice} ${shortJ} nih!`
          : `Waduh... "${cleanTopik}" itu dunia hewan, bukan bab ${mapelNice} ${shortJ}!`,
        subcopy: `Biar soalnya akurat dan nggak melenceng dari silabus ${mapelNice}, pindah ke IPAS/Biologi atau pilih bab ${mapelNice} yang pas di bawah:`,
        primaryBtn: { label: `Buat Soal ${mapelNice} (${curMeta.sample}) →`, jenjang, mapel: curMeta.value, topik: curMeta.sample },
        altBtn: { label: 'Pindah ke IPAS SD (Ekosistem & Hewan)', jenjang: 'SD (Kelas 1–6)', mapel: 'IPAS', topik: 'Ekosistem, Siklus Air & Energi' },
        allowManualNotesTopic: cleanTopik
      };
    }

    // 2. TK / PAUD Dikasih Topik Berat SD/SMP/SMA/Kuliah (Aritmatika, Kalkulus, Aljabar, Fisika, Coding, dll!)
    if (isTK && /\b(aritmatika|aritmetika|kalkulus|integral|turunan|diferensial|limit|aljabar|pythagoras|pitagoras|trigonometri|sinus|cosinus|logaritma|matriks|vektor|fisika|kimia|stoikiometri|kuantum|relativitas|termodinamika|ekonomi|akuntansi|sosiologi|sejarah|proklamasi|statistika|peluang|persamaan|kuadrat|pecahan|desimal|persen|diskon|pangkat|akar|fotosintesis|mitokondria|hukum newton|hukum ohm|geometri|koding|coding|pemrograman|algoritma|pajak|perkalian|pembagian)\b/.test(t)) {
      const fitsSMA = /\b(kalkulus|integral|turunan|limit|trigonometri|logaritma|matriks|vektor|kuantum|relativitas|termodinamika|stoikiometri|akuntansi)\b/.test(t);
      const fitsSD = /\b(perkalian|pembagian|pecahan|persen|diskon|fotosintesis)\b/.test(t);
      const sugJ = fitsSMA ? 'SMA (Kelas 10–12)' : fitsSD ? 'SD (Kelas 1–6)' : 'SMP (Kelas 7–9)';
      const sugShort = fitsSMA ? 'SMA' : fitsSD ? 'SD' : 'SMP';
      const sugDom = detectTopicDomain(t) || 'matematika';
      const dest = resolveBestDestinationForDomain(sugDom, sugJ);
      return {
        kind: 'tk-overkill',
        sticker: 'tk-shock',
        badge: 'Peringatan Akal Sehat Kurikulum',
        headline: `Waduh Guys... Masa Anak TK Dikasih Soal "${cleanTopik}"?!`,
        subcopy: `Baru kemarin belajar megang krayon sama mewarnai bebek, masa hari ini langsung disuruh ngerjain ${cleanTopik}? Kasian nanti nangis nyariin mamanya di depan gerbang!`,
        primaryBtn: { label: `Pindah ke ${sugShort} (${dest.displayName}) & Buat "${cleanTopik}" →`, jenjang: dest.jenjang, mapel: dest.mapel, topik: cleanTopik },
        altBtn: { label: 'Ganti ke Berhitung Lucu 1–10 Khusus TK', jenjang: 'TK / PAUD', mapel: 'Berhitung TK', topik: 'Berhitung Lucu 1–10' }
      };
    }

    // 3. SD Dikasih Topik Berat SMA / Kuliah (Kalkulus, Trigonometri, Logaritma, Matriks, Kuantum, Stoikiometri!)
    if (isSD && /\b(kalkulus|integral|turunan|diferensial|limit|trigonometri|sinus|cosinus|logaritma|matriks|vektor|kuantum|relativitas|termodinamika|stoikiometri|makroekonomi|ekonometrika)\b/.test(t)) {
      const sugDom = detectTopicDomain(t) || 'matematika';
      const dest = resolveBestDestinationForDomain(sugDom, 'SMA (Kelas 10–12)');
      return {
        kind: 'sd-overkill',
        sticker: 'sd-smoke',
        badge: 'Rem Dulu, Kurikulum Kelewat Ngebut!',
        headline: `Santai Dulu Kak... Anak SD Belum Nyampe "${cleanTopik}"!`,
        subcopy: `Anak SD masih seru-serunya rebutan penghapus sama belajar pecahan. Kalau langsung dikasih ${cleanTopik}, otak sekelas bisa langsung ngebul keluar asap!`,
        primaryBtn: { label: `Naikkan ke SMA (${dest.displayName}) & Buat "${cleanTopik}" →`, jenjang: dest.jenjang, mapel: dest.mapel, topik: cleanTopik },
        altBtn: { label: 'Ganti Soal Seru SD (Pecahan & Persen)', jenjang: 'SD (Kelas 1–6)', mapel: 'Matematika', topik: 'Pecahan, Persen & Diskon' }
      };
    }

    // 4. SMP / SMA Dikasih Topik Super Bayi TK / PAUD!
    if ((isSMP || isSMA) && /suara hewan|meong|kukuruyuk|mengenal warna|berhitung 1–10|berhitung 1-10|berhitung lucu|huruf abc|kebiasaan baik tk|anak tk|\bpaud\b/.test(t)) {
      const curShort = isSMA ? 'SMA' : 'SMP';
      return {
        kind: 'too-easy',
        sticker: 'sma-cool',
        badge: 'Kecepatan Cahaya · Terlalu Gampang!',
        headline: `Serius Nih Anak ${curShort} Mau Dikasih Soal "${cleanTopik}"?`,
        subcopy: `Kalau anak ${curShort} dikasih soal ${cleanTopik}, belum selesai gurunya baca nomor satu, nilainya udah pada 100 semua sambil merem!`,
        primaryBtn: { label: `Turunkan ke TK / PAUD & Buat Soalnya →`, jenjang: 'TK / PAUD', mapel: 'PAUD / TK', topik: cleanTopik },
        altBtn: { label: `Ganti Soal ${curShort} yang Menantang`, jenjang: jenjang, mapel: 'Matematika', topik: isSMA ? 'Trigonometri & Sudut Istimewa' : 'Pythagoras & Volume Bangun Ruang' }
      };
    }

    // 5. CROSS-SUBJECT GUARDRAIL (e.g., Bahasa Inggris + "Aritmatika", PAI + "Trigonometri", Matematika + "Fotosintesis"!)
    const mapelDom = mapelToDomain(mapel);
    const topicDom = detectTopicDomain(t);
    if (topicDom && !isDomainCompatible(mapelDom, topicDom)) {
      const dest = resolveBestDestinationForDomain(topicDom, jenjang);
      const curMapels = getMapelsForJenjang(jenjang);
      const curMeta = curMapels.find(x => x.value === mapel) || curMapels[0];
      const mapelNice = mapel || curMeta.value;
      const funnyQuips = {
        inggris: `Nanti muridnya malah bingung nyari rumus "${cleanTopik}" di dalam kamus Inggris–Indonesia!`,
        matematika: `Nanti anak-anak bingung mau pakai kalkulator atau penghapus buat ngerjain "${cleanTopik}"!`,
        pai: `Biar kelas agama tetap khusyuk dan nggak mendadak berubah jadi laboratorium "${cleanTopik}"!`,
        informatika: `Komputer sekolahnya aja ikut bengong kalau disuruh kompilasi soal "${cleanTopik}"!`,
        bahasa_indo: `Kamus KBBI-nya langsung geleng-geleng kepala kalau ditanya soal "${cleanTopik}"!`
      };
      const quip = funnyQuips[mapelDom] || `Topik "${cleanTopik}" itu rumahnya di ${dest.displayName}, bukan ${mapelNice}!`;
      const tierTag = dest.jenjang !== jenjang ? ` (${dest.jenjang.split(' ')[0]})` : '';
      return {
        kind: 'cross-subject',
        sticker: 'mapel-confused',
        badge: 'Salah Kamar Mapel · Penjaga Akal Sehat',
        headline: `Waduh... Masa ${mapelNice} Minta Soal "${cleanTopik}" Sih, Guys?!`,
        subcopy: `${quip} Klik 1 tombol di bawah ini supaya langsung masuk ke mata pelajaran yang pas:`,
        primaryBtn: {
          label: `Pindah ke ${dest.displayName}${tierTag} & Buat "${cleanTopik}" →`,
          jenjang: dest.jenjang,
          mapel: dest.mapel,
          topik: cleanTopik
        },
        altBtn: {
          label: `Tetap di ${mapelNice} — Buat "${curMeta.sample}"`,
          jenjang,
          mapel: curMeta.value,
          topik: curMeta.sample
        }
      };
    }

    return null;
  }

  /* Dedicated 30-Question Visual Emoji Counting Generator for TK / PAUD (When Teacher Asks for Berhitung / Angka!) */
  function generateTKCountingSet(count = 30) {
    const items = [
      { emoji: '🍎', name: 'Apel' },
      { emoji: '🍌', name: 'Pisang' },
      { emoji: '🍓', name: 'Stroberi' },
      { emoji: '⭐', name: 'Bintang' },
      { emoji: '🎈', name: 'Balon' },
      { emoji: '🐥', name: 'Anak Ayam' },
      { emoji: '🦋', name: 'Kupu-kupu' },
      { emoji: '🍪', name: 'Biskuit' }
    ];
    const out = [];
    const seen = new Set();
    let tries = 0;
    while (out.length < count && tries < 240) {
      tries++;
      const it = items[tries % items.length];
      const isAdd = tries % 3 !== 0;
      let q, ansNum, hint;
      if (isAdd) {
        const a = 1 + (tries % 5);
        const b = 1 + ((tries * 3) % 5);
        ansNum = a + b;
        q = `${it.emoji.repeat(a)} + ${it.emoji.repeat(b)} = Berapa jumlah semua ${it.name.toLowerCase()}-nya?`;
        hint = `Yuk hitung pelan-pelan bersama: ${a} ditambah ${b} jadi ${ansNum} ${it.name.toLowerCase()}!`;
      } else {
        const a = 3 + (tries % 6);
        const b = 1 + (tries % (a - 1));
        ansNum = a - b;
        q = `${it.emoji.repeat(a)} − ${it.emoji.repeat(b)} = Sisa berapa ${it.name.toLowerCase()}-nya?`;
        hint = `Awalnya ada ${a}, diambil ${b}, sisanya tinggal ${ansNum} ${it.name.toLowerCase()}!`;
      }
      if (seen.has(q)) continue;
      seen.add(q);
      const cands = new Set([ansNum]);
      [1, -1, 2, -2, 3].forEach(d => { if (cands.size < 4 && ansNum + d >= 1 && ansNum + d <= 12) cands.add(ansNum + d); });
      let fill = 1;
      while (cands.size < 4) { cands.add(fill++); }
      const arr = Array.from(cands).sort(() => Math.random() - 0.5);
      out.push({
        q,
        opts: arr.map(n => `${n} ${it.name}`),
        ans: arr.indexOf(ansNum),
        hint
      });
    }
    return out;
  }

  function runOfflineBanks({ jenjang, mapel, topik, count = 30, style = 'Kurikulum Merdeka' }) {
    const m = (mapel || '').toLowerCase();
    const t = (topik || '').toLowerCase().trim();

    // 0.5. PRIORITY: 2000× HOTS / AKM / Jenjang-Tiered / Style-Aware Question Engine!
    if (typeof window !== 'undefined' && window.SorakEngine2000) {
      const rawExtra = (window.SorakCurriculum && window.SorakCurriculum.getRawPools) ? window.SorakCurriculum.getRawPools() : {};
      const ppknOnly = PPKN_BHS_SD_30.slice(0, 14).concat(PPKN_BHS_SD_30.slice(28, 30));
      const bhsIndoOnly = PPKN_BHS_SD_30.slice(14, 28);
      const upgraded = window.SorakEngine2000.generateUpgraded({
        jenjang, mapel, topik, count, style,
        fallbackPools: {
          ...rawExtra,
          tk: TK_PAUD_30,
          ipas: IPAS_SD_30,
          english: ENGLISH_30,
          ppkn: ppknOnly,
          bhsIndo: bhsIndoOnly
        }
      });
      if (upgraded && upgraded.questions && upgraded.questions.length) return upgraded;
    }

    // 1. PAUD / TK Early Childhood Visual Banks (Strictly Sorted by TK Sub-Mapel!)
    if (jenjang.includes('TK') || jenjang.includes('PAUD') || m.includes('paud') || m.includes('tk')) {
      if (m.includes('inggris')) {
        return { questions: [...TK_ENGLISH_20].sort(() => Math.random() - 0.5).slice(0, Math.min(count, TK_ENGLISH_20.length)), source: 'offline-smart', label: 'Bank Bahasa Inggris TK' };
      }
      if (m.includes('pai') || m.includes('agama')) {
        if (typeof window !== 'undefined' && window.SorakCurriculum) {
          const pai = window.SorakCurriculum.matchExtraSubject({ jenjang, mapel: 'PAI & Budi Pekerti', topik: topik || 'akhlak', count });
          if (pai && pai.questions && pai.questions.length) return pai;
        }
      }
      if (m.includes('berhitung') || (/\b(hitung|berhitung|angka|tambah|kurang|jumlah|bilangan)\b/.test(t) && !/hewan|warna/.test(t))) {
        return { questions: generateTKCountingSet(count), source: 'offline-smart', label: 'Bank Berhitung Visual TK' };
      }
      if (!t || /\b(hewan|binatang|suara|warna|bentuk|bangun|huruf|abjad|kebiasaan|sopan|buah|kendaraan|mengenal|tematik|ulangan|latihan)\b/.test(t)) {
        let pool = [...TK_PAUD_30];
        if (/hewan|binatang|suara/.test(t) && !/warna|hitung/.test(t)) {
          pool = [...TK_PAUD_30.slice(0, 10), ...TK_PAUD_30.slice(10)];
        } else if (/warna|bentuk|bangun/.test(t) && !/hewan|hitung/.test(t)) {
          pool = [...TK_PAUD_30.slice(10, 16), ...TK_PAUD_30.slice(0, 10), ...TK_PAUD_30.slice(16)];
        }
        return { questions: pool.slice(0, Math.min(count, pool.length)), source: 'offline-smart', label: 'Bank Visual TK / PAUD' };
      }
      return null;
    }

    // 2. Expanded 11 Instant Indonesian Curriculum Engines (Word-Boundary Hardened!)
    if (typeof window !== 'undefined' && window.SorakCurriculum) {
      const extra = window.SorakCurriculum.matchExtraSubject({ jenjang, mapel, topik, count });
      if (extra && extra.questions && extra.questions.length) return extra;
    }

    // 3. Specific Math Sub-Engines (Always accurate to requested math branch!)
    if (/\b(kalkulus|limit|turunan|diferensial|integral|gradien)\b/.test(t)) {
      return { questions: generateCalculusSet(topik, count), source: 'offline-smart', label: 'Bank Kalkulus Dasar' };
    }
    if (/\b(pythagoras|pitagoras|hipotenusa|sisi miring|kubus|balok|volume)\b/.test(t)) {
      return { questions: generatePythagorasGeoSet(count), source: 'offline-smart', label: 'Bank Pythagoras & Geometri' };
    }
    if (/\b(statistika|rata-rata|mean|median|modus|peluang)\b/.test(t)) {
      return { questions: generateStatistikaSet(count), source: 'offline-smart', label: 'Bank Statistika' };
    }
    if (/\b(pecahan|persen|diskon|perbandingan|rasio|desimal)\b/.test(t)) {
      return { questions: generatePecahanPersenSet(count), source: 'offline-smart', label: 'Bank Pecahan & Persen' };
    }

    const isGeneric = !t || /\b(ulangan|latihan|uts|uas|pas|pts|review|ujian|semester|bab\s*\d+|kuis)\b/.test(t);

    // 4. General Math & Arithmetic (SD Operasi Bilangan / SMP-SMA Barisan Aritmatika & Aljabar!)
    if (/\b(perkalian|pembagian|keliling|penjumlahan|pengurangan|bilangan bulat|aljabar|segitiga|persamaan|barisan|deret|aritmatika|aritmetika|pangkat|bangun datar|bangun ruang)\b/.test(t) || (isGeneric && m.includes('matematika'))) {
      return { questions: generateMathSet(jenjang, topik, count), source: 'offline-smart', label: 'Bank Matematika' };
    }

    // 5. Curated Indonesian Curriculum Banks (Cleanly Separated by Mapel!)
    if (/\b(vocab|vocabulary|grammar|tenses|simple present|past tense|english|inggris|verb|noun|dialog|colors|animals|daily)\b/.test(t) || (isGeneric && m.includes('inggris'))) {
      return { questions: [...ENGLISH_30].sort(() => Math.random() - 0.5).slice(0, Math.min(count, ENGLISH_30.length)), source: 'offline-smart', label: 'Bank Bahasa Inggris' };
    }
    if (/\b(ekosistem|siklus air|sifat air|air asin|air laut|salinitas|energi|rantai makanan|fotosintesis|gaya|panas|kalor|tumbuhan|hewan|metamorfosis|tata surya|planet|gerhana|simbiosis|wujud|cahaya|bunyi|magnet|listrik)\b/.test(t) || (isGeneric && m === 'ipas')) {
      return { questions: [...IPAS_SD_30].sort(() => Math.random() - 0.5).slice(0, Math.min(count, IPAS_SD_30.length)), source: 'offline-smart', label: 'Bank IPAS SD' };
    }
    const ppknOnly = PPKN_BHS_SD_30.slice(0, 14).concat(PPKN_BHS_SD_30.slice(28, 30));
    const bhsIndoOnly = PPKN_BHS_SD_30.slice(14, 28);
    if (m.includes('pancasila') || (/\b(pancasila|bhinneka|budaya|ppkn|gotong royong|hak|kewajiban|toleransi|rumah adat|sila)\b/.test(t) && !m.includes('bahasa indonesia'))) {
      const pool = [...ppknOnly, ...PPKN_BHS_SD_30.slice(14)].slice(0, Math.min(count, PPKN_BHS_SD_30.length));
      return { questions: pool, source: 'offline-smart', label: 'Bank Pendidikan Pancasila' };
    }
    if (m.includes('bahasa indonesia') || /\b(kata baku|kbbi|imbuhan|majas|kalimat|sinonim|antonim|pantun|protagonis|amanat|sastra|teks)\b/.test(t)) {
      const pool = [...bhsIndoOnly, ...PPKN_BHS_SD_30.slice(0, 14)].slice(0, Math.min(count, PPKN_BHS_SD_30.length));
      return { questions: pool, source: 'offline-smart', label: 'Bank Bahasa Indonesia' };
    }
    if (/\b(besaran|sel|sejarah|ekonomi|fisika|newton|atom|peta|asean|kemerdekaan|penjajahan)\b/.test(t) || (isGeneric && (m.includes('ipa') || m.includes('ips')))) {
      return { questions: [...SMP_IPA_IPS_30].sort(() => Math.random() - 0.5).slice(0, Math.min(count, SMP_IPA_IPS_30.length)), source: 'offline-smart', label: 'Bank IPA & IPS Terpadu' };
    }

    return null;
  }

  function generateOfflineMatched({ jenjang, mapel, topik, count = 30, style = 'Kurikulum Merdeka' }) {
    // 0. Always Run 2D Curriculum Sanity Guardrail First!
    const mismatch = detectCurriculumMismatch(jenjang, mapel, topik);
    if (mismatch) {
      return { questions: [], source: 'mismatch', mismatch };
    }

    // 1. EXACT MATCH ALWAYS WINS FIRST — NEVER mutate a valid user topic before trying exact banks!
    const exactRes = runOfflineBanks({ jenjang, mapel, topik, count, style });
    if (exactRes && exactRes.questions && exactRes.questions.length) {
      return exactRes;
    }

    // 2. FALLBACK ONLY: If exact match missed, try Levenshtein typo auto-correction (e.g. "Fotosintsis" -> "Fotosintesis")!
    const fuzzy = fuzzyNormalizeTopic(topik);
    if (fuzzy.hasCurriculumFix && fuzzy.pretty && fuzzy.pretty.toLowerCase() !== String(topik || '').trim().toLowerCase()) {
      const fuzzyRes = runOfflineBanks({ jenjang, mapel, topik: fuzzy.pretty, count, style });
      if (fuzzyRes && fuzzyRes.questions && fuzzyRes.questions.length) {
        return { ...fuzzyRes, correctedFrom: String(topik || '').trim(), correctedTo: fuzzy.pretty };
      }
    }

    // 3. Custom Niche Topic: Offer Teacher-Friendly 1-Click Notes Importer
    return { questions: [], source: 'needs_notes', missingTopic: topik };
  }

  async function generateDetailed({ jenjang, mapel, topik, count = 30, style = 'Kurikulum Merdeka' }) {
    // Always run 2D Curriculum Sanity Guardrail first (even when Live AI is active — instant viral UX + saves tokens!)
    const mismatch = detectCurriculumMismatch(jenjang, mapel, topik);
    if (mismatch) {
      return { questions: [], source: 'mismatch', mismatch };
    }

    if (hasLiveAI()) {
      try {
        return await callLiveGemini({ jenjang, mapel, topik, count, style });
      } catch (err) {
        const offline = generateOfflineMatched({ jenjang, mapel, topik, count, style });
        if (offline.questions.length) {
          return { ...offline, aiError: err.message };
        }
        return { questions: [], source: 'ai_error', missingTopic: topik, aiError: err.message };
      }
    }
    return generateOfflineMatched({ jenjang, mapel, topik, count, style });
  }

  async function generate(opts) {
    const res = await generateDetailed(opts);
    return res.questions;
  }

  // Pareto-weighted Quick Presets matching Kemendikdasmen 2025/2026 distribution (100% aligned with JENJANG_MAPELS!)
  const QUICK_PRESETS = [
    { jenjang: 'TK / PAUD', mapel: 'PAUD / TK', topik: 'Mengenal Hewan, Warna & Bentuk', tier: 'tk' },
    { jenjang: 'SD (Kelas 1–6)', mapel: 'IPAS', topik: 'Ekosistem, Siklus Air & Energi', tier: 'sd' },
    { jenjang: 'SD (Kelas 1–6)', mapel: 'Matematika', topik: 'Perkalian, Pembagian & Keliling', tier: 'sd' },
    { jenjang: 'SD (Kelas 1–6)', mapel: 'Pendidikan Pancasila', topik: 'Pancasila, Budaya & Kewajiban', tier: 'sd' },
    { jenjang: 'SMP (Kelas 7–9)', mapel: 'Matematika', topik: 'Pythagoras & Volume Bangun Ruang', tier: 'smp' },
    { jenjang: 'SMP (Kelas 7–9)', mapel: 'IPA Terpadu', topik: 'Hukum Newton, Sel & Asam Basa', tier: 'smp' },
    { jenjang: 'SMA (Kelas 10–12)', mapel: 'Matematika', topik: 'Trigonometri & Sudut Istimewa', tier: 'sma' }
  ];

    return {
    generate, generateDetailed, detectCurriculumMismatch, fuzzyNormalizeTopic, getAIConfig, saveAIConfig, hasLiveAI,
    JENJANG_MAPELS, getMapelsForJenjang, getPlaceholderFor, getTopicChipsFor, QUICK_PRESETS
  };
})();
