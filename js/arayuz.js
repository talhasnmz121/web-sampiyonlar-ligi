// Ekran çizimi: durumdan HTML üretir. Olay bağlama main.js'te.
const MESAJ_SURESI = 2600;
let mesajZamanlayici = null;

function el(id) {
  return document.getElementById(id);
}

function kulupBul(id) {
  return KULUPLER.find((k) => k.id === id) || null;
}

function gorselAyarla(img, kaynak) {
  img.onerror = () => { img.onerror = null; img.src = SILUET; };
  img.src = kaynak || SILUET;
}

function ustPaneliCiz(durum) {
  const kulup = kulupBul(durum.kulupId);
  gorselAyarla(el("kulup-logo"), kulup && kulup.logo);
  gorselAyarla(el("hoca-foto"), kulup && kulup.hoca.foto);
  el("kulup-ad").textContent = kulup ? kulup.ad : "—";
  el("hoca-ad").textContent = kulup ? kulup.hoca.ad : "—";
  el("dizilis").textContent = durum.dizilis;
  el("reyting").textContent = takimReytingi(durum);
}

function kucukKart(oyuncu) {
  return kartHtml(oyuncu, kulupBul(oyuncu.kulupId), "kucuk");
}

function sahayiCiz(durum, secili) {
  const seciliOyuncu = secili === null ? null : durum.havuz[secili];
  const uygun = seciliOyuncu ? new Set(uygunYuvalar(durum, seciliOyuncu)) : null;
  el("yuvalar").innerHTML = KURA_BAG.DIZILISLER[durum.dizilis].map((yuva) => {
    const oyuncu = durum.ilk11[yuva.id];
    const durumSinifi = uygun ? (uygun.has(yuva.id) ? " yuva--uygun" : " yuva--soluk") : "";
    const icerik = oyuncu ? kucukKart(oyuncu) : `<div class="yuva__bos">${kacis(yuva.mevki)}</div>`;
    return `<div class="yuva${durumSinifi}" data-yuva="${yuva.id}" style="left:${yuva.x}%;top:${yuva.y}%"`
      + ` title="${kacis(yuva.mevki)}">${icerik}</div>`;
  }).join("");
}

function rafCiz(kapId, liste, veriAdi, bosYazi, ekSinif) {
  el(kapId).innerHTML = liste.map((oyuncu, i) => {
    const sinif = `raf__yuva${ekSinif(i, oyuncu)}`;
    const icerik = oyuncu ? kucukKart(oyuncu) : `<div class="raf__bos">${bosYazi}</div>`;
    return `<div class="${sinif}" data-${veriAdi}="${i}">${icerik}</div>`;
  }).join("");
}

function raflariCiz(durum, secili) {
  const seciliVar = secili !== null && durum.havuz[secili];
  rafCiz("yedekler", durum.yedekler, "yedek", "+", () => (seciliVar ? " raf__yuva--uygun" : ""));
  rafCiz("havuz", durum.havuz, "havuz", "Boş", (i) => (i === secili ? " raf__yuva--secili" : ""));
  el("yedek-sayac").textContent = `${durum.yedekler.filter(Boolean).length}/${durum.yedekler.length}`;
  el("havuz-sayac").textContent = `${durum.havuz.filter(Boolean).length}/${durum.havuz.length}`;
}

// Oyuncu Çek butonunun durumu ve ipucu metni.
function cekmeDurumu(durum, oyuncular) {
  if (durum.havuz.indexOf(null) < 0) return { acik: false, ipucu: "Havuz dolu: bir kartı yerleştir ya da bırak." };
  const tamam = ilk11TamamMi(durum);
  if (tamam && durum.yedekler.every(Boolean)) return { acik: false, ipucu: "Kadro tamam! Yeni oyun başlatabilirsin." };
  const gereken = tamam ? "" : [...new Set(ihtiyacMevkileri(durum))].join(", ");
  if (!tamam && !gereken) return { acik: false, ipucu: "Havuzdaki kartları sahaya yerleştir." };
  if (adaylar(durum, oyuncular).length === 0) {
    return { acik: false, ipucu: `Uygun oyuncu kalmadı${gereken ? ` (${gereken} sınırı dolu: yedekten sahaya al ya da bırak)` : ""}.` };
  }
  if (!tamam) return { acik: true, ipucu: `İlk 11 için gereken: ${gereken}` };
  return { acik: true, ipucu: "İlk 11 tamam! Şimdi yedek kulübesini doldur." };
}

function butonlariCiz(durum, secili, mesgul, oyuncular) {
  const cekme = cekmeDurumu(durum, oyuncular);
  el("btn-cek").disabled = mesgul || !cekme.acik;
  el("btn-yeni").disabled = mesgul;
  el("btn-birak").disabled = mesgul || secili === null || !durum.havuz[secili];
  el("ipucu").textContent = secili !== null && durum.havuz[secili]
    ? "Parlayan yuvaya ya da yedek kulübesine tıkla."
    : cekme.ipucu;
}

// oyuncular: kartların çekildiği havuz (seçili lig).
function ciz(durum, secili, mesgul, oyuncular = OYUNCULAR) {
  ustPaneliCiz(durum);
  sahayiCiz(durum, secili);
  raflariCiz(durum, secili);
  butonlariCiz(durum, secili, mesgul, oyuncular);
}

function mesajGoster(metin) {
  const kutu = el("mesaj");
  kutu.textContent = metin;
  kutu.classList.add("mesaj--gorunur");
  clearTimeout(mesajZamanlayici);
  mesajZamanlayici = setTimeout(() => kutu.classList.remove("mesaj--gorunur"), MESAJ_SURESI);
}
