(function () {
  'use strict';

  window.SINAAT_QUIZ_GROUPS = [
    { id: 'g1', chIds: ['1', '2'], short: 'Epigraf & Mukadimah', title: 'Epigraf Pembuka & Mukadimah: Jurutera Kehidupan' },
    { id: 'g2', chIds: ['3'], short: 'Bab 1: Sunnah Kesetiaan', title: 'Bab 1: Kesetiaan Sebagai Sunnah Alam' },
    { id: 'g3', chIds: ['4'], short: 'Bab 2: Pasukan Pembina', title: 'Bab 2: Pasukan Pembina & Bank Kesetiaan' },
    { id: 'g4', chIds: ['5'], short: 'Bab 3: Kaedah Menyeluruh', title: 'Bab 3: Pengukuhan Kaedah Menyeluruh (Naẓariyyat al-Fursān)' },
    { id: 'g5', chIds: ['6'], short: 'Bab 4: Kreativiti Tamadun', title: 'Bab 4: Orang-Orang Beriman dan Beramal Soleh' },
    { id: 'g6', chIds: ['7'], short: 'Bab 5: Haluan & Syarat', title: 'Bab 5: Pembetulan Haluan dan Syarat-Syarat' },
    { id: 'g7', chIds: ['8'], short: 'Bab 6: Benteng Pemelihara', title: 'Bab 6: Sepuluh Benteng Pemelihara (Al-‘Awāṣim)' },
    { id: 'g8', chIds: ['9', '10', '11'], short: 'Penutup & Intisari', title: 'Penutup (12 Pembaharuan), Intisari & Blurb Akhir' }
  ];

  window.SINAAT_QUIZ = [
    // ===================== G1: EPIGRAF & MUKADIMAH (8: 3s, 1m, 1mt, 1tf, 2f) =====================
    {
      groupId: 'g1',
      type: 'single',
      topic: 'Epigraf Pembuka',
      q: 'Apakah seruan teras Epigraf Pembuka kitab Ṣinā‘at al-Ḥayāh terhadap pendakwah Muslim?',
      opts: [
        'Mengekalkan tradisi lama tanpa menilai semula kesannya di lapangan',
        'Memecahkan kejumudan berfikir dan mangga usang, lalu melangkah ke ufuk luas bersama ilmu dan al-Quran untuk memutar roda ketamadunan',
        'Mengasingkan diri daripada kehidupan masyarakat demi menjaga ketenangan hati',
        'Menyerahkan urusan pembinaan tamadun sepenuhnya kepada golongan sekular'
      ],
      ans: 1,
      exp: 'Epigraf puitis pembuka menyeru pendakwah memecahkan mangga usang kejumudan dan menggabungkan ilmu dengan wahyu al-Quran demi membina tamadun Islam.'
    },
    {
      groupId: 'g1',
      type: 'single',
      topic: 'Mukadimah — Muhasabah & Ijtihad',
      q: 'Dalam Mukadimah, apakah syarat psikologi utama agar muhasabah gerakan dakwah di garis hadapan mencapai kejayaan?',
      opts: [
        'Menyalahkan generasi terdahulu dan membuang prinsip asal Islam',
        'Kesediaan meninggalkan pendekatan lama yang terbukti lapuk apabila akal dan pengalaman menyingkap kesilapannya, sambil memelihara prinsip asal',
        'Membekukan sebarang bentuk ijtihad baharu dalam strategi tarbiah',
        'Menghapuskan perancangan jangka panjang dan bergerak secara spontan sahaja'
      ],
      ans: 1,
      exp: 'Pengarang menekankan keberanian keluar daripada taklid terhadap wasilah lama yang lapuk tanpa sesekali mengorbankan prinsip thābit syarak.'
    },
    {
      groupId: 'g1',
      type: 'single',
      topic: 'Peranan Pendakwah ("Jurutera Kehidupan")',
      q: 'Mengikut Mukadimah Ṣinā‘at al-Ḥayāh, bagaimanakah kedudukan pendakwah ketika memandu masyarakat ("di atas arus")?',
      opts: [
        'Tampil sebagai penguasa keras yang mendominasi dari atas',
        'Tampil sebagai jurutera kehidupan dan pelayan masyarakat yang menambat kesetiaan jiwa melalui pintu fitrah, kelembutan, dan ketenangan',
        'Hanya mengutus risalah bertulis tanpa turun menyantuni masyarakat',
        'Mengikuti sahaja kehendak arus tanpa sebarang agenda pembaikan'
      ],
      ans: 1,
      exp: 'Pendakwah tampil menerusi pintu fitrah sebagai penyelesai masalah dan jurutera kehidupan, bukan sebagai penguasa yang menekan dari atas.'
    },
    {
      groupId: 'g1',
      type: 'multi',
      topic: 'Empat Dimensi Epigraf & Mukadimah',
      q: 'Pilih pernyataan yang BETUL mengenai gagasan awal Ṣinā‘at al-Ḥayāh dalam bahagian Epigraf dan Mukadimah:',
      opts: [
        'Teori ini memadukan warisan ulama salaf dan tokoh siasah umat dengan metodologi ilmiah moden',
        'Kemajuan dakwah global menuntut penilaian semula aset dan penjadualan pelan di garis hadapan',
        'Kemenangan hakiki diukur semata-mata dengan kekuasaan politik dan meremehkan ilmu',
        'Memadukan wahyu al-Kitab dengan ilmu semasa menjadi kunci memutar roda ketamadunan'
      ],
      ans: [0, 1, 3],
      exp: 'Bahagian pembuka menegaskan gabungan ilmu wahyu dan metodologi ilmiah moden serta muhasabah aset gerak kerja, bukan mengejar politik sambil mengabaikan ilmu.'
    },
    {
      groupId: 'g1',
      type: 'match',
      topic: 'Padanan Dimensi Falsafah Epigraf',
      q: 'Padankan simbol dalam Epigraf Pembuka (Kolum A) dengan tafsiran manhajinya (Kolum B):',
      pairs: [
        { a: 'Memecahkan mangga usang', b: 'Keberanian meninggalkan taklid cara fikir dan wasilah yang jumud' },
        { a: 'Melangkah ke ufuk yang luas', b: 'Keterbukaan dakwah menguasai medan tamadun dan masyarakat umum' },
        { a: 'Ilmu bersama al-Kitab', b: 'Paduan wahyu al-Quran dengan penguasaan disiplin ilmu semasa' },
        { a: 'Kembali ke pintu fitrah', b: 'Pendekatan lembut yang menambat kesetiaan jiwa manusia tanpa paksaan' }
      ],
      exp: 'Simbol-simbol ini menjadi kerangka falsafah kepada keseluruhan teori membina kehidupan dalam kitab ini.'
    },
    {
      groupId: 'g1',
      type: 'tf',
      topic: 'Sifat Thābit vs Wasilah dalam Muhasabah',
      q: 'Menurut Mukadimah Ṣinā‘at al-Ḥayāh, berijtihad memperbaharui pendekatan dakwah yang gagal bererti pendakwah perlu meninggalkan prinsip akidah dan hukum asal Islam agar sesuai dengan selera moden.',
      ans: false,
      exp: 'Salah! Yang berubah dan dinilai semula ialah wasilah serta pendekatan lama yang terbukti kurang berkesan oleh pengalaman, sedangkan prinsip asal dan syariat Allah tetap dipelihara utuh.'
    },
    {
      groupId: 'g1',
      type: 'fill',
      topic: 'Lengkapkan Fokus Mukadimah',
      q: 'Lengkapkan rumusan gagasan jurutera kehidupan dalam Mukadimah:',
      parts: [
        'Pendekatan Ṣinā‘at al-Ḥayāh menggabungkan pengajaran daripada ulama [0] umat dengan metodologi ilmiah moden, sambil melatih pendakwah keluar daripada [1] terhadap cara lama yang tidak lagi berkesan.'
      ],
      blanks: [
        { opts: ['salaf', 'materialis Barat', 'atheis'], ans: 0 },
        { opts: ['keikhlasan', 'taklid jumud', 'musyawarah'], ans: 1 }
      ],
      exp: 'Al-Rāsyid menggabungkan legasi salaf dan kepimpinan umat dengan metodologi ilmiah moden, meninggalkan taklid jumud.'
    },
    {
      groupId: 'g1',
      type: 'fill',
      topic: 'Lengkapkan Gerak Kerja Epigraf',
      q: 'Isikan tempat kosong berkaitan hala tuju epigraf pembuka:',
      parts: [
        'Epigraf pembuka menyeru pendakwah memulakan langkah dengan ilmu yang dipandu oleh wahyu [0], tampil memandu umat di atas arus sebagai pembina dan [1] kehidupan yang menyantuni fitrah.'
      ],
      blanks: [
        { opts: ['al-Quran', 'adat jahiliah', 'emosi semata'], ans: 0 },
        { opts: ['jurutera', 'penonton', 'pengkritik'], ans: 0 }
      ],
      exp: 'Wahyu al-Quran dan ilmu menjadi asas jurutera kehidupan.'
    },

    // ===================== G2: BAB 1 KESETIAAN SEBAGAI SUNNAH ALAM (12: 5s, 2m, 2mt, 1tf, 2f) =====================
    {
      groupId: 'g2',
      type: 'single',
      topic: 'Sunnah Kosmos & Struktur Atom',
      q: 'Dalam Bab 1, apakah pengajaran utama daripada fenomena struktur atom apabila bilangan elektron melebihi 90?',
      opts: [
        'Atom menjadi semakin kukuh tanpa memerlukan teras nukleus',
        'Orbit menjadi gelisah dan elektron mudah terlepas lari—mengajar bahawa penghimpunan pengikut tanpa saluran perancangan dan jalur sederhana (al-namaṭ al-awsaṭ) mengundang perpecahan',
        'Elektron bertukar menjadi proton secara automatik',
        'Gerakan dakwah wajib berhenti mengambil ahli baharu selama-lamanya'
      ],
      ans: 1,
      exp: 'Unsur berat yang melebihi 90 elektron tidak stabil (radioaktif); begitu juga jemaah yang menghimpun manusia melebihi keupayaan nukleus pembina dan perancangan tersusun.'
    },
    {
      groupId: 'g2',
      type: 'single',
      topic: 'Pusat Kekuatan & Kepimpinan Bertingkat',
      q: 'Berdasarkan pemerhatian kosmos dalam Bab 1 (daripada atom hingga supergugusan galaksi), mengapa organisasi dakwah memerlukan kepimpinan bertingkat?',
      opts: [
        'Agar tiada ahli berani memberi pandangan atau cadangan baharu',
        'Kerana alam semesta sendiri tersusun tunduk kepada pusat kekuatan (miḥwar) yang lebih besar demi menjamin keselarasan dan mengelakkan pertelagahan',
        'Untuk menyamai struktur pemerintahan tentera asing',
        'Supaya semua aktivis bekerja secara terpisah tanpa koordinasi'
      ],
      ans: 1,
      exp: 'Kepatuhan orbit kepada nukleus dan gugusan bintang kepada pusat yang lebih besar melambangkan tata tertib kepimpinan berpusat dan kesatuan.'
    },
    {
      groupId: 'g2',
      type: 'single',
      topic: 'Maklum Balas Segera (Al-Luṭf al-Rabbānī)',
      q: 'Apakah yang dimaksudkan oleh pengarang dengan fenomena "Maklum Balas Segera" (al-Luṭf al-Rabbānī) dalam pergerakan hidup mukmin?',
      opts: [
        'Hanya manusia berkuasa mampu menentukan masa depan tanpa takdir Allah',
        'Amal soleh atau dosa seseorang pada waktu malam sering memantul secara langsung pada kelancaran atau kekusutan urusan hariannya keesokan hari sebagai teguran kasih sayang Allah',
        'Segala gangguan harian berpunca semata-mata daripada nasib buruk',
        'Doa dan istighfar tidak memberi kesan kepada urusan duniawi'
      ],
      ans: 1,
      exp: 'Gangguan kecil harian ialah isyarat kasih sayang (luṭf) Ilahi untuk mempercepatkan taubat dan membetulkan langkah mukmin.'
    },
    {
      groupId: 'g2',
      type: 'single',
      topic: 'Kesudahan Sejarah & Kezaliman',
      q: 'Siapakah tiga golongan yang dinyatakan dalam Bab 1 sebagai pemilik kesudahan kemenangan (al-‘āqibah) menurut ketetapan takdir Ilahi?',
      opts: [
        'Pengumpul harta, ahli politik oportunis, dan golongan berkecuali',
        'Orang mukmin yang bertakwa, pembawa islah (muṣliḥīn), dan orang yang teraniaya apabila mereka bersabar serta memelihara sunnah kebenaran',
        'Golongan yang paling ramai jumlah pengikutnya sahaja',
        'Mereka yang berdiam diri melihat kezaliman tanpa bertindak'
      ],
      ans: 1,
      exp: 'Subtajuk Bab 1 menegaskan: Pengakhiran hanya dimiliki oleh mukmin, sang pembina islah, dan orang yang dizalimi.'
    },
    {
      groupId: 'g2',
      type: 'single',
      topic: 'Firasat & Tanda Masa Depan (Al-Qarā’in)',
      q: 'Apakah peranan "tanda firasat yang mengkhabarkan berita hari esok" (al-qarā’in) bagi para perancang gerak kerja dakwah dalam Bab 1?',
      opts: [
        'Mengamalkan ramalan tilik nasib yang bertentangan dengan syarak',
        'Membaca isyarat perubahan realiti dan petunjuk takdir dengan kejernihan iman supaya gerakan dapat menerbitkan fiqh dakwah yang tepat mendahului zaman',
        'Menunggu peristiwa berlaku dahulu baru mula berfikir',
        'Mengabaikan analisis fakta kerana semuanya sudah tertulis'
      ],
      ans: 1,
      exp: 'Bab 1 menerbitkan fiqh dakwah daripada sifat penciptaan dan neraca takdir, diiringi kepekaan membaca tanda (qarā’in) perubahan.'
    },
    {
      groupId: 'g2',
      type: 'multi',
      topic: 'Empat Pengajaran Struktur Atom',
      q: 'Tandakan pengajaran-pengajaran TEPAT daripada analogi struktur atom terhadap gerak kerja dakwah dalam Bab 1:',
      opts: [
        'Nukleus ilmu dan bakat pembina menjadi daya tarikan yang menentukan kekuatan kesetiaan pengikut',
        'Ikatan pakatan (al-ḥilf) antara atom berlainan melahirkan molekul bermanfaat seperti ubat dan makanan',
        'Keseimbangan penghimpunan mesti dipelihara agar organisasi tidak retak akibat tiada saluran perancangan',
        'Setiap ahli bebas bergerak keluar daripada orbit kepimpinan tanpa sebarang disiplin'
      ],
      ans: [0, 1, 2],
      exp: 'Keempat-empat pengajaran atom menuntut kepimpinan bertingkat, keseimbangan bilangan, kekuatan nukleus ilmu, serta kebijaksanaan pakatan (al-ḥilf).'
    },
    {
      groupId: 'g2',
      type: 'multi',
      topic: 'Ketelitian Urusan & Kepantasan Pelaksanaan',
      q: 'Pilih gabungan nilai kerja yang ditekankan dalam Bab 1 ("Ketelitian dalam Berurusan dan Kepantasan dalam Pelaksanaan"):',
      opts: [
        'Menjaga kejituan dan integriti dalam setiap urusan amanah bersama masyarakat',
        'Menggerakkan tindakan secara tangkas apabila peluang masa dan takdir terbuka',
        'Menangguhkan keputusan berbulan-bulan demi alasan kesempurnaan teori',
        'Melahirkan fiqh dakwah daripada penelitian sunnah penciptaan dan takdir'
      ],
      ans: [0, 1, 3],
      exp: 'Al-Rāsyid menggandingkan ketelitian (diqqah) dalam urusan dengan kepantasan (sur‘ah) dalam pelaksanaan demi merebut kesempatan zaman.'
    },
    {
      groupId: 'g2',
      type: 'match',
      topic: 'Padanan Istilah Sunnah Alam (Bab 1)',
      q: 'Padankan istilah Arab dalam Bab 1 (Kolum A) dengan maknanya dalam konteks gerak kerja dakwah (Kolum B):',
      pairs: [
        { a: 'Al-Walā’ (الْوَلَاء)', b: 'Kesetiaan dan ikatan kecenderungan hati terhadap pusat kebenaran' },
        { a: 'Miḥwar / Bu’rah', b: 'Pusat kekuatan atau nukleus kepimpinan yang menyatukan orbit gerak' },
        { a: 'Al-Ḥilf (الْحِلْف)', b: 'Ikatan pakatan strategik antara unsur berbeza demi maslahah bersama' },
        { a: 'Al-Luṭf al-Rabbānī', b: 'Teguran halus Ilahi melalui pantulan segera amal dan urusan harian' }
      ],
      exp: 'Memahami istilah teras Bab 1 menolong kita melihat keserupaan hukum alam dengan psikologi sosial dakwah.'
    },
    {
      groupId: 'g2',
      type: 'match',
      topic: 'Padanan Fenomena Kosmos & Hukum Gerak Kerja',
      q: 'Padankan fenomena alam (Kolum A) dengan prinsip dakwah yang diterbitkan daripadanya (Kolum B):',
      pairs: [
        { a: 'Atom melebihi 90 elektron', b: 'Penghimpunan ahli tanpa saluran dan jalur sederhana mencetuskan kegelisahan' },
        { a: 'Gugusan bintang tunduk kepada pusat', b: 'Keperluan struktur kepimpinan bertingkat untuk mengelakkan pertelagahan' },
        { a: 'Gabungan atom menjadi molekul ubat', b: 'Manfaat pakatan bersama golongan sehaluan dalam masyarakat' },
        { a: 'Daya cas positif nukleus', b: 'Tarikan pengikut berkadar terus dengan kekuatan ilmu dan bakat pembina' }
      ],
      exp: 'Bab 1 memperlihatkan bagaimana wahyu penciptaan menyokong sunnah pengurusan organisasi dakwah.'
    },
    {
      groupId: 'g2',
      type: 'tf',
      topic: 'Tingkah Laku Manusia vs Perilaku Atom',
      q: 'Menurut Bab 1, semakin kuat teras ilmu, keikhlasan, dan keupayaan seseorang pembina kehidupan (ibarat nukleus atom), semakin ramai pengikut yang dapat dihimpun dan dipimpin dengan stabil di dalam orbit gerak kerjanya.',
      ans: true,
      exp: 'Benar! Daya tarikan dan keupayaan mengekalkan kestabilan orbit manusia berkadar terus dengan keutuhan ilmu, akhlak, dan bakat pemimpin terasnya.'
    },
    {
      groupId: 'g2',
      type: 'fill',
      topic: 'Lengkapkan Neraca Bab 1',
      q: 'Lengkapkan gagasan utama Bab 1 tentang kesetiaan sebagai sunnah alam:',
      parts: [
        'Daripada skala galaksi hingga struktur [0], alam bergerak tunduk di bawah pusat kekuatan melalui sunnah kesetiaan (al-walā’). Dalam menguruskan ahli pula, organisasi dakwah mesti mengekalkan jalur [1] agar tidak goyah.'
      ],
      blanks: [
        { opts: ['atom', 'pasir pantai', 'bayang-bayang'], ans: 0 },
        { opts: ['ekstrem melampau', 'sederhana (al-namaṭ al-awsaṭ)', 'pasif'], ans: 1 }
      ],
      exp: 'Al-Rāsyid membandingkan kesetiaan kosmik galaksi-atom dan menekankan kesederhanaan (al-namaṭ al-awsaṭ) sebagai pengawal kestabilan.'
    },
    {
      groupId: 'g2',
      type: 'fill',
      topic: 'Lengkapkan Fiqh Takdir Bab 1',
      q: 'Isikan tempat kosong berkaitan pelaksanaan dan kesudahan sejarah:',
      parts: [
        'Pembina kehidupan menggandingkan ketelitian dalam [0] dengan kepantasan dalam pelaksanaan, serta yakin bahawa pengakhiran yang mulia dijanjikan kepada orang mukmin, pembina [1], dan mereka yang dizalimi.'
      ],
      blanks: [
        { opts: ['berurusan', 'bertangguh', 'membangkang'], ans: 0 },
        { opts: ['islah', 'perpecahan', 'khayalan'], ans: 0 }
      ],
      exp: 'Subtajuk Bab 1 menegaskan ketelitian dalam berurusan, kepantasan dalam pelaksanaan, serta jaminan kesudahan bagi mukmin dan muṣliḥ.'
    },

    // ===================== G3: BAB 2 PASUKAN PEMBINA (12: 5s, 2m, 2mt, 1tf, 2f) =====================
    {
      groupId: 'g3',
      type: 'single',
      topic: 'Bank Kesetiaan (Bank al-Tarjīḥ)',
      q: 'Mengikut kalkulus pengaruh sosial Bab 2 dalam sebuah negara berpenduduk 20 juta orang (dengan 500,000 penentu pendapat), berapakah kesetiaan yang memadai untuk memberatkan neraca (tarjīḥ) serta jumlah pembina mahir yang menerajuinya?',
      opts: [
        'Memerlukan 10 juta kader sepenuh masa tanpa golongan awam',
        'Memerlukan kesetiaan 250,000 orang yang diterajui sekitar 3,000 pembina kehidupan mahir (atau ~1,000 tokoh bertaraf mujtahid dalam bidang masing-masing)',
        'Hanya memerlukan 50 ahli politik di parlimen tanpa ilmuwan dan pedagang',
        'Memerlukan semua 20 juta penduduk menjadi ahli berbaiah penuh'
      ],
      ans: 1,
      exp: 'Bab 2 merumuskan bahawa 250,000 kesetiaan sudah cukup memberatkan neraca kelompok penentu pendapat, dan ia boleh dipacu oleh 3,000 pembina mahir atau 1,000 mujtahid bidang.'
    },
    {
      groupId: 'g3',
      type: 'single',
      topic: 'Ketaatan Penuh vs Kesetiaan Umum',
      q: 'Apakah kesilapan strategik gerakan Islam yang dikritik oleh pengarang pada awal Bab 2?',
      opts: [
        'Menubuhkan sekolah agama dan hospital kebajikan',
        'Menuntut ketaatan mutlak (al-ṭā‘ah) daripada orang awam—sesuatu yang hanya mampu dipikul kader teras (al-rawāḥil)—sehingga mengabaikan penghimpunan kesetiaan (al-walā’) masyarakat umum',
        'Mengajak golongan profesional menyertai usaha dakwah',
        'Menghantar pelajar mendalami bahasa Arab dan usul fiqh'
      ],
      ans: 1,
      exp: 'Orang awam sukar memikul komitmen disiplin penuh al-ṭā‘ah, namun mereka sedia memberi kesetiaan (al-walā’) apabila disantuni oleh tokoh-tokoh pembina yang bermanfaat.'
    },
    {
      groupId: 'g3',
      type: 'single',
      topic: 'Formula Kelayakan (Al-Akiffā’) Medan Moden',
      q: 'Apakah tiga unsur dalam "Formula Kelayakan" (al-Akiffā’) yang melayakkan pendakwah bersaing setaraf di pentas moden ("sifat ke-Quraisy-an moden")?',
      opts: [
        'Senjata, kuasa paksaan, dan propaganda palsu',
        'Harta (al-māl), Ilmu (al-‘ilm), dan Keindahan (al-jamāl)',
        'Keturunan bangsawan, gelaran politik, dan jumlah ahli semata-mata',
        'Pengasingan diri, sikap keras, dan retorik kosong'
      ],
      ans: 1,
      exp: 'Subtajuk akhir Bab 2 merumuskan formula tiga serangkai: Harta, Ilmu, dan Keindahan sebagai syarat daya saing bermaruah tanpa keganasan.'
    },
    {
      groupId: 'g3',
      type: 'single',
      topic: 'Pedagang Muslim ("Pembina kepada Para Pembina")',
      q: 'Mengapakah pengarang menyifatkan pedagang Muslim berwibawa dalam Bab 2 sebagai "pembina kepada para pembina" ("Antara Deritan Pena Qalam dan Gemerincing Emas")?',
      opts: [
        'Kerana mereka meninggalkan terus solat berjemaah dan majlis ilmu',
        'Kerana kemandirian ekonomi melalui industri, pertanian, hartanah, dan perdagangan membebaskan gerakan dakwah daripada kemiskinan dan membiayai para ulama serta pemikir',
        'Kerana wang boleh membeli kesetiaan orang munafik secara paksa',
        'Kerana kerja makan gaji dianggap haram di sisi syarak'
      ],
      ans: 1,
      exp: 'Pedagang Muslim menampung keperluan ummah dan membiayai tokoh ilmuwan serta projek kebudayaan agar gemerincing emas menyokong suara mimbar.'
    },
    {
      groupId: 'g3',
      type: 'single',
      topic: 'Peranan Pemikir Falsafah & Bahasa',
      q: 'Dalam Bab 2, apakah tujuan melahirkan sekelompok pemikir falsafah Muslim yang menguasai bahasa ahli falsafah seperti Descartes dan Kant?',
      opts: [
        'Untuk menukar akidah tauhid menjadi falsafah Yunani dan Eropah',
        'Untuk menguasai kerangka hujah moden sebagaimana al-Ghazālī mengkritik Tahāfut al-Falāsifah dari dalam ilmu mereka sendiri demi mempertahankan Islam secara ilmiah',
        'Supaya mereka berhenti merujuk al-Quran dan Sunnah',
        'Untuk menyibukkan masyarakat awam dengan perdebatan tanpa hasil'
      ],
      ans: 1,
      exp: 'Seperti Imam al-Ghazālī menguasai manhaj ahli falsafah sebelum mengkritiknya, pemikir Islam hari ini mesti memahami wacana falsafah moden secara mendalam.'
    },
    {
      groupId: 'g3',
      type: 'multi',
      topic: 'Kepelbagaian Pasukan Pembina ("Huruf, Teleskop & Pisau Bedah")',
      q: 'Pilih tokoh-tokoh pengkhususan yang diketengahkan dalam Bab 2 bagi menghimpun ribuan kesetiaan (Bank al-Tarjīḥ):',
      opts: [
        'Ulama syarak bertaraf mufti yang menguasai rujukan induk merentas mazhab',
        'Penyair dan penulis cerita yang menggerakkan emosi masyarakat dengan nilai Islam',
        'Doktor pakar bedah, ahli astronomi, arkitek, pengkhat, ahli arkeologi, serta pedagang Muslim',
        'Kelompok pengkritik pasif yang menolak semua cabang seni dan sains tabii'
      ],
      ans: [0, 1, 2],
      exp: 'Bab 2 menyenaraikan kesemua golongan profesional beriman — ulama, pemikir, penceramah, penyair, doktor, ahli falak, arkitek, pengkhat, sejarawan, ahli nasab dan usahawan.'
    },
    {
      groupId: 'g3',
      type: 'multi',
      topic: 'Kualiti Penceramah (Al-Wu‘‘āẓ) & Ulama Mufti',
      q: 'Tandakan syarat-syarat kecemerlangan bagi golongan Ulama dan Penceramah dalam Bab 2:',
      opts: [
        'Ulama menguasai kitab induk seperti al-Mabsūṭ, al-Mudawwanah, Ṣaḥīḥ al-Bukhārī dan Fatḥ al-Bārī',
        'Penceramah berbicara dengan bahasa sastera yang fasih serta nahu yang tepat',
        'Penceramah mesti bebas daripada menyebarkan hadis palsu dan kisah isrā’īliyyāt',
        'Ulama dan penceramah hanya perlu menghafal satu mazhab dan menolak dalil sahih lain'
      ],
      ans: [0, 1, 2],
      exp: 'Ketepatan rujukan muktabar dan kebersihan ucapan daripada hadis palsu menjadi syarat wibawa mimbar dakwah.'
    },
    {
      groupId: 'g3',
      type: 'match',
      topic: 'Padanan Kepakaran Pasukan Pembina (Bab 2)',
      q: 'Padankan bidang kepakaran dalam Bab 2 (Kolum A) dengan impak dakwahnya (Kolum B):',
      pairs: [
        { a: 'Doktor Pakar Bedah (50 tokoh)', b: 'Membina jaringan mesra dengan pesakit dan keluarga dari kedudukan berjasa' },
        { a: 'Arkitek Beriman (10 tokoh)', b: 'Membentuk cita rasa harmoni masyarakat menerusi simetri dan pemusatan' },
        { a: 'Ahli Astronomi & Falak', b: 'Mengangkat kewibawaan Islam melalui keajaiban kosmos di media dan universiti' },
        { a: 'Ahli Arkeologi & Nasab', b: 'Menyingkap ibrah tinggalan sejarah serta memperkukuh akhlak keluarga mulia' }
      ],
      exp: 'Setiap bidang profesional dan kesenian berperanan menjana kesetiaan masyarakat secara terancang.'
    },
    {
      groupId: 'g3',
      type: 'match',
      topic: 'Padanan Rangka "Huruf, Teleskop, dan Pisau Bedah"',
      q: 'Padankan simbol dalam subtajuk Bab 2 (Kolum A) dengan kumpulan pakar yang diwakilinya (Kolum B):',
      pairs: [
        { a: 'Huruf & Sastera', b: 'Penyair, penulis cerita dan pengkhat yang menyentuh nurani masyarakat' },
        { a: 'Teleskop', b: 'Ahli astronomi dan saintis alam yang mengkaji tanda kebesaran kosmos' },
        { a: 'Pisau Bedah', b: 'Doktor perubatan dan pakar bedah yang menyantuni rakyat dengan ihsan' },
        { a: 'Gemerincing Emas', b: 'Usahawan dan pedagang Muslim yang membina kekayaan halal bagi dakwah' }
      ],
      exp: 'Gabungan simbol ini melambangkan sinergi sastera, sains tabii, perubatan, dan ekonomi dalam pasukan pembina.'
    },
    {
      groupId: 'g3',
      type: 'tf',
      topic: 'Menolak Keganasan & Ketergesa-gesaan',
      q: 'Dalam Bab 2, pengarang menegaskan bahawa pemilikan Harta, Ilmu, dan Keindahan membolehkan pendakwah bersaing secara bermaruah di institusi moden dengan menolak keganasan (tunkir al-irhāb) dan tanpa tergesa-gesa sebelum matang.',
      ans: true,
      exp: 'Benar! Daya saing bermaruah terbina atas kekuatan ilmu, kekayaan halal, dan seni yang halus — bukan kekerasan atau tindakan terburu-buru.'
    },
    {
      groupId: 'g3',
      type: 'fill',
      topic: 'Lengkapkan Strategi Kesetiaan Bab 2',
      q: 'Lengkapkan konsep asas Bank Kesetiaan dalam Bab 2:',
      parts: [
        'Gerakan Islam tidak sepatutnya menuntut [0] penuh daripada masyarakat awam yang hanya sesuai bagi kader teras, sebaliknya menghimpun [1] (al-walā’) masyarakat agar memberatkan neraca tarjīḥ.'
      ],
      blanks: [
        { opts: ['ketaatan (al-ṭā‘ah)', 'kesetiaan umum', 'sumbangan sukarela'], ans: 0 },
        { opts: ['kesetiaan', 'pengasingan', 'boikot'], ans: 0 }
      ],
      exp: 'Membezakan al-ṭā‘ah (kader) dengan al-walā’ (kesetiaan masyarakat) ialah teras Bank al-Tarjīḥ.'
    },
    {
      groupId: 'g3',
      type: 'fill',
      topic: 'Lengkapkan Formula Kelayakan Bab 2',
      q: 'Isikan tempat kosong mengenai Formula Kelayakan (al-Akiffā’):',
      parts: [
        'Untuk menjadi golongan yang layak dan berdaya saing di medan moden, pasukan pembina mesti menghimpunkan tiga kekuatan utama iaitu harta (al-māl), [0], dan [1].'
      ],
      blanks: [
        { opts: ['ilmu (al-‘ilm)', 'propaganda', 'kekerasan'], ans: 0 },
        { opts: ['keindahan (al-jamāl)', 'kemewahan melampau', 'pengasingan'], ans: 0 }
      ],
      exp: 'Formula tiga serangkai Bab 2 ialah Harta, Ilmu, dan Keindahan.'
    },

    // ===================== G4: BAB 3 PENGUKUHAN KAEDAH MENYELURUH (12: 5s, 2m, 2mt, 1tf, 2f) =====================
    {
      groupId: 'g4',
      type: 'single',
      topic: 'Teori Kesatria (Naẓariyyat al-Fursān)',
      q: 'Apakah inti sari "Teori Kesatria" (Naẓariyyat al-Fursān) yang dibentangkan dalam Bab 3?',
      opts: [
        'Kemenangan hanya terhasil apabila bilangan ahli melebihi separuh penduduk negara walaupun tiada latihan',
        'Kualiti segolongan elit pelopor (fursān) yang berwibawa mampu membangkitkan dan memimpin kekuatan besar umat sebagaimana sepuluh kesatria mengamankan sebuah kota',
        'Golongan pengikut biasa (atbā‘) tidak diperlukan sama sekali dalam jemaah',
        'Pendakwah hanya perlu bertarung secara fizikal di medan terbuka'
      ],
      ans: 1,
      exp: 'Jemaah menghimpunkan ramai ahli demi menemui barisan elit fursān, sambil menyedari bahawa setiap kesatria tetap disokong oleh pasukan penyokong setia.'
    },
    {
      groupId: 'g4',
      type: 'single',
      topic: 'Sinergi Pelopor & Pasukan Penyokong (Atbā‘)',
      q: 'Apakah tamsilan moden dan sirah yang digunakan dalam Bab 3 untuk menggambarkan nilai ribuan pengikut setia (atbā‘)?',
      opts: [
        'Penonton bola sepak yang sekadar bersorak dari rumah',
        'Kru darat yang menyiapkan pesawat untuk juruterbang, serta tukang kayu pembuat mimbar dan wanita penyapu masjid pada zaman Rasulullah SAW',
        'Tentera upahan yang bekerja demi gaji semata-mata',
        'Golongan yang hanya menunggu hasil tanpa sebarang sumbangan'
      ],
      ans: 1,
      exp: 'Sebagaimana juruterbang tidak dapat terbang tanpa kru darat dan masjid Nabi dimuliakan oleh khidmat pembuat mimbar serta penyapu masjid, kedua-dua peranan saling melengkapi.'
    },
    {
      groupId: 'g4',
      type: 'single',
      topic: 'Pembina Sebagai "Institusi" & Ubat Kelesuan',
      q: 'Bagaimanakah seorang pembina kehidupan berperanan sebagai "institusi" yang merawat penyakit kelesuan (al-futūr) dan hasad dengki dalam Bab 3?',
      opts: [
        'Dengan melakukan semua kerja seorang diri tanpa melibatkan orang lain',
        'Dengan menggembleng tenaga pendakwah sederhana di sekelilingnya menjadi satu pasukan bertenaga dan memberi setiap individu ruang bakti yang sesuai',
        'Dengan mengenakan hukuman berat ke atas sesiapa yang penat',
        'Dengan menggantikan perjumpaan jemaah kepada kuliah dalam talian semata-mata'
      ],
      ans: 1,
      exp: 'Apabila bakat digembleng secara berpasukan oleh tokoh pembina yang kreatif, jiwa yang lesu kembali bersemangat dan hasad terubat dengan perkongsian misi.'
    },
    {
      groupId: 'g4',
      type: 'single',
      topic: 'Kuasa Masmū‘ & Manẓūr',
      q: 'Apakah dua saluran utama pembentukan jiwa dan ketamadunan manusia menurut Bab 3 ("Cetusan Gemilang yang Tiada Tolok Bandingnya")?',
      opts: [
        'Sekatan media dan hukuman sosial semata-mata',
        'Apa yang didengar (al-masmū‘ seperti retorik, prosa dan puisi) serta apa yang dilihat (al-manẓūr seperti seni bina mulia dan fotografi bermoral)',
        'Lukisan patung berhala dan ukiran makhluk bernyawa',
        'Debat akal kering tanpa keindahan bahasa atau pandangan'
      ],
      ans: 1,
      exp: 'Jiwa manusia terkesan melalui pendengaran yang indah (al-masmū‘) dan penglihatan yang patuh syarak (al-manẓūr).'
    },
    {
      groupId: 'g4',
      type: 'single',
      topic: 'Memecahkan Rasa Kerdil ("Redahlah, Engkaulah Orangnya!")',
      q: 'Mengapakah pengarang menegaskan bahawa hadis tentang unta biasa ("ka-al-ibil al-mi’ah lā takād tajid fīhā rāḥilah") tidak wajar melemahkan semangat kader dakwah ("Redahlah, Engkaulah Orangnya")?',
      opts: [
        'Kerana hadis itu tidak sahih dan boleh ditolak',
        'Kerana perbandingan 1 dalam 100 itu merujuk manusia awam secara umum, sedangkan para pendakwah tarbiah sudah pun merupakan golongan elit pilihan (al-rawāḥil) yang punya kebebasan ilmu moden untuk berijtihad',
        'Kerana jumlah ahli dakwah tidak pernah perlu diukur mutunya',
        'Kerana menjadi pengikut pasif lebih mulia daripada memikul tanggungjawab pelopor'
      ],
      ans: 1,
      exp: 'Kader tarbiah ialah golongan terpilih yang telah dilatih iman dan akalnya; mereka tidak boleh membiarkan rasa rendah diri menghalang inisiatif berani di medan.'
    },
    {
      groupId: 'g4',
      type: 'multi',
      topic: 'Kreativiti vs Peniruan Mekanikal',
      q: 'Pilih ciri-ciri pembina kehidupan sejati berdasarkan subtajuk "Cetusan Gemilang" dan "Kitalah Harapan" dalam Bab 3:',
      opts: [
        'Menolak peniruan mekanikal dan membawa cetusan pembaharuan (ibdā‘) yang segar',
        'Berani meredah ke hadapan pada saat orang lain masih teragak-agak berundur',
        'Peka menegur penyimpangan haluan serta memperkukuh dominasi berpaksi ke pusat kehidupan',
        'Mengharamkan segala inovasi pentadbiran yang tidak wujud dua ratus tahun lalu'
      ],
      ans: [0, 1, 2],
      exp: 'Bab 3 menyeru pemikiran ijtihad yang kreatif, berani mengambil tanggungjawab ("Kitalah Harapan"), dan menyalurkan segala jalan ke pusat pembinaan kehidupan.'
    },
    {
      groupId: 'g4',
      type: 'multi',
      topic: 'Kitaran 20,000 Ahli Menuju 1,000 Fursān',
      q: 'Tandakan kenyataan yang TEPAT tentang hubungan kuantiti ahli biasa dan kualiti pelopor dalam Bab 3:',
      opts: [
        'Jemaah menghimpunkan sekitar 20,000 ahli demi menemukan dan melatih 1,000 orang tokoh fursān berwibawa',
        'Pengikut setia (atbā‘) tetap mulia dan berperanan penting menyokong kelancaran tugas pelopor',
        'Ahli biasa yang dihimpun wajib dipinggirkan sebaik sahaja 1,000 tokoh ditemui',
        'Gabungan pelopor dan pasukan penyokong menjadi penawar kepada penyakit futūr'
      ],
      ans: [0, 1, 3],
      exp: 'Kuantiti ahli tidak dimusuhi, sebaliknya disinergikan: golongan umum menjadi medan carian fursān dan tulang belakang kepada pelaksanaan di darat.'
    },
    {
      groupId: 'g4',
      type: 'match',
      topic: 'Padanan Subtajuk & Konsep Bab 3',
      q: 'Padankan tajuk bahagian dalam Bab 3 (Kolum A) dengan mesej terasnya (Kolum B):',
      pairs: [
        { a: 'Naẓariyyat al-Fursān', b: 'Segolongan kecil pelopor berwibawa mampu membangkitkan kekuatan dakwah yang besar' },
        { a: 'Redahlah, Engkaulah Orangnya', b: 'Menghancurkan rasa kerdil diri kader tarbiah dengan keberanian mengambil peranan' },
        { a: 'Al-Masmū‘ wa al-Manẓūr', b: 'Penggunaan seni sastera yang didengar dan seni bina/fotografi patuh syarak yang dilihat' },
        { a: 'Pusat Kehidupan', b: 'Dominasi berpaksi yang menyalurkan segala seni, ilmu dan usaha ke teras dakwah' }
      ],
      exp: 'Tujuh subtajuk Bab 3 membina keyakinan psikologi pendakwah daripada seorang individu menjadi satu pasukan institusi.'
    },
    {
      groupId: 'g4',
      type: 'match',
      topic: 'Padanan Tamsilan Sokongan Gerak Kerja',
      q: 'Padankan tamsilan dalam Bab 3 (Kolum A) dengan pelajarannya (Kolum B):',
      pairs: [
        { a: 'Juruterbang & Kru Darat', b: 'Kesatria barisan hadapan memerlukan ratusan pekerja teknikal yang ikhlas di belakang' },
        { a: 'Wanita Penyapu Masjid Nabi', b: 'Amal khidmat harian yang kecil tetap mulia dan dikasihi Rasulullah SAW' },
        { a: 'Sepuluh Kesatria di Kota', b: 'Kualiti kepimpinan yang padu mampu menjamin keselamatan dan wibawa kota' },
        { a: 'Pembina Sebagai Institusi', b: 'Tokoh kreatif mengubah ahli sederhana di sekelilingnya menjadi pasukan bertenaga' }
      ],
      exp: 'Kesatuan antara pelopor dan penyokong menjadikan jemaah dakwah kebal daripada kekecewaan.'
    },
    {
      groupId: 'g4',
      type: 'tf',
      topic: 'Fotografi & Seni Bina dalam Bab 3',
      q: 'Dalam Bab 3, pengarang menegaskan bahawa Islam melarang patung dan lukisan makhluk bernyawa, namun membuka luas ruang kreativiti al-manẓūr melalui seni bina agung dan fotografi bermoral yang memaparkan keindahan alam serta manusia.',
      ans: true,
      exp: 'Benar! Seni bina dan fotografi beretika diiktiraf sebagai saluran penglihatan (al-manẓūr) yang sah di sisi syarak untuk menandingi budaya hiburan rosak.'
    },
    {
      groupId: 'g4',
      type: 'fill',
      topic: 'Lengkapkan Teori Kesatria Bab 3',
      q: 'Lengkapkan huraian Bab 3 mengenai peranan pelopor dan penawar kelesuan:',
      parts: [
        'Melalui Teori [0] (Naẓariyyat al-Fursān), jemaah menyedari bahawa seorang pembina kehidupan yang berwibawa mampu berfungsi umpama satu [1] yang menggembleng ahli sekeliling dan merawat penyakit kelesuan (al-futūr).'
      ],
      blanks: [
        { opts: ['Kesatria', 'Pengasingan', 'Kuantiti Mutlak'], ans: 0 },
        { opts: ['institusi', 'penonton pasif', 'pengulas bebas'], ans: 0 }
      ],
      exp: 'Pembina kehidupan bertindak sebagai institusi yang menghimpun dan menghidupkan semangat pendakwah lain.'
    },
    {
      groupId: 'g4',
      type: 'fill',
      topic: 'Lengkapkan Hujah Kader Pilihan Bab 3',
      q: 'Isikan tempat kosong berkaitan pemberani diri dalam Bab 3:',
      parts: [
        'Untuk memecahkan rasa kerdil diri, para kader tarbiah disedarkan bahawa mereka ialah golongan [0] pilihan, serta diajar membangunkan pengaruh melalui dua saluran utama iaitu pendengaran ([1]) dan penglihatan (al-manẓūr).'
      ],
      blanks: [
        { opts: ['al-rawāḥil', 'pemerhati awam', 'peniru'], ans: 0 },
        { opts: ['al-masmū‘', 'al-maktūm', 'al-maḥrūm'], ans: 0 }
      ],
      exp: 'Para pendakwah merupakan al-rawāḥil yang memacu perubahan menerusi cabang al-masmū‘ dan al-manẓūr.'
    },

    // ===================== G5: BAB 4 ORANG BERIMAN & BERAMAL SOLEH (12: 5s, 2m, 2mt, 1tf, 2f) =====================
    {
      groupId: 'g5',
      type: 'single',
      topic: 'Akar Sejarah & "Pementasan Bisu"',
      q: 'Apakah maksud contoh "pementasan bisu" daripada warisan salaf yang disebut dalam Bab 4 bagi membangkitkan semangat jihad?',
      opts: [
        'Menghapuskan syair dan khutbah di seluruh masjid',
        'Tindakan simbolik seorang tokoh salaf berjaga (ribāṭ) lengkap bersenjata di pintu kota Kufah sambil membaca hadis ribāṭ tanpa berpidato panjang sehingga menyedarkan masyarakat',
        'Pertunjukan teater moden berunsur komedi',
        'Berhenti bekerja demi berkhalwat di gua'
      ],
      ans: 1,
      exp: 'Pendakwah salaf berjaga lengkap dengan baju besi dan lembing di pintu Kufah sebagai teladan visual (al-manẓūr) yang menyentak kesedaran rakyat.'
    },
    {
      groupId: 'g5',
      type: 'single',
      topic: 'Seni Bina Agung Mimar Sinan Pasha',
      q: 'Dalam Bab 4 ("Sinan yang Gemilang"), mengapa pengarang menyeru pendakwah mempelajari karya seni bina Uthmaniah oleh Mimar Sinan (Masjid Selimiah di Edirne, Masjid Sulaimaniah di Istanbul)?',
      opts: [
        'Sekadar untuk mengagumi kemegahan raja-raja tanpa kaitan dengan tarbiah',
        'Kerana seni bina agung mendidik mata dan jiwa tentang keserasian, ketertiban bertingkat (al-tadarruj), serta kehalusan cita rasa (dhawq) dalam ijtihad kepimpinan Islam',
        'Untuk menyalin bulat-bulat reka bentuk gereja Byzantine tanpa pengislaman',
        'Supaya semua pendakwah bertukar profesion menjadi tukang batu sahaja'
      ],
      ans: 1,
      exp: 'Mimar Sinan membuktikan seni bina Islam mendidik cita rasa (dhawq) masyarakat dan menyempurnakan ketertiban bertingkat sehingga kubah Masjid Selimiah mengatasi Hagia Sophia.'
    },
    {
      groupId: 'g5',
      type: 'single',
      topic: 'Lima Tokoh Pembina ("Dua Raja, Seorang Amir, Seorang Menteri, Seorang Wāfī")',
      q: 'Dalam subtajuk "Dua Orang Raja, Seorang Amir, Seorang Menteri, dan Seorang Wāfī", siapakah "Seorang Menteri" dan "Seorang Wāfī" yang diangkat keteladanannya oleh al-Rāsyid?',
      opts: [
        'Ṣalāḥ al-Dīn al-Ayyūbī dan Imam al-Syāfi‘ī',
        'Ḥaidar Bāmāt (menteri asal Dagestan yang membela Islam di Paris daripada kesamaran orientalis) dan Dr. ‘Alī ‘Abd al-Wāḥid Wāfī (bapa sosiologi Arab yang memelihara ilmu masyarakat daripada ateisme Barat)',
        'Ibnu Muqlah dan Yāqūt al-Musta‘ṣimī',
        'Amir ‘Umar Ṭūsūn dan Ṣiddīq Ḥasan Khān'
      ],
      ans: 1,
      exp: 'Dua raja: Niẓām Hyderabad & Ṣiddīq Ḥasan Khān (Ratu Bhopal); seorang amir: Amir ‘Umar Ṭūsūn; seorang menteri: Ḥaidar Bāmāt; seorang Wāfī: Dr. ‘Alī ‘Abd al-Wāḥid Wāfī.'
    },
    {
      groupId: 'g5',
      type: 'single',
      topic: 'Inisiatif ‘Abd al-Raḥmān al-Suwaidī di Baghdad (1776M)',
      q: 'Apakah pengajaran kepimpinan yang dipetik daripada kisah ‘Abd al-Raḥmān al-Suwaidī di Baghdad pada tahun 1776M dalam Bab 4?',
      opts: [
        'Menunggu arahan rasmi dari jauh walaupun kota sudah musnah',
        'Mengambil inisiatif berani menyelamatkan dan memimpin masyarakat ketika berlaku kekosongan kuasa akibat wabak taun dan pengkhianatan politik',
        'Melarikan diri meninggalkan rakyat demi menyelamatkan harta keluarga',
        'Membiarkan penjajah asing menguruskan pentadbiran kota'
      ],
      ans: 1,
      exp: 'Al-Suwaidī bangkit mengisi kekosongan kepimpinan di saat krisis tanpa menunggu pelantikan formal, kemudian mendokumentasikan sejarah tersebut.'
    },
    {
      groupId: 'g5',
      type: 'single',
      topic: 'Akar Agung Kefasihan ("Khutbah Sulung Hābīl")',
      q: 'Mengikut penutup Bab 4, kepada siapakah segala ahli pidato yang jujur menggalas prinsip kebenaran akhirnya berguru dalam sejarah manusia?',
      opts: [
        'Ahli pidato Romawi purba semata-mata',
        'Khutbah sulung Hābīl ("Sesungguhnya aku takut kepada Allah, Tuhan semesta alam..." — al-Mā’idah: 28) yang memadukan keberanian iman dengan kefasihan prinsip',
        'Penghibur istana yang memuji penguasa zalim',
        'Penulis surat khabar tanpa akidah'
      ],
      ans: 1,
      exp: 'Pengarang mengingatkan bahawa kefasihan yang benar berpunca daripada keberanian prinsip iman sejak ucapan sulung Hābīl, bukan berdiam diri di rumah ibu.'
    },
    {
      groupId: 'g5',
      type: 'multi',
      topic: 'Rantaian Emas Seni Khat & Ilmuwan Sejarah Islam',
      q: 'Pilih nama-nama tokoh seni khat dan keilmuan Islam yang dipuji kreativiti tamadunnya dalam Bab 4:',
      opts: [
        'Pengasas dan pemurni seni khat seperti Ibnu Muqlah, Ibnu al-Bawwāb, dan Yāqūt al-Musta‘ṣimī',
        'Tokoh khat Uthmaniah termasuk Syeikh Ḥamdullāh, Ḥāfiẓ ‘Uthmān, Muṣṭafā Rāqim, serta Maḥmūd Jalāl al-Dīn bersama isterinya Asmā’ ‘Ibrat',
        'Sejarawan sains Islam moden Prof. Fuat Sezgin di samping fuqaha agung seperti al-Sarakhsī, al-Qarāfī, dan Ibnu Taimiyah',
        'Kelompok yang memusnahkan manuskrip klasik dan melarang penulisan khat indah'
      ],
      ans: [0, 1, 2],
      exp: 'Bab 4 menjejaki rantaian emas penyambung tamadun Islam daripada fuqaha, pahlawan jihad, arkitek, hingga pengkhat termasuk tokoh wanita Asmā’ ‘Ibrat.'
    },
    {
      groupId: 'g5',
      type: 'multi',
      topic: 'Pelajaran Strategi Lapangan daripada Tokoh Bukan Islam',
      q: 'Tandakan pengajaran lapangan ("Golongan Lain Juga Turut Menyumbang / Wa li al-Ākharīn Badhl") yang direkodkan dalam Bab 4:',
      opts: [
        'Sesebuah kuasa besar moden seperti Amerika Syarikat dipandu oleh sekitar 50,000 elit strategik sahaja',
        'Kefasihan pidato (seperti Mark Antony) dan strategi guaman politik (seperti Sam Houston menggabungkan Texas tanpa peluru) membuktikan kuasa kata-kata dan perancangan halus',
        'Umat Islam mesti meniru ideologi sekular serta akidah tokoh bukan Islam tersebut',
        'Kefasihan pendakwah lahir melalui pergaulan lapangan dan pengembaraan, bukan mengurung diri di rumah'
      ],
      ans: [0, 1, 3],
      exp: 'Umat Islam mengambil hikmah kegigihan kerja elit dan ketajaman strategi daripada sejarah manusia tanpa sesekali mencontohi penyelewengan akidah atau pengkhianatan mereka.'
    },
    {
      groupId: 'g5',
      type: 'match',
      topic: 'Padanan Lima Tokoh Pembina Bab 4',
      q: 'Padankan tokoh pembina kehidupan dalam Bab 4 (Kolum A) dengan sumbangan utamanya (Kolum B):',
      pairs: [
        { a: 'Mimar Sinan Pasha', b: 'Arkitek Uthmaniah pencipta Masjid Selimiah Edirne & Masjid Sulaimaniah' },
        { a: 'Niẓām Hyderabad', b: 'Raja penaung Dā’irat al-Ma‘ārif al-‘Uthmāniyyah mencetak kitab turath' },
        { a: 'Amir ‘Umar Ṭūsūn', b: 'Amir Mesir yang menggerakkan kebajikan dan bantuan umat Islam sejagat' },
        { a: 'Ḥaidar Bāmāt', b: 'Menteri dari Dagestan yang berjuang menjawab orientalis di Paris' }
      ],
      exp: 'Sejarah Islam membuktikan pembinaan kehidupan sentiasa digalas oleh gabungan pemerintah budiman, ilmuwan, seniman, dan aktivis masyarakat.'
    },
    {
      groupId: 'g5',
      type: 'match',
      topic: 'Padanan Tokoh Ilmu, Khat & Inisiatif Bab 4',
      q: 'Padankan tokoh berikut (Kolum A) dengan bidang ketokohan mereka dalam Bab 4 (Kolum B):',
      pairs: [
        { a: 'Ibnu Muqlah & Yāqūt', b: 'Perintis rantaian emas kaedah seni khat Arab yang sempurna' },
        { a: 'Dr. ‘Alī ‘Abd al-Wāḥid Wāfī', b: 'Pelopor sosiologi Arab yang memelihara ilmu masyarakat daripada ateisme Barat' },
        { a: '‘Abd al-Raḥmān al-Suwaidī', b: 'Tokoh Baghdad yang memimpin masyarakat menghadapi kekosongan kuasa 1776M' },
        { a: 'Prof. Fuat Sezgin', b: 'Sejarawan sains moden yang mendokumentasikan sumbangan tamadun Islam' }
      ],
      exp: 'Mengenali tokoh-tokoh ini mengubat kekerdilan jiwa dan memulihkan keyakinan diri umat Islam terhadap daya ciptanya.'
    },
    {
      groupId: 'g5',
      type: 'tf',
      topic: 'Khat Thuluth & Khat Mu‘allaq sebagai Simbol Kesempurnaan',
      q: 'Dalam Bab 4, pengarang mengangkat pengkhat wanita seperti Asmā’ ‘Ibrat serta keluarga Yasārī di samping tokoh lelaki Uthmaniah sebagai bukti bahawa kesempurnaan karya seni Islam merentas generasi dan keluarga dakwah.',
      ans: true,
      exp: 'Benar! Kisah Asmā’ ‘Ibrat (isteri pengkhat terkenal Maḥmūd Jalāl al-Dīn) dan keluarga Yasārī dipuji dalam subtajuk "Khat Thuluth Namun Sempurna" dan "Keluarga Dakwah".'
    },
    {
      groupId: 'g5',
      type: 'fill',
      topic: 'Lengkapkan Seni Bina & Sejarah Bab 4',
      q: 'Lengkapkan fakta ketamadunan Bab 4 tentang seni bina dan lima tokoh teladan:',
      parts: [
        'Mahakarya Masjid [0] di Edirne menjadi puncak seni bina Mimar Sinan yang kubahnya mengatasi Hagia Sophia. Manakala di Mesir, [1] memikul kerja kebajikan dan bantuan umat Islam sejagat dengan harta dan kedudukannya.'
      ],
      blanks: [
        { opts: ['Selimiah', 'Cordoba', 'Al-Azhar'], ans: 0 },
        { opts: ['Amir ‘Umar Ṭūsūn', 'Sam Houston', 'Mark Antony'], ans: 0 }
      ],
      exp: 'Masjid Selimiah di Edirne dan ketokohan Amir ‘Umar Ṭūsūn merupakan mercu tanda teladan Bab 4.'
    },
    {
      groupId: 'g5',
      type: 'fill',
      topic: 'Lengkapkan Akar Kefasihan Bab 4',
      q: 'Isikan tempat kosong berkaitan pembentukan kefasihan dan kepimpinan elit:',
      parts: [
        'Pengarang menyatakan bahawa kuasa besar moden digerakkan oleh kira-kira [0] elit strategik dalam bidang akademia, ekonomi, media dan politik; manakala ahli pidato mukmin mewarisi keberanian prinsip daripada khutbah sulung [1] dalam al-Quran.'
      ],
      blanks: [
        { opts: ['50,000', '5 orang', '15 juta'], ans: 0 },
        { opts: ['Hābīl', 'Qārūn', 'Firaun'], ans: 0 }
      ],
      exp: '50,000 elit strategik memandu arah tamadun besar, dan khutbah sulung Hābīl (al-Mā’idah: 28) menjadi paksi keberanian pidato bermaruah.'
    },

    // ===================== G6: BAB 5 PEMBETULAN HALUAN & SYARAT (12: 5s, 2m, 2mt, 1tf, 2f) =====================
    {
      groupId: 'g6',
      type: 'single',
      topic: 'Dua Tonggak Manusia di Menara Kawalan',
      q: 'Dalam Bab 5, siapakah yang membentuk "Tonggak Kedua" ("‘Uṣbat Fikr" / Kepimpinan Kedua) di menara kawalan gerakan?',
      opts: [
        'Penjaga keselamatan pejabat dan pemandu kenderaan rasmi',
        'Sekelompok kecil elit pemikir (fursān al-fawāris) yang dibebaskan daripada tugas pentadbiran harian khusus untuk menelaah al-Quran, sirah, falsafah, sejarah dan membekalkan ijtihad strategik kepada kepimpinan utama',
        'Pembangkang luar yang sentiasa mensabotaj keputusan pimpinan',
        'Pentadbir kewangan yang hanya menjaga resit perbelanjaan'
      ],
      ans: 1,
      exp: '‘Uṣbat Fikr bebas daripada beban rutin birokrasi supaya akal mereka jernih mengkaji dan menasihati Tonggak Pertama (al-Rajul al-Fadh).'
    },
    {
      groupId: 'g6',
      type: 'single',
      topic: 'Peralihan dari Umum kepada Pengkhususan (Al-Takhṣīṣ)',
      q: 'Mengapakah Bab 5 menuntut gerakan dakwah beralih daripada slogan umum kepada pengkhususan (al-takhṣīṣ)?',
      opts: [
        'Kerana pengkhususan menghapuskan keperluan berakidah Islam',
        'Kerana mengulang slogan emosi tidak mencukupi lagi; dakwah mesti menawarkan pelan terperinci jangka panjang, sederhana dan taktikal dalam ekonomi, politik, pendidikan serta pembangunan',
        'Agar setiap cawangan menukar objektif menjadi kelab sukan',
        'Supaya ahli biasa dilarang membaca al-Quran secara berjemaah'
      ],
      ans: 1,
      exp: 'Pengkhususan (al-takhṣīṣ) melahirkan jawapan amali yang meyakinkan masyarakat terhadap penyelesaian Islam.'
    },
    {
      groupId: 'g6',
      type: 'single',
      topic: 'Penawar Ujub ("Bahkan Dialah Allah, Bukan Aku dan Bukan Engkau")',
      q: 'Mengapakah penerimaan hati masyarakat terhadap pendakwah disandarkan kepada "Ḥadīth al-Qabūl" dalam Bab 5?',
      opts: [
        'Kerana kejayaan dakwah bergantung pada teknik iklan komersial semata-mata',
        'Kerana penerimaan (qabūl) manusia adalah kurniaan Allah melalui seruan malaikat di langit, dan seseorang pembina pasti tersungkur tanpa dokongan jemaah serta doa ahli biasa',
        'Kerana tokoh cemerlang boleh menganggap dirinya maksum',
        'Kerana ahli usrah yang sederhana tidak mempunyai sebarang saham pahala'
      ],
      ans: 1,
      exp: 'Hadis Qabūl (al-Bukhārī & Muslim) merawat ujub: Allah Yang mencampakkan kasih sayang hati manusia, manakala jemaah dan doa ahli menjadi tulang belakang.'
    },
    {
      groupId: 'g6',
      type: 'single',
      topic: 'Kisah ‘Abd al-Ḥamīd & Jam‘iyyat al-Iṣlāḥ',
      q: 'Apakah peranan kecemerlangan kerjaya duniawi seperti jualan manisan al-Makkāwiyyah oleh ‘Abd al-Ḥamīd menurut Bab 5?',
      opts: [
        'Matlamat terakhir pendakwah hanyalah mengumpul keuntungan peribadi',
        'Sekadar menjadi "pesawat telefon" (jambatan kepercayaan) untuk memulakan dialog keimanan dan mendamaikan masyarakat ke arah Islam',
        'Membuktikan bahawa berdakwah menerusi lisan sudah tidak relevan lagi',
        'Mengasingkan perniagaan daripada nilai agama dan tamāyuz akidah'
      ],
      ans: 1,
      exp: 'Reputasi kecemerlangan kerja dan amanah menjadi pintu masuk untuk membimbing manusia kembali kepada Allah.'
    },
    {
      groupId: 'g6',
      type: 'single',
      topic: 'Semangat "Tapak Kasut yang Haus dan Berdebu"',
      q: 'Apakah teladan al-Quran daripada Surah Yāsīn ayat 20 yang diangkat di akhir Bab 5 bagi menyanggah gaya hidup lena hingga Dhuha?',
      opts: [
        'Kisah pembuat kapal yang bekerja secara rahsia di gurun',
        'Teladan lelaki beriman yang berlari bersungguh-sungguh dari hujung kota demi membela para rasul — melambangkan pendakwah cergas jasmani yang bekerja keras hingga tapak kasutnya haus dan berdebu',
        'Kisah peniaga yang enggan meninggalkan kedainya untuk solat',
        'Sikap mengkritik dari jauh tanpa turun berpeluh di medan'
      ],
      ans: 1,
      exp: 'Lelaki dari hujung kota (Yāsīn: 20) menginspirasikan kesihatan fizikal, kecergasan dan kesungguhan berkhidmat di medan.'
    },
    {
      groupId: 'g6',
      type: 'multi',
      topic: 'Punca Kecundang Gelombang Awal',
      q: 'Berdasarkan Bab 5 ("Korban Gelombang Awal Tidak Membatalkan Ketepatan Perancangan"), apakah punca kegagalan sebahagian tokoh awal apabila mula terkenal?',
      opts: [
        'Kurangnya kefahaman mendalam tentang fiqh al-da‘wah sebelum melangkah jauh',
        '"Fasa keremajaan" gerakan yang tergesa-gesa mengejar hasil tanpa tertib bertahap (tadarruj)',
        'Menghantar ahli yang masih lemah tarbiahnya ke medan awam secara bersendirian, bukan dalam kumpulan saling mengawasi',
        'Pelan induk Membina Kehidupan itu sendiri terbukti mustahil dilaksanakan'
      ],
      ans: [0, 1, 2],
      exp: 'Kecundang sebahagian individu berpunca daripada kekurangan tarbiah, tiada tadarruj, pengasingan ahli daripada jamaah pengawas, dan ketiadaan persidangan analisis tarbiah.'
    },
    {
      groupId: 'g6',
      type: 'multi',
      topic: 'Menjawab Tujuh Salah Faham & Tiga Garisan Kitaran Hidup',
      q: 'Pilih penjelasan yang BETUL tentang sistem kitaran dakwah Ṣinā‘at al-Ḥayāh dalam Bab 5:',
      opts: [
        'Ia tidak memansuhkan jemaah, tidak meminggirkan al-Quran, dan tidak menukar dakwah menjadi parti kebajikan tanpa jati diri akidah (tamāyuz)',
        'Garisan hadapan pembina kehidupan → tarbiah usrah → pembinaan pengkhususan membentuk kitaran melahirkan pembina generasi baharu',
        'Ia bergerak seiring dengan metodologi keterbukaan (manhajiyyat al-infitāḥ) menyantuni tokoh sedia ada di masyarakat',
        'Institusi hadapan dibina untuk memansuhkan terus tapak semaian usrah di garisan belakang'
      ],
      ans: [0, 1, 2],
      exp: 'Bab 5 menegaskan kesalinglengkapan (al-takāmul): institusi hadapan tidak memansuhkan tarbiah usrah di garisan belakang.'
    },
    {
      groupId: 'g6',
      type: 'match',
      topic: 'Padanan Konsep Kepimpinan & Penyelarasan (Bab 5)',
      q: 'Padankan istilah dalam Bab 5 (Kolum A) dengan definisi strategiknya (Kolum B):',
      pairs: [
        { a: 'Al-Rajul al-Fadh', b: 'Pemimpin luar biasa berhalus cita rasa seni lagi cekal di medan musyawarah' },
        { a: '‘Uṣbat Fikr', b: 'Kelompok elit pemikir bebas rutin harian yang menyumbang idea ijtihad kritis' },
        { a: 'Al-Takhṣīṣ', b: 'Peralihan daripada slogan umum kepada pelan pembangunan terperinci' },
        { a: 'Manhajiyyat al-Infitāḥ', b: 'Pendekatan terbuka menyantuni dan memenangi tokoh sedia ada di masyarakat' }
      ],
      exp: 'Keempat-empat unsur ini mengawal keseimbangan haluan agar pembinaan kehidupan tidak tergelincir.'
    },
    {
      groupId: 'g6',
      type: 'match',
      topic: 'Padanan Masalah & Rawatan dalam Bab 5',
      q: 'Padankan cabaran pelaksanaan (Kolum A) dengan rawatan yang digariskan dalam Bab 5 (Kolum B):',
      pairs: [
        { a: 'Penyakit ujub & bangga diri', b: 'Menginsafi Ḥadīth al-Qabūl dan berlapang dada bersama ahli biasa' },
        { a: 'Menghantar kader solo yang lemah', b: 'Menghantar secara berkumpulan lengkap agar saling mengawasi dan menegur' },
        { a: 'Risiko parti kebajikan sekular', b: 'Memelihara tamāyuz akidah serta menjadikan kerjaya sebagai jambatan iman' },
        { a: 'Kelesuan jasmani & lena Dhuha', b: 'Melazimi riadah cergas dan kerja medan sehingga tapak kasut berdebu' }
      ],
      exp: 'Setiap risiko perubahan awal dirawat secara teliti oleh pengarang dengan penyelesaian tarbiah dan organisasi.'
    },
    {
      groupId: 'g6',
      type: 'tf',
      topic: 'Dār al-Nadwah & Pasar ‘Ukāẓ (Dialog Pengkhususan)',
      q: 'Melalui "Dialog Pengkhususan di Dār al-Nadwah dan Pasar ‘Ukāẓ", pengarang menggambarkan kepentingan membangunkan institusi hadapan sambil tetap mempertahankan tapak semaian tarbiah di garisan belakang secara saling melengkapi (al-takāmul).',
      ans: true,
      exp: 'Benar! Kedua-duanya saling melengkapi: pentas luar menambat masyarakat, garisan belakang menyemai akhlak dan iman kader.'
    },
    {
      groupId: 'g6',
      type: 'fill',
      topic: 'Lengkapkan Dua Tonggak Bab 5',
      q: 'Lengkapkan peranan dua tonggak di Menara Kawalan dalam Bab 5:',
      parts: [
        'Di Menara Kawalan, tokoh utama (al-Rajul al-Fadh) digandingkan dengan "Kepimpinan Kedua" iaitu [0] yang dibebaskan daripada pentadbiran harian, serta dibimbing supaya beralih daripada slogan umum kepada [1] (al-takhṣīṣ).'
      ],
      blanks: [
        { opts: ['‘Uṣbat Fikr', 'peniaga jalanan', 'pengkritik luar'], ans: 0 },
        { opts: ['pengkhususan', 'kerahsiaan total', 'pengasingan diri'], ans: 0 }
      ],
      exp: '‘Uṣbat Fikr dan peralihan kepada pengkhususan (al-takhṣīṣ) menjamin ketepatan langkah perancangan.'
    },
    {
      groupId: 'g6',
      type: 'fill',
      topic: 'Lengkapkan Penawar Ujub Bab 5',
      q: 'Isikan tempat kosong berkaitan kejayaan dan jati diri dalam Bab 5:',
      parts: [
        'Untuk mengubat penyakit ujub, pendakwah diingatkan bahawa penerimaan hati manusia datang melalui seruan malaikat menurut [0]; manakala kejayaan kerjaya hanyalah "pesawat telefon" untuk memulakan dialog dengan syarat memelihara [1] akidah.'
      ],
      blanks: [
        { opts: ['Ḥadīth al-Qabūl', 'analisis pasaran', 'surat khabar'], ans: 0 },
        { opts: ['tamāyuz (jati diri)', 'persaingan buta', 'sikap melampau'], ans: 0 }
      ],
      exp: 'Ḥadīth al-Qabūl menundukkan ego, dan tamāyuz memelihara kesucian akidah di medan terbuka.'
    },

    // ===================== G7: BAB 6 SEPULUH BENTENG PEMELIHARA (8: 3s, 1m, 1mt, 1tf, 2f) =====================
    {
      groupId: 'g7',
      type: 'single',
      topic: 'Benteng 1 & 2: Bahagian Dalam (Ḥaram) vs Garisan Belakang',
      q: 'Apakah perbezaan antara "bahagian luar" dan "bahagian dalam" rumah dakwah menurut Benteng Pertama (al-Intiqā’) dalam Bab 6?',
      opts: [
        'Bahagian luar ditutup untuk orang ramai manakala bahagian dalam dibuka kepada sesiapa sahaja',
        'Bahagian luar terbuka luas menyantuni seluruh umat, manakala bahagian dalam ialah tanah haram (ḥaram) khusus buat pendakwah lama kesetiaannya, beribadah, tawaduk, memelihara lidah dan amanah',
        'Bahagian dalam khusus untuk pengumpul dana tanpa syarat akhlak',
        'Tiada bezanya antara kedua-dua bahagian tersebut'
      ],
      ans: 1,
      exp: 'Al-Intiqā’ menuntut keterbukaan dakwah di luar dan penapisan ketat akhlak, ibadah serta amanah di dalam kilang kader garisan belakang (al-khaṭṭ al-khalfī).'
    },
    {
      groupId: 'g7',
      type: 'single',
      topic: 'Benteng 3 & 4: Kepimpinan & Memelihara Nama Induk',
      q: 'Mengapakah Benteng Keempat dalam Bab 6 memberi amaran keras terhadap kecenderungan meninggalkan nama gerakan induk demi menubuhkan label baharu?',
      opts: [
        'Kerana nama lama biasanya terlalu panjang untuk dicetak',
        'Kerana nama gerakan yang menghimpunkan sejarah kemuliaan merentas dekad menyimpan nilai maknawi setara dengan seluruh ilmu dan seni pembina kehidupan; meninggalkannya ialah pembaziran dan pendedahan kepada bahaya',
        'Kerana menukar nama setiap tahun merupakan tuntutan tajdid',
        'Kerana masyarakat tidak pernah mengambil berat tentang identiti sejarah'
      ],
      ans: 1,
      exp: 'Memelihara nama induk dan kesatuan kepimpinan (sunnah ta’mīr) melindungi modal sejarah dakwah yang tidak ternilai harganya.'
    },
    {
      groupId: 'g7',
      type: 'single',
      topic: 'Benteng 6 & 7: Kemurnian Ilmu vs Tatabbu‘ al-Rukhaṣ',
      q: 'Apakah pendirian Bab 6 (Benteng 6 & 7) terhadap budaya memetik-metik kelonggaran (tatabbu‘ al-rukhaṣ) dan talfīq dalam hukum serta manhaj?',
      opts: [
        'Mengharuskan talfīq agar lebih popular di media massa',
        'Menolak tatabbu‘ al-rukhaṣ dan talfīq; sebaliknya berpegang kepada tafsir mutawatir lagi rājiḥ, hadis sahih, jumhur fuqaha, dan dalil imam salaf (ta’ṣīlī) tanpa meniru gaya kepartaian moden',
        'Menghapuskan rujukan fuqaha seperti al-Syāfi‘ī, Saḥnūn dan al-Sarakhsī',
        'Mengikut pendapat paling ringan dalam setiap isu kontemporari'
      ],
      ans: 1,
      exp: 'Ketahanan dalaman gerakan menuntut keilmuan rājiḥ dan pembinaan dasar fiqh dakwah yang berakar pada khazanah imam-imam salaf.'
    },
    {
      groupId: 'g7',
      type: 'multi',
      topic: 'Benteng 5, 8, 9 & 10 (Sejagat, Guru Bersanad & Perintis)',
      q: 'Pilih prinsip-prinsip pemelihara yang dirangkumkan dalam Benteng ke-5 hingga ke-10 dalam Bab 6:',
      opts: [
        'Membina wawasan sejagat (al-intisāb al-‘ālamī) melampaui kenegerian sempit (al-quṭriyyāt)',
        'Anak muda cemerlang tetap dibimbing oleh guru kaya ilmu lagi bersanad — bukan guru tiruan yang mengejar fatwa janggal',
        'Menghormati generasi perintis (al-ra‘īl al-awwal) dan menganggap tuntutan meminggirkan mereka sebagai kezaliman',
        'Menuntut semua perintis tua berundur serta-merta kerana dunia hanya milik orang muda'
      ],
      ans: [0, 1, 2],
      exp: 'Sepuluh Benteng Pemelihara menggabungkan wawasan sejagat, kesetiaan sanad guru berwibawa, tawaduk hati, serta pemuliaan generasi perintis.'
    },
    {
      groupId: 'g7',
      type: 'match',
      topic: 'Padanan Benteng Pemelihara Bab 6',
      q: 'Padankan istilah Sepuluh Benteng Pemelihara (Kolum A) dengan prinsipnya (Kolum B):',
      pairs: [
        { a: 'Al-Intiqā’ (الِانْتِقَاء)', b: 'Pemilihan ketat akhlak, ibadah dan amanah bagi pemegang rahsia dalaman' },
        { a: 'Al-Khaṭṭ al-Khalfī', b: 'Kilang pengkaderan tarbiah garisan belakang yang terpelihara daripada kelonggaran' },
        { a: 'Al-Intisāb al-‘Ālamī', b: 'Kewibawaan sejagat melampaui batas kenegerian sempit (al-quṭriyyāt)' },
        { a: 'Al-Ra‘īl al-Awwal', b: 'Memuliakan generasi perintis sekalipun yang buta huruf namun madrasah akhlak' }
      ],
      exp: 'Kesemua sepuluh benteng (al-‘asyāriyyah al-‘āṣimah) melindungi gerakan daripada larut ketika terbuka kepada masyarakat.'
    },
    {
      groupId: 'g7',
      type: 'tf',
      topic: 'Institusi vs Kepimpinan & Guru Bersanad',
      q: 'Dalam Bab 6, pengarang mengingatkan bahawa kecenderungan memisahkan institusi hadapan daripada kepimpinan induk serta berguru kepada "guru tiruan" berfatwa janggal mampu meruntuhkan kesatuan dan ketulenan dakwah.',
      ans: true,
      exp: 'Benar! Benteng 3 menuntut keselarasan di bawah kepimpinan (sunnah ta’mīr) dan Benteng 8 menegaskan kewajipan menuntut ilmu daripada guru bersanad.'
    },
    {
      groupId: 'g7',
      type: 'fill',
      topic: 'Lengkapkan Benteng Ilmu & Identiti Bab 6',
      q: 'Lengkapkan prinsip Benteng Pemelihara daripada Bab 6:',
      parts: [
        'Gerakan mesti melampaui batasan kenegerian sempit ([0]) menuju wawasan sejagat, serta menolak budaya tampal-sulam hukum dan memetik kelonggaran ([1]) yang mencairkan prinsip syarak.'
      ],
      blanks: [
        { opts: ['al-quṭriyyāt', 'al-‘ālamī', 'al-tadarruj'], ans: 0 },
        { opts: ['tatabbu‘ al-rukhaṣ', 'musyawarah', 'ijma‘ fuqaha'], ans: 0 }
      ],
      exp: 'Benteng 5 menolak al-quṭriyyāt dan Benteng 6 menolak tatabbu‘ al-rukhaṣ serta talfīq.'
    },
    {
      groupId: 'g7',
      type: 'fill',
      topic: 'Lengkapkan Keikhlasan & Penghormatan Bab 6',
      q: 'Isikan tempat kosong bagi Benteng ke-9 dan ke-10 Bab 6:',
      parts: [
        'Di samping melatih hati bersyukur dan menyedari reputasi sebagai kurniaan Allah semata-mata, pendakwah wajib menghormati generasi perintis ([0]) yang menjadi pengukuh sendi dakwah, serta memelihara garisan [1] sebagai kilang pengkaderan tokoh.'
      ],
      blanks: [
        { opts: ['al-ra‘īl al-awwal', 'pembangunan luar', 'oposisi'], ans: 0 },
        { opts: ['belakang (al-khaṭṭ al-khalfī)', 'politik kepartaian', 'perpecahan'], ans: 0 }
      ],
      exp: 'Penghormatan terhadap al-ra‘īl al-awwal dan pemeliharaan al-khaṭṭ al-khalfī menjadi benteng terakhir jemaah.'
    },

    // ===================== G8: PENUTUP, INTISARI & BLURB AKHIR (8: 3s, 1m, 1mt, 1tf, 2f) =====================
    {
      groupId: 'g8',
      type: 'single',
      topic: 'Pembaharuan #1 & #2 dalam Kata Akhir (Wa Ba‘du)',
      q: 'Dalam 12 Pembaharuan Kata Akhir, apakah bentuk pembebasan yang disarankan bagi tokoh ilmuwan dakwah berwibawa?',
      opts: [
        'Memberhentikan semua program tarbiah dan ilmu di peringkat cawangan',
        'Mengurangkan beban tugasan rutin dalaman ke atas pendakwah berkualiti agar mereka leluasa berhubung memimpin masyarakat melalui kesetiaan sedar (walā’ wā‘in)',
        'Mengharamkan tokoh ilmuwan daripada menulis di akhbar atau membina institusi ekonomi',
        'Memaksa semua ilmuwan menjadi pentadbir kewangan pejabat'
      ],
      ans: 1,
      exp: 'Pembaharuan ke-2 menyeru agar beban pentadbiran rutin dikurangkan ke atas ilmuwan berkualiti supaya daya fikir dan pengaruh mereka dicurahkan ke tengah masyarakat.'
    },
    {
      groupId: 'g8',
      type: 'single',
      topic: 'Pembaharuan #6 & #7: Meraikan Semua Usaha & Terjun ke Ekonomi',
      q: 'Bagaimanakah sikap Ṣinā‘at al-Ḥayāh terhadap usaha kebaikan umat Islam yang dipelopori oleh individu bukan ahli berorganisasi (Pembaharuan ke-6)?',
      opts: [
        'Menganggap usaha di luar organisasi sebagai sia-sia dan memulaukannya',
        'Mengiktiraf, meraikan, dan mendorong seluruh usaha kebaikan umat Islam sekalipun pelopornya bukan ahli berorganisasi, di samping menggalakkan dakwah terjun ke bidang perdagangan dan pelaburan',
        'Menunggu mereka menandatangani borang keahlian dahulu sebelum memberi salam',
        'Menghalang mereka daripada menyumbang dalam bidang pendidikan dan ekonomi'
      ],
      ans: 1,
      exp: 'Teori ini berjiwa luas merangkul seluruh tenaga kebaikan umat Islam (Pembaharuan ke-6) serta menyemarakkan ekonomi halal (Pembaharuan ke-7).'
    },
    {
      groupId: 'g8',
      type: 'single',
      topic: 'Intisari Buku (Mustakhlaṣ) & Blurb Edisi Arab 2004',
      q: 'Apakah tujuan utama "teori membina kehidupan" sebagaimana dirumuskan pada Kulit Belakang rasmi edisi Arab 2004 (Furāt)?',
      opts: [
        'Menggantikan al-Quran dengan buku sosiologi moden',
        'Menyemak bekalan sedia ada dengan kefahaman hubungan sosial yang hidup, lalu memperbaharui perancangan dakwah dan mengagihkan semula peranan secara berseni lagi berinovasi demi memendekkan masa kemenangan',
        'Menolak pembahagian tanggungjawab dan memusatkan semua kerja pada seorang individu',
        'Menutup pintu inovasi dalam pengurusan tarbiah haraki'
      ],
      ans: 1,
      exp: 'Blurb rasmi menegaskan teori ini memperbaharui perancangan dakwah dan pengagihan peranan secara kreatif untuk memendekkan masa pencapaian matlamat.'
    },
    {
      groupId: 'g8',
      type: 'multi',
      topic: 'Cabang Ilmu, Seni & Ekonomi dalam 12 Pembaharuan',
      q: 'Pilih unsur-unsur pembaharuan yang diangkat secara rasmi dalam "Dua Belas Pembaharuan Teori Ṣinā‘at al-Ḥayāh" (Kata Akhir):',
      opts: [
        'Memartabatkan seni bina, seni khat, penulisan kreatif, falsafah, arkeologi, fotografi, sastera, sejarah, ekonomi, media dan sosiologi sebagai pemangkin dakwah',
        'Memasukkan unsur estetika dan pengetahuan am (al-thaqāfah al-‘āmmah) dalam tarbiah kepimpinan',
        'Menjadikan penyertaan dalam membina tamadun serta penerokaan bidang pelaburan/perindustrian sebagai tugas dakwah',
        'Menafikan peranan dalil syarak dan sunnatullah alam dalam penyusunan strategi dakwah'
      ],
      ans: [0, 1, 2],
      exp: 'Pembaharuan ke-3, 4, 5, 7 dan 8 jelas memadukan kekuatan ta’ṣīl syarak/sunnatullah dengan seni, budaya ilmu am, tamadun dan ekonomi.'
    },
    {
      groupId: 'g8',
      type: 'match',
      topic: 'Padanan Teras Penutup & Intisari Buku',
      q: 'Padankan bahagian penutup kitab (Kolum A) dengan penekanan khususnya (Kolum B):',
      pairs: [
        { a: 'Kata Akhir (Wa Ba‘du)', b: '12 pembaharuan teori di atas asas manhaj dakwah sedia ada' },
        { a: 'Pembaharuan #4 (Madrasah Keindahan)', b: 'Memasukkan estetika dan pengetahuan am dalam tarbiah kepimpinan' },
        { a: 'Intisari Eksekutif (Mustakhlaṣ)', b: 'Rumusan rasmi kesetiaan alam, perilaku atom & firasat hari esok' },
        { a: 'Blurb Kulit Belakang 2004', b: 'Pembaharuan agihan peranan secara berseni untuk memendekkan masa' }
      ],
      exp: 'Penutup, Intisari dan Blurb menyimpulkan misi besar buku membina kehidupan di atas paksi takwa dan ketamadunan.'
    },
    {
      groupId: 'g8',
      type: 'tf',
      topic: 'Wasiat Dwi-Paksi Menuju Peradaban Baru Islam (PBI)',
      q: 'Wasiat penutup kitab Ṣinā‘at al-Ḥayāh memadukan dua paksi utama iaitu ketakwaan kepada Allah SWT (Paksi Ruhiyyah) dan kesungguhan membina kehidupan bermasyarakat (Paksi Ketamadunan), tanpa memisahkan rohaniah daripada kerja tamadun.',
      ans: true,
      exp: 'Benar! Gabungan takwa dan pembinaan kehidupan (taqwallāh + ṣinā‘at al-ḥayāh) merupakan inti sari terakhir yang ditinggalkan oleh al-Rāsyid.'
    },
    {
      groupId: 'g8',
      type: 'fill',
      topic: 'Lengkapkan 12 Pembaharuan Kata Akhir',
      q: 'Lengkapkan rumusan pembaharuan kerja awam dan estetika dalam Kata Akhir:',
      parts: [
        'Kata Akhir menegaskan peralihan ke kerja awam demi membina kesetiaan sedar ([0]) sebagai ganti tuntutan ketaatan mutlak ke atas awam, sambil memasukkan unsur estetika dan pengetahuan am ([1]) dalam madrasah kepimpinan.'
      ],
      blanks: [
        { opts: ['walā’ wā‘in', 'ta‘aṣṣub buta', 'pengasingan sosial'], ans: 0 },
        { opts: ['al-thaqāfah al-‘āmmah', 'taklid melulu', 'hiburan lalai'], ans: 0 }
      ],
      exp: 'Kesetiaan sedar (walā’ wā‘in) dan pengetahuan am (al-thaqāfah al-‘āmmah) memperkaya kualiti pembina kehidupan.'
    },
    {
      groupId: 'g8',
      type: 'fill',
      topic: 'Lengkapkan Misi Blurb & Mustakhlaṣ',
      q: 'Isikan tempat kosong bagi Intisari (Mustakhlaṣ) dan Kulit Belakang kitab:',
      parts: [
        'Melalui Mustakhlaṣ dan Blurb Edisi Arab 2004, pengarang mengajak para pendakwah menyemak khazanah bekalan lalu melaksanakan pembahagian [0] menerusi pendekatan berseni dan berinovasi demi memendekkan [1] menuju kebangkitan tamadun Islam.'
      ],
      blanks: [
        { opts: ['peranan', 'konflik', 'penangguhan'], ans: 0 },
        { opts: ['masa', 'ilmu', 'kesatuan'], ans: 0 }
      ],
      exp: 'Agihan semula tanggungjawab dan peranan secara kreatif bertujuan memendekkan masa pencapaian matlamat dakwah.'
    }
  ];
})();
