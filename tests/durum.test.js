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
