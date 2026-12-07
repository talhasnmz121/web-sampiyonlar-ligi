"use strict";
// Kupa, lig ve yerel profil. Saf fonksiyonlar; profil yalnızca profilKaydet ile yazılır.
const PROFIL_ANAHTARI = "wsl_profil";
const PROFIL_SURUMU = 1;
const GALIBIYET_KUPASI = 30;
const MAGLUBIYET_KUPASI = 20;
const AD_UZUNLUGU = 20;
const LIGLER = [
  { alt: 2000, ad: "Şampiyon", sinif: "sampiyon" },
  { alt: 1000, ad: "Altın", sinif: "altin" },
  { alt: 400, ad: "Gümüş", sinif: "gumus" },
  { alt: 0, ad: "Bronz", sinif: "bronz" },
];
const YASAK_ADLAR = new Set(["__proto__", "constructor", "prototype"]);

function adTemizle(ad) {
  return String(ad == null ? "" : ad).replace(/\s+/g, " ").trim().slice(0, AD_UZUNLUGU);
}

function yeniProfil(ad) {
  return { surum: PROFIL_SURUMU, ad: adTemizle(ad), kupa: 0, galibiyet: 0, maglubiyet: 0, bekleyenMac: null, rakipler: {} };
}

function sayiMi(n) {
  return Number.isInteger(n) && n >= 0;
}

function profilGecerliMi(p) {
  return Boolean(p) && typeof p === "object" && !Array.isArray(p) && p.surum === PROFIL_SURUMU
    && typeof p.ad === "string" && p.ad.length > 0
    && sayiMi(p.kupa) && sayiMi(p.galibiyet) && sayiMi(p.maglubiyet)
    && (p.bekleyenMac === null || (typeof p.bekleyenMac === "object" && typeof p.bekleyenMac.id === "string"
      && sayiMi(p.bekleyenMac.dusen)))
    && Boolean(p.rakipler) && typeof p.rakipler === "object" && !Array.isArray(p.rakipler);
}

function profilYukle(depo) {
  try {
    const ham = depo.getItem(PROFIL_ANAHTARI);
    if (!ham) return null;
    const p = JSON.parse(ham);
    return profilGecerliMi(p) ? p : null;
  } catch (hata) {
    console.warn("Profil okunamadı:", hata);
    return null;
  }
}

function profilKaydet(profil, depo) {
  try {
    depo.setItem(PROFIL_ANAHTARI, JSON.stringify(profil));
  } catch (hata) {
    console.warn("Profil kaydedilemedi:", hata);
  }
}

function lig(kupa) {
  const { ad, sinif } = LIGLER.find((l) => kupa >= l.alt);
  return { ad, sinif };
}

// Kaçana ceza: kayıp maç başında peşin yazılır; maç biterse düzeltilir.
function macBasladi(profil, macId) {
  const dusen = Math.min(profil.kupa, MAGLUBIYET_KUPASI);
  return { ...profil, kupa: profil.kupa - dusen, bekleyenMac: { id: macId, dusen } };
}

function macBitti(profil, macId, kazandiMi) {
  if (!profil.bekleyenMac || profil.bekleyenMac.id !== macId) return profil;
  if (!kazandiMi) return { ...profil, maglubiyet: profil.maglubiyet + 1, bekleyenMac: null };
  return {
    ...profil,
    kupa: profil.kupa + profil.bekleyenMac.dusen + GALIBIYET_KUPASI,
    galibiyet: profil.galibiyet + 1,
    bekleyenMac: null,
  };
}

// Kimsenin kusuru olmadan iptal edilen maç (senkron hatası, geçersiz kadro): peşin kupa geri verilir.
function macIptal(profil, macId) {
  if (!profil.bekleyenMac || profil.bekleyenMac.id !== macId) return profil;
  return { ...profil, kupa: profil.kupa + profil.bekleyenMac.dusen, bekleyenMac: null };
}

// Rakibin kupası maç sonunda aynı kuralla değişir (sıralamada güncel görünsün diye).
function rakipKupaSonrasi(kupa, rakipKazandi) {
  return rakipKazandi ? kupa + GALIBIYET_KUPASI : Math.max(0, kupa - MAGLUBIYET_KUPASI);
}

function bekleyeniKesinlestir(profil) {
  if (!profil.bekleyenMac) return profil;
  return { ...profil, maglubiyet: profil.maglubiyet + 1, bekleyenMac: null };
}

// sonuc: "g" = ben kazandım, "m" = ben kaybettim (rakibin gözünden tersi tutulur).
function rakipGuncelle(profil, ad, kupa, sonuc) {
  const temiz = adTemizle(ad);
  if (!temiz || YASAK_ADLAR.has(temiz) || !sayiMi(kupa)) return profil;
  const eski = profil.rakipler[temiz] || { galibiyet: 0, maglubiyet: 0 };
  const kayit = {
    kupa,
    galibiyet: eski.galibiyet + (sonuc === "g" ? 1 : 0),
    maglubiyet: eski.maglubiyet + (sonuc === "m" ? 1 : 0),
    son: new Date().toISOString(),
  };
  return { ...profil, rakipler: { ...profil.rakipler, [temiz]: kayit } };
}

function siralama(profil) {
  const satirlar = [
    { ad: profil.ad, kupa: profil.kupa, ben: true },
    ...Object.entries(profil.rakipler).map(([ad, r]) => ({ ad, kupa: r.kupa, ben: false })),
  ];
  return satirlar.sort((a, b) => b.kupa - a.kupa || a.ad.localeCompare(b.ad, "tr"));
}

if (typeof module !== "undefined") {
  module.exports = {
    PROFIL_ANAHTARI, GALIBIYET_KUPASI, MAGLUBIYET_KUPASI, adTemizle, yeniProfil, profilYukle, profilKaydet, lig,
    macBasladi, macBitti, macIptal, bekleyeniKesinlestir, rakipGuncelle, siralama, rakipKupaSonrasi,
  };
}
