const test = require("node:test");
const assert = require("node:assert/strict");
const { yeniOyun, kaydet, yukle, KAYIT_ANAHTARI } = require("../js/durum.js");
const { KULUP_LISTESI } = require("./yardimci.js");

function sahteDepo(baslangic = {}) {
  const veri = { ...baslangic };
  return { getItem: (k) => (k in veri ? veri[k] : null), setItem: (k, v) => { veri[k] = String(v); }, veri };
}

test("kaydet sonra yukle ayni durum", () => {
  const depo = sahteDepo();
  const durum = yeniOyun(KULUP_LISTESI, 5);
  kaydet(durum, depo);
  assert.equal(KAYIT_ANAHTARI, "wsl_kayit");
  assert.deepEqual(yukle(depo), durum);
});

test("bozuk kayit null doner", () => {
  assert.equal(yukle(sahteDepo({ wsl_kayit: "{" })), null);
  assert.equal(yukle(sahteDepo({ wsl_kayit: JSON.stringify({ surum: 0 }) })), null);
  assert.equal(yukle(sahteDepo({ wsl_kayit: JSON.stringify({ surum: 1, ilk11: {} }) })), null);
  assert.equal(yukle(sahteDepo()), null);
});

test("depo hata atarsa kaydet ve yukle cokmez", () => {
  const bozukDepo = { getItem: () => { throw new Error("yasak"); }, setItem: () => { throw new Error("dolu"); } };
  assert.doesNotThrow(() => kaydet(yeniOyun(KULUP_LISTESI, 1), bozukDepo));
  assert.equal(yukle(bozukDepo), null);
});

test("bozuk oyuncu girdisi olan kayit null doner", () => {
  const depo = sahteDepo();
  const d = yeniOyun(KULUP_LISTESI, 3);
  for (const bozuk of [1, { id: "x" }, { id: "x", mevki: "XX", reyting: 70, ozellikler: [] }]) {
    depo.setItem(KAYIT_ANAHTARI, JSON.stringify({ ...d, havuz: [bozuk, null, null, null, null, null] }));
    assert.equal(yukle(depo), null);
  }
  const yuvaId = Object.keys(d.ilk11)[0];
  depo.setItem(KAYIT_ANAHTARI, JSON.stringify({ ...d, ilk11: { ...d.ilk11, [yuvaId]: { id: "y" } } }));
  assert.equal(yukle(depo), null);
});

test("gecerli oyuncu girdisi olan kayit yuklenir", () => {
  const depo = sahteDepo();
  const d = yeniOyun(KULUP_LISTESI, 3);
  const oyuncu = { id: "p1", ad: "A", kisaAd: "A", mevki: "KL", reyting: 70, ozellikler: [["DAL", 70]], kulupId: "k" };
  const kayit = { ...d, havuz: [oyuncu, null, null, null, null, null] };
  depo.setItem(KAYIT_ANAHTARI, JSON.stringify(kayit));
  assert.deepEqual(yukle(depo), kayit);
});
