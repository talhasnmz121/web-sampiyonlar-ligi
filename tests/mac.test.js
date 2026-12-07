const test = require("node:test");
const assert = require("node:assert/strict");
const { DIZILISLER } = require("../js/dizilis.js");
const { turet, kadroMesaji, kadroKur, kadroGecerliMi, kimya, takimGucu, macOyna } = require("../js/mac.js");
const { sahteOyuncu, OYUNCU_HAVUZU, derinDondur } = require("./yardimci.js");

// Diziliş yuvalarını sırayla sentetik oyuncularla dolduran durum.
function doluDurum(dizilis = "4-3-3", reyting = 80, onek = "a") {
  const sayac = {};
  const ilk11 = {};
  for (const y of DIZILISLER[dizilis]) {
    sayac[y.mevki] = (sayac[y.mevki] || 0) + 1;
    ilk11[y.id] = sahteOyuncu(y.mevki, `${onek}${sayac[y.mevki]}`, reyting);
  }
  return { dizilis, kulupId: "k1", ilk11, yedekler: Array(6).fill(null), havuz: Array(6).fill(null) };
}

// Kimlikleri OYUNCU_HAVUZU'nda olan geçerli bir kadro.
function havuzDurumu(dizilis = "4-3-3") {
  const sayac = {};
  const ilk11 = {};
  for (const y of DIZILISLER[dizilis]) {
    const i = sayac[y.mevki] || 0;
    sayac[y.mevki] = i + 1;
    ilk11[y.id] = OYUNCU_HAVUZU.find((o) => o.id === `${y.mevki}-${i}`);
  }
  const yedekler = [OYUNCU_HAVUZU.find((o) => o.id === "SNT-5"), null, null, null, null, null];
  return { dizilis, kulupId: "k1", ilk11, yedekler, havuz: Array(6).fill(null) };
}

function kadro(d) {
  return { kulupId: d.kulupId, dizilis: d.dizilis, ilk11: d.ilk11, yedekler: d.yedekler };
}

test("turet belirleyici ve farkli n farkli", () => {
  assert.equal(turet(42, 1), turet(42, 1));
  assert.notEqual(turet(42, 1), turet(42, 2));
  assert.ok(Number.isInteger(turet(42, 1)) && turet(42, 1) >= 0 && turet(42, 1) < 2 ** 32);
});

test("kadroMesaji ve kadroKur gidis donus", () => {
  const d = havuzDurumu();
  const msj = kadroMesaji(d, 2);
  assert.equal(msj.tur, 2);
  assert.equal(msj.ilk11.kl, "KL-0");
  assert.equal(msj.yedekler[0], "SNT-5");
  assert.deepEqual(kadroKur(msj, OYUNCU_HAVUZU), kadro(d));
});

test("kadroGecerliMi gecerli kadroyu kabul eder", () => {
  assert.equal(kadroGecerliMi(kadroMesaji(havuzDurumu(), 1), OYUNCU_HAVUZU), true);
});

test("kadroGecerliMi bozuk kadrolari reddeder", () => {
  const msj = kadroMesaji(havuzDurumu(), 1);
  const bozuklar = [
    { ...msj, ilk11: { ...msj.ilk11, kl: "YOK-1" } },
    { ...msj, ilk11: { ...msj.ilk11, kl: "SNT-0" } },
    { ...msj, ilk11: { ...msj.ilk11, os2: msj.ilk11.os1 } },
    { ...msj, yedekler: ["KL-1", "KL-2", "KL-3", null, null, null] },
    { ...msj, ilk11: { ...msj.ilk11, kl: null } },
    { ...msj, dizilis: "9-9-9" },
    { ...msj, yedekler: [] },
    { ...msj, yedekler: [msj.ilk11.snt, null, null, null, null, null] },
    null,
    "kadro",
    { ...msj, ilk11: null },
  ];
  for (const b of bozuklar) assert.equal(kadroGecerliMi(b, OYUNCU_HAVUZU), false, JSON.stringify(b));
});

