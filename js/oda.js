"use strict";
// Oda durum makinesi: iki oyuncunun 3 turluk maçı. Saf: (oda, olay) -> {oda, gonder}.
// Dizilerde 0 her zaman kurucu, 1 katılan. Ağ ya da ekran bilgisi içermez.
const ODA_BAG = typeof module !== "undefined"
  ? { ...require("./mac.js"), ...require("./rastgele.js") }
  : { turet, kadroGecerliMi, kadroKur, macOyna, rastgeleSec };

const PROTOKOL_SURUMU = 1;
const ODA_HARFLERI = "ABCDEFGHJKMNPQRSTUVWXYZ";
const ODA_KOD_UZUNLUGU = 5;
const KAZANMA_TURU = 2;
const RAKIP_AD_UZUNLUGU = 20;
const SEBEP_UZUNLUGU = 120;
const MAC_ASAMALARI = new Set(["kadro", "kadroBekliyor", "mac"]);
const LIG_DESENI = /^[A-Za-z]{1,12}$/;
const VARSAYILAN_LIG = "hepsi";

function odaKodUret(rnd) {
  return Array.from({ length: ODA_KOD_UZUNLUGU }, () => ODA_BAG.rastgeleSec(ODA_HARFLERI, rnd)).join("");
}

function ligTemizle(lig) {
  return typeof lig === "string" && LIG_DESENI.test(lig) ? lig : VARSAYILAN_LIG;
}

// lig: kart havuzunun ülke ligi; kurucununki "basla" ile katılana geçer.
function yeniOda(rol, ben, tohum, lig = VARSAYILAN_LIG) {
  return {
    rol, lig: ligTemizle(lig), asama: "bekliyor", odaTohumu: tohum >>> 0, macNo: 0, tur: 0, turSkor: [0, 0],
    ben, rakip: null, kadrolar: {}, sonuclar: [], bekleyenSonuclar: {}, kazanan: null, sebep: null,
    rakipGorduMac: 0,
  };
}

function benimIndeks(oda) {
  return oda.rol === "kurucu" ? 0 : 1;
}

function kuraTohumu(oda) {
  return ODA_BAG.turet(oda.odaTohumu, 100 * oda.macNo + benimIndeks(oda));
}

function macTohumu(oda) {
  return ODA_BAG.turet(oda.odaTohumu, 100 * oda.macNo + 10 + oda.tur);
}

function mesaj(tip, alanlar = {}) {
  return { tip, surum: PROTOKOL_SURUMU, ...alanlar };
}

function bos(oda) {
  return { oda, gonder: [] };
}

// İptal karşı tarafa da bildirilir; böylece iki taraf da peşin kupasını geri alır.
function iptal(oda, sebep, bildir = true) {
  return { oda: { ...oda, asama: "iptal", sebep }, gonder: bildir ? [mesaj("iptal", { sebep })] : [] };
}

function iptalAl(oda, m) {
  if (!MAC_ASAMALARI.has(oda.asama)) return bos(oda);
  const sebep = String(m.sebep == null ? "" : m.sebep).slice(0, SEBEP_UZUNLUGU);
  return iptal(oda, `Rakip maçı iptal etti. ${sebep}`.trim(), false);
}

function yeniMac(oda, odaTohumu, macNo) {
  return {
    ...oda, asama: "kadro", odaTohumu: odaTohumu >>> 0, macNo, tur: 1, turSkor: [0, 0],
    kadrolar: {}, sonuclar: [], bekleyenSonuclar: {}, kazanan: null, sebep: null,
  };
}

function baslaMesaji(oda) {
  return mesaj("basla", { tohum: oda.odaTohumu, macNo: oda.macNo, lig: oda.lig });
}

function rakipBilgisi(m) {
  const ad = String(m.ad == null ? "Rakip" : m.ad).trim().slice(0, RAKIP_AD_UZUNLUGU) || "Rakip";
  const kupa = Number.isInteger(m.kupa) && m.kupa >= 0 ? m.kupa : 0;
  return { ad, kupa };
}

function sonucAyniMi(sonuc, m) {
  return JSON.stringify([sonuc.skor, sonuc.penalti]) === JSON.stringify([m.skor, m.penalti]);
}

