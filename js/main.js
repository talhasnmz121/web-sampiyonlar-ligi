// Uygulama: durum tek bir değişkende tutulur; her işlemden sonra kaydedilir ve yeniden çizilir.
(function () {
  const ALTIN_ORAN_CARPANI = 2654435761;
  let durum = null;
  let secili = null;
  let mesgul = false;

  function depo() {
    try { return window.localStorage; } catch (hata) { return { getItem: () => null, setItem: () => {} }; }
  }

  function yenile() {
    ciz(durum, secili, mesgul);
  }

  function guncelle(yeni) {
    durum = yeni;
    kaydet(durum, depo());
    yenile();
  }

  function cekilisRastgelesi() {
    return rastgeleUret((durum.tohum ^ Math.imul(durum.cekilis + 1, ALTIN_ORAN_CARPANI)) >>> 0);
  }

  async function yeniOyunBaslat() {
    mesgul = true;
    secili = null;
    durum = yeniOyun(KULUPLER, Math.floor(Math.random() * 2 ** 31));
    kaydet(durum, depo());
    try {
      // Ekran çark bitince çizilir; yoksa üst panel kulübü önceden gösterir.
      await kulupCarkiOynat(KULUPLER, kulupBul(durum.kulupId), durum.dizilis);
    } finally {
      mesgul = false;
      yenile();
    }
  }

  async function oyuncuCekTikla() {
    if (mesgul) return;
    const sonuc = oyuncuCek(durum, OYUNCULAR, cekilisRastgelesi());
    if (sonuc.hata) {
      mesajGoster(sonuc.hata);
      return;
    }
    mesgul = true;
    secili = null;
    durum = sonuc.durum;
    kaydet(durum, depo());
    try {
      yenile();
      await kartAcilisiOynat(sonuc.oyuncu, kulupBul(sonuc.oyuncu.kulupId));
    } finally {
      mesgul = false;
      secili = durum.havuz.indexOf(sonuc.oyuncu);
      yenile();
    }
  }

  function yuvayaTikla(yuvaId) {
    if (secili !== null && durum.havuz[secili]) {
      const kart = durum.havuz[secili];
      const yeni = yerlestir(durum, secili, { tur: "ilk11", yuvaId });
      if (yeni === durum) {
        const yuva = KURA_BAG.DIZILISLER[durum.dizilis].find((y) => y.id === yuvaId);
        mesajGoster(`${kart.kisaAd} bir ${kart.mevki}; bu yuva ${yuva ? yuva.mevki : "?"} için.`);
        return;
      }
      secili = null;
      guncelle(yeni);
      return;
    }
    if (!durum.ilk11[yuvaId]) return;
    const sonuc = havuzaGonder(durum, { tur: "ilk11", yuvaId });
    if (sonuc.hata) mesajGoster(sonuc.hata);
    else guncelle(sonuc.durum);
  }

  function yedegeTikla(index) {
    if (secili !== null && durum.havuz[secili]) {
      const yeni = yerlestir(durum, secili, { tur: "yedek", index });
      secili = null;
      guncelle(yeni);
      return;
    }
    if (!durum.yedekler[index]) return;
    const sonuc = havuzaGonder(durum, { tur: "yedek", index });
    if (sonuc.hata) mesajGoster(sonuc.hata);
    else guncelle(sonuc.durum);
  }

  function havuzaTikla(index) {
    secili = durum.havuz[index] && secili !== index ? index : null;
    yenile();
  }

  function birakTikla() {
    if (secili === null || !durum.havuz[secili]) return;
    const ad = durum.havuz[secili].kisaAd;
    const yeni = birak(durum, secili);
    secili = null;
    guncelle(yeni);
    mesajGoster(`${ad} bırakıldı.`);
  }

  function yeniOyunTikla() {
    if (mesgul) return;
    const dolu = kadroOyunculari(durum).length > 0;
    if (dolu && !window.confirm("Mevcut kadro silinecek. Yeni oyun başlasın mı?")) return;
    yeniOyunBaslat();
  }

  function tiklamaBagla(kapId, veriAdi, isleyici) {
    el(kapId).addEventListener("click", (e) => {
      const hedef = e.target.closest(`[data-${veriAdi}]`);
      if (hedef && !mesgul) isleyici(hedef.dataset[veriAdi]);
    });
  }

  function olaylariBagla() {
    el("btn-cek").addEventListener("click", oyuncuCekTikla);
    el("btn-yeni").addEventListener("click", yeniOyunTikla);
    el("btn-birak").addEventListener("click", birakTikla);
    tiklamaBagla("yuvalar", "yuva", yuvayaTikla);
    tiklamaBagla("yedekler", "yedek", (i) => yedegeTikla(Number(i)));
    tiklamaBagla("havuz", "havuz", (i) => havuzaTikla(Number(i)));
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && secili !== null) { secili = null; yenile(); }
    });
  }

  function baslat() {
    if (typeof OYUNCULAR === "undefined" || typeof KULUPLER === "undefined" || OYUNCULAR.length === 0) {
      document.body.innerHTML = '<p style="padding:40px;font-size:18px">Oyun verisi bulunamadı. '
        + "Önce <code>python tools/veri_cek.py</code> komutunu çalıştırın.</p>";
      return;
    }
    olaylariBagla();
    const kayit = yukle(depo());
    if (kayit && kulupBul(kayit.kulupId)) {
      try {
        durum = kayit;
        yenile();
        return;
      } catch (hata) {
        console.warn("Kayıt çizilemedi, yeni oyun başlatılıyor:", hata);
      }
    }
    yeniOyunBaslat();
  }

  baslat();
})();
