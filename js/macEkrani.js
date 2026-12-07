"use strict";
// Oda modunun sahne ekranları: seçim/bekleme ekranı, maç oynatma ve sonuç. Tüm metinler kacis'ten geçer.
const MAC_DAKIKA_SURESI = 180;
const MAC_PENALTI_SURESI = 450;
const MAC_OZET_SURESI = 20000;
let MAC_OYUNCU_HARITASI = null;

function macOyuncusu(id) {
  if (!MAC_OYUNCU_HARITASI) MAC_OYUNCU_HARITASI = new Map(OYUNCULAR.map((o) => [o.id, o]));
  return MAC_OYUNCU_HARITASI.get(id) || { ad: "?", kisaAd: "?" };
}

// Düğmeli bilgi ekranı; seçilen düğmenin kimliğiyle çözülür. Sahne başka ekranla değişirse çözülmez.
function secimEkrani({ baslik, metin = "", kod = null, dugmeler = [], bekliyor = false }) {
  const kodHtml = kod
    ? `<div class="secim__kod" aria-label="Oda kodu">${kacis(kod)}</div>
       <button class="buton secim__kopyala" type="button" data-sahne="kopyala">Kodu kopyala</button>`
    : "";
  const sahne = sahneyiAc(`
    <div class="secim">
      <h2 class="secim__baslik">${kacis(baslik)}</h2>
      ${kodHtml}
      ${metin ? `<p class="secim__metin">${kacis(metin)}</p>` : ""}
      ${bekliyor ? '<div class="secim__donen" aria-hidden="true"></div>' : ""}
      <div class="secim__dugmeler">${dugmeler.map((d) =>
        `<button class="buton${d.ana ? " buton--ana" : ""}" type="button" data-sahne="${kacis(d.id)}">${kacis(d.yazi)}</button>`).join("")}</div>
    </div>`);
  const ilk = sahne.querySelector(".secim__dugmeler .buton");
  if (ilk) ilk.focus();
  return new Promise((coz) => {
    sahne.onclick = (e) => {
      const hedef = e.target.closest("[data-sahne]");
      if (!hedef) return;
      if (hedef.dataset.sahne === "kopyala") {
        kodKopyala(kod);
        return;
      }
      sahne.onclick = null;
      coz(hedef.dataset.sahne);
    };
  });
}

function sahneTiklamasiniTemizle() {
  document.getElementById("sahne").onclick = null;
}

function kodKopyala(kod) {
  const yedek = () => mesajGoster(`Oda kodu: ${kod}`);
  if (!navigator.clipboard) { yedek(); return; }
  navigator.clipboard.writeText(kod).then(() => mesajGoster("Kod kopyalandı."), yedek);
}

function takimBasligi(kulup, oyuncuAdi, ben) {
  return `<div class="mac__takim${ben ? " mac__takim--ben" : ""}">${logoHtml(kulup, "mac__logo")}
    <b>${kacis(kulup.ad)}</b><small>${kacis(oyuncuAdi)}${ben ? " (sen)" : ""}</small></div>`;
}

function olayMetni(olay, kulupler) {
  const ad = kacis(macOyuncusu(olay.oyuncuId).kisaAd);
  const takim = `<small>${kacis(kulupler[olay.taraf].ad)}</small>`;
  if (olay.tur === "gol") return `<b>GOL!</b> ${ad} ${takim}`;
  if (olay.tur === "kurtaris") return `Kaleci kurtardı — ${ad} ${takim}`;
  if (olay.tur === "kacti") return `${ad} az farkla dışarı vurdu ${takim}`;
  return `Penaltı: ${ad} — ${olay.basarili ? "<b>GOL</b>" : "kaçırdı"} ${takim}`;
}

function olaySatiri(olay, kulupler) {
  const dk = olay.tur === "penalti" ? "P" : `${olay.dk}'`;
  const sinif = `mac__olay mac__olay--${olay.tur}${olay.basarili ? " mac__olay--basarili" : ""} mac__olay--taraf${olay.taraf}`;
  return `<li class="${sinif}"><span class="mac__dk">${dk}</span><span>${olayMetni(olay, kulupler)}</span></li>`;
}

function gucSatiri(kulup, guc) {
  const kalem = (ad, deger) => `<span><small>${ad}</small><b>${deger}</b></span>`;
  return `<div class="mac__guc"><em>${kacis(kulup.ad)}</em>
    ${kalem("Hücum", guc.hucum)}${kalem("Orta", guc.orta)}${kalem("Savunma", guc.savunma)}
    ${kalem("Kaleci", guc.kaleci)}${kalem("Kimya", guc.kimya)}</div>`;
}

