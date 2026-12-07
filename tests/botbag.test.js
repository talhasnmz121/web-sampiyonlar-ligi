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
function insanlaOyna(tohum) {
  return new Promise((coz, reddet) => {
    let oda = yeniOda("kurucu", { ad: "Ali", kupa: 0 }, tohum);
    let baglanti = null;
    let durum = null;
    let bitti = false;
    const zaman = setTimeout(() => reddet(new Error(`bitmedi: ${oda.asama} tur ${oda.tur}`)), 3000);
    const isle = (olay) => {
      if (bitti) return;
      const sonuc = odaGecis(oda, olay, OYUNCU_HAVUZU);
      oda = sonuc.oda;
      sonuc.gonder.forEach((m) => baglanti.gonder(m));
      if (oda.asama === "kadro") {
        durum = durum || otomatikDoldur(yeniOyun(KULUP_LISTESI, kuraTohumu(oda)), OYUNCU_HAVUZU, rastgeleUret(tohum));
        isle({ tip: "kadroHazir", kadro: kadroMesaji(durum, oda.tur) });
      } else if (oda.asama === "mac") {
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
    }, OYUNCU_HAVUZU, KULUP_LISTESI);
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
