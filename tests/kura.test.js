const test = require("node:test");
const assert = require("node:assert/strict");
const { rastgeleUret } = require("../js/rastgele.js");
const { DIZILISLER, dizilisCek } = require("../js/dizilis.js");
const {
  MEVKI_LIMITI, adaylar, birak, havuzaGonder, ihtiyacMevkileri, ilk11TamamMi, kadroOyunculari,
  mevkiSayilari, oyuncuCek, takimReytingi, uygunYuvalar, yerlestir,
} = require("../js/kura.js");
const { yeniOyun } = require("../js/durum.js");
const { OYUNCU_HAVUZU, KULUP_LISTESI, sahteOyuncu, derinDondur } = require("./yardimci.js");

function bosDurum(dizilis = "4-3-3") {
  const ilk11 = Object.fromEntries(DIZILISLER[dizilis].map((y) => [y.id, null]));
  return { surum: 1, tohum: 1, cekilis: 0, kulupId: "k1", dizilis, ilk11,
    yedekler: Array(6).fill(null), havuz: Array(6).fill(null) };
}

// İlk 11'i doldurur; atla listesindeki yuvalar boş kalır.
function doluDurum(dizilis = "4-3-3", atla = []) {
  const durum = bosDurum(dizilis);
  const sayac = {};
  for (const yuva of DIZILISLER[dizilis]) {
    if (atla.includes(yuva.id)) continue;
    sayac[yuva.mevki] = (sayac[yuva.mevki] || 0) + 1;
    durum.ilk11[yuva.id] = OYUNCU_HAVUZU.find((o) => o.id === `${yuva.mevki}-${sayac[yuva.mevki] - 1}`);
  }
  return durum;
}

function yerlestirmedenCek(durum, adet) {
  const rnd = rastgeleUret(11);
  const cekilenler = [];
  for (let i = 0; i < adet; i++) {
    const s = oyuncuCek(durum, OYUNCU_HAVUZU, rnd);
    cekilenler.push(s.oyuncu);
    durum = s.durum;
  }
  return cekilenler;
}

test("rastgele ayni tohumla ayni dizi", () => {
  const a = rastgeleUret(42), b = rastgeleUret(42), c = rastgeleUret(43);
  const dizi = (r) => [r(), r(), r(), r()];
  const da = dizi(a);
  assert.deepEqual(da, dizi(b));
  assert.notDeepEqual(da, dizi(c));
  da.forEach((x) => assert.ok(x >= 0 && x < 1));
});

test("her dizilis 11 yuva, 1 KL, mevki basina en fazla 3", () => {
  const adlar = Object.keys(DIZILISLER);
  assert.deepEqual([...adlar].sort(), ["3-4-3", "3-5-2", "4-2-3-1", "4-3-3", "4-4-2", "5-3-2"]);
  for (const ad of adlar) {
    const yuvalar = DIZILISLER[ad];
    assert.equal(yuvalar.length, 11, ad);
    assert.equal(new Set(yuvalar.map((y) => y.id)).size, 11, ad);
    assert.equal(yuvalar.filter((y) => y.mevki === "KL").length, 1, ad);
    const sayim = {};
    yuvalar.forEach((y) => { sayim[y.mevki] = (sayim[y.mevki] || 0) + 1; });
    Object.values(sayim).forEach((n) => assert.ok(n <= MEVKI_LIMITI, ad));
  }
  assert.ok(adlar.includes(dizilisCek(rastgeleUret(5))));
});

test("ilk 11 eksikken yalnizca ihtiyac mevkisinden cekilir", () => {
  const rnd = rastgeleUret(7);
  let durum = doluDurum("4-3-3", ["kl"]);
  assert.deepEqual(ihtiyacMevkileri(durum), ["KL"]);
  for (let i = 0; i < 50; i++) {
    const sonuc = oyuncuCek(durum, OYUNCU_HAVUZU, rnd);
    assert.equal(sonuc.hata, undefined);
    assert.equal(sonuc.oyuncu.mevki, "KL");
    durum = birak(sonuc.durum, sonuc.durum.havuz.findIndex((o) => o !== null));
  }
});

