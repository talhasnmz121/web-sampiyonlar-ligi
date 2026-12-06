// Dizilişler: her yuvanın kimliği, mevkisi ve sahadaki yeri (x, y yüzde; y=90 kaleci tarafı).
const DIZILIS_RASTGELE = typeof module !== "undefined" ? require("./rastgele.js") : { rastgeleSec };

const DY = { KL: 90, DEF: 72, DOS: 58, OS: 48, KANAT_BEK: 50, OOS: 36, KANAT: 24, SNT: 16 };

function dizilisYuvasi(id, mevki, x, y) {
  return Object.freeze({ id, mevki, x, y });
}

const DORTLU_DEFANS = [
  dizilisYuvasi("slb", "SLB", 12, DY.DEF), dizilisYuvasi("stp1", "STP", 37, DY.DEF + 3),
  dizilisYuvasi("stp2", "STP", 63, DY.DEF + 3), dizilisYuvasi("sgb", "SĞB", 88, DY.DEF),
];
const UCLU_DEFANS = [dizilisYuvasi("stp1", "STP", 25, DY.DEF + 2), dizilisYuvasi("stp2", "STP", 50, DY.DEF + 4), dizilisYuvasi("stp3", "STP", 75, DY.DEF + 2)];
const KALECI = dizilisYuvasi("kl", "KL", 50, DY.KL);

const DIZILISLER = Object.freeze({
  "4-3-3": [KALECI, ...DORTLU_DEFANS,
    dizilisYuvasi("os1", "OS", 28, DY.OS), dizilisYuvasi("dos", "DOS", 50, DY.DOS), dizilisYuvasi("os2", "OS", 72, DY.OS),
    dizilisYuvasi("slk", "SLK", 15, DY.KANAT), dizilisYuvasi("snt", "SNT", 50, DY.SNT), dizilisYuvasi("sgk", "SĞK", 85, DY.KANAT)],
  "4-4-2": [KALECI, ...DORTLU_DEFANS,
    dizilisYuvasi("slk", "SLK", 12, DY.OS - 4), dizilisYuvasi("os1", "OS", 37, DY.OS), dizilisYuvasi("os2", "OS", 63, DY.OS),
    dizilisYuvasi("sgk", "SĞK", 88, DY.OS - 4), dizilisYuvasi("snt1", "SNT", 37, DY.SNT + 2), dizilisYuvasi("snt2", "SNT", 63, DY.SNT + 2)],
  "4-2-3-1": [KALECI, ...DORTLU_DEFANS,
    dizilisYuvasi("dos1", "DOS", 37, DY.DOS), dizilisYuvasi("dos2", "DOS", 63, DY.DOS),
    dizilisYuvasi("slk", "SLK", 15, DY.OOS - 4), dizilisYuvasi("oos", "OOS", 50, DY.OOS), dizilisYuvasi("sgk", "SĞK", 85, DY.OOS - 4),
    dizilisYuvasi("snt", "SNT", 50, DY.SNT)],
  "3-5-2": [KALECI, ...UCLU_DEFANS,
    dizilisYuvasi("slb", "SLB", 10, DY.KANAT_BEK), dizilisYuvasi("dos", "DOS", 50, DY.DOS), dizilisYuvasi("os", "OS", 30, DY.OS - 4),
    dizilisYuvasi("oos", "OOS", 70, DY.OOS + 4), dizilisYuvasi("sgb", "SĞB", 90, DY.KANAT_BEK),
    dizilisYuvasi("snt1", "SNT", 37, DY.SNT + 2), dizilisYuvasi("snt2", "SNT", 63, DY.SNT + 2)],
  "3-4-3": [KALECI, ...UCLU_DEFANS,
    dizilisYuvasi("slb", "SLB", 10, DY.KANAT_BEK), dizilisYuvasi("os1", "OS", 37, DY.OS), dizilisYuvasi("os2", "OS", 63, DY.OS),
    dizilisYuvasi("sgb", "SĞB", 90, DY.KANAT_BEK),
    dizilisYuvasi("slk", "SLK", 18, DY.KANAT), dizilisYuvasi("snt", "SNT", 50, DY.SNT), dizilisYuvasi("sgk", "SĞK", 82, DY.KANAT)],
  "5-3-2": [KALECI,
    dizilisYuvasi("slb", "SLB", 8, DY.DEF - 6), dizilisYuvasi("stp1", "STP", 28, DY.DEF + 2), dizilisYuvasi("stp2", "STP", 50, DY.DEF + 4),
    dizilisYuvasi("stp3", "STP", 72, DY.DEF + 2), dizilisYuvasi("sgb", "SĞB", 92, DY.DEF - 6),
    dizilisYuvasi("os1", "OS", 28, DY.OS), dizilisYuvasi("dos", "DOS", 50, DY.DOS), dizilisYuvasi("os2", "OS", 72, DY.OS),
    dizilisYuvasi("snt1", "SNT", 37, DY.SNT + 2), dizilisYuvasi("snt2", "SNT", 63, DY.SNT + 2)],
});

function dizilisCek(rnd) {
  return DIZILIS_RASTGELE.rastgeleSec(Object.keys(DIZILISLER), rnd);
}

if (typeof module !== "undefined") module.exports = { DIZILISLER, dizilisCek };
