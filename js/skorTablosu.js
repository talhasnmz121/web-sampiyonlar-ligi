"use strict";
// Genel sıralama: profil Supabase'e yazılır, ilk 100 oyuncu okunur.
// Hesap yoktur; oyuncuyu tarayıcıda üretilen gizli kimlik tanır (sunucuda yalnızca özeti tutulur).
const KIMLIK_ANAHTARI = "wsl_kimlik";
const KIMLIK_EN_KISA = 20;
const SKOR_ZAMAN_ASIMI = 6000;

function skorTablosuAcikMi(ayar) {
  return Boolean(ayar) && typeof ayar.url === "string" && ayar.url.startsWith("https://")
    && typeof ayar.anahtar === "string" && ayar.anahtar.length > 0;
}

function rastgeleKimlik() {
  return crypto.randomUUID() + crypto.randomUUID();
}

function kimlikAl(depo, uret = rastgeleKimlik) {
  const kayitli = depo.getItem(KIMLIK_ANAHTARI);
  if (typeof kayitli === "string" && kayitli.length >= KIMLIK_EN_KISA) return kayitli;
  const yeni = uret();
  depo.setItem(KIMLIK_ANAHTARI, yeni);
  return yeni;
}

function skorYukuHazirla(profil, gizli) {
  return {
    p_gizli: gizli, p_ad: profil.ad, p_kupa: profil.kupa,
    p_galibiyet: profil.galibiyet, p_maglubiyet: profil.maglubiyet,
  };
}

// Sunucu verisine güvenilmez: yalnızca geçerli ad ve kupa taşıyan satırlar kalır.
function genelSatirlariAyikla(veri) {
  if (!Array.isArray(veri)) return [];
  return veri
    .filter((s) => s && typeof s.ad === "string" && s.ad.length > 0 && Number.isInteger(s.kupa) && s.kupa >= 0)
    .map((s) => ({ ad: s.ad, kupa: s.kupa, ben: s.ben === true }));
}

async function skorIstegi(ayar, islev, govde) {
  const iptal = new AbortController();
  const zamanlayici = setTimeout(() => iptal.abort(), SKOR_ZAMAN_ASIMI);
  try {
    const yanit = await fetch(`${ayar.url.replace(/\/+$/, "")}/rest/v1/rpc/${islev}`, {
      method: "POST",
      headers: { apikey: ayar.anahtar, Authorization: `Bearer ${ayar.anahtar}`, "Content-Type": "application/json" },
      body: JSON.stringify(govde),
      signal: iptal.signal,
    });
    if (!yanit.ok) throw new Error(`${islev}: HTTP ${yanit.status}`);
    const metin = await yanit.text();
    return metin ? JSON.parse(metin) : null;
  } finally {
    clearTimeout(zamanlayici);
  }
}

// Profili gönderir ve güncel genel sıralamayı döndürür; hata olursa null (yerel sıralama gösterilir).
async function genelSiralamaGuncelle(ayar, profil, depo) {
  if (!skorTablosuAcikMi(ayar) || !profil) return null;
  try {
    const gizli = kimlikAl(depo);
    await skorIstegi(ayar, "skor_kaydet", skorYukuHazirla(profil, gizli));
    return genelSatirlariAyikla(await skorIstegi(ayar, "siralama_getir", { p_gizli: gizli }));
  } catch (hata) {
    console.warn("Genel sıralama alınamadı:", hata);
    return null;
  }
}

if (typeof module !== "undefined") {
  module.exports = {
    KIMLIK_ANAHTARI, skorTablosuAcikMi, kimlikAl, skorYukuHazirla, genelSatirlariAyikla, genelSiralamaGuncelle,
  };
}
