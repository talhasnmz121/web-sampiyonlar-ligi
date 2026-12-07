const test = require("node:test");
const assert = require("node:assert/strict");
const { rastgeleUret } = require("../js/rastgele.js");
const { yeniOyun } = require("../js/durum.js");
const { oyuncuCek, yerlestir, ilk11TamamMi, mevkiSayilari, uygunYuvalar } = require("../js/kura.js");
const { kadroMesaji, kadroGecerliMi } = require("../js/mac.js");
const { otomatikDoldur, botGelistir } = require("../js/otomatik.js");
const { OYUNCU_HAVUZU, KULUP_LISTESI, derinDondur } = require("./yardimci.js");

function gecerliKadroMu(d) {
  return ilk11TamamMi(d)
    && kadroGecerliMi(kadroMesaji(d, 1), OYUNCU_HAVUZU)
    && Object.values(mevkiSayilari(d)).every((n) => n <= 3);
}

function ilk11Ortalamasi(d) {
  const liste = Object.values(d.ilk11).filter(Boolean);
  return liste.reduce((s, o) => s + o.reyting, 0) / liste.length;
}

test("otomatikDoldur bos durumdan gecerli 11 kurar", () => {
  for (let tohum = 1; tohum <= 40; tohum++) {
    const d = otomatikDoldur(yeniOyun(KULUP_LISTESI, tohum), OYUNCU_HAVUZU, rastgeleUret(tohum));
    assert.ok(gecerliKadroMu(d), `tohum ${tohum}`);
  }
});

test("otomatikDoldur havuzdaki kartlari kullanir ve kismi kadroyu tamamlar", () => {
  const rnd = rastgeleUret(5);
  let d = yeniOyun(KULUP_LISTESI, 5);
  for (let i = 0; i < 4; i++) d = oyuncuCek(d, OYUNCU_HAVUZU, rnd).durum;
  const ilkKart = d.havuz[0];
  d = yerlestir(d, 1, { tur: "ilk11", yuvaId: uygunYuvalar(d, d.havuz[1])[0] });
  const sonuc = otomatikDoldur(d, OYUNCU_HAVUZU, rnd);
  assert.ok(gecerliKadroMu(sonuc));
  assert.ok(Object.values(sonuc.ilk11).some((o) => o && o.id === ilkKart.id));
});

test("otomatikDoldur limit yedekte dolmussa yedekten sahaya alir", () => {
  // Kalecinin limiti yedekte doluyken kale boş: yine de geçerli 11 kurulmalı.
  let d = yeniOyun(KULUP_LISTESI, 9);
  const kaleciler = OYUNCU_HAVUZU.filter((o) => o.mevki === "KL").slice(0, 3);
  d = { ...d, yedekler: [...kaleciler, null, null, null] };
  const sonuc = otomatikDoldur(d, OYUNCU_HAVUZU, rastgeleUret(9));
  assert.ok(gecerliKadroMu(sonuc));
});

test("botGelistir 11 ortalamasini dusurmez ve havuzu bosaltir", () => {
  for (let tohum = 1; tohum <= 20; tohum++) {
    const rnd = rastgeleUret(tohum);
    const d = otomatikDoldur(yeniOyun(KULUP_LISTESI, tohum), OYUNCU_HAVUZU, rnd);
    const g = botGelistir(d, OYUNCU_HAVUZU, rnd, 3);
    assert.ok(gecerliKadroMu(g), `tohum ${tohum}`);
    assert.ok(ilk11Ortalamasi(g) >= ilk11Ortalamasi(d));
    assert.ok(g.havuz.every((o) => o === null));
  }
});

test("girdi durumu degismez", () => {
  const d = derinDondur(yeniOyun(KULUP_LISTESI, 3));
  const dolu = otomatikDoldur(d, OYUNCU_HAVUZU, rastgeleUret(3));
  derinDondur(dolu);
  assert.doesNotThrow(() => botGelistir(dolu, OYUNCU_HAVUZU, rastgeleUret(4), 3));
  assert.ok(Object.values(d.ilk11).every((o) => o === null));
});

// Tam 11 kurup bir yuvayı boşaltır: 2-3. tur açığını taklit eder.
const CESITLI_HAVUZ = OYUNCU_HAVUZU.map((o, i) => ({ ...o, reyting: 65 + ((i * 7) % 35) }));

function biriCikmisKadro(tohum, havuz = OYUNCU_HAVUZU) {
  const tam = otomatikDoldur(yeniOyun(KULUP_LISTESI, tohum), havuz, rastgeleUret(tohum));
  const yuva = Object.keys(tam.ilk11).find((id) => tam.ilk11[id].mevki !== "KL");
  return { durum: { ...tam, ilk11: { ...tam.ilk11, [yuva]: null }, havuz: tam.havuz.map(() => null) }, yuva, cikan: tam.ilk11[yuva] };
}

test("zayifCekim: bos yuvaya once yedekteki uygun oyuncu gecer, cekim yapilmaz", () => {
  const { durum, yuva, cikan } = biriCikmisKadro(12);
  const sahip = new Set(Object.values(durum.ilk11).filter(Boolean).map((o) => o.id));
  const yedek = OYUNCU_HAVUZU.find((o) => o.mevki === cikan.mevki && o.id !== cikan.id && !sahip.has(o.id));
  const d = { ...durum, yedekler: [yedek, null, null, null, null, null] };
  const sonuc = otomatikDoldur(d, OYUNCU_HAVUZU, rastgeleUret(1), { zayifCekim: true });
  assert.equal(sonuc.ilk11[yuva].id, yedek.id);
  assert.equal(sonuc.cekilis, d.cekilis);
  assert.ok(gecerliKadroMu(sonuc));
});

test("zayifCekim: sahip kart yoksa en dusuk reytingli aday cekilir", () => {
  for (let tohum = 13; tohum < 23; tohum++) {
    const { durum, yuva, cikan } = biriCikmisKadro(tohum, CESITLI_HAVUZ);
    const sonuc = otomatikDoldur(durum, CESITLI_HAVUZ, rastgeleUret(tohum), { zayifCekim: true });
    const sahip = new Set(Object.values(durum.ilk11).filter(Boolean).map((o) => o.id));
    const adaylar = CESITLI_HAVUZ.filter((o) => o.mevki === cikan.mevki && !sahip.has(o.id));
    assert.equal(sonuc.ilk11[yuva].reyting, Math.min(...adaylar.map((o) => o.reyting)), `tohum ${tohum}`);
  }
});
