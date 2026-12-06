# Aşama 1: Kart Oyunu — Uygulama Planı

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Tarayıcıda internetsiz çalışan, 2026/27 Şampiyonlar Ligi oyuncularından mevki kurallı, animasyonlu kartlarla kadro kurulan menajer oyunu.

**Architecture:**
- Verinin akışı: Python betiği Wikipedia'dan veriyi bir kez çeker, görselleri indirir ve `data/*.js` dosyalarını üretir.
- Oyun kuralları DOM'a dokunmayan saf JS fonksiyonlarıdır. Hem tarayıcıda (global) hem Node testlerinde (`module.exports`) çalışır.
- Arayüz katmanı (`kart.js`, `acilis.js`, `arayuz.js`, `main.js`) yalnızca bu fonksiyonları çağırır ve ekrana çizer.

**Tech Stack:** HTML, CSS, saf JavaScript (modül yok, `<script>` sırası). Testler `node --test` ile çalışır (Node 26). Veri betiği Python 3.12 ve yalnızca standart kütüphaneyle yazılır, testleri `python -m unittest` ile çalışır.

**Spec:** `docs/tasarim.md`

## Global Constraints

- `index.html` dosyası `file://` ile açılınca çalışmalı. `fetch`, ES modülü ya da çalışma anında internet isteği olmamalı.
- 10 mevki kodu kullanılır: `KL SĞB STP SLB DOS OS OOS SĞK SLK SNT`.
- `MEVKI_LIMITI = 3`: Kadroda (ilk 11 + yedek + havuz) aynı mevkiden en fazla 3 oyuncu olabilir.
- Yedek kulübesi 6 kişilik, havuz 6 kişiliktir.
- Takım reytingi: ilk 11 tam, yedekler 0,5 ağırlıkla sayılır ve sonuç yuvarlanır.
- Reyting kademeleri: bronz <70, gümüş 70–79, altın 80–86, özel 87+.
- Saha dışı özellik etiketleri: `HIZ ŞUT PAS DRİ DEF FİZ`. Kaleci özellik etiketleri: `DAL TUT VUR REF HIZ POZ`.
- Bütün ekran yazıları Türkçe olacak.
- Kart çerçevesi özgün olacak, EA görselleri kullanılmayacak.
- 2. aşamaya hazırlık: Rastgelelik yalnızca `rastgeleUret(tohum)` ile üretilir. Kural fonksiyonları durumu değiştirmez, her seferinde yeni durum döndürür.

## Review Focus

1. Wikipedia'dan gelen isimlerde `<`, `&` ya da tırnak olabilir. Bunlar kart HTML'inde kaçışlanmalı ve sayfayı bozmamalı. Test: Task 3 `kartHtml isimleri kacislar`.
2. Fotoğrafı ya da logosu olmayan oyuncu veya kulüpte kırık resim değil siluet görünmeli. Test: Task 3 `foto yoksa siluet kullanir`.
3. `localStorage` içindeki kayıt bozuksa ya da eski sürümdense oyun çökmeden yeni oyun başlatmalı. Test: Task 2 `bozuk kayit null doner`.
4. Animasyon sürerken "Oyuncu Çek"e tekrar basılırsa ikinci bir çekiliş yapılmamalı. Test: Task 5, 5. adım.
5. Havuz doluysa ya da uygun aday kalmadıysa buton kapanmalı ve nedeni yazılmalı. Test: Task 2 `havuz doluysa hata doner`, `aday yoksa hata doner`.

## Veri şekilleri (bütün görevler bunları kullanır)

```js
// Oyuncu
{ id: "p1234", ad: "Victor Osimhen", kisaAd: "OSIMHEN", mevki: "SNT", uyruk: "ng",
  kulupId: "galatasaray", reyting: 88,
  ozellikler: [["HIZ",90],["ŞUT",88],["PAS",70],["DRİ",82],["DEF",40],["FİZ",84]],
  foto: "assets/oyuncu/p1234.jpg" /* ya da null */ }
// Kulüp
{ id: "galatasaray", ad: "Galatasaray", ulke: "TUR", katsayi: 70.5,
  logo: "assets/logo/galatasaray.png" /* ya da null */,
  hoca: { ad: "Okan Buruk", foto: "assets/hoca/galatasaray.jpg" /* ya da null */ } }
// Durum
{ surum: 1, tohum: 123, cekilis: 0, kulupId: "galatasaray", dizilis: "4-3-3",
  ilk11: { kl: null, slb: Oyuncu, ... },   // yuvaId -> Oyuncu|null
  yedekler: [null x6], havuz: [null x6] }
```

