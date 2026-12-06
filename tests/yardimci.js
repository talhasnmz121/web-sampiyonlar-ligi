// Testler için sentetik veri: her mevkiden 6 oyuncu (60 kişi), 3 kulüp.
const MEVKILER = ["KL", "SĞB", "STP", "SLB", "DOS", "OS", "OOS", "SĞK", "SLK", "SNT"];

function sahteOyuncu(mevki, i, reyting = 80) {
  return {
    id: `${mevki}-${i}`, ad: `${mevki} Oyuncu ${i}`, kisaAd: `O${i}`, mevki, uyruk: "tr",
    kulupId: "k1", reyting, ozellikler: [["HIZ", 80], ["ŞUT", 80], ["PAS", 80], ["DRİ", 80], ["DEF", 80], ["FİZ", 80]],
    foto: null,
  };
}

const OYUNCU_HAVUZU = MEVKILER.flatMap((m) => [0, 1, 2, 3, 4, 5].map((i) => sahteOyuncu(m, i)));

const KULUP_LISTESI = [1, 2, 3].map((i) => ({
  id: `k${i}`, ad: `Kulüp ${i}`, ulke: "TUR", katsayi: 50 + i, guc: 75,
  logo: null, hoca: { ad: `Hoca ${i}`, foto: null },
}));

function derinDondur(nesne) {
  if (nesne && typeof nesne === "object" && !Object.isFrozen(nesne)) {
    Object.values(nesne).forEach(derinDondur);
    Object.freeze(nesne);
  }
  return nesne;
}

module.exports = { MEVKILER, sahteOyuncu, OYUNCU_HAVUZU, KULUP_LISTESI, derinDondur };
