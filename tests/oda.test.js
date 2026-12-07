const test = require("node:test");
const assert = require("node:assert/strict");
const { rastgeleUret } = require("../js/rastgele.js");
const { yeniOyun } = require("../js/durum.js");
const { kadroMesaji } = require("../js/mac.js");
const { otomatikDoldur, botGelistir } = require("../js/otomatik.js");
const { PROTOKOL_SURUMU, odaKodUret, yeniOda, benimIndeks, kuraTohumu, odaGecis } = require("../js/oda.js");
const { OYUNCU_HAVUZU, KULUP_LISTESI } = require("./yardimci.js");

// İki odayı birbirine bağlayan test pompası: bir tarafın gönderdiği, diğerine "mesaj" olayı olur.
function eslesme(tohum = 77) {
  const taraflar = [
    { oda: yeniOda("kurucu", { ad: "Ali", kupa: 100 }, tohum), kutu: [] },
    { oda: yeniOda("katilan", { ad: "Can", kupa: 50 }, 0), kutu: [] },
  ];
  const isle = (i, olay) => {
    const { oda, gonder } = odaGecis(taraflar[i].oda, olay, OYUNCU_HAVUZU);
    taraflar[i].oda = oda;
    taraflar[1 - i].kutu.push(...gonder);
  };
  const pompala = () => {
    while (taraflar.some((t) => t.kutu.length)) {
      for (const i of [0, 1]) {
        while (taraflar[i].kutu.length) isle(i, { tip: "mesaj", mesaj: taraflar[i].kutu.shift() });
      }
    }
  };
  return { taraflar, isle, pompala };
}

function baglan(e) {
  e.isle(0, { tip: "baglandi" });
  e.isle(1, { tip: "baglandi" });
  e.pompala();
}

// Her taraf kendi kura tohumuyla kadro kurar; sonraki turlarda bot gibi 3 kart ekler.
function kadroKur(oda, onceki) {
  const rnd = rastgeleUret(kuraTohumu(oda) + oda.tur);
  return onceki
    ? botGelistir(onceki, OYUNCU_HAVUZU, rnd, 3)
    : otomatikDoldur(yeniOyun(KULUP_LISTESI, kuraTohumu(oda)), OYUNCU_HAVUZU, rnd);
}

function macOynat(e) {
  const durumlar = [null, null];
  for (let adim = 0; adim < 3; adim++) {
    if (e.taraflar[0].oda.asama !== "kadro") break;
    for (const i of [0, 1]) {
      durumlar[i] = kadroKur(e.taraflar[i].oda, durumlar[i]);
      e.isle(i, { tip: "kadroHazir", kadro: kadroMesaji(durumlar[i], e.taraflar[i].oda.tur) });
    }
    e.pompala();
    for (const i of [0, 1]) e.isle(i, { tip: "macGosterildi" });
    e.pompala();
  }
}

test("oda kodu 5 harf ve karismayan harflerden", () => {
  const rnd = rastgeleUret(1);
  for (let i = 0; i < 50; i++) assert.match(odaKodUret(rnd), /^[ABCDEFGHJKMNPQRSTUVWXYZ]{5}$/);
});

test("merhaba sonrasi iki taraf ayni tohumla kadro asamasina gecer", () => {
  const e = eslesme();
  baglan(e);
  const [a, b] = e.taraflar.map((t) => t.oda);
  assert.equal(a.asama, "kadro");
  assert.equal(b.asama, "kadro");
  assert.equal(a.odaTohumu, b.odaTohumu);
  assert.equal(a.tur, 1);
  assert.deepEqual(a.rakip, { ad: "Can", kupa: 50 });
  assert.deepEqual(b.rakip, { ad: "Ali", kupa: 100 });
  assert.equal(benimIndeks(a), 0);
  assert.equal(benimIndeks(b), 1);
  assert.notEqual(kuraTohumu(a), kuraTohumu(b));
});

