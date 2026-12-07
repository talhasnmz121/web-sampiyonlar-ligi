// Oyun durumu: yeni oyun oluşturma, kaydetme ve güvenli yükleme.
const DURUM_BAG = typeof module !== "undefined"
  ? { ...require("./dizilis.js"), ...require("./rastgele.js") }
  : { DIZILISLER, dizilisCek, rastgeleUret, rastgeleSec };

const DURUM_SURUMU = 1;
const KAYIT_ANAHTARI = "wsl_kayit";
const YEDEK_SAYISI = 6;
const HAVUZ_SAYISI = 6;

function yeniOyun(kulupler, tohum) {
  const rnd = DURUM_BAG.rastgeleUret(tohum);
  const kulup = DURUM_BAG.rastgeleSec(kulupler, rnd);
  const dizilis = DURUM_BAG.dizilisCek(rnd);
  return {
    surum: DURUM_SURUMU,
    tohum,
    cekilis: 0,
    kulupId: kulup.id,
    dizilis,
    ilk11: Object.fromEntries(DURUM_BAG.DIZILISLER[dizilis].map((y) => [y.id, null])),
    yedekler: Array(YEDEK_SAYISI).fill(null),
    havuz: Array(HAVUZ_SAYISI).fill(null),
  };
}

function kaydet(durum, depo) {
  try {
    depo.setItem(KAYIT_ANAHTARI, JSON.stringify(durum));
  } catch (hata) {
    console.warn("Oyun kaydedilemedi:", hata);
  }
}

const GECERLI_MEVKILER = new Set(["KL", "SĞB", "STP", "SLB", "DOS", "OS", "OOS", "SĞK", "SLK", "SNT"]);

// Kayıttaki her oyuncu kartı çizilebilir olmalı; yoksa kayıt yok sayılır.
function oyuncuGecerliMi(o) {
  return o === null || (typeof o === "object" && typeof o.id === "string" && GECERLI_MEVKILER.has(o.mevki)
    && typeof o.ad === "string" && typeof o.kisaAd === "string"
    && Number.isFinite(o.reyting) && Array.isArray(o.ozellikler));
}

function gecerliMi(d) {
  if (!d || d.surum !== DURUM_SURUMU || typeof d.kulupId !== "string") return false;
  const yuvalar = DURUM_BAG.DIZILISLER[d.dizilis];
  if (!yuvalar || !d.ilk11 || typeof d.ilk11 !== "object") return false;
  if (Object.keys(d.ilk11).length !== yuvalar.length || !yuvalar.every((y) => y.id in d.ilk11)) return false;
  return Array.isArray(d.yedekler) && d.yedekler.length === YEDEK_SAYISI
    && Array.isArray(d.havuz) && d.havuz.length === HAVUZ_SAYISI
    && Number.isInteger(d.tohum) && Number.isInteger(d.cekilis)
    && [...Object.values(d.ilk11), ...d.yedekler, ...d.havuz].every(oyuncuGecerliMi);
}

function yukle(depo) {
  try {
    const ham = depo.getItem(KAYIT_ANAHTARI);
    if (!ham) return null;
    const d = JSON.parse(ham);
    return gecerliMi(d) ? d : null;
  } catch (hata) {
    console.warn("Kayıt okunamadı, yeni oyun başlatılıyor:", hata);
    return null;
  }
}

if (typeof module !== "undefined") module.exports = { yeniOyun, kaydet, yukle, KAYIT_ANAHTARI };
