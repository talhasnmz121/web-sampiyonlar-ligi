const test = require("node:test");
const assert = require("node:assert/strict");
const {
  PROFIL_ANAHTARI, yeniProfil, profilYukle, profilKaydet, lig, macBasladi, macBitti,
  bekleyeniKesinlestir, rakipGuncelle, siralama,
} = require("../js/kupa.js");
const { derinDondur } = require("./yardimci.js");

function sahteDepo() {
  const veri = {};
  return { getItem: (k) => (k in veri ? veri[k] : null), setItem: (k, v) => { veri[k] = String(v); }, veri };
}

const profil = (kupa) => ({ ...yeniProfil("Talha"), kupa });

test("yeni profil sifir kupayla baslar", () => {
  const p = yeniProfil("Ali");
  assert.equal(p.ad, "Ali");
  assert.equal(p.kupa, 0);
  assert.equal(p.bekleyenMac, null);
  assert.deepEqual(p.rakipler, {});
});

test("galibiyette net +30, maglubiyette net -20", () => {
  const p = profil(500);
  const kazandi = macBitti(macBasladi(p, "m1"), "m1", true);
  assert.equal(kazandi.kupa, 530);
  assert.equal(kazandi.galibiyet, 1);
  assert.equal(kazandi.bekleyenMac, null);
  const kaybetti = macBitti(macBasladi(p, "m1"), "m1", false);
  assert.equal(kaybetti.kupa, 480);
  assert.equal(kaybetti.maglubiyet, 1);
});

test("kupa sifirin altina dusmez ve galibiyet yine +30 verir", () => {
  const basladi = macBasladi(profil(10), "m1");
  assert.equal(basladi.kupa, 0);
  assert.equal(macBitti(basladi, "m1", true).kupa, 40);
  assert.equal(macBitti(basladi, "m1", false).kupa, 0);
});

test("lig sinirlari", () => {
  assert.equal(lig(0).sinif, "bronz");
  assert.equal(lig(399).sinif, "bronz");
  assert.equal(lig(400).sinif, "gumus");
  assert.equal(lig(999).sinif, "gumus");
  assert.equal(lig(1000).sinif, "altin");
  assert.equal(lig(1999).sinif, "altin");
  assert.equal(lig(2000).sinif, "sampiyon");
  assert.equal(lig(2000).ad, "Şampiyon");
});

test("bekleyen mac kayip olarak kesinlesir", () => {
  const p = bekleyeniKesinlestir(macBasladi(profil(300), "m1"));
  assert.equal(p.kupa, 280);
  assert.equal(p.maglubiyet, 1);
  assert.equal(p.bekleyenMac, null);
  const bos = profil(300);
  assert.deepEqual(bekleyeniKesinlestir(bos), bos);
});

test("yanlis macId profili degistirmez", () => {
  const p = macBasladi(profil(300), "m1");
  assert.deepEqual(macBitti(p, "m2", true), p);
  assert.deepEqual(macBitti(profil(300), "m1", true), profil(300));
});

test("profil kaydet ve yukle", () => {
  const depo = sahteDepo();
  const p = rakipGuncelle(profil(120), "Mert", 90, "g");
  profilKaydet(p, depo);
  assert.ok(PROFIL_ANAHTARI in depo.veri);
  assert.deepEqual(profilYukle(depo), p);
});

test("bozuk profil null doner", () => {
  const depo = sahteDepo();
  assert.equal(profilYukle(depo), null);
  for (const ham of ["{bozuk", "null", "[]", JSON.stringify({ ...profil(1), surum: 99 }),
    JSON.stringify({ ...profil(1), kupa: "cok" }), JSON.stringify({ ...profil(1), ad: "" }),
    JSON.stringify({ ...profil(1), rakipler: null })]) {
    depo.setItem(PROFIL_ANAHTARI, ham);
    assert.equal(profilYukle(depo), null, ham);
  }
  const hataliDepo = { getItem: () => { throw new Error("yasak"); }, setItem: () => { throw new Error("dolu"); } };
  assert.equal(profilYukle(hataliDepo), null);
  assert.doesNotThrow(() => profilKaydet(profil(1), hataliDepo));
});

test("rakipGuncelle kupa ve sonucu yazar", () => {
  let p = rakipGuncelle(profil(0), "Mert", 90, null);
  assert.equal(p.rakipler.Mert.kupa, 90);
  assert.equal(p.rakipler.Mert.galibiyet, 0);
  p = rakipGuncelle(p, "Mert", 110, "g");
  p = rakipGuncelle(p, "Mert", 80, "m");
  assert.equal(p.rakipler.Mert.kupa, 80);
  assert.equal(p.rakipler.Mert.galibiyet, 1);
  assert.equal(p.rakipler.Mert.maglubiyet, 1);
  assert.match(p.rakipler.Mert.son, /^\d{4}-\d{2}-\d{2}T/);
});

test("siralama kendini ve rakipleri kupaya gore dizer", () => {
  let p = profil(150);
  p = rakipGuncelle(p, "Mert", 300, null);
  p = rakipGuncelle(p, "Can", 20, null);
  assert.deepEqual(siralama(p).map((s) => [s.ad, s.kupa, s.ben]),
    [["Mert", 300, false], ["Talha", 150, true], ["Can", 20, false]]);
});

test("girdi profil degismez", () => {
  const p = derinDondur(profil(100));
  assert.doesNotThrow(() => {
    macBitti(macBasladi(p, "m"), "m", true);
    bekleyeniKesinlestir(macBasladi(p, "m"));
    rakipGuncelle(p, "X", 5, "g");
  });
});

test("iptal edilen mac pesin kupayi geri verir", () => {
  const { macIptal } = require("../js/kupa.js");
  const p = macIptal(macBasladi(profil(15), "m1"), "m1");
  assert.equal(p.kupa, 15);
  assert.equal(p.bekleyenMac, null);
  assert.equal(p.maglubiyet, 0);
  const baska = macBasladi(profil(15), "m1");
  assert.deepEqual(macIptal(baska, "m2"), baska);
});

test("rakipKupaSonrasi kazanana +30, kaybedene -20 ve tabani 0", () => {
  const { rakipKupaSonrasi } = require("../js/kupa.js");
  assert.equal(rakipKupaSonrasi(100, true), 130);
  assert.equal(rakipKupaSonrasi(100, false), 80);
  assert.equal(rakipKupaSonrasi(5, false), 0);
});