test("iki taraf ayni sonucu gorur ve 2 tur alan kazanir", () => {
  for (const tohum of [3, 11, 77, 1234]) {
    const e = eslesme(tohum);
    baglan(e);
    macOynat(e);
    const [a, b] = e.taraflar.map((t) => t.oda);
    assert.deepEqual(a.sonuclar, b.sonuclar);
    assert.deepEqual(a.turSkor, b.turSkor);
    assert.equal(a.asama, "bitti", `tohum ${tohum}`);
    assert.equal(b.asama, "bitti");
    assert.equal(Math.max(...a.turSkor), 2);
    assert.equal(a.kazanan, a.turSkor[0] === 2 ? 0 : 1);
    assert.equal(a.kazanan, b.kazanan);
    assert.ok(a.sonuclar.length >= 2 && a.sonuclar.length <= 3);
  }
});

test("surum uyusmazsa iptal", () => {
  const a = yeniOda("kurucu", { ad: "Ali", kupa: 0 }, 5);
  const mesaj = { tip: "merhaba", surum: PROTOKOL_SURUMU + 1, ad: "X", kupa: 0 };
  const { oda } = odaGecis(a, { tip: "mesaj", mesaj }, OYUNCU_HAVUZU);
  assert.equal(oda.asama, "iptal");
  assert.ok(oda.sebep);
});

test("gecersiz rakip kadrosu iptal eder", () => {
  const e = eslesme();
  baglan(e);
  const msj = kadroMesaji(kadroKur(e.taraflar[1].oda, null), 1);
  const bozuk = { ...msj, ilk11: { ...msj.ilk11, kl: "YOK" } };
  e.isle(0, { tip: "mesaj", mesaj: { tip: "kadro", surum: PROTOKOL_SURUMU, kadro: bozuk } });
  assert.equal(e.taraflar[0].oda.asama, "iptal");
  assert.match(e.taraflar[0].oda.sebep, /kadro/i);
});

test("sonuc uyusmazsa iptal", () => {
  const e = eslesme();
  baglan(e);
  const kurucuKadro = kadroMesaji(kadroKur(e.taraflar[0].oda, null), 1);
  const katilanKadro = kadroMesaji(kadroKur(e.taraflar[1].oda, null), 1);
  e.isle(1, { tip: "kadroHazir", kadro: katilanKadro });
  e.isle(1, { tip: "mesaj", mesaj: { tip: "kadro", surum: PROTOKOL_SURUMU, kadro: kurucuKadro } });
  e.isle(1, { tip: "mesaj", mesaj: { tip: "sonuc", surum: PROTOKOL_SURUMU, tur: 1, skor: [9, 9], penalti: null } });
  assert.equal(e.taraflar[1].oda.asama, "iptal");
  assert.match(e.taraflar[1].oda.sebep, /senkron/i);
});

test("kopunca kalan kazanir, beklerken kopunca iptal", () => {
  const e = eslesme();
  baglan(e);
  const { oda } = odaGecis(e.taraflar[1].oda, { tip: "koptu" }, OYUNCU_HAVUZU);
  assert.equal(oda.asama, "bitti");
  assert.equal(oda.kazanan, 1);
  assert.ok(oda.sebep);
  const bekleyen = odaGecis(yeniOda("kurucu", { ad: "A", kupa: 0 }, 1), { tip: "koptu" }, OYUNCU_HAVUZU).oda;
  assert.equal(bekleyen.asama, "iptal");
  const ayril = { tip: "mesaj", mesaj: { tip: "ayril", surum: PROTOKOL_SURUMU } };
  assert.equal(odaGecis(e.taraflar[0].oda, ayril, OYUNCU_HAVUZU).oda.kazanan, 0);
});

test("bitmis mac kopunca degismez", () => {
  const e = eslesme();
  baglan(e);
  macOynat(e);
  const once = e.taraflar[0].oda;
  assert.deepEqual(odaGecis(once, { tip: "koptu" }, OYUNCU_HAVUZU).oda, once);
});

