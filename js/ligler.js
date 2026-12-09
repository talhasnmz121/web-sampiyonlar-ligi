"use strict";
// Ülke ligleri: kart ve kulüp havuzunu seçilen lige daraltır. Saf fonksiyonlar.
// Altı büyük ligin tüm kulüpleri veride var; Şampiyonlar Ligi'ndeki diğer ülkeler "Diğer Ligler"de toplanır.
const BUYUK_LIGLER = [
  { id: "ENG", ad: "Premier Lig" },
  { id: "ESP", ad: "La Liga" },
  { id: "ITA", ad: "Serie A" },
  { id: "GER", ad: "Bundesliga" },
  { id: "FRA", ad: "Ligue 1" },
  { id: "TUR", ad: "Süper Lig" },
];
const BUYUK_LIG_ULKELERI = new Set(BUYUK_LIGLER.map((l) => l.id));
const LIGLER_LISTESI = [
  { id: "hepsi", ad: "Tüm Ligler", icerir: () => true },
  ...BUYUK_LIGLER.map((l) => ({ ...l, icerir: (ulke) => ulke === l.id })),
  { id: "diger", ad: "Diğer Ligler", icerir: (ulke) => !BUYUK_LIG_ULKELERI.has(ulke) },
];

function ligBul(id) {
  return LIGLER_LISTESI.find((l) => l.id === id) || LIGLER_LISTESI[0];
}

function ligKulupleri(kulupler, ligId) {
  const lig = ligBul(ligId);
  return kulupler.filter((k) => lig.icerir(k.ulke));
}

function ligOyunculari(oyuncular, kulupler, ligId) {
  if (ligBul(ligId).id === "hepsi") return oyuncular;
  const kulupIdleri = new Set(ligKulupleri(kulupler, ligId).map((k) => k.id));
  return oyuncular.filter((o) => kulupIdleri.has(o.kulupId));
}

if (typeof module !== "undefined") module.exports = { LIGLER_LISTESI, ligBul, ligKulupleri, ligOyunculari };
