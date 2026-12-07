# 2. Aşama: Oda, Otomatik Maç ve Kupa — Uygulama Planı

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** İki arkadaşın kodla odada buluştuğu, 3 turlu otomatik maç oynadığı, kupa ve lig kazandığı modu (ve bot modunu) eklemek.

**Architecture:** Kurallar saf fonksiyonlardır ve Node'da test edilir:
- `mac.js`: simülasyon ve kadro doğrulama.
- `otomatik.js`: otomatik doldurma ve bot.
- `kupa.js`: profil ve lig.
- `oda.js`: oda durum makinesi.

`ag.js` PeerJS'i sarar. Bot modu, `ag.js` ile aynı arayüze sahip bellek içi bir sahte bağlantıyla aynı oda akışını kullanır. `main.js` bir menü ve ekran yönlendiricisine dönüşür. 1. aşamanın kadro ekranı `oturum.js` içinde yeniden kullanılabilir hale gelir.

**Tech Stack:** Düz HTML/CSS/JS (global script'ler), `node --test`, PeerJS 1.x (`vendor/peerjs.min.js`).

**Spec:** `docs/superpowers/specs/2026-12-07-asama2-oda-kupa-design.md`. 1. aşama tasarımı: `docs/tasarim.md`.

## Global Constraints

- Mevki limiti 3, yedek 6, havuz 6. 1. aşama kuralları aynen geçerlidir.
- Kurallar saf fonksiyonlardır ve girdiyi değiştirmez. Rastgelelik yalnızca `rastgeleUret(tohum)` ile üretilir.
- Script'ler global kapsamı paylaşır ve her dosyanın üst düzey isimleri benzersizdir. Node uyumluluğu için dosya sonunda `if (typeof module !== "undefined") module.exports = {...}` bulunur.
- Kupa: galibiyet +30, mağlubiyet −20, alt sınır 0.
- Ligler: Bronz 0–399, Gümüş 400–999, Altın 1000–1999, Şampiyon 2000 ve üstü.
- Süreler: tur 1 için 150 sn, tur 2 ve 3 için 60 sn ve 3 ek çekim.
- Maç 3 tur sürer ve 2 turu alan kazanır.
- Oda kodu 5 harftir ve `ABCDEFGHJKMNPQRSTUVWXYZ` harflerinden seçilir. Peer kimliği `wsl-<KOD>` olur.
- Profil anahtarı `wsl_profil`, protokol sürümü `PROTOKOL_SURUMU = 1`.
- Kaçana ceza: maç başında peşin −20 yazılır, galibiyette +50 ile düzeltilir, bağlantı koparsa kalan tarafa galibiyet yazılır.

## Review Focus

1. Aynı tohum ve aynı kadrolarla iki tarafta farklı skor çıkmamalı. Kayan nokta ve `Object.keys` sırası belirleyici olmalı. Test: Task 1 `ayni girdi ayni sonuc`, Task 4 `iki taraf ayni sonucu gorur`.
2. Rakipten gelen kadro mesajı kötü niyetli ya da bozuk olabilir: bilinmeyen kimlik, yanlış mevki, aynı oyuncu iki kez, 4 kaleci. Bu durumda maç iptal edilmeli, çökme olmamalı. Test: Task 1 `kadroGecerliMi`.
3. Bağlantı maç ortasında koparsa takılı kalınmamalı. Kalan taraf kazanır, kaçanın peşin kaybı kalır. Test: Task 4 `kopunca kalan kazanir`, Task 3 `bekleyen mac kayip olarak kesinlesir`.
4. Profil bozuksa ya da yoksa varsayılan profil kullanılmalı. Test: Task 3 `bozuk profil null doner`.
5. Süre dolduğunda kadro eksikse otomatik doldurulmalı ve geçerli olmalı. Test: Task 2 `otomatikDoldur gecerli 11 kurar`.

## Veri şekilleri

- **Kadro mesajı (`KadroMsj`):** `{tur, kulupId, dizilis, ilk11: {yuvaId: oyuncuId}, yedekler: [oyuncuId|null] ×6}`.
- **Kurulu kadro (`Kadro`):** `{kulupId, dizilis, ilk11: {yuvaId: Oyuncu}, yedekler: [Oyuncu|null]}`.
- **Maç sonucu (`MacSonuc`):** `{skor: [a, b], penalti: [a, b]|null, kazanan: 0|1, olaylar: [{dk, tur, taraf, oyuncuId}], guc: [GucOzet, GucOzet]}`.
- **Güç özeti (`GucOzet`):** `{hucum, orta, savunma, kaleci, kimya}`.

---

### Task 1: Maç simülasyonu ve kadro doğrulama (`js/mac.js`)

**Files:** Create `js/mac.js`, `tests/mac.test.js`.

**Interfaces:**
- Consumes: `rastgeleUret`, `DIZILISLER`.
- Produces:
  - `turet(tohum, n) -> uint32`.
  - `kadroMesaji(durum, tur) -> KadroMsj`.
  - `kadroKur(msj, oyuncular) -> Kadro|null`.
  - `kadroGecerliMi(msj, oyuncular) -> bool`.
  - `kimya(kadro) -> 0..10`.
  - `takimGucu(kadro) -> GucOzet`.
  - `macOyna(tohum, ev, dep) -> MacSonuc`.

- [ ] Testleri yaz:
  - `turet belirleyici ve farkli n farkli`.
  - `kadroMesaji ve kadroKur gidis donus`.
  - `kadroGecerliMi` şunları reddetmeli: bilinmeyen kimlik, yanlış mevki, tekrar eden kimlik, bir mevkiden 4 oyuncu (yedek dahil), eksik yuva, yanlış diziliş, bozuk şekil. Tam ve geçerli kadroyu kabul etmeli.
  - `kimya ayni kulup ciftleri sayar ve 10 ile sinirlar`.
  - `ayni girdi ayni sonuc`.
  - `kazanan skoru ya da penaltiyi yansitir`.
  - `guclu takim cogunlukla kazanir`: reytingleri 85 ve 80 olan iki kadro, 1000 tohumda güçlü olan ≥ %65 kazanır.
  - `olaylar dakikaya gore sirali ve goller skora esit`.
- [ ] FAIL beklenir. Spec'teki formüllerle uygula:
  - Penaltı en fazla 20 tura kadar sürer, sonra belirleyici bir kuralla biter.
  - Boş grup varsa diğer ilk 11 oyuncularının ortalaması kullanılır, hiç oyuncu yoksa 50.
- [ ] PASS beklenir. Commit: `feat: mac simulasyonu ve kadro dogrulama`.

### Task 2: Otomatik doldurma ve bot (`js/otomatik.js`)

**Files:** Create `js/otomatik.js`, `tests/otomatik.test.js`.

**Interfaces:**
- Consumes: `kura.js` (`oyuncuCek`, `yerlestir`, `birak`, `uygunYuvalar`, `ilk11TamamMi`).
- Produces:
  - `otomatikDoldur(durum, oyuncular, rnd) -> durum`:
    - Önce havuz kartlarını uygun boş yuvalara koyar.
    - Sonra 11 tamamlanana kadar çeker ve yerleştirir.
    - Uymayan havuz kartını bırakır.
  - `botGelistir(durum, oyuncular, rnd, adet) -> durum`:
    - `adet` kadar çeker.
    - Kart, aynı mevkideki en zayıf ilk 11 oyuncusundan iyiyse onunla değiştirir. Çıkan oyuncu boş yedeğe gider, yer yoksa bırakılır.
    - Kart değişime değmiyorsa boş yedeğe konur, o da yoksa bırakılır.
    - Havuz sonunda boş kalır.
- [ ] Testler:
  - `otomatikDoldur gecerli 11 kurar`: boş ve kısmi durumlarda kontrol edilir. `kadroGecerliMi(kadroMesaji(d, 1))` doğru olmalı.
  - `botGelistir reytingi dusurmez ve havuzu bosaltir`.
  - `girdi durumu degismez`.
- [ ] FAIL, uygula, PASS. Commit: `feat: otomatik doldurma ve bot`.

### Task 3: Kupa, lig ve profil (`js/kupa.js`)

**Files:** Create `js/kupa.js`, `tests/kupa.test.js`.

**Interfaces:**
- Produces:
  - `PROFIL_ANAHTARI`.
  - `yeniProfil(ad)`.
  - `profilYukle(depo) -> Profil|null`.
  - `profilKaydet(profil, depo)`.
  - `lig(kupa) -> {ad, sinif}`.
  - `macBasladi(profil, macId)`: peşin ceza yazar. `bekleyenMac = {id, dusen}` olur; `dusen`, alt sınır nedeniyle gerçekten düşen miktardır.
  - `macBitti(profil, macId, kazandiMi)`: galibiyette `dusen + 30` geri eklenir.
  - `bekleyeniKesinlestir(profil)`.
  - `rakipGuncelle(profil, ad, kupa, sonuc: "g"|"m"|null)`.
  - `siralama(profil) -> [{ad, kupa, ben}]`.
  - Profil şekli: `{surum: 1, ad, kupa, galibiyet, maglubiyet, bekleyenMac: {id, dusen}|null, rakipler: {[ad]: {kupa, galibiyet, maglubiyet, son}}}`.
- [ ] Testler:
  - `galibiyette net +30, maglubiyette net -20`.
  - `kupa sifirin altina dusmez ve galibiyet yine +30 verir`.
  - Lig sınırları: 399, 400, 999, 1000, 1999, 2000.
  - `bekleyen mac kayip olarak kesinlesir`.
  - `yanlis macId profili degistirmez`.
  - `bozuk profil null doner`.
  - `siralama kendini ve rakipleri kupaya gore dizer`.
  - `girdi profil degismez`.
- [ ] FAIL, uygula, PASS. Commit: `feat: kupa, lig ve profil`.

### Task 4: Oda durum makinesi (`js/oda.js`)

**Files:** Create `js/oda.js`, `tests/oda.test.js`.

**Interfaces:**
- Consumes: Task 1.
- Produces:
  - `PROTOKOL_SURUMU`.
  - `odaKodUret(rnd)`.
  - `yeniOda(rol, ben, tohum)`.
  - `benimIndeks(oda)`.
  - `kuraTohumu(oda)`: `turet(odaTohumu, 100 * macNo + benimIndeks)`.
  - `odaGecis(oda, olay, oyuncular) -> {oda, gonder: [Mesaj]}`.
  - `OdaDurumu = {rol, asama, odaTohumu, macNo, tur, turSkor: [k, j], ben, rakip, kadrolar: {[tur]: [KadroMsj|null, KadroMsj|null]}, sonuclar, bekleyenSonuc, kazanan, sebep}`. İndeks 0 her zaman kurucudur.
  - Olaylar: `baglandi`, `mesaj`, `kadroHazir`, `macGosterildi`, `tekrar` (yalnızca kurucu), `koptu`.
  - Aşamalar: `bekliyor`, `kadro`, `kadroBekliyor`, `mac`, `bitti`, `iptal`.
  - Mesajlar:
    - `{tip: "merhaba", surum, ad, kupa}`.
    - `{tip: "basla", surum, tohum, macNo}`.
    - `{tip: "kadro", surum, kadro}`.
    - `{tip: "sonuc", surum, tur, skor, penalti}`.
- [ ] Testler: iki odayı bir test pompasıyla bağla.
  - `iki taraf ayni sonucu gorur`.
  - `2 tur alan kazanir ve bitti asamasina gecer`.
  - `surum uyusmazsa iptal`.
  - `gecersiz rakip kadrosu iptal eder`.
  - `sonuc uyusmazsa iptal`.
  - `kopunca kalan kazanir`. `bekliyor` aşamasında kopunca `iptal` olur.
  - `tekrar yeni macNo ile yeniden baslar`.
  - `bozuk mesaj cokertmez`.
- [ ] FAIL, uygula, PASS. Commit: `feat: oda durum makinesi`.

### Task 5: Ağ katmanı, PeerJS ve bot bağlantısı

**Files:** Create `js/ag.js`, `js/botbag.js`, `tests/botbag.test.js`, `vendor/peerjs.min.js` (npm `peerjs` paketinden `dist/peerjs.min.js`).

**Interfaces:**
- `olaylar = {baglandi(), mesaj(m), koptu(), hata(metin)}`.
- `agOdaKur(kod, olaylar) -> {gonder, kapat}`.
- `agOdayaKatil(kod, olaylar) -> {gonder, kapat}`.
- `botBaglantisi(olaylar, oyuncular, kulupler) -> {gonder, kapat}`:
  - Katılan rolünde bir `oda.js` tutar.
  - Mesajları zaman uyumsuz iletir.
  - Tur 1'de `otomatikDoldur`, tur 2 ve 3'te `botGelistir(…, 3)` kullanır.
- [ ] Test `botBaglantisi ile tam mac bitti asamasina ulasir`: kurucu oda ve bot, otomatik kadrolarla oynanır.
- [ ] Ağ hata metinleri:
  - Kod kullanımdaysa: "Bu oda kodu kullanımda".
  - Oda yoksa: "Oda bulunamadı".
  - Ağ hatasında: "Bağlantı kurulamadı: internetini kontrol et".
- [ ] Commit: `feat: peerjs ag katmani ve bot baglantisi`.

### Task 6: Ekranlar: menü, oda, tur, maç, sonuç, sıralama

**Files:**
- Create `js/oturum.js` (kadro ekranı denetleyicisi, `main.js`'ten taşınır), `js/menu.js`, `js/macEkrani.js`, `css/menu.css`.
- Modify `index.html`, `js/main.js`, `js/arayuz.js`.

- [ ] `kadroOturumu({durum, kayitli, cekimHakki, sure, hazirOlunca})` 1. aşama davranışını korur. Oda modunda "Hazır" düğmesi, geri sayım ve kalan çekim sayısı gösterilir. Süre bitince `otomatikDoldur` çalışır.
- [ ] Menü: ad sorma, "Tek Başına", "Oda Kur", "Odaya Katıl", "Bota Karşı", "Sıralama". Açılışta `bekleyeniKesinlestir` çalışır.
- [ ] Oda akışı `odaGecis` ile yürür. Maç ekranı `macOynat(sonuc, …)` tıklamayla atlanır. Sonuç ekranında kupa değişimi ve lig gösterilir, "Tekrar oyna" ve "Menü" düğmeleri bulunur.
- [ ] Kupa yazımı:
  - Ağ maçında rakibin `merhaba` mesajı gelince `macBasladi` çağrılır.
  - `bitti` aşamasında `macBitti` çağrılır.
  - Rakip `rakipGuncelle` ile güncellenir.
  - Bot maçı kupaya dokunmaz.
- [ ] Tarayıcıda doğrula:
  - Bot maçı baştan sona oynanır.
  - İki sekmeyle oda kur ve katıl: aynı skor görünmeli, kupalar +30 / −20 olmalı.
  - Bir sekme kapatılınca diğeri kazanmalı.
  - Tek Başına mod çalışmalı.
  - 375 px'de taşma olmamalı. Konsolda hata olmamalı.
- [ ] Commit: `feat: menu, oda, mac ve sonuc ekranlari`.
