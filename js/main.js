// Kadro ekranı denetleyicisi. Tek başına modda durum kaydedilir; oda modunda (tur) kayıt yapılmaz,
// tur süresi, çekim hakkı ve "Hazır" düğmesi vardır. Uygulama menüden başlar.
const KADRO_KONTROL = (function () {
  const ALTIN_ORAN_CARPANI = 2654435761;
  const OTOMATIK_TOHUM_KARISTIRICI = 0x5bd1e995;
  const SAYAC_ARALIGI = 250;
  let durum = null;
  let secili = null;
  let mesgul = false;
  let mod = null; // null = tek başına; {cekimHakki, bitis, hazirOlunca, bekliyor}
  let odaDurumu = false; // ekrandaki kadro bir oda maçına aitse tek başına kaydına yazılmaz
  let sayac = null;
  let menuyeDon = () => {};
  let lig = "hepsi"; // kart ve kulüp havuzu: tek başına menüdeki seçim, odada odanın ligi

  function kulupHavuzu() {
    return ligKulupleri(KULUPLER, lig);
  }

  function oyuncuHavuzu() {
    return ligOyunculari(OYUNCULAR, KULUPLER, lig);
  }

  function depo() {
    try { return window.localStorage; } catch (hata) { return { getItem: () => null, setItem: () => {} }; }
  }

  function kilitliMi() {
    return mesgul || Boolean(mod && mod.bekliyor);
  }

  function odaCubugunuCiz() {
    el("oda-cubugu").hidden = !mod;
    el("btn-yeni").hidden = Boolean(mod);
    if (!mod) return;
    const kalan = Math.max(0, Math.ceil((mod.bitis - Date.now()) / 1000));
    const sureVar = Number.isFinite(kalan) && !mod.bekliyor;
    el("oda-sayac").textContent = sureVar ? `${Math.floor(kalan / 60)}:${String(kalan % 60).padStart(2, "0")}` : "";
    el("oda-sayac").classList.toggle("oda-cubugu__sayac--az", sureVar && kalan <= 10);
    el("oda-hak").textContent = mod.cekimHakki === null ? "" : `Kalan çekim: ${mod.cekimHakki}`;
    el("btn-hazir").disabled = kilitliMi();
    el("btn-hazir").textContent = mod.bekliyor ? "Rakip bekleniyor…" : "Hazır";
  }

  function yenile() {
    if (!durum) return;
    ciz(durum, secili, kilitliMi(), oyuncuHavuzu());
    if (mod && !kilitliMi() && mod.cekimHakki === 0) {
      el("btn-cek").disabled = true;
      if (secili === null) el("ipucu").textContent = "Bu turdaki çekim hakkın bitti. Kadronu düzenle ve “Hazır”a bas.";
    }
    odaCubugunuCiz();
  }

  function guncelle(yeni) {
    durum = yeni;
    if (!odaDurumu) kaydet(durum, depo());
    yenile();
  }

  function cekilisRastgelesi() {
    return rastgeleUret((durum.tohum ^ Math.imul(durum.cekilis + 1, ALTIN_ORAN_CARPANI)) >>> 0);
  }

  function sayaciDurdur() {
    clearInterval(sayac);
    sayac = null;
  }

  async function yeniOyunBaslat() {
    mesgul = true;
    secili = null;
    odaDurumu = false;
    durum = yeniOyun(kulupHavuzu(), Math.floor(Math.random() * 2 ** 31));
    kaydet(durum, depo());
    try {
      // Ekran çark bitince çizilir; yoksa üst panel kulübü önceden gösterir.
      await kulupCarkiOynat(kulupHavuzu(), kulupBul(durum.kulupId), durum.dizilis);
    } finally {
      mesgul = false;
      yenile();
    }
  }

  async function oyuncuCekTikla() {
    if (kilitliMi()) return;
    if (mod && mod.cekimHakki === 0) {
      mesajGoster("Bu turdaki çekim hakkın bitti.");
      return;
    }
    const sonuc = oyuncuCek(durum, oyuncuHavuzu(), cekilisRastgelesi());
    if (sonuc.hata) {
      mesajGoster(sonuc.hata);
      return;
    }
    mesgul = true;
    secili = null;
    durum = sonuc.durum;
    if (mod && mod.cekimHakki !== null) mod = { ...mod, cekimHakki: mod.cekimHakki - 1 };
    if (!odaDurumu) kaydet(durum, depo());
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
    if (mesgul || mod) return;
    const dolu = kadroOyunculari(durum).length > 0;
    if (dolu && !window.confirm("Mevcut kadro silinecek. Yeni oyun başlasın mı?")) return;
    yeniOyunBaslat();
  }

  // Tur bitişi: eksik 11 otomatik tamamlanır, kadro odaya gönderilir.
  function hazirTikla() {
    if (!mod || mod.bekliyor || mesgul) return;
    sayaciDurdur();
    const rnd = rastgeleUret((durum.tohum ^ OTOMATIK_TOHUM_KARISTIRICI ^ durum.cekilis) >>> 0);
    const eksikti = !ilk11TamamMi(durum);
    durum = otomatikDoldur(durum, oyuncuHavuzu(), rnd, { zayifCekim: mod.cekimHakki !== null });
    secili = null;
    mod = { ...mod, bekliyor: true };
    yenile();
    if (eksikti) mesajGoster("Eksik yuvalar otomatik dolduruldu.");
    mod.hazirOlunca(durum);
  }

  function sayacTik() {
    if (!mod || mod.bekliyor) return;
    if (Date.now() >= mod.bitis && !mesgul) {
      hazirTikla();
      return;
    }
    odaCubugunuCiz();
  }

  function menuTikla() {
    if (mesgul) return;
    if (mod && !window.confirm(mod.cikisUyarisi)) return;
    menuyeDon();
  }

  function tiklamaBagla(kapId, veriAdi, isleyici) {
    el(kapId).addEventListener("click", (e) => {
      const hedef = e.target.closest(`[data-${veriAdi}]`);
      if (hedef && !kilitliMi()) isleyici(hedef.dataset[veriAdi]);
    });
  }

  function olaylariBagla() {
    el("btn-cek").addEventListener("click", oyuncuCekTikla);
    el("btn-yeni").addEventListener("click", yeniOyunTikla);
    el("btn-birak").addEventListener("click", birakTikla);
    el("btn-hazir").addEventListener("click", hazirTikla);
    el("btn-menu").addEventListener("click", menuTikla);
    tiklamaBagla("yuvalar", "yuva", yuvayaTikla);
    tiklamaBagla("yedekler", "yedek", (i) => yedegeTikla(Number(i)));
    tiklamaBagla("havuz", "havuz", (i) => havuzaTikla(Number(i)));
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && secili !== null) { secili = null; yenile(); }
    });
  }

  // Kayıtlı kadronun kulübü seçili ligde değilse o ligde yeni oyun başlar.
  function tekBasinaAc(secilenLig) {
    turKapat();
    ekranGoster("oyun");
    odaDurumu = false;
    lig = secilenLig;
    const kayit = yukle(depo());
    if (kayit && kulupHavuzu().some((k) => k.id === kayit.kulupId)) {
      try {
        durum = kayit;
        secili = null;
        yenile();
        return;
      } catch (hata) {
        console.warn("Kayıt çizilemedi, yeni oyun başlatılıyor:", hata);
      }
    }
    yeniOyunBaslat();
  }

  // Oda turu: ayarlar = {durum, lig, cekimHakki: sayı|null, sure: sn, hazirOlunca(durum), cark: bool, cikisUyarisi?}.
  async function turAc(ayarlar) {
    sayaciDurdur();
    durum = ayarlar.durum;
    lig = ayarlar.lig;
    odaDurumu = true;
    secili = null;
    mod = {
      cekimHakki: ayarlar.cekimHakki, bitis: Infinity, hazirOlunca: ayarlar.hazirOlunca, bekliyor: false,
      cikisUyarisi: ayarlar.cikisUyarisi || "Maçtan çıkarsan maçı kaybedersin. Menüye dönülsün mü?",
    };
    ekranGoster("oyun");
    if (ayarlar.cark) {
      mesgul = true;
      try {
        await kulupCarkiOynat(kulupHavuzu(), kulupBul(durum.kulupId), durum.dizilis);
      } finally {
        mesgul = false;
      }
    }
    if (!mod) return;
    mod = { ...mod, bitis: Date.now() + ayarlar.sure * 1000 };
    sayac = setInterval(sayacTik, SAYAC_ARALIGI);
    yenile();
  }

  function turKapat() {
    sayaciDurdur();
    mod = null;
    if (durum) yenile();
  }

  function baslat(ayarlar) {
    menuyeDon = ayarlar.menuyeDon;
    olaylariBagla();
  }

  return { baslat, tekBasinaAc, turAc, turKapat, simdikiDurum: () => durum };
})();

(function () {
  function veriVarMi() {
    return typeof OYUNCULAR !== "undefined" && typeof KULUPLER !== "undefined" && OYUNCULAR.length > 0;
  }

  if (!veriVarMi()) {
    document.body.innerHTML = '<p style="padding:40px;font-size:18px">Oyun verisi bulunamadı. '
      + "Önce <code>python tools/veri_cek.py</code> komutunu çalıştırın.</p>";
    return;
  }
  KADRO_KONTROL.baslat({ menuyeDon: () => { MAC_MODU.cik(); menuyuAc(); } });
  menuBaslat({
    tek: () => KADRO_KONTROL.tekBasinaAc(seciliLig()),
    bot: () => MAC_MODU.basla("bot"),
    kur: () => MAC_MODU.basla("kur"),
    katil: (kod) => MAC_MODU.basla("katil", kod),
  });
  // Sekme kapanırken rakibe "ayrıldım" mesajı gider; yarım maç profilde kayıp olarak kalır.
  window.addEventListener("pagehide", () => MAC_MODU.cik());
  menuyuAc();
})();
