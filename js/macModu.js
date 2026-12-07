"use strict";
// Oda modu yöneticisi: bağlantı (bot ya da PeerJS) + oda durum makinesi + ekranlar + kupa.
// Her basla() yeni bir oturum açar; eski oturumdan gelen gecikmiş olaylar yok sayılır.
const MAC_MODU = (function () {
  const ILK_TUR_SURESI = 150;
  const EK_TUR_SURESI = 60;
  const EK_TUR_CEKIMI = 3;
  const TUR_SAYISI = 3;
  const TOHUM_USTU = 2 ** 31;
  const BILINMEYEN_KULUP = { id: "?", ad: "Bilinmeyen kulüp", logo: null };
  let oturum = 0;
  let imza = null;
  let o = null; // {no, tur, oda, baglanti, bagli, sonAnahtar, gosterimde, macOncesiKupa, rakipKupa}

  const rastgeleTohum = () => Math.floor(Math.random() * TOHUM_USTU);
  const kupali = () => o.tur !== "bot";
  const macId = () => `${o.oda.odaTohumu}-${o.oda.macNo}`;
  const gecerliMi = (no) => o !== null && o.no === no;

  // İki tarafın oyuncu/kulüp verisi aynı olmalı; yoksa aynı kadro farklı sonuç verir.
  function veriImzasi() {
    if (imza) return imza;
    let h = 2166136261;
    for (const id of [...KULUPLER.map((k) => k.id), ...OYUNCULAR.map((p) => p.id)]) {
      for (const c of String(id)) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
    }
    imza = `${OYUNCULAR.length}-${h.toString(36)}`;
    return imza;
  }

  function profilDegistir(degistir) {
    const profil = profilAl();
    if (!profil) return null;
    const yeni = degistir(profil);
    profilYaz(yeni);
    return yeni;
  }

  // Rakibin kupası ilk merhabadan alınır, sonra her maçın sonucuyla güncellenir (rövanşlar dahil).
  function rakipKupasi() {
    return o.rakipKupa === null ? o.oda.rakip.kupa : o.rakipKupa;
  }

  function adlar() {
    const ben = o.oda.ben.ad;
    const rakip = o.oda.rakip ? o.oda.rakip.ad : "Rakip";
    return benimIndeks(o.oda) === 0 ? [ben, rakip] : [rakip, ben];
  }

  function odaBilgisiCiz() {
    const oda = o.oda;
    if (!oda.rakip || oda.tur < 1) return;
    const i = benimIndeks(oda);
    const kupaYazi = kupali() ? ` · ${rakipKupasi()} kupa` : "";
    const kadroAsamasi = oda.asama === "kadro" || oda.asama === "kadroBekliyor";
    const rakipHazir = Boolean(oda.kadrolar[oda.tur] && oda.kadrolar[oda.tur][1 - i]);
    const hazirYazi = !kadroAsamasi ? ""
      : `<span class="oda-cubugu__durum${rakipHazir ? " oda-cubugu__durum--hazir" : ""}">${
        rakipHazir ? "Rakip hazır" : "Rakip kadro kuruyor…"}</span>`;
    el("oda-bilgi").innerHTML = `<b>Tur ${Math.min(oda.tur, TUR_SAYISI)}/${TUR_SAYISI}</b>
      <span class="oda-cubugu__skor">${oda.turSkor[i]} – ${oda.turSkor[1 - i]}</span>
      <span>Rakip: <b>${kacis(oda.rakip.ad)}</b>${kupaYazi}</span>
      <span>${kacis(ligBul(oda.lig).ad)}</span>${hazirYazi}`;
  }

  // Olayı durum makinesinden geçirir, mesajları gönderir ve yeni aşamaya tepki verir.
  function gecis(olay) {
    if (!o) return;
    const sonuc = odaGecis(o.oda, olay, OYUNCULAR);
    o.oda = sonuc.oda;
    sonuc.gonder.forEach((m) => o.baglanti && o.baglanti.gonder(m));
    tepki();
  }

  function tepki() {
    odaBilgisiCiz();
    if (o.gosterimde) return; // maç ekranı bitince macGosterildi ile yeniden gelinir
    const oda = o.oda;
    const anahtar = `${oda.asama}-${oda.macNo}-${oda.tur}`;
    if (anahtar === o.sonAnahtar) return;
    o.sonAnahtar = anahtar;
    if (oda.asama === "kadro") turBaslat();
    else if (oda.asama === "mac") macGoster();
    else if (oda.asama === "bitti") macBitir();
    else if (oda.asama === "iptal") iptalGoster();
  }

  function cikisUyarisi() {
    return kupali()
      ? "Maçtan çıkarsan maçı kaybedersin ve kupa kaybedersin. Menüye dönülsün mü?"
      : "Bot maçını bırakıp menüye dönülsün mü?";
  }

  function turBaslat() {
    const oda = o.oda;
    const no = o.no;
    const hazirOlunca = (durum) => {
      if (gecerliMi(no)) gecis({ tip: "kadroHazir", kadro: kadroMesaji(durum, o.oda.tur) });
    };
    if (oda.tur > 1) {
      KADRO_KONTROL.turAc({
        durum: KADRO_KONTROL.simdikiDurum(), lig: oda.lig, cekimHakki: EK_TUR_CEKIMI, sure: EK_TUR_SURESI, cark: false, hazirOlunca,
        cikisUyarisi: cikisUyarisi(),
      });
      mesajGoster(`Tur ${oda.tur}: ${EK_TUR_CEKIMI} ek çekim hakkın var.`);
      return;
    }
    if (kupali()) {
      const once = profilAl();
      o.macOncesiKupa = once ? once.kupa : 0;
      profilDegistir((p) => rakipGuncelle(macBasladi(p, macId()), oda.rakip.ad, rakipKupasi(), null));
    }
    KADRO_KONTROL.turAc({
      durum: yeniOyun(ligKulupleri(KULUPLER, oda.lig), kuraTohumu(oda)), lig: oda.lig, cekimHakki: null, sure: ILK_TUR_SURESI, cark: true, hazirOlunca,
      cikisUyarisi: cikisUyarisi(),
    });
  }

  async function macGoster() {
    const oda = o.oda;
    const no = o.no;
    const cift = oda.kadrolar[oda.tur];
    o.gosterimde = true;
    try {
      await macOynat({
        sonuc: oda.sonuclar[oda.sonuclar.length - 1],
        kulupler: cift.map((k) => kulupBul(k.kulupId) || BILINMEYEN_KULUP),
        adlar: adlar(),
        tur: oda.tur,
        benimIndeks: benimIndeks(oda),
      });
    } catch (hata) {
      // Ekran çizilemese de oda ilerlemeli; yoksa iki taraf da takılı kalır.
      console.warn("Maç ekranı gösterilemedi:", hata);
      sahneyiKapat();
    } finally {
      if (gecerliMi(no)) o.gosterimde = false;
    }
    if (gecerliMi(no)) gecis({ tip: "macGosterildi" });
  }

  async function macBitir() {
    const oda = o.oda;
    const no = o.no;
    const kazandim = oda.kazanan === benimIndeks(oda);
    KADRO_KONTROL.turKapat();
    let profil = profilAl();
    if (kupali()) {
      o.rakipKupa = rakipKupaSonrasi(rakipKupasi(), !kazandim);
      profil = profilDegistir((p) =>
        rakipGuncelle(macBitti(p, macId(), kazandim), oda.rakip.ad, o.rakipKupa, kazandim ? "g" : "m"));
    }
    const kurucuMu = oda.rol === "kurucu";
    const ekran = () => sonucGoster({
      kazandim,
      turSkor: oda.turSkor,
      benimIndeks: benimIndeks(oda),
      rakipAdi: oda.rakip.ad,
      kupaDegisim: kupali() && profil ? profil.kupa - o.macOncesiKupa : null,
      kupa: profil ? profil.kupa : 0,
      sebep: oda.sebep,
      tekrarVar: o.bagli && kurucuMu,
      not: o.bagli && !kurucuMu ? "Oda kurucusu rövanş başlatırsa maç kendiliğinden açılır." : "",
    });
    let secim = await ekran();
    // Rakip son maçı hâlâ izliyorsa rövanş bekletilir.
    while (gecerliMi(no) && secim === "tekrar" && o.bagli && !tekrarHazirMi(o.oda)) {
      mesajGoster("Rakip son maçı izliyor, birazdan yeniden dene.");
      secim = await ekran();
    }
    if (!gecerliMi(no)) return;
    if (secim === "tekrar" && o.bagli) {
      gecis({ tip: "tekrar", tohum: rastgeleTohum() });
      return;
    }
    if (secim === "tekrar") mesajGoster("Rakip odadan ayrıldı.");
    menuyeDon();
  }

  async function iptalGoster() {
    const no = o.no;
    KADRO_KONTROL.turKapat();
    if (kupali() && o.oda.macNo > 0) profilDegistir((p) => macIptal(p, macId()));
    await secimEkrani({
      baslik: "Maç iptal edildi",
      metin: o.oda.sebep || "Bağlantı kurulamadı.",
      dugmeler: [{ id: "menu", yazi: "Menüye dön", ana: true }],
    });
    if (gecerliMi(no)) menuyeDon();
  }

  function menuyeDon() {
    cik();
    menuyuAc();
  }

  // Ağ/bağlantı hatası: maç başlamadan geldiyse oda iptal edilir; maç sırasında kopma olayı beklenir.
  function hataAl(no, metin) {
    if (!gecerliMi(no)) return;
    if (o.oda.asama !== "bekliyor") {
      mesajGoster(metin);
      return;
    }
    o.oda = { ...o.oda, asama: "iptal", sebep: metin };
    tepki();
  }

  function baglantiKur(tur, kod, no) {
    const olaylar = {
      hazir: () => {},
      baglandi: () => {
        if (!gecerliMi(no)) return;
        o.bagli = true;
        gecis({ tip: "baglandi" });
      },
      mesaj: (m) => { if (gecerliMi(no)) gecis({ tip: "mesaj", mesaj: m }); },
      koptu: () => {
        if (!gecerliMi(no)) return;
        o.bagli = false;
        gecis({ tip: "koptu" });
      },
      hata: (metin) => hataAl(no, metin),
    };
    if (tur === "bot") return botBaglantisi(olaylar, OYUNCULAR, KULUPLER);
    if (tur === "kur") return agOdaKur(kod, olaylar);
    return agOdayaKatil(kod, olaylar);
  }

  function beklemeGoster(tur, kod) {
    const no = o.no;
    const ekran = tur === "kur"
      ? { baslik: "Oda kuruldu", kod, metin: "Kodu arkadaşına gönder. Rakip bekleniyor…" }
      : { baslik: "Odaya bağlanılıyor…", metin: `Oda kodu: ${kod}` };
    secimEkrani({ ...ekran, bekliyor: true, dugmeler: [{ id: "vazgec", yazi: "Vazgeç" }] }).then(() => {
      if (gecerliMi(no) && o.oda.asama === "bekliyor") menuyeDon();
    });
  }

  function basla(tur, kod) {
    cik();
    const profil = profilAl();
    if (!profil) {
      menuyuAc();
      return;
    }
    oturum += 1;
    const rol = tur === "katil" ? "katilan" : "kurucu";
    const odaKodu = tur === "kur" ? odaKodUret(rastgeleUret(rastgeleTohum())) : kod;
    o = {
      no: oturum, tur, bagli: false, sonAnahtar: null, gosterimde: false, macOncesiKupa: profil.kupa, baglanti: null,
      rakipKupa: null,
      oda: yeniOda(rol, { ad: profil.ad, kupa: profil.kupa, veri: veriImzasi() }, rastgeleTohum(), seciliLig()),
    };
    el("oda-bilgi").textContent = "";
    if (tur !== "bot") beklemeGoster(tur, odaKodu);
    o.baglanti = baglantiKur(tur, odaKodu, o.no);
  }

  function cik() {
    if (!o) return;
    const eski = o;
    o = null;
    if (eski.baglanti) eski.baglanti.kapat();
    KADRO_KONTROL.turKapat();
    sahneTiklamasiniTemizle();
    sahneyiKapat();
  }

  return { basla, cik };
})();
