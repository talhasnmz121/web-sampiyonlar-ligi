const test = require("node:test");
const assert = require("node:assert/strict");
const { rastgeleUret } = require("../js/rastgele.js");
const { yeniOyun } = require("../js/durum.js");
const { kadroMesaji } = require("../js/mac.js");
const { otomatikDoldur } = require("../js/otomatik.js");
const { yeniOda, kuraTohumu, odaGecis } = require("../js/oda.js");
const { botBaglantisi } = require("../js/botbag.js");
const { OYUNCU_HAVUZU, KULUP_LISTESI } = require("./yardimci.js");

// İnsan tarafı: her turda otomatik kadro kurar, maçı hemen "izlenmiş" sayar.
function insanlaOyna(tohum, { lig, oyuncular = OYUNCU_HAVUZU, kulupler = KULUP_LISTESI, kadrolar = [] } = {}) {
  return new Promise((coz, reddet) => {
    let oda = yeniOda("kurucu", { ad: "Ali", kupa: 0 }, tohum, lig);
    let baglanti = null;
    let durum = null;
    let bitti = false;
    const zaman = setTimeout(() => reddet(new Error(`bitmedi: ${oda.asama} tur ${oda.tur}`)), 3000);
    const isle = (olay) => {
      if (bitti) return;
      const sonuc = odaGecis(oda, olay, oyuncular);
      oda = sonuc.oda;
      sonuc.gonder.forEach((m) => baglanti.gonder(m));
      if (oda.asama === "kadro") {
        durum = durum || otomatikDoldur(yeniOyun(kulupler, kuraTohumu(oda)), oyuncular, rastgeleUret(tohum));
        isle({ tip: "kadroHazir", kadro: kadroMesaji(durum, oda.tur) });
      } else if (oda.asama === "mac") {
        kadrolar.push(oda.kadrolar[oda.tur][1]);
        isle({ tip: "macGosterildi" });
      } else if (oda.asama === "bitti" || oda.asama === "iptal") {
        bitti = true;
        clearTimeout(zaman);
        baglanti.kapat();
        coz(oda);
      }
    };
    baglanti = botBaglantisi({
      baglandi: () => isle({ tip: "baglandi" }),
      mesaj: (m) => isle({ tip: "mesaj", mesaj: m }),
      koptu: () => isle({ tip: "koptu" }),
      hata: (metin) => reddet(new Error(metin)),
    }, oyuncular, kulupler);
  });
}

test("botBaglantisi ile tam mac bitti asamasina ulasir", async () => {
  for (const tohum of [1, 2, 3]) {
    const oda = await insanlaOyna(tohum);
    assert.equal(oda.asama, "bitti", oda.sebep || "");
    assert.equal(Math.max(...oda.turSkor), 2);
    assert.equal(oda.rakip.ad, "Bot");
  }
});

test("bot odanin ligindeki kulup ve oyuncularla kurar", async () => {
  const { OYUNCULAR } = require("../data/oyuncular.js");
  const { KULUPLER } = require("../data/kulupler.js");
  const turkKulupleri = new Set(KULUPLER.filter((k) => k.ulke === "TUR").map((k) => k.id));
  const kulupOf = new Map(OYUNCULAR.map((o) => [o.id, o.kulupId]));
  const kadrolar = [];
  const oda = await insanlaOyna(9, { lig: "TUR", oyuncular: OYUNCULAR, kulupler: KULUPLER, kadrolar });
  assert.equal(oda.asama, "bitti");
  assert.ok(kadrolar.length >= 2);
  for (const k of kadrolar) {
    assert.ok(turkKulupleri.has(k.kulupId), k.kulupId);
    for (const id of [...Object.values(k.ilk11), ...k.yedekler].filter(Boolean)) {
      assert.ok(turkKulupleri.has(kulupOf.get(id)), id);
    }
  }
});