---

### Task 1: Veri betiği (Wikipedia → data/*.js + assets)

**Files:**
- Create: `tools/veri_cek.py`, `tools/ayristir.py` (saf ayrıştırma ve hesap fonksiyonları), `tools/yildizlar.json`, `tools/test_ayristir.py`
- Output: `data/oyuncular.js`, `data/kulupler.js`, `data/kaynaklar.md`, `assets/{oyuncu,hoca,logo,bayrak}/*`, `assets/siluet.svg`

**Interfaces:**
- Produces: `const OYUNCULAR` ve `const KULUPLER` (yukarıdaki şekillerde global dizi). Bayrak dosyası `assets/bayrak/<uyruk>.png`, uyruk ISO-2 küçük harf (İngiltere için `gb-eng`).
- `tools/ayristir.py` içindeki fonksiyonlar:
  - `takimlari_ayikla(wikitext) -> list[dict(sayfa, ad, ulke, katsayi)]`
  - `kadro_ayikla(wikitext) -> list[dict(no, uyruk_fifa, kaba, sayfa, ad)]`. Yalnızca ilk kadro bölümünden alır, "loan" ve "youth/academy/reserve" başlıklı bölümleri atlar.
  - `bilgi_kutusu_alani(wikitext, adlar: list[str]) -> str|None`
  - `mevki_esle(pozisyon_metni: str|None, kaba: str, anahtar: str) -> str`
  - `kulup_gucu(katsayi, en_dusuk, en_yuksek) -> int` (68–86 aralığı)
  - `reyting_hesapla(anahtar, kulup_gucu, yildizlar: dict) -> int`
  - `ozellik_uret(anahtar, mevki, reyting) -> list[[etiket, deger]]`
  - `fifa_iso2(kod) -> str|None`

- [ ] **Step 1: Ayrıştırma testlerini yaz** (`tools/test_ayristir.py`, `unittest`)
  - `test_takimlari_ayikla`: Sentetik iki satırlık tablo (`{{#invoke:flag|fbaicon|TUR}} [[Galatasaray S.K. (football)|Galatasaray]] ||` ve altında `|70.500`) için `[{'sayfa':'Galatasaray S.K. (football)','ad':'Galatasaray','ulke':'TUR','katsayi':70.5}]` döner.
  - `test_kadro_kiralik_bolumu_atlar`: "Current squad" altında 2 `{{Fs player}}`, "Out on loan" altında 1 satır varsa sonuç uzunluğu 2 olur.
  - `test_mevki_esle`:
    - `("[[Right-back]]","DF")` → `SĞB`
    - `("[[Defender (association football)#Centre-back|Centre-back]]","DF")` → `STP`
    - `("[[Defensive midfielder]]","MF")` → `DOS`
    - `("[[Striker (association football)|Striker]]","FW")` → `SNT`
    - `(None,"GK")` → `KL`
    - `(None,"MF")` → `OS`
    - `("[[Winger (association football)|Winger]]","FW", anahtar)` → `SĞK` ya da `SLK`, aynı anahtarla her çağrıda aynı sonuç.
  - `test_reyting`:
    - `kulup_gucu(min,min,max) == 68`, `kulup_gucu(max,min,max) == 86`.
    - Yıldız listesinde olan için `reyting_hesapla` listedeki değeri döner.
    - Olmayan için sonuç `kulup_gucu ± 4` aralığındadır ve aynı anahtarla aynıdır.
  - `test_ozellik_uret`:
    - `KL` için etiketler `DAL TUT VUR REF HIZ POZ`.
    - `STP` için DEF ≥ ŞUT.
    - Bütün değerler 25–99 aralığında.
  - `test_fifa_iso2`: `TUR→tr`, `ENG→gb-eng`, `NGA→ng`, `XXX→None`.
- [ ] **Step 2: Testleri çalıştır ve FAIL gör**
  - Run: `python -m unittest tools/test_ayristir.py -v`
  - Expected: `ModuleNotFoundError: ayristir`