// Katılan, kurucunun bildirdiği sonucu kendi hesabıyla karşılaştırır.
function dogrula(oda) {
  const tur = oda.sonuclar.length;
  const bildirilen = oda.bekleyenSonuclar[tur];
  if (!bildirilen) return bos(oda);
  if (!sonucAyniMi(oda.sonuclar[tur - 1], bildirilen)) {
    return iptal(oda, "Senkron hatası: iki ekranda farklı sonuç çıktı, maç iptal edildi.");
  }
  const kalan = Object.fromEntries(Object.entries(oda.bekleyenSonuclar).filter(([t]) => Number(t) !== tur));
  return bos({ ...oda, bekleyenSonuclar: kalan });
}

function turuOyna(oda, oyuncular) {
  const cift = oda.kadrolar[oda.tur];
  if (!cift || !cift[0] || !cift[1] || oda.asama !== "kadroBekliyor") return bos(oda);
  const ev = ODA_BAG.kadroKur(cift[0], oyuncular);
  const dep = ODA_BAG.kadroKur(cift[1], oyuncular);
  if (!ev || !dep) return iptal(oda, "Kadro kurulamadı.");
  const sonuc = ODA_BAG.macOyna(macTohumu(oda), ev, dep);
  const turSkor = oda.turSkor.map((s, i) => (i === sonuc.kazanan ? s + 1 : s));
  const yeni = { ...oda, asama: "mac", turSkor, sonuclar: [...oda.sonuclar, sonuc] };
  if (oda.rol === "kurucu") {
    return { oda: yeni, gonder: [mesaj("sonuc", { tur: oda.tur, skor: sonuc.skor, penalti: sonuc.penalti })] };
  }
  return dogrula(yeni);
}

function kadroSakla(oda, tur, indeks, kadro) {
  const cift = oda.kadrolar[tur] || [null, null];
  const yeniCift = cift.map((k, i) => (i === indeks ? kadro : k));
  return { ...oda, kadrolar: { ...oda.kadrolar, [tur]: yeniCift } };
}

function merhabaAl(oda, m) {
  if (m.surum !== PROTOKOL_SURUMU) return iptal(oda, "Oyun sürümleri farklı: iki taraf da sayfayı yenilesin.");
  if (oda.ben.veri && m.veri && m.veri !== oda.ben.veri) {
    return iptal(oda, "Oyun verileri farklı: iki taraf da sayfayı yenilesin.");
  }
  const yeni = { ...oda, rakip: rakipBilgisi(m) };
  if (oda.rol !== "kurucu" || oda.asama !== "bekliyor") return bos(yeni);
  const basladi = yeniMac(yeni, oda.odaTohumu, 1);
  return { oda: basladi, gonder: [baslaMesaji(basladi)] };
}

// Rakibin kadrosu bu tur için ya da (ben hâlâ maçı izlerken) sonraki tur için gelebilir.
function kadroAl(oda, m, oyuncular) {
  if (!MAC_ASAMALARI.has(oda.asama)) return bos(oda);
  const kadro = m.kadro;
  const beklenenTur = oda.asama === "mac" ? oda.tur + 1 : oda.tur;
  if (!kadro || kadro.tur !== beklenenTur || !ODA_BAG.kadroGecerliMi(kadro, oyuncular)) {
    return iptal(oda, "Rakibin kadrosu geçersiz, maç iptal edildi.");
  }
  const saklanan = kadroSakla(oda, kadro.tur, 1 - benimIndeks(oda), kadro);
  return turuOyna(saklanan, oyuncular);
}

function sonucAl(oda, m) {
  if (oda.rol !== "katilan" || !Number.isInteger(m.tur) || !Array.isArray(m.skor)) return bos(oda);
  return dogrula({ ...oda, bekleyenSonuclar: { ...oda.bekleyenSonuclar, [m.tur]: m } });
}

function koptu(oda) {
  if (MAC_ASAMALARI.has(oda.asama)) {
    return bos({ ...oda, asama: "bitti", kazanan: benimIndeks(oda), sebep: "Rakip oyundan ayrıldı." });
  }
  if (oda.asama === "bekliyor") return iptal(oda, "Bağlantı koptu.");
  return bos(oda);
}