test("tekrar yeni macNo ile yeniden baslar", () => {
  const e = eslesme();
  baglan(e);
  macOynat(e);
  e.isle(0, { tip: "tekrar", tohum: 999 });
  e.pompala();
  for (const t of e.taraflar) {
    assert.equal(t.oda.asama, "kadro");
    assert.equal(t.oda.macNo, 2);
    assert.equal(t.oda.tur, 1);
    assert.deepEqual(t.oda.turSkor, [0, 0]);
    assert.deepEqual(t.oda.sonuclar, []);
  }
  macOynat(e);
  assert.equal(e.taraflar[1].oda.asama, "bitti");
});

test("bozuk mesaj cokertmez", () => {
  const a = yeniOda("kurucu", { ad: "Ali", kupa: 0 }, 5);
  const bozuklar = [null, 5, "x", [], { tip: "bilinmeyen", surum: PROTOKOL_SURUMU }, { tip: "kadro" },
    { tip: "kadro", surum: PROTOKOL_SURUMU, kadro: null }, { tip: "sonuc", surum: PROTOKOL_SURUMU, tur: "a" }];
  for (const mesaj of bozuklar) {
    assert.doesNotThrow(() => odaGecis(a, { tip: "mesaj", mesaj }, OYUNCU_HAVUZU));
  }
  const kotu = { tip: "merhaba", surum: PROTOKOL_SURUMU, ad: { x: 1 }, kupa: -5 };
  const oda = odaGecis(a, { tip: "mesaj", mesaj: kotu }, OYUNCU_HAVUZU).oda;
  assert.equal(typeof oda.rakip.ad, "string");
  assert.equal(oda.rakip.kupa, 0);
});

test("rakip sonraki tur kadrosunu ben maci izlerken gonderirse kaybolmaz", () => {
  const e = eslesme(21);
  baglan(e);
  const durumlar = [0, 1].map((i) => kadroKur(e.taraflar[i].oda, null));
  for (const i of [0, 1]) e.isle(i, { tip: "kadroHazir", kadro: kadroMesaji(durumlar[i], 1) });
  e.pompala();
  // Katılan maçı hemen geçip 2. tur kadrosunu yollar; kurucu hâlâ "mac" aşamasında.
  e.isle(1, { tip: "macGosterildi" });
  const ikinci = kadroKur(e.taraflar[1].oda, durumlar[1]);
  e.isle(1, { tip: "kadroHazir", kadro: kadroMesaji(ikinci, 2) });
  e.pompala();
  assert.equal(e.taraflar[0].oda.asama, "mac");
  e.isle(0, { tip: "macGosterildi" });
  e.isle(0, { tip: "kadroHazir", kadro: kadroMesaji(kadroKur(e.taraflar[0].oda, durumlar[0]), 2) });
  e.pompala();
  assert.equal(e.taraflar[0].oda.sonuclar.length, 2);
  assert.deepEqual(e.taraflar[0].oda.sonuclar, e.taraflar[1].oda.sonuclar);
});

// Son turu yalnız kurucu izler; katılan hâlâ maç ekranındadır.
function sonTuraKadarOyna(e) {
  const durumlar = [null, null];
  for (let adim = 0; adim < 3; adim++) {
    for (const i of [0, 1]) {
      durumlar[i] = kadroKur(e.taraflar[i].oda, durumlar[i]);
      e.isle(i, { tip: "kadroHazir", kadro: kadroMesaji(durumlar[i], e.taraflar[i].oda.tur) });
    }
    e.pompala();
    e.isle(0, { tip: "macGosterildi" });
    if (e.taraflar[0].oda.asama === "bitti") return;
    e.isle(1, { tip: "macGosterildi" });
    e.pompala();
  }
}

test("katilan son maci izlerken rovans baslamaz, izleyince baslar", () => {
  const e = eslesme(33);
  baglan(e);
  sonTuraKadarOyna(e);
  assert.equal(e.taraflar[0].oda.asama, "bitti");
  assert.equal(e.taraflar[1].oda.asama, "mac");
  e.isle(0, { tip: "tekrar", tohum: 5 });
  e.pompala();
  assert.equal(e.taraflar[0].oda.asama, "bitti");
  assert.equal(e.taraflar[1].oda.asama, "mac");
  assert.equal(e.taraflar[1].oda.macNo, 1);
  e.isle(1, { tip: "macGosterildi" });
  e.pompala();
  assert.equal(e.taraflar[1].oda.asama, "bitti");
  e.isle(0, { tip: "tekrar", tohum: 5 });
  e.pompala();
  for (const t of e.taraflar) assert.equal(t.oda.macNo, 2);
});