- [ ] **Step 3: `tools/ayristir.py` dosyasını yaz**
  - Tekrar çalıştırınca değişmeyen oynama için `hashlib.md5(anahtar)` kullanılır, Python'un `hash()` fonksiyonu kullanılmaz.
  - Özellik şablonları mevkiye göre ağırlık tablosudur (ör. STP: DEF 1.08, FİZ 1.04, ŞUT 0.55). Değer = reyting × ağırlık + md5'ten gelen ±3, sonuç 25–99 arasına kırpılır.
- [ ] **Step 4: Testleri çalıştır ve PASS gör**
- [ ] **Step 5: `tools/veri_cek.py` dosyasını yaz**
  - İstekler `urllib` ile, `User-Agent: ChampionsCardGame/0.1 (educational project)` başlığıyla ve en fazla 50 başlık/istek gruplarıyla yapılır. İstekler arasında 0,2 saniye beklenir.
  - Akış: takımlar → her kulübün wikitext'i (kadro, `manager|head coach`, `image`) → oyuncu ve hoca sayfaları gruplar hâlinde (`prop=revisions|pageimages&pithumbsize=300&redirects=1`) → logo URL'si (`prop=imageinfo&iiprop=url&iiurlwidth=200`) → indirmeler (bayraklar `https://flagcdn.com/w80/<iso2>.png` adresinden) → JS yazımı (`json.dumps(ensure_ascii=False)`) → rapor.
  - İndirme hatası betiği durdurmaz, o görsel `null` kalır ve raporda listelenir.
- [ ] **Step 6: `tools/yildizlar.json` dosyasını yaz.** Yaklaşık 150 tanınmış oyuncu için `{ "Wikipedia sayfa adı": reyting }`.
- [ ] **Step 7: Betiği çalıştır ve raporu doğrula**
  - Run: `python tools/veri_cek.py`
  - Expected:
    - 36 kulüp yazılır.
    - Toplam oyuncu sayısı 700–1100 arasıdır.
    - Her kulüpte en az 1 KL vardır.
    - Fotoğrafı eksik oyuncular toplamın %30'undan azdır.
  - Herhangi bir kulüpte 15'ten az oyuncu çıkarsa ayrıştırıcı o sayfa için düzeltilir.
- [ ] **Step 8: Commit** — `git commit -m "feat: wikipedia veri hattı ve 2026/27 ŞL verisi"`

### Task 2: Kural çekirdeği (rastgele, diziliş, kura, durum)

**Files:**
- Create: `js/rastgele.js`, `js/dizilis.js`, `js/kura.js`, `js/durum.js`
- Test: `tests/kura.test.js`, `tests/durum.test.js`

**Interfaces:**
- Her dosyanın sonunda: `if (typeof module !== "undefined") module.exports = { ... }`. Testler önceki dosyaları `require` ile alır. Tarayıcıda global olarak kullanılırlar.
- `rastgeleUret(tohum: number) -> () => number` (mulberry32, [0,1) aralığında)
- `DIZILISLER: { [ad]: Array<{ id: string, mevki: string, x: number, y: number }> }`
  - 6 diziliş ve mevkileri tasarımın 5.2 tablosundaki gibi.
  - `x` ve `y` yüzde değeridir, `y=90` kaleci tarafıdır.
  - Yuva `id`'leri benzersizdir: `kl, slb, stp1, stp2, ...`
- `dizilisCek(rnd) -> string`
- `MEVKI_LIMITI = 3`
- `kadroOyunculari(durum) -> Oyuncu[]`
- `mevkiSayilari(durum) -> { [mevki]: number }`
- `ihtiyacMevkileri(durum) -> string[]`: Boş ilk 11 yuvalarının mevkileri. Havuzda bekleyen aynı mevkideki kart sayısı kadarı düşülür.
- `ilk11TamamMi(durum) -> boolean`
- `adaylar(durum, oyuncular) -> Oyuncu[]`
- `oyuncuCek(durum, oyuncular, rnd) -> { durum, oyuncu } | { durum, hata: string }`. Durum değiştirilmez. Başarılı olunca kart havuzdaki ilk boş yere girer ve `cekilis` 1 artar.
- `uygunYuvalar(durum, oyuncu) -> string[]`: Mevkisi aynı olan boş ya da dolu ilk 11 yuvalarının id'leri.
- `yerlestir(durum, havuzIndex, hedef: { tur: "ilk11", yuvaId } | { tur: "yedek", index }) -> durum`. Hedef doluysa eski kart havuzdaki aynı yere geçer. Uyumsuz ilk 11 yuvasında durum aynen döner.
- `havuzaGonder(durum, hedef) -> { durum } | { durum, hata }`
- `birak(durum, havuzIndex) -> durum`
- `takimReytingi(durum) -> number`
- `yeniOyun(kulupler, tohum) -> durum` (kulüp ve diziliş, tohumdan türetilen `rnd` ile çekilir)
- `kaydet(durum, depo)` / `yukle(depo) -> durum|null`. `depo`, `getItem/setItem` olan herhangi bir nesnedir, anahtar `wsl_kayit`.

