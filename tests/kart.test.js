const test = require("node:test");
const assert = require("node:assert/strict");
const { kacis, kademe, kartHtml, SILUET } = require("../js/kart.js");
const { sahteOyuncu, KULUP_LISTESI } = require("./yardimci.js");

const kulup = KULUP_LISTESI[0];

test("kartHtml isimleri kacislar", () => {
  const oyuncu = { ...sahteOyuncu("SNT", 1), ad: '<b>&"', kisaAd: '<b>&"' };
  const html = kartHtml(oyuncu, kulup, "buyuk");
  assert.ok(html.includes("&lt;b&gt;&amp;&quot;"));
  assert.ok(!html.includes('<b>&"'), "ham isim HTML'e kaçışsız girmemeli");
  assert.equal(kacis("a'b"), "a&#39;b");
});

test("foto yoksa siluet kullanir", () => {
  const html = kartHtml(sahteOyuncu("KL", 1), kulup, "kucuk");
  assert.ok(html.includes(`src="${SILUET}"`));
  const fotolu = kartHtml({ ...sahteOyuncu("KL", 2), foto: "assets/oyuncu/x.jpg" }, kulup, "kucuk");
  assert.ok(fotolu.includes('src="assets/oyuncu/x.jpg"'));
  assert.ok(fotolu.includes("onerror="), "yüklenemeyen fotoğraf da siluete düşmeli");
});

test("kademe sinirlari", () => {
  assert.equal(kademe(69), "bronz");
  assert.equal(kademe(70), "gumus");
  assert.equal(kademe(79), "gumus");
  assert.equal(kademe(80), "altin");
  assert.equal(kademe(86), "altin");
  assert.equal(kademe(87), "ozel");
});

test("kart 6 ozellik, reyting ve mevki gosterir", () => {
  const oyuncu = { ...sahteOyuncu("SĞK", 1, 88), ozellikler: [["HIZ", 91], ["ŞUT", 82], ["PAS", 80], ["DRİ", 90], ["DEF", 40], ["FİZ", 70]] };
  const html = kartHtml(oyuncu, kulup, "buyuk");
  assert.match(html, /class="kart kart--buyuk kart--ozel"/);
  assert.match(html, /data-id="SĞK-1"/);
  assert.equal((html.match(/class="kart__ozellik"/g) || []).length, 6);
  assert.ok(html.includes(">88<"));
  assert.ok(html.includes(">SĞK<"));
  assert.ok(html.includes(">91<") && html.includes(">HIZ<"));
});

test("bayrak ve logo yoksa eleman cizilmez", () => {
  const html = kartHtml({ ...sahteOyuncu("OS", 1), uyruk: null }, { ...kulup, logo: null }, "buyuk");
  assert.ok(!html.includes("kart__bayrak"));
  assert.ok(!html.includes("kart__logo"));
});
