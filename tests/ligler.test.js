const test = require("node:test");
const assert = require("node:assert/strict");
const { LIGLER_LISTESI, ligBul, ligKulupleri, ligOyunculari } = require("../js/ligler.js");
const { OYUNCULAR } = require("../data/oyuncular.js");
const { KULUPLER } = require("../data/kulupler.js");
const { DIZILISLER } = require("../js/dizilis.js");
const { EN_DUSUK_REYTING, MEVKI_LIMITI } = require("../js/kura.js");

const kulupler = [
  { id: "liv", ulke: "ENG" }, { id: "ars", ulke: "ENG" }, { id: "fb", ulke: "TUR" },
  { id: "psg", ulke: "FRA" }, { id: "bvb", ulke: "GER" }, { id: "fcp", ulke: "POR" },
];
const oyuncular = kulupler.map((k) => ({ id: `o-${k.id}`, kulupId: k.id }));

test("Tum Ligler her kulubu ve oyuncuyu kapsar", () => {
  assert.equal(ligKulupleri(kulupler, "hepsi").length, 6);
  assert.equal(ligOyunculari(oyuncular, kulupler, "hepsi").length, 6);
});

test("tek ulkeli lig yalniz o ulkenin kulup ve oyuncularini verir", () => {
  assert.deepEqual(ligKulupleri(kulupler, "ENG").map((k) => k.id), ["liv", "ars"]);
  assert.deepEqual(ligOyunculari(oyuncular, kulupler, "TUR").map((o) => o.id), ["o-fb"]);
});

test("Diger Ligler buyuk liglerde olmayan ulkeleri toplar", () => {
  assert.deepEqual(ligKulupleri(kulupler, "diger").map((k) => k.id), ["fcp"]);
});

test("bilinmeyen ya da bozuk lig kimligi Tum Ligler sayilir", () => {
  assert.equal(ligBul("yok").id, "hepsi");
  assert.equal(ligBul(undefined).id, "hepsi");
  assert.equal(ligBul("__proto__").id, "hepsi");
  assert.equal(ligKulupleri(kulupler, "yok").length, 6);
});

test("gercek veride her lig her dizilisi kurmaya yeter", () => {
  for (const lig of LIGLER_LISTESI) {
    assert.ok(ligKulupleri(KULUPLER, lig.id).length > 0, lig.ad);
    const havuz = ligOyunculari(OYUNCULAR, KULUPLER, lig.id).filter((o) => o.reyting >= EN_DUSUK_REYTING);
    for (const [ad, yuvalar] of Object.entries(DIZILISLER)) {
      const gereken = {};
      for (const y of yuvalar) gereken[y.mevki] = (gereken[y.mevki] || 0) + 1;
      for (const [mevki, adet] of Object.entries(gereken)) {
        const var_ = havuz.filter((o) => o.mevki === mevki).length;
        assert.ok(var_ >= Math.min(adet, MEVKI_LIMITI), `${lig.ad} ${ad} ${mevki}: ${var_}/${adet}`);
      }
    }
  }
});

test("Ligue 1 kendi ligi, Diger Ligler'e girmez", () => {
  assert.deepEqual(ligKulupleri(kulupler, "FRA").map((k) => k.id), ["psg"]);
});
