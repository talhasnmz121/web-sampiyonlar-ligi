// Kulüp çarkı ve kart açılış animasyonları. Sahneye tıklamak animasyonu sona atlatır.
const ACILIS_SURELERI = { giris: 700, ipucu: 650, donus: 950, son: 2000 };
const CARK_SURESI = 2600;
const CARK_SONUC_SURESI = 3200;
const CARK_LOGO_SAYISI = 34;
const CARK_HEDEF_SIRA = CARK_LOGO_SAYISI - 4;
const CARK_LOGO_GENISLIK = 120;

function sahneyiAc(html) {
  const sahne = document.getElementById("sahne");
  sahne.innerHTML = html;
  sahne.hidden = false;
  document.body.classList.add("sahne-acik");
  return sahne;
}

function sahneyiKapat() {
  const sahne = document.getElementById("sahne");
  sahne.hidden = true;
  sahne.innerHTML = "";
  document.body.classList.remove("sahne-acik");
}

// Bekleme süreleri, sahneye tıklanınca hemen biter.
function atlanabilirZamanlayici(sahne, atlaninca) {
  let atlandi = false;
  const bekleyenler = new Set();
  const atla = () => {
    if (atlandi) return;
    atlandi = true;
    if (atlaninca) atlaninca();
    bekleyenler.forEach((bitir) => bitir());
    bekleyenler.clear();
  };
  sahne.addEventListener("click", atla);
  const bekle = (ms) => new Promise((coz) => {
    if (atlandi) { coz(); return; }
    const bitir = () => { clearTimeout(zaman); bekleyenler.delete(bitir); coz(); };
    const zaman = setTimeout(bitir, ms);
    bekleyenler.add(bitir);
  });
  return { bekle, birak: () => sahne.removeEventListener("click", atla) };
}

// Son ekranda bir tıklama ya da süre dolması beklenir.
function tiklamaYaDaSure(sahne, enFazla) {
  return new Promise((coz) => {
    const bitir = () => { clearTimeout(zaman); sahne.removeEventListener("click", bitir); coz(); };
    const zaman = setTimeout(bitir, enFazla);
    sahne.addEventListener("click", bitir);
  });
}

function logoHtml(kulup, sinif) {
  return kulup.logo
    ? `<img class="${sinif}" src="${kacis(kulup.logo)}" alt="" draggable="false">`
    : `<span class="${sinif} ${sinif}--yazi">${kacis(kulup.ad.slice(0, 3).toUpperCase())}</span>`;
}

function fotoHtml(kaynak) {
  return `<img src="${kacis(kaynak || SILUET)}" alt="" onerror="this.onerror=null;this.src='${SILUET}'">`;
}

async function kulupCarkiOynat(kulupler, secilen, dizilis) {
  const serit = Array.from({ length: CARK_LOGO_SAYISI }, (_, i) =>
    i === CARK_HEDEF_SIRA ? secilen : kulupler[Math.floor(Math.random() * kulupler.length)]);
  const sahne = sahneyiAc(`
    <div class="cark">
      <div class="cark__baslik">Kulübün çekiliyor…</div>
      <div class="cark__pencere">
        <div class="cark__serit">${serit.map((k) => `<div class="cark__hucre">${logoHtml(k, "cark__logo")}</div>`).join("")}</div>
        <div class="cark__isaret"></div>
      </div>
      <div class="cark__sonuc">
        ${logoHtml(secilen, "cark__buyuk-logo")}
        <div class="cark__ad">${kacis(secilen.ad)}</div>
        <div class="cark__hoca">${fotoHtml(secilen.hoca.foto)}
          <div><small>Teknik Direktör</small><b>${kacis(secilen.hoca.ad)}</b></div></div>
        <div class="cark__dizilis">Diziliş <b>${kacis(dizilis)}</b></div>
      </div>
      <div class="sahne__ipucu">Geçmek için tıkla</div>
    </div>`);
  const seritEl = sahne.querySelector(".cark__serit");
  const pencere = sahne.querySelector(".cark__pencere").clientWidth;
  const hedef = CARK_HEDEF_SIRA * CARK_LOGO_GENISLIK - pencere / 2 + CARK_LOGO_GENISLIK / 2;
  const z = atlanabilirZamanlayici(sahne, () => {
    seritEl.style.transition = "none";
    seritEl.style.transform = `translateX(${-hedef}px)`;
  });
  await z.bekle(60);
  seritEl.style.transition = `transform ${CARK_SURESI}ms cubic-bezier(0.12, 0.8, 0.18, 1)`;
  seritEl.style.transform = `translateX(${-hedef}px)`;
  await z.bekle(CARK_SURESI + 150);
  z.birak();
  const kok = sahne.querySelector(".cark");
  kok.classList.add("cark--bitti");
  await tiklamaYaDaSure(sahne, CARK_SONUC_SURESI);
  if (sahne.contains(kok)) sahneyiKapat(); // sahne bu arada başka ekrana geçtiyse ona dokunma
}

async function kartAcilisiOynat(oyuncu, kulup) {
  const bayrak = oyuncu.uyruk ? `<img src="assets/bayrak/${kacis(oyuncu.uyruk)}.png" alt="">` : "<span>?</span>";
  const sahne = sahneyiAc(`
    <div class="acilis acilis--${kademe(oyuncu.reyting)}">
      <div class="acilis__isik"></div>
      <div class="acilis__ipuclari">
        <div class="acilis__ipucu acilis__ipucu--1">${bayrak}</div>
        <div class="acilis__ipucu acilis__ipucu--2"><span>${kacis(oyuncu.mevki)}</span></div>
        <div class="acilis__ipucu acilis__ipucu--3">${kulup ? logoHtml(kulup, "acilis__logo") : ""}</div>
      </div>
      <div class="acilis__kart">
        <div class="acilis__ic">
          <div class="acilis__arka"><div class="kart-arka"></div></div>
          <div class="acilis__on">${kartHtml(oyuncu, kulup, "buyuk")}</div>
        </div>
      </div>
      <div class="acilis__baslik">${kacis(oyuncu.ad)}<small>${kacis(kulup ? kulup.ad : "")}</small></div>
      <div class="sahne__ipucu">Atlamak için tıkla</div>
    </div>`);
  const kok = sahne.querySelector(".acilis");
  const z = atlanabilirZamanlayici(sahne, () => kok.classList.add("acilis--hizli"));
  await z.bekle(30);
  kok.classList.add("acilis--gir");
  await z.bekle(ACILIS_SURELERI.giris);
  for (const adim of [1, 2, 3]) {
    kok.classList.add(`acilis--adim${adim}`);
    await z.bekle(ACILIS_SURELERI.ipucu);
  }
  kok.classList.add("acilis--don");
  await z.bekle(ACILIS_SURELERI.donus);
  z.birak();
  kok.classList.add("acilis--bitti");
  await tiklamaYaDaSure(sahne, ACILIS_SURELERI.son);
  if (sahne.contains(kok)) sahneyiKapat(); // sahne bu arada başka ekrana geçtiyse ona dokunma
}
