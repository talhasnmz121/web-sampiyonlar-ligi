"use strict";
// Bota karşı oyun: ağ bağlantısıyla aynı arayüz ({gonder, kapat}), ama rakip bellekteki bir bottur.
// Bot, oda.js'te katılan rolünde oynar; böylece bot maçı gerçek oda akışının aynısıdır.
const BOT_BAG = typeof module !== "undefined"
  ? {
    ...require("./oda.js"), ...require("./otomatik.js"), ...require("./durum.js"),
    ...require("./mac.js"), ...require("./rastgele.js"), ...require("./ligler.js"),
  }
  : {
    yeniOda, odaGecis, kuraTohumu, otomatikDoldur, botGelistir, yeniOyun, kadroMesaji, rastgeleUret,
    ligKulupleri, ligOyunculari,
  };

const BOT_ADI = "Bot";
const BOT_EK_CEKIM = 3;
const BOT_TUR_CARPANI = 7919;

function botBaglantisi(olaylar, oyuncular, kulupler) {
  let bot = BOT_BAG.yeniOda("katilan", { ad: BOT_ADI, kupa: 0 }, 0);
  let durum = null;
  let kapali = false;

  const insanaIlet = (m) => setTimeout(() => { if (!kapali) olaylar.mesaj(m); }, 0);

  const isle = (olay) => {
    const sonuc = BOT_BAG.odaGecis(bot, olay, oyuncular);
    bot = sonuc.oda;
    sonuc.gonder.forEach(insanaIlet);
  };

  // Bot beklemez: kadro aşamasında hemen kurar, maçı hemen izlenmiş sayar.
  const ilerle = () => {
    for (let adim = 0; adim < 6; adim++) {
      if (bot.asama === "kadro") {
        // Bot, insanın seçtiği ligin (odanın ligi) kulüp ve oyuncularıyla kurar.
        const rnd = BOT_BAG.rastgeleUret(BOT_BAG.kuraTohumu(bot) + bot.tur * BOT_TUR_CARPANI);
        const ligKulup = BOT_BAG.ligKulupleri(kulupler, bot.lig);
        const ligOyuncu = BOT_BAG.ligOyunculari(oyuncular, kulupler, bot.lig);
        durum = bot.tur === 1 || !durum
          ? BOT_BAG.otomatikDoldur(BOT_BAG.yeniOyun(ligKulup, BOT_BAG.kuraTohumu(bot)), ligOyuncu, rnd)
          : BOT_BAG.botGelistir(durum, ligOyuncu, rnd, BOT_EK_CEKIM);
        isle({ tip: "kadroHazir", kadro: BOT_BAG.kadroMesaji(durum, bot.tur) });
      } else if (bot.asama === "mac") {
        isle({ tip: "macGosterildi" });
      } else {
        return;
      }
    }
  };

  setTimeout(() => {
    if (kapali) return;
    olaylar.baglandi();
    isle({ tip: "baglandi" });
  }, 0);

  return {
    gonder(m) {
      setTimeout(() => {
        if (kapali) return;
        isle({ tip: "mesaj", mesaj: m });
        ilerle();
      }, 0);
    },
    kapat() {
      kapali = true;
    },
  };
}

if (typeof module !== "undefined") module.exports = { botBaglantisi };