test("havuzdaki kart ihtiyaci karsilar, ayni mevki ikinci kez cekilmez", () => {
  const durum = doluDurum("4-3-3", ["kl", "snt"]);
  const mevkiler = yerlestirmedenCek(durum, 2).map((o) => o.mevki).sort();
  assert.deepEqual(mevkiler, ["KL", "SNT"]);
});

test("ayni mevkiden en fazla 3", () => {
  const rnd = rastgeleUret(3);
  let durum = doluDurum("4-3-3");
  assert.ok(ilk11TamamMi(durum));
  for (let i = 0; i < 200; i++) {
    const sonuc = oyuncuCek(durum, OYUNCU_HAVUZU, rnd);
    if (sonuc.hata) {
      const dolu = durum.havuz.findIndex((o) => o !== null);
      if (dolu >= 0) durum = birak(durum, dolu);
      continue;
    }
    durum = sonuc.durum;
    Object.values(mevkiSayilari(durum)).forEach((n) => assert.ok(n <= MEVKI_LIMITI));
    const bos = durum.yedekler.indexOf(null);
    const havuzIdx = durum.havuz.findIndex((o) => o !== null);
    durum = bos >= 0 && i % 3 === 0
      ? yerlestir(durum, havuzIdx, { tur: "yedek", index: bos })
      : birak(durum, havuzIdx);
  }
});

test("ayni oyuncu iki kez gelmez", () => {
  const rnd = rastgeleUret(9);
  let durum = bosDurum("4-3-3");
  const gorulen = new Set();
  for (let i = 0; i < 6; i++) {
    const s = oyuncuCek(durum, OYUNCU_HAVUZU, rnd);
    assert.ok(!gorulen.has(s.oyuncu.id));
    gorulen.add(s.oyuncu.id);
    durum = s.durum;
  }
  assert.equal(kadroOyunculari(durum).length, 6);
});

test("havuz doluysa hata doner", () => {
  const durum = { ...doluDurum("4-3-3"), havuz: OYUNCU_HAVUZU.slice(0, 6) };
  const sonuc = oyuncuCek(durum, OYUNCU_HAVUZU, rastgeleUret(1));
  assert.match(sonuc.hata, /^Havuz dolu/);
  assert.equal(sonuc.durum, durum);
});

test("aday yoksa hata doner", () => {
  const durum = doluDurum("4-3-3", ["kl"]);
  const kalecisiz = OYUNCU_HAVUZU.filter((o) => o.mevki !== "KL");
  const sonuc = oyuncuCek(durum, kalecisiz, rastgeleUret(1));
  assert.equal(sonuc.hata, "Uygun oyuncu kalmadı");
  assert.deepEqual(adaylar(durum, kalecisiz), []);
});

test("cekilis kart havuzun ilk bos yerine girer ve sayaci artirir", () => {
  const durum = bosDurum();
  const s = oyuncuCek(durum, OYUNCU_HAVUZU, rastgeleUret(2));
  assert.equal(s.durum.havuz[0], s.oyuncu);
  assert.equal(s.durum.cekilis, 1);
  assert.equal(durum.havuz[0], null);
});

test("kaleci forvete yerlesemez", () => {
  const durum = { ...bosDurum("4-3-3"), havuz: [sahteOyuncu("KL", 9), null, null, null, null, null] };
  assert.equal(yerlestir(durum, 0, { tur: "ilk11", yuvaId: "snt" }), durum);
  assert.deepEqual(uygunYuvalar(durum, durum.havuz[0]), ["kl"]);
});

