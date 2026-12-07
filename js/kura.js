// Kura ve kadro kuralları. Hiçbir fonksiyon durumu değiştirmez; yeni durum döndürür.
const KURA_BAG = typeof module !== "undefined"
  ? { ...require("./dizilis.js"), ...require("./rastgele.js") }
  : { DIZILISLER, rastgeleSec };

const MEVKI_LIMITI = 3;
const EN_DUSUK_REYTING = 65; // Bunun altındaki oyuncular kurada hiç çıkmaz.
const HAVUZ_DOLU_HATASI = "Havuz dolu: önce bir kartı yerleştir ya da bırak.";
const ADAY_YOK_HATASI = "Uygun oyuncu kalmadı";

function dizilisYuvalari(durum) {
  return KURA_BAG.DIZILISLER[durum.dizilis];
}

function kadroOyunculari(durum) {
  return [...Object.values(durum.ilk11), ...durum.yedekler, ...durum.havuz].filter(Boolean);
}

function mevkiSayilari(durum) {
  return kadroOyunculari(durum).reduce((sayim, o) => ({ ...sayim, [o.mevki]: (sayim[o.mevki] || 0) + 1 }), {});
}

function ilk11TamamMi(durum) {
  return dizilisYuvalari(durum).every((y) => durum.ilk11[y.id]);
}

// Boş ilk 11 yuvalarının mevkileri; havuzda o mevkiden bekleyen kart kadar düşülür.
function ihtiyacMevkileri(durum) {
  const bekleyen = durum.havuz.filter(Boolean).map((o) => o.mevki);
  const ihtiyac = [];
  for (const y of dizilisYuvalari(durum)) {
    if (durum.ilk11[y.id]) continue;
    const i = bekleyen.indexOf(y.mevki);
    if (i >= 0) bekleyen.splice(i, 1);
    else ihtiyac.push(y.mevki);
  }
  return ihtiyac;
}

function adaylar(durum, oyuncular) {
  const sahip = new Set(kadroOyunculari(durum).map((o) => o.id));
  const sayim = mevkiSayilari(durum);
  const ihtiyac = ilk11TamamMi(durum) ? null : new Set(ihtiyacMevkileri(durum));
  return oyuncular.filter((o) =>
    o.reyting >= EN_DUSUK_REYTING && !sahip.has(o.id) && (sayim[o.mevki] || 0) < MEVKI_LIMITI && (ihtiyac === null || ihtiyac.has(o.mevki)));
}

function oyuncuCek(durum, oyuncular, rnd) {
  const bos = durum.havuz.indexOf(null);
  if (bos < 0) return { durum, hata: HAVUZ_DOLU_HATASI };
  const liste = adaylar(durum, oyuncular);
  if (liste.length === 0) return { durum, hata: ADAY_YOK_HATASI };
  const oyuncu = KURA_BAG.rastgeleSec(liste, rnd);
  const havuz = durum.havuz.map((o, i) => (i === bos ? oyuncu : o));
  return { durum: { ...durum, havuz, cekilis: durum.cekilis + 1 }, oyuncu };
}

function uygunYuvalar(durum, oyuncu) {
  return dizilisYuvalari(durum).filter((y) => y.mevki === oyuncu.mevki).map((y) => y.id);
}

function yerlestir(durum, havuzIndex, hedef) {
  const oyuncu = durum.havuz[havuzIndex];
  if (!oyuncu) return durum;
  if (hedef.tur === "ilk11") {
    const yuva = dizilisYuvalari(durum).find((y) => y.id === hedef.yuvaId);
    if (!yuva || yuva.mevki !== oyuncu.mevki) return durum;
    const eski = durum.ilk11[hedef.yuvaId] || null;
    return {
      ...durum,
      ilk11: { ...durum.ilk11, [hedef.yuvaId]: oyuncu },
      havuz: durum.havuz.map((o, i) => (i === havuzIndex ? eski : o)),
    };
  }
  if (hedef.tur === "yedek" && hedef.index >= 0 && hedef.index < durum.yedekler.length) {
    const eski = durum.yedekler[hedef.index] || null;
    return {
      ...durum,
      yedekler: durum.yedekler.map((o, i) => (i === hedef.index ? oyuncu : o)),
      havuz: durum.havuz.map((o, i) => (i === havuzIndex ? eski : o)),
    };
  }
  return durum;
}

function havuzaGonder(durum, hedef) {
  const oyuncu = hedef.tur === "ilk11" ? durum.ilk11[hedef.yuvaId] : durum.yedekler[hedef.index];
  if (!oyuncu) return { durum };
  const bos = durum.havuz.indexOf(null);
  if (bos < 0) return { durum, hata: HAVUZ_DOLU_HATASI };
  const havuz = durum.havuz.map((o, i) => (i === bos ? oyuncu : o));
  if (hedef.tur === "ilk11") return { durum: { ...durum, havuz, ilk11: { ...durum.ilk11, [hedef.yuvaId]: null } } };
  return { durum: { ...durum, havuz, yedekler: durum.yedekler.map((o, i) => (i === hedef.index ? null : o)) } };
}

function birak(durum, havuzIndex) {
  if (!durum.havuz[havuzIndex]) return durum;
  return { ...durum, havuz: durum.havuz.map((o, i) => (i === havuzIndex ? null : o)) };
}

function takimReytingi(durum) {
  const ilk = Object.values(durum.ilk11).filter(Boolean);
  const yedek = durum.yedekler.filter(Boolean);
  const agirlik = ilk.length + yedek.length * 0.5;
  if (agirlik === 0) return 0;
  const toplam = ilk.reduce((s, o) => s + o.reyting, 0) + yedek.reduce((s, o) => s + o.reyting * 0.5, 0);
  return Math.round(toplam / agirlik);
}

if (typeof module !== "undefined") {
  module.exports = {
    MEVKI_LIMITI, EN_DUSUK_REYTING, HAVUZ_DOLU_HATASI, ADAY_YOK_HATASI, kadroOyunculari, mevkiSayilari, ilk11TamamMi,
    ihtiyacMevkileri, adaylar, oyuncuCek, uygunYuvalar, yerlestir, havuzaGonder, birak, takimReytingi,
  };
}