// Yeni maç yalnızca beklerken ya da önceki maç (sonucu işlenmiş olarak) bittiyse başlar.
function baslaAl(oda, m) {
  if (oda.asama !== "bekliyor" && oda.asama !== "bitti") return bos(oda);
  if (oda.rol !== "katilan" || !Number.isInteger(m.tohum) || !Number.isInteger(m.macNo)) return bos(oda);
  return bos(yeniMac({ ...oda, lig: ligTemizle(m.lig) }, m.tohum, m.macNo));
}

function mesajAl(oda, m, oyuncular) {
  if (!m || typeof m !== "object" || Array.isArray(m) || typeof m.tip !== "string") return bos(oda);
  if (m.tip === "merhaba") return merhabaAl(oda, m);
  if (m.surum !== PROTOKOL_SURUMU) return bos(oda);
  if (m.tip === "basla") return baslaAl(oda, m);
  if (m.tip === "kadro") return kadroAl(oda, m, oyuncular);
  if (m.tip === "sonuc") return sonucAl(oda, m);
  if (m.tip === "ayril") return koptu(oda);
  if (m.tip === "iptal") return iptalAl(oda, m);
  if (m.tip === "goruldu") return gorulduAl(oda, m);
  return bos(oda);
}

function kadroHazir(oda, olay, oyuncular) {
  if (oda.asama !== "kadro") return bos(oda);
  const kadro = { ...olay.kadro, tur: oda.tur };
  if (!ODA_BAG.kadroGecerliMi(kadro, oyuncular)) return iptal(oda, "Kadron geçersiz olduğu için maç iptal edildi.");
  const saklanan = { ...kadroSakla(oda, oda.tur, benimIndeks(oda), kadro), asama: "kadroBekliyor" };
  const sonuc = turuOyna(saklanan, oyuncular);
  return { oda: sonuc.oda, gonder: [mesaj("kadro", { kadro }), ...sonuc.gonder] };
}

function gorulduAl(oda, m) {
  if (oda.rol !== "kurucu" || !Number.isInteger(m.macNo)) return bos(oda);
  return bos({ ...oda, rakipGorduMac: m.macNo });
}

// Katılan son maçı izleyince kurucuya haber verir; kurucu rövanşı ancak bundan sonra başlatır.
function macGosterildi(oda) {
  if (oda.asama !== "mac") return bos(oda);
  const kazanan = oda.turSkor.findIndex((s) => s >= KAZANMA_TURU);
  if (kazanan >= 0) {
    const gonder = oda.rol === "katilan" ? [mesaj("goruldu", { macNo: oda.macNo })] : [];
    return { oda: { ...oda, asama: "bitti", kazanan }, gonder };
  }
  return bos({ ...oda, asama: "kadro", tur: oda.tur + 1 });
}

function tekrar(oda, olay) {
  if (oda.rol !== "kurucu" || oda.asama !== "bitti" || oda.rakipGorduMac !== oda.macNo) return bos(oda);
  const yeni = yeniMac(oda, olay.tohum, oda.macNo + 1);
  return { oda: yeni, gonder: [baslaMesaji(yeni)] };
}

function tekrarHazirMi(oda) {
  return oda.rol === "kurucu" && oda.asama === "bitti" && oda.rakipGorduMac === oda.macNo;
}

function odaGecis(oda, olay, oyuncular) {
  if (olay.tip === "baglandi") return { oda, gonder: [mesaj("merhaba", { ad: oda.ben.ad, kupa: oda.ben.kupa, veri: oda.ben.veri })] };
  if (olay.tip === "mesaj") return mesajAl(oda, olay.mesaj, oyuncular);
  if (olay.tip === "kadroHazir") return kadroHazir(oda, olay, oyuncular);
  if (olay.tip === "macGosterildi") return macGosterildi(oda);
  if (olay.tip === "tekrar") return tekrar(oda, olay);
  if (olay.tip === "koptu") return koptu(oda);
  return bos(oda);
}

if (typeof module !== "undefined") {
  module.exports = { PROTOKOL_SURUMU, odaKodUret, yeniOda, benimIndeks, kuraTohumu, odaGecis, tekrarHazirMi };
}