test("bek stopere yerlesemez", () => {
  const durum = { ...bosDurum("4-3-3"), havuz: [sahteOyuncu("SĞB", 9), null, null, null, null, null] };
  assert.equal(yerlestir(durum, 0, { tur: "ilk11", yuvaId: "stp1" }), durum);
  const yeni = yerlestir(durum, 0, { tur: "ilk11", yuvaId: "sgb" });
  assert.equal(yeni.ilk11.sgb.id, "SĞB-9");
  assert.equal(yeni.havuz[0], null);
});

test("yedege her mevki girer", () => {
  const durum = { ...bosDurum(), havuz: [sahteOyuncu("KL", 9), null, null, null, null, null] };
  const yeni = yerlestir(durum, 0, { tur: "yedek", index: 2 });
  assert.equal(yeni.yedekler[2].id, "KL-9");
});

test("dolu yuvaya koyunca eski kart havuza doner", () => {
  const eski = sahteOyuncu("KL", 8);
  const yeniKaleci = sahteOyuncu("KL", 9);
  const temel = bosDurum();
  const durum = { ...temel, ilk11: { ...temel.ilk11, kl: eski }, havuz: [null, yeniKaleci, null, null, null, null] };
  const sonuc = yerlestir(durum, 1, { tur: "ilk11", yuvaId: "kl" });
  assert.equal(sonuc.ilk11.kl, yeniKaleci);
  assert.equal(sonuc.havuz[1], eski);
});

test("sahadaki kart havuza geri gonderilir, havuz doluysa hata", () => {
  const durum = doluDurum();
  const s = havuzaGonder(durum, { tur: "ilk11", yuvaId: "kl" });
  assert.equal(s.durum.ilk11.kl, null);
  assert.equal(s.durum.havuz[0].mevki, "KL");
  const dolu = { ...durum, havuz: OYUNCU_HAVUZU.slice(10, 16) };
  assert.match(havuzaGonder(dolu, { tur: "ilk11", yuvaId: "kl" }).hata, /^Havuz dolu/);
});

test("takim reytingi", () => {
  const durum = doluDurum();
  assert.equal(takimReytingi(bosDurum()), 0);
  assert.equal(takimReytingi(durum), 80);
  const yedekli = { ...durum, yedekler: [sahteOyuncu("KL", 7, 70), sahteOyuncu("STP", 7, 70), null, null, null, null] };
  assert.equal(takimReytingi(yedekli), 79);
});

test("fonksiyonlar durumu degistirmez", () => {
  const durum = derinDondur({ ...doluDurum("4-3-3", ["kl"]), havuz: [sahteOyuncu("KL", 9), null, null, null, null, null] });
  const rnd = rastgeleUret(4);
  assert.doesNotThrow(() => {
    oyuncuCek(durum, OYUNCU_HAVUZU, rnd);
    yerlestir(durum, 0, { tur: "ilk11", yuvaId: "kl" });
    yerlestir(durum, 0, { tur: "yedek", index: 0 });
    havuzaGonder(durum, { tur: "ilk11", yuvaId: "snt" });
    birak(durum, 0);
    takimReytingi(durum);
  });
});

test("yeni oyun kulup ve dizilis secer, kadro bos", () => {
  const d = yeniOyun(KULUP_LISTESI, 123);
  assert.ok(KULUP_LISTESI.some((k) => k.id === d.kulupId));
  assert.ok(Object.keys(DIZILISLER).includes(d.dizilis));
  assert.equal(Object.keys(d.ilk11).length, 11);
  assert.equal(kadroOyunculari(d).length, 0);
  assert.deepEqual(yeniOyun(KULUP_LISTESI, 123), d);
});

test("65 altı reytingli oyuncular aday olmaz", () => {
  const zayif = sahteOyuncu("KL", 99, 64);
  const sinirda = sahteOyuncu("KL", 98, 65);
  const liste = adaylar(bosDurum(), [zayif, sinirda]);
  assert.deepEqual(liste.map((o) => o.id), [sinirda.id]);
});