function macSahnesi({ kulupler, adlar, tur, benimIndeks }) {
  return sahneyiAc(`
    <div class="mac">
      <div class="mac__ust">Tur ${tur} · 2 turu alan maçı kazanır</div>
      <div class="mac__tabela">
        ${takimBasligi(kulupler[0], adlar[0], benimIndeks === 0)}
        <div class="mac__skor"><div><span data-skor="0">0</span><i>–</i><span data-skor="1">0</span></div>
          <small class="mac__saat">0'</small></div>
        ${takimBasligi(kulupler[1], adlar[1], benimIndeks === 1)}
      </div>
      <ol class="mac__akis" aria-live="polite"></ol>
      <div class="mac__ozet" hidden></div>
      <div class="sahne__ipucu">Sona atlamak için tıkla</div>
    </div>`);
}

function ozetHtml(sonuc, kulupler, benimIndeks) {
  const kazandim = sonuc.kazanan === benimIndeks;
  const penaltiYazi = sonuc.penalti ? ` (penaltılar ${sonuc.penalti[0]}–${sonuc.penalti[1]})` : "";
  return `<h3 class="mac__karar mac__karar--${kazandim ? "galibiyet" : "maglubiyet"}">
      ${kazandim ? "Turu kazandın!" : "Turu kaybettin"}${kacis(penaltiYazi)}</h3>
    ${gucSatiri(kulupler[0], sonuc.guc[0])}${gucSatiri(kulupler[1], sonuc.guc[1])}`;
}

// Hızlandırılmış maç; tıklayınca sona atlar. ayar = {sonuc, kulupler:[ev,dep], adlar:[ev,dep], tur, benimIndeks}
async function macOynat(ayar) {
  const { sonuc, kulupler, benimIndeks } = ayar;
  const sahne = macSahnesi(ayar);
  const akis = sahne.querySelector(".mac__akis");
  const saat = sahne.querySelector(".mac__saat");
  const skor = [0, 0];
  const olayEkle = (olay) => {
    akis.insertAdjacentHTML("afterbegin", olaySatiri(olay, kulupler));
    if (olay.tur !== "gol") return;
    skor[olay.taraf] += 1;
    sahne.querySelector(`[data-skor="${olay.taraf}"]`).textContent = skor[olay.taraf];
  };
  const normal = sonuc.olaylar.filter((o) => o.tur !== "penalti");
  const penaltilar = sonuc.olaylar.filter((o) => o.tur === "penalti");
  let siradaki = 0;
  let atlandi = false;
  const z = atlanabilirZamanlayici(sahne, () => {
    atlandi = true;
    normal.slice(siradaki).forEach(olayEkle);
    siradaki = normal.length;
    akis.insertAdjacentHTML("afterbegin", penaltilar.map((p) => olaySatiri(p, kulupler)).reverse().join(""));
    saat.textContent = penaltilar.length ? "Penaltılar" : "MS";
  });
  for (let dk = 1; dk <= 90 && !atlandi; dk++) {
    await z.bekle(MAC_DAKIKA_SURESI);
    if (atlandi) break;
    saat.textContent = `${dk}'`;
    while (siradaki < normal.length && normal[siradaki].dk <= dk) olayEkle(normal[siradaki++]);
  }
  if (!atlandi && penaltilar.length) {
    saat.textContent = "Penaltılar";
    for (const p of penaltilar) {
      await z.bekle(MAC_PENALTI_SURESI);
      if (atlandi) break;
      akis.insertAdjacentHTML("afterbegin", olaySatiri(p, kulupler));
    }
  }
  if (!atlandi) saat.textContent = penaltilar.length ? "Penaltılar" : "MS";
  z.birak();
  const ozet = sahne.querySelector(".mac__ozet");
  ozet.innerHTML = ozetHtml(sonuc, kulupler, benimIndeks);
  ozet.hidden = false;
  sahne.querySelector(".sahne__ipucu").textContent = "Devam etmek için tıkla";
  await tiklamaYaDaSure(sahne, MAC_OZET_SURESI);
  sahneyiKapat();
}

// Maç sonu ekranı; "tekrar" ya da "menu" ile çözülür.
function sonucGoster({ kazandim, turSkor, benimIndeks, rakipAdi, kupaDegisim, kupa, sebep, tekrarVar, not }) {
  const kupaYazi = kupaDegisim === null ? "Bot maçı: kupa değişmez."
    : `Kupa ${kupaDegisim >= 0 ? "+" : ""}${kupaDegisim} → ${kupa} (${lig(kupa).ad} Ligi)`;
  const parcalar = [sebep, `Tur skoru ${turSkor[benimIndeks]}–${turSkor[1 - benimIndeks]} · Rakip: ${rakipAdi}.`, kupaYazi, not];
  const dugmeler = [
    ...(tekrarVar ? [{ id: "tekrar", yazi: "Rövanş", ana: true }] : []),
    { id: "menu", yazi: "Menü", ana: !tekrarVar },
  ];
  return secimEkrani({
    baslik: kazandim ? "Maçı kazandın!" : "Maçı kaybettin",
    metin: parcalar.filter(Boolean).join(" "),
    dugmeler,
  });
}
