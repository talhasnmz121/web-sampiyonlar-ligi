// Oyuncu kartının HTML'i. Boyutlar CSS'te --k (kart genişliği) değişkeninden türetilir.
const SILUET = "assets/siluet.svg";
const KADEME_SINIRLARI = [[87, "ozel"], [80, "altin"], [70, "gumus"]];
const KACIS_TABLOSU = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

function kacis(metin) {
  return String(metin ?? "").replace(/[&<>"']/g, (c) => KACIS_TABLOSU[c]);
}

function kademe(reyting) {
  const bulunan = KADEME_SINIRLARI.find(([alt]) => reyting >= alt);
  return bulunan ? bulunan[1] : "bronz";
}

function gorselHtml(sinif, kaynak, yedek) {
  const hata = yedek ? ` onerror="this.onerror=null;this.src='${kacis(yedek)}'"` : "";
  return `<img class="${sinif}" src="${kacis(kaynak)}" alt="" loading="lazy" draggable="false"${hata}>`;
}

function kartHtml(oyuncu, kulup, boyut) {
  const bayrak = oyuncu.uyruk ? gorselHtml("kart__bayrak", `assets/bayrak/${oyuncu.uyruk}.png`) : "";
  const logo = kulup && kulup.logo ? gorselHtml("kart__logo", kulup.logo) : "";
  const foto = gorselHtml("kart__foto", oyuncu.foto || SILUET, SILUET);
  const ozellikler = oyuncu.ozellikler
    .map(([etiket, deger]) => `<div class="kart__ozellik"><b>${kacis(deger)}</b><span>${kacis(etiket)}</span></div>`)
    .join("");
  return `<div class="kart kart--${boyut} kart--${kademe(oyuncu.reyting)}" data-id="${kacis(oyuncu.id)}" title="${kacis(oyuncu.ad)}">`
    + `<div class="kart__yuz">`
    + `<div class="kart__sol"><span class="kart__reyting">${kacis(oyuncu.reyting)}</span>`
    + `<span class="kart__mevki">${kacis(oyuncu.mevki)}</span>${bayrak}${logo}</div>`
    + foto
    + `<div class="kart__isim">${kacis(oyuncu.kisaAd)}</div>`
    + `<div class="kart__ozellikler">${ozellikler}</div>`
    + `</div></div>`;
}

if (typeof module !== "undefined") module.exports = { SILUET, kacis, kademe, kartHtml };