test("kimya ayni kulup ve ulke ciftlerini sayar ve 10 ile sinirlar", () => {
  assert.equal(kimya(kadro(doluDurum())), 10);
  const d = doluDurum();
  const farkli = Object.fromEntries(Object.entries(d.ilk11).map(([k, o], i) => [k, { ...o, kulupId: `c${i}`, uyruk: `u${i}` }]));
  assert.equal(kimya({ ...kadro(d), ilk11: farkli }), 0);
  const ikili = { ...farkli, kl: { ...farkli.kl, kulupId: "c1" } };
  assert.equal(kimya({ ...kadro(d), ilk11: ikili }), 1);
});

test("takimGucu bilesenleri reytingleri yansitir", () => {
  const g = takimGucu(kadro(doluDurum("4-3-3", 80)));
  for (const alan of ["hucum", "orta", "savunma", "kaleci"]) assert.ok(g[alan] >= 80 && g[alan] <= 84, alan);
  assert.ok(takimGucu(kadro(doluDurum("4-3-3", 85))).hucum > g.hucum);
});

test("ayni girdi ayni sonuc ve girdi degismez", () => {
  const ev = derinDondur(kadro(doluDurum("4-3-3", 82, "a")));
  const dep = derinDondur(kadro(doluDurum("3-5-2", 80, "b")));
  assert.deepEqual(macOyna(7, ev, dep), macOyna(7, ev, dep));
});

test("kazanan skoru ya da penaltiyi yansitir", () => {
  const ev = kadro(doluDurum("4-3-3", 80, "a"));
  const dep = kadro(doluDurum("4-4-2", 80, "b"));
  let penaltiGoruldu = false;
  for (let t = 1; t <= 300; t++) {
    const s = macOyna(t, ev, dep);
    if (s.skor[0] !== s.skor[1]) {
      assert.equal(s.penalti, null);
      assert.equal(s.kazanan, s.skor[0] > s.skor[1] ? 0 : 1);
    } else {
      penaltiGoruldu = true;
      assert.notEqual(s.penalti[0], s.penalti[1]);
      assert.equal(s.kazanan, s.penalti[0] > s.penalti[1] ? 0 : 1);
    }
  }
  assert.ok(penaltiGoruldu);
});

test("guclu takim cogunlukla kazanir", () => {
  const guclu = kadro(doluDurum("4-3-3", 85, "a"));
  const zayif = kadro(doluDurum("4-3-3", 80, "b"));
  let galibiyet = 0;
  for (let t = 1; t <= 1000; t++) {
    if (macOyna(t, guclu, zayif).kazanan === 0) galibiyet++;
    if (macOyna(t + 5000, zayif, guclu).kazanan === 1) galibiyet++;
  }
  assert.ok(galibiyet / 2000 >= 0.65, `oran ${galibiyet / 2000}`);
  assert.ok(galibiyet / 2000 <= 0.95, `fazla belirleyici: ${galibiyet / 2000}`);
});

test("olaylar dakikaya gore sirali ve goller skora esit", () => {
  const ev = kadro(doluDurum("4-3-3", 83, "a"));
  const dep = kadro(doluDurum("5-3-2", 79, "b"));
  const kimlikler = new Set([...Object.values(ev.ilk11), ...Object.values(dep.ilk11)].map((o) => o.id));
  for (let t = 1; t <= 50; t++) {
    const s = macOyna(t, ev, dep);
    const dk = s.olaylar.map((o) => o.dk);
    assert.deepEqual(dk, [...dk].sort((a, b) => a - b));
    for (const taraf of [0, 1]) {
      assert.equal(s.olaylar.filter((o) => o.tur === "gol" && o.taraf === taraf).length, s.skor[taraf]);
    }
    assert.ok(s.olaylar.every((o) => kimlikler.has(o.oyuncuId)));
    assert.equal(s.guc.length, 2);
  }
});

test("kadroGecerliMi nesne prototipi adli dizilisi reddeder, cokmez", () => {
  const msj = kadroMesaji(havuzDurumu(), 1);
  const ilk11Ler = [{}, { a: msj.ilk11.kl }, { a: msj.ilk11.kl, b: msj.ilk11.snt }];
  for (const dizilis of ["constructor", "__proto__", "toString", "hasOwnProperty", "valueOf"]) {
    for (const ilk11 of ilk11Ler) {
      const b = { ...msj, dizilis, ilk11 };
      assert.doesNotThrow(() => kadroGecerliMi(b, OYUNCU_HAVUZU), dizilis);
      assert.equal(kadroGecerliMi(b, OYUNCU_HAVUZU), false, dizilis);
    }
  }
});
