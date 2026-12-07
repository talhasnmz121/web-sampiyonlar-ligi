// Otomatik kadro: süre dolunca eksik 11'i doldurur; bot da aynı kurallarla oynar.
// Yalnızca kura.js kurallarını kullanır, bu yüzden sonuç her zaman geçerli bir kadrodur.
const OTOMATIK_BAG = typeof module !== "undefined"
  ? { ...require("./kura.js"), ...require("./dizilis.js") }
  : { oyuncuCek, yerlestir, birak, havuzaGonder, uygunYuvalar, ilk11TamamMi, ihtiyacMevkileri, adaylar, DIZILISLER };

const OTOMATIK_ADIM_SINIRI = 200;

function bosUygunYuva(durum, oyuncu) {
  return OTOMATIK_BAG.uygunYuvalar(durum, oyuncu).find((id) => !durum.ilk11[id]) || null;
}

function havuzuYerlestir(durum) {
  let d = durum;
  for (let i = 0; i < d.havuz.length; i++) {
    const kart = d.havuz[i];
    const yuva = kart && bosUygunYuva(d, kart);
    if (yuva) d = OTOMATIK_BAG.yerlestir(d, i, { tur: "ilk11", yuvaId: yuva });
  }
  return d;
}

// Havuz doluysa sahaya uymayan bir kartı bırakır.
function uymayaniBirak(durum) {
  const i = durum.havuz.findIndex((kart) => kart && !bosUygunYuva(durum, kart));
  return OTOMATIK_BAG.birak(durum, i >= 0 ? i : 0);
}

// Gereken mevkinin limiti yedekte dolmuşsa o yedeği havuza (oradan sahaya) alır.
function yedektenGetir(durum) {
  const gereken = new Set(OTOMATIK_BAG.ihtiyacMevkileri(durum));
  const index = durum.yedekler.findIndex((o) => o && gereken.has(o.mevki));
  if (index < 0) return null;
  const d = durum.havuz.includes(null) ? durum : uymayaniBirak(durum);
  const sonuc = OTOMATIK_BAG.havuzaGonder(d, { tur: "yedek", index });
  return sonuc.hata ? null : sonuc.durum;
}

// Zorunlu çekim cezalı olsun diye adaylardan en düşük reytingli seçilir.
function enZayifAday(durum, oyuncular) {
  const liste = OTOMATIK_BAG.adaylar(durum, oyuncular);
  return liste.length ? [liste.reduce((a, b) => (b.reyting < a.reyting ? b : a))] : [];
}

// secenek.zayifCekim (oda 2-3. tur): önce yedekteki uygun kart sahaya gelir; çekim gerekirse en zayıf aday.
// Böylece kart atıp "Hazır"a basmak çekim sınırını aşan bedava çekime dönüşmez.
function otomatikDoldur(durum, oyuncular, rnd, secenek = {}) {
  let d = havuzuYerlestir(durum);
  for (let adim = 0; adim < OTOMATIK_ADIM_SINIRI && !OTOMATIK_BAG.ilk11TamamMi(d); adim++) {
    if (!d.havuz.includes(null)) {
      d = uymayaniBirak(d);
      continue;
    }
    if (secenek.zayifCekim) {
      const getirilen = yedektenGetir(d);
      if (getirilen) {
        d = havuzuYerlestir(getirilen);
        continue;
      }
    }
    const kaynak = secenek.zayifCekim ? enZayifAday(d, oyuncular) : oyuncular;
    const cekim = OTOMATIK_BAG.oyuncuCek(d, kaynak, rnd);
    if (cekim.hata) {
      const getirilen = yedektenGetir(d);
      if (!getirilen) break;
      d = havuzuYerlestir(getirilen);
      continue;
    }
    d = havuzuYerlestir(cekim.durum);
  }
  return d;
}

function enZayifYuva(durum, oyuncu) {
  const yuvalar = OTOMATIK_BAG.uygunYuvalar(durum, oyuncu);
  return yuvalar.reduce((secili, id) => {
    const r = durum.ilk11[id] ? durum.ilk11[id].reyting : -1;
    const s = durum.ilk11[secili] ? durum.ilk11[secili].reyting : -1;
    return r < s ? id : secili;
  }, yuvalar[0] || null);
}

function yedegeYaDaBirak(durum, havuzIndex) {
  const bos = durum.yedekler.indexOf(null);
  return bos >= 0
    ? OTOMATIK_BAG.yerlestir(durum, havuzIndex, { tur: "yedek", index: bos })
    : OTOMATIK_BAG.birak(durum, havuzIndex);
}

function karti(durum, havuzIndex) {
  const kart = durum.havuz[havuzIndex];
  const yuva = enZayifYuva(durum, kart);
  const eski = yuva ? durum.ilk11[yuva] : null;
  if (yuva && (!eski || kart.reyting > eski.reyting)) {
    const d = OTOMATIK_BAG.yerlestir(durum, havuzIndex, { tur: "ilk11", yuvaId: yuva });
    return d.havuz[havuzIndex] ? yedegeYaDaBirak(d, havuzIndex) : d;
  }
  return yedegeYaDaBirak(durum, havuzIndex);
}

// Bot turu: adet kadar çeker; daha iyi kartı 11'e alır, gerisini yedeğe koyar ya da bırakır.
function botGelistir(durum, oyuncular, rnd, adet) {
  let d = durum;
  for (let i = 0; i < adet; i++) {
    const cekim = OTOMATIK_BAG.oyuncuCek(d, oyuncular, rnd);
    if (cekim.hata) break;
    d = karti(cekim.durum, cekim.durum.havuz.indexOf(cekim.oyuncu));
  }
  return d;
}

if (typeof module !== "undefined") module.exports = { otomatikDoldur, botGelistir };
