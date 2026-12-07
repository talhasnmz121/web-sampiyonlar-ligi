// Otomatik maç: kadro mesajları, doğrulama, takım gücü ve tohumlu 90 dakika simülasyonu.
// Saf fonksiyonlar: aynı tohum ve aynı kadrolar her bilgisayarda aynı sonucu verir.
const MAC_BAG = typeof module !== "undefined"
  ? { ...require("./dizilis.js"), ...require("./rastgele.js") }
  : { DIZILISLER, rastgeleUret };

const MAC_BLOK_SAYISI = 18;
const MAC_YEDEK_SAYISI = 6;
const MAC_MEVKI_LIMITI = 3;
const KIMYA_SINIRI = 10;
const KIMYA_PUANI = 0.3;
const YEDEK_AGIRLIGI = 0.5;
const PENALTI_TUR_SINIRI = 20;
const MAC_GRUPLARI = {
  hucum: ["SNT", "SĞK", "SLK", "OOS"],
  orta: ["OS", "DOS", "OOS"],
  savunma: ["STP", "SĞB", "SLB", "DOS"],
  kaleci: ["KL"],
};
// Katsayılar: 5 reyting puanı fark, güçlü tarafa yaklaşık %70-80 galibiyet verir (testli).
const SAHIPLIK_BOLEN = 60;
const POZISYON_BOLEN = 60;
const GOL_BOLEN = 80;
const PENALTI_BOLEN = 200;

function turet(tohum, n) {
  let h = ((tohum >>> 0) ^ Math.imul(n + 1, 0x9e3779b1)) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}

function sinirla(deger, alt, ust) {
  return Math.min(ust, Math.max(alt, deger));
}

function kadroMesaji(durum, tur) {
  const yuvalar = MAC_BAG.DIZILISLER[durum.dizilis];
  return {
    tur,
    kulupId: durum.kulupId,
    dizilis: durum.dizilis,
    ilk11: Object.fromEntries(yuvalar.map((y) => [y.id, durum.ilk11[y.id] ? durum.ilk11[y.id].id : null])),
    yedekler: durum.yedekler.map((o) => (o ? o.id : null)),
  };
}

function oyuncuHaritasi(oyuncular) {
  return new Map(oyuncular.map((o) => [o.id, o]));
}

function kadroKur(msj, oyuncular) {
  const harita = oyuncuHaritasi(oyuncular);
  const yuvalar = MAC_BAG.DIZILISLER[msj.dizilis];
  const bul = (id) => (id === null ? null : harita.get(id) || undefined);
  const ilk11 = Object.fromEntries(yuvalar.map((y) => [y.id, bul(msj.ilk11[y.id])]));
  const yedekler = msj.yedekler.map(bul);
  if ([...Object.values(ilk11), ...yedekler].includes(undefined)) return null;
  return { kulupId: msj.kulupId, dizilis: msj.dizilis, ilk11, yedekler };
}

// Ağdan gelen ad "constructor" gibi bir prototip anahtarı olabilir; yalnız tanımlı dizilişler sayılır.
function dizilisYuvalariGuvenli(dizilis) {
  return typeof dizilis === "string" && Object.prototype.hasOwnProperty.call(MAC_BAG.DIZILISLER, dizilis)
    ? MAC_BAG.DIZILISLER[dizilis] : null;
}

function kadroGecerliMi(msj, oyuncular) {
  if (!msj || typeof msj !== "object" || typeof msj.kulupId !== "string") return false;
  const yuvalar = dizilisYuvalariGuvenli(msj.dizilis);
  if (!yuvalar || !msj.ilk11 || typeof msj.ilk11 !== "object") return false;
  if (!Array.isArray(msj.yedekler) || msj.yedekler.length !== MAC_YEDEK_SAYISI) return false;
  if (Object.keys(msj.ilk11).length !== yuvalar.length) return false;
  const harita = oyuncuHaritasi(oyuncular);
  const gorulen = new Set();
  const sayim = {};
  const ekle = (id) => {
    const o = typeof id === "string" ? harita.get(id) : undefined;
    if (!o || gorulen.has(id)) return null;
    gorulen.add(id);
    sayim[o.mevki] = (sayim[o.mevki] || 0) + 1;
    return o;
  };
  for (const y of yuvalar) {
    const o = ekle(msj.ilk11[y.id]);
    if (!o || o.mevki !== y.mevki) return false;
  }
  for (const id of msj.yedekler) {
    if (id !== null && !ekle(id)) return false;
  }
  return Object.values(sayim).every((n) => n <= MAC_MEVKI_LIMITI);
}

function ilk11Listesi(kadro) {
  return MAC_BAG.DIZILISLER[kadro.dizilis].map((y) => kadro.ilk11[y.id]).filter(Boolean);
}

function kimya(kadro) {
  const liste = ilk11Listesi(kadro);
  let ciftler = 0;
  for (let i = 0; i < liste.length; i++) {
    for (let j = i + 1; j < liste.length; j++) {
      const a = liste[i];
      const b = liste[j];
      if (a.kulupId === b.kulupId || (a.uyruk && a.uyruk === b.uyruk)) ciftler++;
    }
  }
  return Math.min(KIMYA_SINIRI, ciftler);
}

