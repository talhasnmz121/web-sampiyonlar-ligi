"use strict";
// Ana menü: profil, lig rozeti, mod seçimi ve sıralama (genel, yoksa yerel). Profil localStorage'da tutulur.
const ODA_KOD_DESENI = /^[ABCDEFGHJKMNPQRSTUVWXYZ]{5}$/;
const LIG_ESIKLERI = [0, 400, 1000, 2000];
const LIG_SECIM_ANAHTARI = "wsl_lig";

function menuDeposu() {
  try { return window.localStorage; } catch (hata) { return { getItem: () => null, setItem: () => {} }; }
}

function profilAl() {
  return profilYukle(menuDeposu());
}

function profilYaz(profil) {
  profilKaydet(profil, menuDeposu());
}

// Menüde seçili ülke ligi; kayıt bozuksa "Tüm Ligler".
function seciliLig() {
  return ligBul(menuDeposu().getItem(LIG_SECIM_ANAHTARI)).id;
}

function ligSeciminiCiz() {
  const secim = el("lig-secim");
  if (!secim.options.length) {
    secim.innerHTML = LIGLER_LISTESI.map((l) => `<option value="${kacis(l.id)}">${kacis(l.ad)}</option>`).join("");
  }
  secim.value = seciliLig();
}

function ekranGoster(ad) {
  el("menu").hidden = ad !== "menu";
  el("oyun-ekrani").hidden = ad !== "oyun";
}

// Bir sonraki lige ilerleme oranı (0-100); son ligde 100.
function ligIlerlemesi(kupa) {
  const sonraki = LIG_ESIKLERI.find((e) => e > kupa);
  if (sonraki === undefined) return { oran: 100, kalan: 0 };
  const onceki = [...LIG_ESIKLERI].reverse().find((e) => e <= kupa);
  return { oran: Math.round(((kupa - onceki) / (sonraki - onceki)) * 100), kalan: sonraki - kupa };
}

function profilCiz(profil) {
  if (!profil) {
    el("menu-profil").innerHTML = '<p class="profil__karsilama">Başlamak için bir oyuncu adı seç.</p>';
    return;
  }
  const l = lig(profil.kupa);
  const ilerleme = ligIlerlemesi(profil.kupa);
  el("menu-profil").innerHTML = `
    <div class="profil">
      <div class="lig-rozet lig-rozet--${l.sinif}" title="${kacis(l.ad)} Ligi"><span>${kacis(l.ad)}</span></div>
      <div class="profil__bilgi">
        <b class="profil__ad">${kacis(profil.ad)}</b>
        <small>${profil.galibiyet} galibiyet · ${profil.maglubiyet} mağlubiyet</small>
        <div class="profil__ilerleme" aria-hidden="true"><i style="width:${ilerleme.oran}%"></i></div>
        <small>${ilerleme.kalan ? `Sonraki lige ${ilerleme.kalan} kupa` : "En üst ligdesin"}</small>
      </div>
      <div class="profil__kupa"><b>${profil.kupa}</b><small>kupa</small></div>
      <button class="profil__degis" type="button" data-ad-degis>Adı değiştir</button>
    </div>`;
}

function siralamaSatirlari(satirlar, bosMetin) {
  return satirlar.map((s, i) => `
    <li class="siralama__satir${s.ben ? " siralama__satir--ben" : ""}">
      <span class="siralama__sira">${i + 1}</span>
      <span class="lig-nokta lig-nokta--${lig(s.kupa).sinif}"></span>
      <span class="siralama__ad">${kacis(s.ad)}${s.ben ? " <small>(sen)</small>" : ""}</span>
      <b class="siralama__kupa">${s.kupa}</b>
    </li>`).join("")
    + (satirlar.length <= 1 ? `<li class="siralama__bos">${bosMetin}</li>` : "");
}

let siralamaIstegiNo = 0;

// Önce yerel sıralama çizilir; genel sıralama gelirse onun yerine geçer.
function siralamaCiz(profil) {
  const no = ++siralamaIstegiNo;
  el("siralama-baslik").textContent = "Sıralama";
  if (!profil) {
    el("siralama").innerHTML = "";
    return;
  }
  el("siralama").innerHTML = siralamaSatirlari(siralama(profil), "Oynadığın rakipler burada sıralanır.");
  genelSiralamaGuncelle(SKOR_AYARI, profil, menuDeposu()).then((satirlar) => {
    if (!satirlar || no !== siralamaIstegiNo) return;
    el("siralama-baslik").textContent = "Genel Sıralama";
    el("siralama").innerHTML = siralamaSatirlari(satirlar, "Henüz başka oyuncu yok.");
  });
}

function adFormunuGoster(goster) {
  el("ad-formu").hidden = !goster;
  el("menu-secenekler").hidden = goster;
  if (!goster) return;
  const profil = profilAl();
  el("ad-girdi").value = profil ? profil.ad : "";
  el("ad-girdi").focus();
}

function katilTikla(islemler) {
  const kod = el("kod-girdi").value.trim().toUpperCase();
  if (!ODA_KOD_DESENI.test(kod)) {
    mesajGoster("Oda kodu 5 harften oluşur.");
    el("kod-girdi").focus();
    return;
  }
  islemler.katil(kod);
}

function menuBaslat(islemler) {
  el("menu-secenekler").addEventListener("click", (e) => {
    const hedef = e.target.closest("[data-menu]");
    if (!hedef) return;
    if (!profilAl()) {
      adFormunuGoster(true);
      return;
    }
    if (hedef.dataset.menu === "katil") katilTikla(islemler);
    else islemler[hedef.dataset.menu]();
  });
  el("lig-secim").addEventListener("change", (e) => {
    try { menuDeposu().setItem(LIG_SECIM_ANAHTARI, ligBul(e.target.value).id); } catch (hata) {
      console.warn("Lig seçimi kaydedilemedi:", hata);
    }
  });
  el("kod-girdi").addEventListener("input", (e) => {
    e.target.value = e.target.value.toUpperCase().replace(/[^A-Z]/g, "");
  });
  el("kod-girdi").addEventListener("keydown", (e) => {
    if (e.key === "Enter") katilTikla(islemler);
  });
  el("menu-profil").addEventListener("click", (e) => {
    if (e.target.closest("[data-ad-degis]")) adFormunuGoster(true);
  });
  el("ad-formu").addEventListener("submit", (e) => {
    e.preventDefault();
    const ad = adTemizle(el("ad-girdi").value);
    if (!ad) {
      mesajGoster("Bir ad yaz.");
      return;
    }
    const profil = profilAl();
    profilYaz(profil ? { ...profil, ad } : yeniProfil(ad));
    menuyuAc();
  });
}

// Menüyü açar; yarıda kalan maç (sayfa kapatılmış) burada mağlubiyet olarak kesinleşir.
function menuyuAc() {
  sahneyiKapat();
  let profil = profilAl();
  if (profil && profil.bekleyenMac) {
    profil = bekleyeniKesinlestir(profil);
    profilYaz(profil);
  }
  adFormunuGoster(!profil);
  ligSeciminiCiz();
  profilCiz(profil);
  siralamaCiz(profil);
  ekranGoster("menu");
}