- [ ] **Step 1: Testleri yaz** (`node:test` ve `node:assert`, 60 oyunculuk sentetik havuzla)
  - `rastgele ayni tohumla ayni dizi`
  - `her dizilis 11 yuva, 1 KL, mevki basina en fazla 3`
  - `ilk 11 eksikken yalnizca ihtiyac mevkisinden cekilir`: 4-3-3'te bütün yuvalar dolu, yalnızca `kl` boşsa 50 çekilişin hepsi KL çıkar. Her çekilişte havuz boşaltılır.
  - `ayni mevkiden en fazla 3`: 11 tamamken 200 çekiliş ve bırakma döngüsünde `mevkiSayilari` hiçbir zaman 3'ü aşmaz.
  - `ayni oyuncu iki kez gelmez`
  - `havuz doluysa hata doner`: hata `"Havuz dolu"` ile başlar.
  - `aday yoksa hata doner`: hata `"Uygun oyuncu kalmadı"`.
  - `kaleci forvete yerlesemez`: `yerlestir` ile KL kartını `snt` yuvasına koymak durumu değiştirmez.
  - `bek stopere yerlesemez`: SĞB kartı ve `stp1` yuvasıyla aynı sonuç.
  - `yedege her mevki girer`
  - `dolu yuvaya koyunca eski kart havuza doner`
  - `takim reytingi`: ilk 11 = 80 (11 oyuncu), 2 yedek = 70 → `round((880+70)/12) = 79`.
  - `fonksiyonlar durumu degistirmez`: `Object.freeze` ile derinden dondurulmuş durumla bütün fonksiyonlar hata vermeden çalışır.
  - `kaydet sonra yukle ayni durum`
  - `bozuk kayit null doner`: `"{"` ve `{surum:0}` için `null` döner.
- [ ] **Step 2: Testleri çalıştır ve FAIL gör**
  - Run: `node --test tests/`
  - Expected: `Cannot find module`
- [ ] **Step 3: Dört dosyayı yaz**
  - `adaylar` şöyle çalışır: Önce kadroda olmayan oyuncuları alır. 11 eksikse bunları `ihtiyacMevkileri`'nde olanlarla sınırlar. Sonra mevki sayısı `MEVKI_LIMITI`'nin altında olanları bırakır.
- [ ] **Step 4: Testleri çalıştır ve PASS gör**
  - Run: `node --test tests/`
  - Expected: bütün testler `pass`
- [ ] **Step 5: Commit** — `git commit -m "feat: kura kurallari, dizilisler ve kayit"`

### Task 3: Sayfa iskeleti, saha ve kart görünümü

**Files:**
- Create: `index.html`, `css/temel.css`, `css/saha.css`, `css/kart.css`, `js/kart.js`
- Test: `tests/kart.test.js`

**Interfaces:**
- Consumes: Veri şekilleri ve `MEVKI` kodları.
- Produces:
  - `kacis(metin) -> string`
  - `kademe(reyting) -> "bronz"|"gumus"|"altin"|"ozel"`
  - `kartHtml(oyuncu, kulup, boyut: "kucuk"|"buyuk") -> string`. Kök eleman `<div class="kart kart--{boyut} kart--{kademe}" data-id>` olur.
  - `SILUET = "assets/siluet.svg"`
- `index.html`, script'leri şu sırayla yükler: `data/kulupler.js, data/oyuncular.js, js/rastgele.js, js/dizilis.js, js/kura.js, js/durum.js, js/kart.js, js/acilis.js, js/arayuz.js, js/main.js`

