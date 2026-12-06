// Tohumlu rastgele sayı üreteci (mulberry32). Aynı tohum her yerde aynı diziyi verir.
function rastgeleUret(tohum) {
  let a = tohum >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function rastgeleSec(dizi, rnd) {
  return dizi[Math.floor(rnd() * dizi.length)];
}

if (typeof module !== "undefined") module.exports = { rastgeleUret, rastgeleSec };
