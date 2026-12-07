const test = require("node:test");
const assert = require("node:assert/strict");
const {
  skorTablosuAcikMi, kimlikAl, skorYukuHazirla, genelSatirlariAyikla, KIMLIK_ANAHTARI,
} = require("../js/skorTablosu.js");

function sahteDepo(ilk = {}) {
  const veri = { ...ilk };
  return { getItem: (k) => (k in veri ? veri[k] : null), setItem: (k, v) => { veri[k] = String(v); }, veri };
}

test("ayar eksik ya da https degilse skor tablosu kapali", () => {
  assert.equal(skorTablosuAcikMi({ url: "", anahtar: "x" }), false);
  assert.equal(skorTablosuAcikMi({ url: "https://a.supabase.co", anahtar: "" }), false);
  assert.equal(skorTablosuAcikMi({ url: "http://a.supabase.co", anahtar: "x" }), false);
  assert.equal(skorTablosuAcikMi({ url: "https://a.supabase.co", anahtar: "x" }), true);
});

test("kimlik bir kez uretilir ve sonra hep ayni doner", () => {
  const depo = sahteDepo();
  let sayac = 0;
  const uret = () => `kimlik-${++sayac}-uzun-bir-gizli-deger`;
  const ilk = kimlikAl(depo, uret);
  assert.equal(kimlikAl(depo, uret), ilk);
  assert.equal(depo.veri[KIMLIK_ANAHTARI], ilk);
  assert.equal(sayac, 1);
});

test("kisa ya da bozuk kayitli kimlik yenisiyle degistirilir", () => {
  const depo = sahteDepo({ [KIMLIK_ANAHTARI]: "kisa" });
  const yeni = kimlikAl(depo, () => "yepyeni-uzun-bir-gizli-kimlik-degeri");
  assert.equal(yeni, "yepyeni-uzun-bir-gizli-kimlik-degeri");
});

test("gonderilecek yuk profilin kupa ve sayilarini tasir", () => {
  const profil = { ad: "Talha", kupa: 130, galibiyet: 5, maglubiyet: 2, bekleyenMac: null, rakipler: {} };
  assert.deepEqual(skorYukuHazirla(profil, "gizli"), {
    p_gizli: "gizli", p_ad: "Talha", p_kupa: 130, p_galibiyet: 5, p_maglubiyet: 2,
  });
});

test("sunucudan gelen bozuk satirlar atilir", () => {
  const veri = [
    { ad: "Ali", kupa: 300, galibiyet: 10, maglubiyet: 1, ben: false },
    { ad: "", kupa: 10, ben: false },
    { ad: "Veli", kupa: -5, ben: false },
    { ad: "<b>Ayse</b>", kupa: 50, galibiyet: 2, maglubiyet: 0, ben: true },
    null,
  ];
  assert.deepEqual(genelSatirlariAyikla(veri), [
    { ad: "Ali", kupa: 300, ben: false },
    { ad: "<b>Ayse</b>", kupa: 50, ben: true },
  ]);
  assert.deepEqual(genelSatirlariAyikla({ hata: 1 }), []);
});