function grupOrtalamasi(ilk, yedek, mevkiler) {
  const secIlk = ilk.filter((o) => mevkiler.includes(o.mevki));
  const secYedek = yedek.filter((o) => mevkiler.includes(o.mevki));
  if (secIlk.length === 0) {
    return ilk.length ? ilk.reduce((s, o) => s + o.reyting, 0) / ilk.length : 50;
  }
  const agirlik = secIlk.length + secYedek.length * YEDEK_AGIRLIGI;
  const toplam = secIlk.reduce((s, o) => s + o.reyting, 0) + secYedek.reduce((s, o) => s + o.reyting * YEDEK_AGIRLIGI, 0);
  return toplam / agirlik;
}

function takimGucu(kadro) {
  const ilk = ilk11Listesi(kadro);
  const yedek = kadro.yedekler.filter(Boolean);
  const k = kimya(kadro);
  const bonus = k * KIMYA_PUANI;
  const guc = { kimya: k };
  for (const [alan, mevkiler] of Object.entries(MAC_GRUPLARI)) {
    guc[alan] = Math.round((grupOrtalamasi(ilk, yedek, mevkiler) + bonus) * 10) / 10;
  }
  return guc;
}

function agirlikliSec(liste, rnd) {
  const toplam = liste.reduce((s, o) => s + o.reyting, 0);
  let esik = rnd() * toplam;
  for (const o of liste) {
    esik -= o.reyting;
    if (esik < 0) return o;
  }
  return liste[liste.length - 1];
}

function vurucular(kadro) {
  const ilk = ilk11Listesi(kadro);
  const hucum = ilk.filter((o) => MAC_GRUPLARI.hucum.includes(o.mevki));
  return hucum.length ? hucum : ilk.filter((o) => o.mevki !== "KL");
}

function penaltilar(rnd, kadrolar, guc) {
  const olasilik = [0, 1].map((t) => sinirla(0.75 + (guc[t].hucum - guc[1 - t].kaleci) / PENALTI_BOLEN, 0.5, 0.95));
  const atanlar = kadrolar.map(vurucular);
  const skor = [0, 0];
  const olaylar = [];
  for (let tur = 0; tur < PENALTI_TUR_SINIRI; tur++) {
    for (const t of [0, 1]) {
      const vurucu = atanlar[t][tur % atanlar[t].length];
      const basarili = rnd() < olasilik[t];
      if (basarili) skor[t]++;
      olaylar.push({ dk: 120, tur: "penalti", taraf: t, oyuncuId: vurucu.id, basarili });
    }
    if (tur >= 4 && skor[0] !== skor[1]) return { skor, olaylar };
  }
  // 20 turda da eşitse ev sahibi kazanır (belirleyici bitiş).
  return { skor: [skor[0] + 1, skor[1]], olaylar };
}

function macOyna(tohum, ev, dep) {
  const rnd = MAC_BAG.rastgeleUret(tohum);
  const kadrolar = [ev, dep];
  const guc = kadrolar.map(takimGucu);
  const atanlar = kadrolar.map(vurucular);
  const sahiplik = sinirla(0.5 + (guc[0].orta - guc[1].orta) / SAHIPLIK_BOLEN, 0.3, 0.7);
  const skor = [0, 0];
  const olaylar = [];
  for (let blok = 0; blok < MAC_BLOK_SAYISI; blok++) {
    const t = rnd() < sahiplik ? 0 : 1;
    const pozisyon = sinirla(0.35 + (guc[t].hucum - guc[1 - t].savunma) / POZISYON_BOLEN, 0.05, 0.9);
    if (rnd() >= pozisyon) continue;
    const golOlasiligi = sinirla(0.33 + (guc[t].hucum - guc[1 - t].kaleci) / GOL_BOLEN, 0.05, 0.9);
    const dk = blok * 5 + 1 + Math.floor(rnd() * 5);
    const vurucu = agirlikliSec(atanlar[t], rnd);
    const gol = rnd() < golOlasiligi;
    if (gol) skor[t]++;
    olaylar.push({ dk, tur: gol ? "gol" : rnd() < 0.5 ? "kurtaris" : "kacti", taraf: t, oyuncuId: vurucu.id });
  }
  let penalti = null;
  let kazanan = skor[0] > skor[1] ? 0 : 1;
  if (skor[0] === skor[1]) {
    const p = penaltilar(rnd, kadrolar, guc);
    penalti = p.skor;
    olaylar.push(...p.olaylar);
    kazanan = penalti[0] > penalti[1] ? 0 : 1;
  }
  return { skor, penalti, kazanan, olaylar, guc };
}

if (typeof module !== "undefined") {
  module.exports = { MAC_BLOK_SAYISI, turet, kadroMesaji, kadroKur, kadroGecerliMi, kimya, takimGucu, macOyna };
}
