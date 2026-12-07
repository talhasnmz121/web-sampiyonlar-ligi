"use strict";
// PeerJS üzerine ince ağ katmanı. Kurucu "wsl-<KOD>" kimliğiyle bekler, katılan o kimliğe bağlanır.
// Arayüz botbag.js ile aynıdır: olaylar = {hazir?, baglandi, mesaj, koptu, hata}; dönen {gonder, kapat}.
const AG_ONEK = "wsl-";
const AG_AYRIL_MESAJI = { tip: "ayril", surum: 1 };
const AG_BAGLANTI_SURESI = 15000;
const AG_KOPMA_SURESI = 8000;
const AG_HATA_METINLERI = {
  "unavailable-id": "Bu oda kodu kullanımda, yeniden dene.",
  "peer-unavailable": "Oda bulunamadı: kodu kontrol et.",
  "browser-incompatible": "Tarayıcın bu bağlantıyı desteklemiyor.",
  network: "Bağlantı kurulamadı: internetini kontrol et.",
  "server-error": "Bağlantı sunucusuna ulaşılamadı, biraz sonra yeniden dene.",
  "socket-error": "Bağlantı kurulamadı: internetini kontrol et.",
  "socket-closed": "Bağlantı sunucusu kapandı.",
};

function agHataMetni(tur) {
  return AG_HATA_METINLERI[tur] || `Bağlantı hatası (${tur || "bilinmiyor"}).`;
}

function bosBaglanti() {
  return { gonder() {}, kapat() {} };
}

function peerYokMu(olaylar) {
  if (typeof Peer !== "undefined") return false;
  setTimeout(() => olaylar.hata("Bağlantı kütüphanesi yüklenemedi."), 0);
  return true;
}

// Bir veri bağlantısının olaylarını oyunun olaylarına çevirir; kopma yalnızca bir kez bildirilir.
function kanalBagla(kanal, olaylar) {
  let koptuBildirildi = false;
  const koptu = () => {
    if (koptuBildirildi) return;
    koptuBildirildi = true;
    olaylar.koptu();
  };
  // Karşı taraf sekmeyi kapatırsa ya da ağı giderse kanal "close" çok geç gelebilir; ICE durumu daha hızlıdır.
  let kopmaZamani = null;
  const iceIzle = () => {
    const pc = kanal.peerConnection;
    if (!pc) return;
    pc.addEventListener("iceconnectionstatechange", () => {
      const durum = pc.iceConnectionState;
      clearTimeout(kopmaZamani);
      if (durum === "failed" || durum === "closed") koptu();
      else if (durum === "disconnected") kopmaZamani = setTimeout(koptu, AG_KOPMA_SURESI);
    });
  };
  kanal.on("open", () => {
    iceIzle();
    olaylar.baglandi();
  });
  kanal.on("data", (veri) => olaylar.mesaj(veri));
  kanal.on("close", koptu);
  kanal.on("error", koptu);
}

function kanalaGonder(kanal, mesaj) {
  if (kanal && kanal.open) kanal.send(mesaj);
}

function peerKapat(peer, kanal) {
  try {
    kanalaGonder(kanal, AG_AYRIL_MESAJI);
  } catch (hata) {
    console.warn("Ayrılma mesajı gönderilemedi:", hata);
  }
  setTimeout(() => peer.destroy(), 100);
}

function agOdaKur(kod, olaylar) {
  if (peerYokMu(olaylar)) return bosBaglanti();
  const peer = new Peer(AG_ONEK + kod);
  let kanal = null;
  peer.on("open", () => olaylar.hazir && olaylar.hazir());
  peer.on("connection", (gelen) => {
    if (kanal) {
      gelen.on("open", () => gelen.close());
      return;
    }
    kanal = gelen;
    kanalBagla(gelen, olaylar);
  });
  peer.on("disconnected", () => { if (!peer.destroyed) peer.reconnect(); });
  peer.on("error", (hata) => olaylar.hata(agHataMetni(hata.type)));
  return { gonder: (m) => kanalaGonder(kanal, m), kapat: () => peerKapat(peer, kanal) };
}

function agOdayaKatil(kod, olaylar) {
  if (peerYokMu(olaylar)) return bosBaglanti();
  const peer = new Peer();
  let kanal = null;
  let acildi = false;
  const zamanAsimi = setTimeout(() => {
    if (acildi) return;
    peer.destroy(); // geç açılan bağlantı iptal edilmiş odada maç başlatmasın
    olaylar.hata("Odaya bağlanılamadı: kodu ve internetini kontrol et.");
  }, AG_BAGLANTI_SURESI);
  peer.on("open", () => {
    kanal = peer.connect(AG_ONEK + kod, { reliable: true, serialization: "json" });
    kanal.on("open", () => { acildi = true; clearTimeout(zamanAsimi); });
    kanalBagla(kanal, olaylar);
  });
  peer.on("error", (hata) => {
    clearTimeout(zamanAsimi);
    olaylar.hata(agHataMetni(hata.type));
  });
  return {
    gonder: (m) => kanalaGonder(kanal, m),
    kapat: () => { clearTimeout(zamanAsimi); peerKapat(peer, kanal); },
  };
}