- [ ] **Step 1: Testleri yaz**
  - `kartHtml isimleri kacislar`: Adı `<b>&"` olan oyuncuda çıktı `&lt;b&gt;&amp;&quot;` içerir, `<b>` içermez.
  - `foto yoksa siluet kullanir`
  - `kademe sinirlari`: 69→bronz, 70→gumus, 79→gumus, 80→altin, 86→altin, 87→ozel.
  - `kart 6 ozellik ve mevki gosterir`
- [ ] **Step 2: FAIL gör** → **Step 3: Yaz.**
  - Kart düzeni tasarımın 5.3 bölümündeki gibidir.
  - Boyutlar CSS değişkeni `--k` (kart genişliği) ile ölçeklenir, bütün yazı boyutları `calc(var(--k) * oran)` ile hesaplanır. Böylece yazı taşması önlenir.
  - Sahada saha çizgileri, ceza sahaları ve orta yuvarlak CSS ile çizilir. Yuvalar `left: x%`, `top: y%` ile yerleşir.
- [ ] **Step 4: PASS gör** → **Step 5: Commit** — `feat: kart ve saha gorunumu`

### Task 4: Arayüz, kulüp çarkı ve kart açılış animasyonu

**Files:**
- Create: `js/acilis.js`, `js/arayuz.js`, `js/main.js`, `css/animasyon.css`, `README.md`

**Interfaces:**
- Consumes: Task 2 ve Task 3'teki her şey, `OYUNCULAR`, `KULUPLER`.
- Produces:
  - `kulupCarkiOynat(kulupler, secilenKulup) -> Promise<void>`: Yaklaşık 2,5 sn sürer, logolar hızlıdan yavaşa akar.
  - `kartAcilisiOynat(oyuncu, kulup) -> Promise<void>`: Yaklaşık 3,5 sn sürer, tıklayınca sona atlar. Sırası: ekran kararır, kapalı kart ve kademe renginde ışık gelir, ardından bayrak, mevki ve logo açılır, kart döner.
  - `ciz(durum, secili: number|null)`: Üst panel, saha, yedekler ve havuz çizilir. Bir kart seçiliyse `uygunYuvalar` parlatılır.
  - `main.js`: Uygulama durumu tek bir `let durum` değişkeninde tutulur. Her işlemden sonra `durum = f(durum,...)`, ardından `kaydet` ve `ciz` çağrılır. Animasyon sürerken `mesgul = true` olur ve butonlar kapanır.
  - `README.md`: Nasıl oynanır, `python tools/veri_cek.py` ile veri yenileme, görsel kaynakları ve lisans notu.

- [ ] **Step 1: Yaz** (UI kodu, birim testi yok. Doğrulama Task 5'te.)
- [ ] **Step 2: Commit** — `feat: arayuz, kulup carki ve kart acilis animasyonu`

### Task 5: Tarayıcı doğrulaması ve inceleme

- [ ] **Step 1:** `.claude/launch.json` dosyasına `python -m http.server` ekle ve oyunu tarayıcıda aç. `file://` ile de açılabildiğini kontrol et.
- [ ] **Step 2:** Yeni oyunu başlat. Çark dönmeli, logo, hoca adı ve hoca fotoğrafı görünmeli, diziliş yazmalı.
- [ ] **Step 3:** 11 kez "Oyuncu Çek"e bas ve her kartı yerleştir.
  - İlk 11 eksiksiz dolmalı.
  - Hiçbir kartın mevkisi yuvasının mevkisinden farklı olmamalı.
  - Konsolda hata olmamalı.
- [ ] **Step 4:** 6 yedek çek. `mevkiSayilari` hiçbir mevkide 3'ü aşmamalı. Sayfayı yenile, durum aynen gelmeli.
- [ ] **Step 5:** Animasyon sürerken butona 5 kez bas. Havuza yalnızca 1 kart düşmeli.
- [ ] **Step 6:** Telefon ekranında (375 piksel) ekran görüntüsü al. Kart yazıları taşmamalı.
- [ ] **Step 7:** `node --test tests/` ve `python -m unittest tools/test_ayristir.py` komutlarının ikisi de geçmeli. Değişikliklerin tamamını kod incelemesinden geçir, CRITICAL ve HIGH bulguları düzelt.
- [ ] **Step 8: Commit** — `chore: dogrulama duzeltmeleri`
