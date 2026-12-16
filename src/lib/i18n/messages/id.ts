import type { Messages } from "./en";

/** Indonesian (Bahasa Indonesia). Mirrors messages/en; placeholders in {braces} must stay exactly as they are. */
export const id: Messages = {
  common: {
    language: "Bahasa",
    oneDay: "1 hari",
    days: "{n} hari",
    oneHour: "1 jam",
    hours: "{n} jam",
    underAMinute: "kurang dari semenit",
    states: {
      created: "Dimulai",
      awaiting_payment: "Menunggu pembayaran",
      locked: "Dikunci",
      completed: "Dicairkan",
      cancelled: "Dibatalkan",
      expired_refunded: "Dikembalikan",
    },
  },

  orderLink: {
    title: "Kamu punya pesanan untuk barang ini",
    body: "Buka untuk melihat kodemu dan status pesanannya.",
  },

  checkout: {
    steps: {
      review: "Tinjau",
      pay: "Bayar",
      locked: "Terkunci",
    },
    progressLabel: "Progres pembayaran",
    backToItem: "Kembali ke barang",
    previewBadge: "Pratinjau: pembayaran hanya simulasi",
    fromSeller: "dari {seller}",
    handoverAt: "Serah terima di {address}",

    // Review step
    title: "Bayar dengan perlindungan",
    intro: "Tidak perlu akun. Begini nasib uangmu:",
    lockedTitle: "Uangmu dikunci, bukan dikirim",
    lockedBody: "{seller} bisa melihat uangnya ada, tapi tidak bisa mengambilnya.",
    releasedTitle: "Dicairkan saat kamu menunjukkan kode",
    releasedBody: "Hanya setelah kamu memeriksa barangnya.",
    returnedTitle: "Dikembalikan jika serah terima batal",
    returnedBody: "Kamu punya waktu {duration} sejak membayar untuk bertemu. Jika tidak, uangnya kembali dengan sendirinya.",
    contactLabel: "Nomor HP atau email (opsional)",
    contactPlaceholder: "Agar penjual bisa menghubungimu",
    contactHint:
      "Penjual memakainya untuk mengatur serah terima denganmu; nomor WhatsApp paling cocok. Dengan email, kamu juga dapat kabar terbaru soal pesanan.",
    soldOutTitle: "Barang ini baru saja habis",
    soldOutBody: "Tidak ada biaya yang ditagih.",
    soldOutLink: "Lihat barang lain dari {seller}",
    continueToPayment: "Lanjut ke pembayaran",

    // Pay step
    payHeading: "Bayar {item}",
    codeReady: "Kodemu sudah siap di perangkat ini.",
    codeReadyAfter: "Kamu akan melihatnya setelah membayar.",
    demoWallet: "Dompet demo",
    topUp: "Isi saldo (dana uji)",
    toppedUp: "100 {asset} uji ditambahkan",
    sharedWallet: "Dompet testnet bersama",
    notEnough: "Saldo tidak cukup. Isi dulu dengan dana uji.",
    checkingWallet: "Memeriksa dompet…",
    walletUnavailable: "Dompet demo belum bisa membayar sekarang. Kamu tetap bisa bayar dari dompet Fiber milikmu di bawah.",
    walletLow: "Saldo dompet demo hampir habis. Coba barang yang lebih murah, atau bayar dari dompet Fiber milikmu di bawah.",
    item: "Barang",
    protection: "Perlindungan",
    free: "Gratis",
    youPay: "Kamu bayar",
    payButton: "Bayar {amount} dengan perlindungan",
    testFundsNote: "Hanya dana uji. Tidak ada biaya yang ditagih.",
    sending: "Mengirim pembayaranmu",
    locking: "Mengunci uangmu",
    paymentFailed: "Pembayaran gagal, jadi pesanan ditutup. Tidak ada biaya yang ditagih. Kamu bisa coba lagi.",

    // Locked step
    nextStep: "Berikutnya: kirim pesan ke {seller} untuk atur ketemuan atau pengantaran kurir.",
    bookmarkBefore: "Simpan halaman ini. Pesananmu ada di",
    bookmarkAfter: ".",
  },

  ownWallet: {
    summary: "Bayar dari dompet Fiber milikmu",
    intro:
      "Pindai atau tempel tagihan ini di dompet Fiber-mu. Uangmu dikunci dengan cara yang sama, dan halaman ini diperbarui otomatis begitu pembayaran masuk.",
    invoiceLabel: "Tagihan Fiber",
    copyInvoice: "Salin tagihan",
    invoiceCopied: "Tagihan disalin",
    routeNote: "Dompetmu perlu jalur pembayaran ke node Fiber milik Handover di testnet.",
  },

  order: {
    orderId: "Pesanan {id}",
    preview: "Pratinjau",
    from: "dari {seller}",
    steps: { progress: "Progres pesanan", ordered: "Dipesan", paid: "Dibayar", handover: "Serah terima", left: "sisa {time}" },
    arrangeWith: "Atur serah terima dengan {seller}",
    whatsappMessage: "Halo {seller}, ini soal pesanan Handover saya {id} untuk \"{item}\".",
    placed: "Dipesan {date}",
    questionsWhatsapp: "Ada pertanyaan soal barangnya? Kirim pesan ke {seller} di WhatsApp.",
    questionsChat: "Ada pertanyaan soal barangnya? Tanyakan ke {seller} di chat tempat kamu menemukannya.",

    // Awaiting payment
    windowClosedTitle: "Waktu pembayaran habis",
    windowClosedBody: "Tidak ada biaya yang ditagih. Barang ini dijual lagi. Kamu bisa mulai lagi dari halaman barangnya.",
    finishPayingTitle: "Selesaikan pembayaran untuk mengunci uangmu",
    finishPayingBody: "Barang ini disimpan untukmu selama kamu membayar. Kodemu sudah tersimpan di perangkat ini.",
    leftToPay: "Sisa {time} untuk membayar",
    backToItem: "Kembali ke barang",
    payWithDemo: "Bayar {amount} dengan dompet demo",
    cancelOrder: "Batalkan pesanan ini",

    // Locked, but the hold has ended
    returningTitle: "Mengembalikan uangmu",
    returningBody:
      "Masa tahan berakhir sebelum serah terima. {amount} milikmu sedang dalam perjalanan kembali. Biasanya ini butuh beberapa menit, dan kamu tidak perlu melakukan apa pun.",

    // Completed
    completeTitle: "Serah terima selesai",
    viewReceipt: "Lihat bukti",
    buyAgain: "Beli lagi",
    moreFrom: "Lainnya dari {seller}",
    releasedBuyerBefore: "Kamu sudah konfirmasi barang diterima, dan ",
    releasedCodeBefore: "Kamu sudah menunjukkan kode dan ",
    releasedAfter: " dicairkan ke {seller}.",
    releasedAfterOn: " dicairkan ke {seller} pada {date}.",
    protectedFor: "Uangmu terlindungi selama {time}.",

    // Refunded
    backTitle: "Uangmu sudah kembali",
    visit: "Kunjungi {seller}",
    refundedSellerBefore: "{seller} tidak bisa menyelesaikan pesanan ini dan mengembalikan dananya, jadi ",
    refundedTimeBefore: "Serah terima tidak terjadi tepat waktu, jadi ",
    refundedAfter: " kembali ke dompetmu. {seller} tidak pernah menerimanya.",
    refundedAfterOn: " kembali ke dompetmu pada {date}. {seller} tidak pernah menerimanya.",

    // Cancelled
    cancelledTitle: "Pesanan dibatalkan",
    cancelledBody: "Pesanan ini dibatalkan sebelum ada uang yang dikunci. Tidak ada biaya yang ditagih.",
  },

  locked: {
    title: "Uangmu sudah dikunci",
    summaryAfter: " untuk {item}. {seller} bisa melihatnya, tapi tidak bisa mengambilnya sampai kamu menunjukkan kodemu.",
    meetByBefore: "Bertemu paling lambat ",
    meetByAfter: ". Jika serah terima belum terjadi saat itu, uangmu kembali dengan sendirinya.",
    arrangeWith: "Atur serah terima dengan {seller}",
    whatsappMessage: "Halo {seller}, ini soal pesanan Handover saya {id} untuk \"{item}\".",

    // Countdown ring
    leftToMeet: "lagi untuk bertemu",
    holdEnded: "masa tahan habis",

    // A problem already reported
    reportedTitle: "Kamu sudah melaporkan masalah",
    reportedReasonWithNote: "{reason}: \"{note}\"",
    reportedBody:
      "{reason}. {seller} sudah diberi tahu. Uangmu tetap terkunci: uang hanya diteruskan ke penjual jika kamu menunjukkan kode atau mengetuk \"Sudah saya terima\", dan kembali padamu jika penjual mengembalikan dana atau masa tahan berakhir.",

    // The code
    qrLabel: "Kode QR serah terimamu",
    yourCode: "Kodemu",
    codeAria: "Kode {code}",
    copyCode: "Salin kode",
    codeCopied: "Kode disalin",
    saveCopy: "Simpan salinan",
    recoverySaved: "Salinan pemulihan tersimpan. Simpan di tempat yang aman.",
    showAfterCheck: "Tunjukkan kode ini hanya setelah kamu memeriksa barangnya.",
    shortCodeLabel: "Kode pendek: fungsinya sama, lebih mudah diketik",
    copyShortCode: "Salin kode pendek",
    shortCodeCopied: "Kode pendek disalin",
    shortCodeNote:
      "Fungsinya persis seperti kode panjangmu, jadi aturannya sama: tunjukkan hanya setelah memeriksa barang. Agar tetap pendek, Handover menyimpan salinan terkunci kodemu yang hanya bisa dibuka dengan kode pendek ini.",
    getShortCode: "Buat kode yang lebih pendek (10 karakter)",
    getShortCodeHint: "Lebih mudah dibacakan atau diketik saat serah terima. Kode panjang dan QR-mu tetap berlaku.",

    // Delivery: the buyer releases it
    riderTitle: "Dikirim lewat kurir?",
    riderBody: "Setelah barang tiba dan kamu periksa, cairkan sendiri uangnya ke {seller}.",
    received: "Sudah saya terima",
    releaseTitle: "Cairkan {amount} ke {seller}?",
    releaseDescription: "Lakukan ini hanya jika barang sudah di tanganmu dan kamu puas. Setelah dicairkan, tidak bisa dibatalkan.",
    notYet: "Belum",
    yesRelease: "Ya, cairkan",
    releaseFailed: "Terjadi kesalahan. Coba lagi.",

    // No code on this device
    noCodeTitle: "Kodemu tidak ada di perangkat ini",
    noCodeBody:
      "Buka halaman ini di HP yang kamu pakai untuk membayar, atau tempel kode dari salinan pemulihanmu. Jika tidak ketemu, biarkan saja: uangmu kembali saat masa tahan berakhir.",
    recoveryLabel: "Kode pemulihan",
    restoreCode: "Pulihkan kode",
    notACode: "Itu sepertinya bukan kode Handover. Kodenya terdiri dari 13 grup berisi 4 karakter.",
    wrongOrder: "Kode itu untuk pesanan lain.",
    codeRestored: "Kode dipulihkan di perangkat ini",

    // Reporting a problem
    reportLink: "Ada masalah? Laporkan",
    reportTitle: "Laporkan masalah",
    reportDescription:
      "{seller} langsung menerima email. Tidak ada pihak lain yang ikut campur: uangmu tetap terkunci sampai kamu mencairkannya, {seller} mengembalikan dana, atau masa tahan berakhir dan uangnya kembali padamu.",
    whatWentWrong: "Apa masalahnya?",
    details: "Detail",
    optional: "(opsional)",
    notePlaceholder: "Apa yang terjadi? Penjual bisa melihat ini.",
    cancel: "Batal",
    sendReport: "Kirim laporan",
    sellerTold: "{seller} sudah diberi tahu",
    reasons: {
      not_as_described: "Barang tidak sesuai deskripsi",
      not_received: "Barang belum saya terima",
      seller_unresponsive: "Penjual tidak merespons",
      other: "Lainnya",
    },
  },

  rating: {
    youRatedStars: "Kamu memberi {seller} {stars} dari 5 bintang.",
    youRated: "Kamu menilai {seller}",
    howWas: "Bagaimana pengalamanmu dengan {seller}?",
    rateSeller: "Nilai {seller}",
    oneStar: "1 bintang",
    stars: "{n} bintang",
    thanks: "Terima kasih atas ulasanmu",
    shownOnShop: "Ditampilkan di halaman toko penjual sebagai pembeli terverifikasi, tanpa nama atau kontak.",
    addComment: "Tambahkan komentar (opsional)",
    saveComment: "Simpan komentar",
  },

  product: {
    // Product page
    breadcrumb: "Navigasi",
    discover: "Jelajahi",
    soldOut: "Habis",
    onlyLeft: "Tinggal {n}",
    inStock: "Stok {n}",
    payWithProtection: "Bayar dengan perlindungan",
    moneyLocked: "Uangmu dikunci. Penjual belum bisa mengambilnya.",
    releasedWithCode: "Dicairkan saat kamu menunjukkan kode di serah terima.",
    returnedIfNot: "Dikembalikan padamu jika serah terima batal.",
    arrangeOnWhatsApp: "Ketemuan langsung atau pakai kurir. Kirim pesan ke {seller} di WhatsApp untuk mengaturnya.",
    arrangeInChat:
      "Ketemuan langsung atau pakai kurir. Atur di chat tempat kamu menemukan link ini, atau tinggalkan nomormu saat pembayaran.",
    verifiedSeller: "Penjual terverifikasi",
    askAboutMessage: "Halo {seller}, saya mau tanya soal \"{title}\" di Handover.",
    aboutThisItem: "Tentang barang ini",
    shareThisItem: "Bagikan barang ini",
    moreFrom: "Lainnya dari {seller}",
    visitShop: "Kunjungi toko",
    categories: {
      fashion: "Fesyen",
      gadgets: "HP & gadget",
      food: "Makanan",
      beauty: "Kecantikan",
      home: "Rumah",
      other: "Lainnya",
    },

    // Checkout page, when the last one has gone
    soldOutTitle: "Barang ini baru saja habis",
    soldOutBody: "Tidak ada biaya yang ditagih. {seller} mungkin punya barang serupa.",
    visitTheShop: "Kunjungi tokonya",

    // Photo gallery
    photos: "Foto",
    photoN: "Foto {n}",

    // Share button
    share: "Bagikan",
    linkCopied: "Link disalin",
    shareFailed: "Gagal membagikan. Salin alamat di bilah alamat saja.",

    // Handover address
    handoverAt: "Serah terima di",
    openInMaps: "Buka di Maps",

    // Contact buttons
    call: "Telepon",
    callNumber: "Telepon {phone}",
  },

  receipt: {
    // Order page, when the order doesn't exist
    orderNotFoundTitle: "Pesanan itu tidak ditemukan",
    orderNotFoundBody: "Periksa link-nya, atau buka di HP yang kamu pakai untuk membayar.",
    browseShops: "Lihat toko",

    // Receipt, before the handover is complete
    notReadyTitle: "Belum ada bukti pembayaran",
    notReadyBody: "Bukti pembayaran tersedia setelah serah terima selesai dan uangnya dicairkan.",
    backToOrder: "Kembali ke pesanan",

    // Receipt
    receipt: "Bukti pembayaran",
    preview: "Pratinjau",
    onFiberTestnet: "{amount} di testnet Fiber Network",
    releasedToSeller: "Dicairkan ke penjual",
    rows: {
      order: "Pesanan",
      item: "Barang",
      seller: "Penjual",
      handoverAt: "Serah terima di",
      paid: "Dibayar",
      released: "Dicairkan",
      howReleased: "Cara pencairan",
      paidWith: "Dibayar dengan",
      paymentId: "ID pembayaran",
    },
    verifiedSeller: "Penjual terverifikasi",
    releasedByBuyer: "Pembeli mengonfirmasi barang sudah diterima",
    releasedByScan: "Penjual memindai kode pembeli saat serah terima",
    demoWallet: "Dompet demo Handover (uang uji)",
    fiberWallet: "Dompet Fiber",
    lockedNote:
      "Uang ini dikunci di Fiber Network sejak pembayaran sampai serah terima{elapsed}. Tidak ada yang bisa mengambilnya, bahkan Handover sekalipun, tanpa kode pembeli. ID pembayaran adalah sidik jari dari kode itu.",
    lockedFor: " ({time})",
    print: "Cetak atau simpan sebagai PDF",
    boughtSafely: "Dibeli dengan aman lewat Handover",
    sellPitch:
      "Jualan di WhatsApp, Instagram, atau X tanpa minta pembeli percaya duluan. Uang mereka terkunci sampai serah terima.",
    startSelling: "Mulai jualan",
    startSellingAt: "Mulai jualan di {host}",

    // Code check on the buyer's own phone
    checkMatch: "Sudah dicek di HP ini: hash kode yang kamu pakai untuk membayar cocok dengan ID pembayaran ini.",
    checkMismatchBefore: "Kode yang tersimpan di HP ini untuk pembayaran lain. ",
    checkMismatchLink: "Cek kode secara manual",
    checkNoCodeBefore: "Buka bukti ini di HP yang kamu pakai untuk membayar agar bisa dicek di sini, atau ",
    checkNoCodeLink: "cek kodemu secara manual",
    checkAfter: ".",
  },

  storefront: {
    // Seller track record
    completedOrders: "pesanan selesai",
    repeatBuyers: "pembeli langganan",
    newSeller: "Baru",
    noSalesYet: "belum ada penjualan",
    handedOver: "berhasil diserahkan",
    soldSafely: "terjual dengan aman",

    // Ratings
    fromVerifiedBuyer: "dari {n} pembeli terverifikasi",
    fromVerifiedBuyers: "dari {n} pembeli terverifikasi",
    openReport: "{n} laporan pembeli terbuka",
    openReports: "{n} laporan pembeli terbuka",
    starsOutOf5: "{n} dari 5 bintang",
    verifiedBuyerItem: "Pembeli terverifikasi · {item}",
  },
  push: {
    releasedTitle: "Serah terima selesai",
    releasedBody: "{amount} sudah dicairkan ke {seller} untuk {item}.",
    refundedTitle: "Uangmu sudah kembali",
    refundedBody: "{amount} untuk {item} sudah kembali ke kamu.",
    optIn: "Kabari saya saat dicairkan atau dikembalikan",
    optInHint: "Notifikasi di HP ini, walaupun Handover ditutup.",
    on: "Notifikasi aktif untuk pesanan ini",
    turnOff: "Matikan",
    blocked: "Notifikasi diblokir untuk situs ini. Izinkan di pengaturan browser kamu.",
    iosHint: "Di iPhone, tambahkan Handover ke layar utama dulu, lalu buka dari sana.",
    unsupported: "Browser ini tidak bisa menampilkan notifikasi.",
    failed: "Gagal menyalakan notifikasi. Coba lagi.",
  },
};