test("basla mesaji mac sirasinda gelirse yok sayilir", () => {
  const e = eslesme(34);
  baglan(e);
  sonTuraKadarOyna(e);
  const once = e.taraflar[1].oda;
  const basla = { tip: "mesaj", mesaj: { tip: "basla", surum: PROTOKOL_SURUMU, tohum: 9, macNo: 2 } };
  assert.equal(odaGecis(once, basla, OYUNCU_HAVUZU).oda.asama, "mac");
});

test("iptal karsi tarafa bildirilir", () => {
  const e = eslesme();
  baglan(e);
  const msj = kadroMesaji(kadroKur(e.taraflar[1].oda, null), 1);
  const bozuk = { ...msj, ilk11: { ...msj.ilk11, kl: "YOK" } };
  e.isle(0, { tip: "mesaj", mesaj: { tip: "kadro", surum: PROTOKOL_SURUMU, kadro: bozuk } });
  e.pompala();
  assert.equal(e.taraflar[1].oda.asama, "iptal");
  assert.match(e.taraflar[1].oda.sebep, /rakip/i);
});

test("oyun verisi farkliysa iptal", () => {
  const a = yeniOda("kurucu", { ad: "Ali", kupa: 0, veri: "aaa" }, 5);
  const mesaj = { tip: "merhaba", surum: PROTOKOL_SURUMU, ad: "X", kupa: 0, veri: "bbb" };
  const { oda } = odaGecis(a, { tip: "mesaj", mesaj }, OYUNCU_HAVUZU);
  assert.equal(oda.asama, "iptal");
  assert.match(oda.sebep, /veri/i);
});

test("kendi kadrom gecersizse gonderilmez, mac iptal edilir", () => {
  const e = eslesme();
  baglan(e);
  const msj = kadroMesaji(kadroKur(e.taraflar[0].oda, null), 1);
  const bozuk = { ...msj, ilk11: { ...msj.ilk11, kl: null } };
  const { oda, gonder } = odaGecis(e.taraflar[0].oda, { tip: "kadroHazir", kadro: bozuk }, OYUNCU_HAVUZU);
  assert.equal(oda.asama, "iptal");
  assert.ok(gonder.every((m) => m.tip !== "kadro"));
  assert.ok(gonder.some((m) => m.tip === "iptal"));
});

test("kurucunun ligi basla mesajiyla katilana gecer ve rovansta korunur", () => {
  const e = eslesme();
  e.taraflar[0].oda = yeniOda("kurucu", { ad: "Ali", kupa: 100 }, 77, "TUR");
  baglan(e);
  assert.equal(e.taraflar[1].oda.lig, "TUR");
  macOynat(e);
  e.isle(0, { tip: "tekrar", tohum: 5 });
  e.pompala();
  assert.equal(e.taraflar[1].oda.macNo, 2);
  assert.equal(e.taraflar[1].oda.lig, "TUR");
});

test("lig belirtilmezse ya da bozuksa Tum Ligler", () => {
  assert.equal(yeniOda("kurucu", { ad: "Ali", kupa: 0 }, 1).lig, "hepsi");
  const e = eslesme();
  baglan(e);
  assert.equal(e.taraflar[1].oda.lig, "hepsi");
  const bozuk = odaGecis(yeniOda("katilan", { ad: "Can", kupa: 0 }, 0),
    { tip: "mesaj", mesaj: { tip: "basla", surum: PROTOKOL_SURUMU, tohum: 3, macNo: 1, lig: { kotu: 1 } } }, OYUNCU_HAVUZU);
  assert.equal(bozuk.oda.lig, "hepsi");
});
