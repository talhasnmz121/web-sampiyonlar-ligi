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
