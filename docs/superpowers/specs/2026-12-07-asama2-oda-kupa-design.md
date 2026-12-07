# 2. Aşama: Arkadaşla Oda, Otomatik Maç ve Kupa — Tasarım

## Amaç ve neden

Kullanıcının isteği: "arkadaşımla oda kurup karşılıklı kapıştırabileceğim ve bunun sıralaması olcak bişi aynı clash royaldeki gibi kupa kasma şeyi ama loldeki santarnç şeyi gibi de".

Kullanıcı, 1. aşamadaki kart çekme oyununu arkadaşıyla karşılıklı oynamak istiyor. İki taraf kadrolarını kurar, maçlar kendiliğinden oynanır (TFT tarzı), kazanan kupa toplar (Clash Royale tarzı).

## Hedefler

- Oda kurma ve katılma 5 harfli bir kodla yapılır. Hesap ya da sunucu kurulumu gerekmez (kullanıcı seçimi: "Hesapsız P2P").
- Maç 3 tur sürer, 2 turu alan kazanır.
- Her tur kadro geliştirme ile başlar. Ardından otomatik bir 90 dakikalık maç simülasyonu oynanır ve olay akışı gösterilir.
- Kupa ve lig sistemi vardır, kayıt yerel tutulur. Sıralama tablosu oyuncunun kendisini ve karşılaştığı arkadaşları gösterir.
- Bota karşı antrenman modu vardır. Kupa vermez ve arkadaş olmadan denemeyi sağlar.
- 1. aşamadaki tek kişilik mod aynen kalır.

## Hedef dışı

- Herkesin yer aldığı ortak bir sıralama tablosu. Bunun için sunucu gerekir. İleride Firebase'e geçilirse eklenebilir.
- Hesap ya da şifre.
- İkiden fazla oyunculu odalar.
- Güçlü hile önleme. Oyun arkadaşlar arasında oynandığı için kabul edildi.

## Anti-hedefler

Aşağıdakiler olursa, oyun teknik olarak çalışsa bile başarısızdır:

- İki ekranda farklı skor görünmesi.
- Bağlantı koptuğunda oyunun takılı kalması.
- Maçın tamamen şansa dayanması. Daha güçlü ve kimyası iyi kadro belirgin şekilde daha sık kazanmalıdır.
- Tur başına kadro kurmanın çok uzun sürmesi. Bunu önlemek için zamanlayıcı ve otomatik doldurma vardır.

## Kısıtlar

- 1. aşamanın kuralları (Global Constraints) aynen geçerlidir: mevki limiti 3, yedek 6, havuz 6, saf fonksiyonlar, tohumlu rastgelelik.
- Modül ya da derleme kullanılmaz. Dosyalar sırayla yüklenen script'lerdir ve her dosya benzersiz global isimler kullanır.
- İnternet yalnızca oda modunda gerekir. Tek kişilik mod ve bot modu `file://` üzerinden çevrimdışı çalışmaya devam eder.
- PeerJS kütüphanesi `vendor/peerjs.min.js` olarak projeye konur, CDN'den yüklenmez. Bağlantı için PeerJS'in ücretsiz aracı sunucusu (0.peerjs.com) ve Google STUN kullanılır.

## Yaklaşımlar

1. **Hesapsız P2P (PeerJS)**: seçilen yaklaşım.
   - Artısı: hesap gerekmez, hemen oynanır.
   - Eksisi: sıralama yerel tutulur, hile koruması zayıftır.
   - Eksisi: bazı kısıtlı ağlarda (simetrik NAT) TURN sunucusu olmadığı için bağlantı kurulamayabilir.
2. **Firebase**: ortak sıralama tablosu sağlar ve odalar kalıcıdır. Ancak kullanıcının hesap açması gerekir.
3. **Kendi sunucumuz**: barındırma gerekir.

Kullanıcı 1. yaklaşımı seçti.

## Maç akışı

1. **Bağlantı**:
   - Kurucu "Oda Kur"a basar. `wsl-<KOD>` kimliğiyle bir Peer açılır ve ekranda kod gösterilir.
   - Katılan kodu girer.
   - İki taraf `merhaba` mesajlarını değiş tokuş eder. Mesajda ad, kupa sayısı ve sürüm bulunur. Sürüm uyuşmazsa maç başlamaz.
2. **Ortak tohum**: kurucu 31 bitlik `odaTohumu` üretir ve `basla` mesajıyla gönderir. Her tarafın kura tohumu bu değerden türetilir: `turet(odaTohumu, taraf)` (taraf 0 = kurucu, 1 = katılan).
3. **Kulüp ve diziliş**: her taraf kendi tohumuyla `yeniOyun` çağırır ve kulüp çarkı oynar. Kulüpler farklı olabilir.
4. **Tur 1, kadro kurma**:
   - Süre 150 saniyedir.
   - Oyuncu, 1. aşamadaki gibi çekip yerleştirerek 11'i doldurur.
   - Süre bitince ya da "Hazır"a basılınca boş yuvalar `otomatikDoldur` ile doldurulur. Bu fonksiyon uygun adaylardan çeker ve ilk boş uygun yuvaya koyar.
   - Yedekler isteğe bağlıdır.
5. **Kadro gönderimi**:
   - Taraf `kadro` mesajını yollar: `{tur, kulupId, dizilis, ilk11: {yuvaId: oyuncuId}, yedekler: [id|null]}`. Yalnızca kimlikler gönderilir.
   - Alan taraf kadroyu `OYUNCULAR` üzerinden yeniden kurar ve `kadroGecerliMi` ile doğrular: kimlikler var, mevki yuvaya uyuyor, her mevki en fazla 3, kimlik tekrarı yok.
   - Geçersiz kadro gelirse maç iptal edilir.
6. **Simülasyon**:
   - İki taraf da `macOyna(macTohumu, evKadrosu, deplasmanKadrosu)` fonksiyonunu çalıştırır. `macTohumu = turet(odaTohumu, 10 + tur)` olur. Ev sahibi her zaman kurucudur.
   - Fonksiyon saftır, aynı girdiye aynı sonucu verir.
   - Kurucu sonucun özetini (`skor`) gönderir. Katılan kendi sonucuyla karşılaştırır. Fark çıkarsa "Senkron hatası" gösterilir ve maç iptal edilir. Bu bir güvenlik ağıdır, normalde olmaz.
7. **Tur 2 ve 3**:
   - Önce her taraf 3 ek kart çeker. Süre 60 saniyedir.
   - Eski 1. aşama hareketleri serbesttir: değiştirme, yedeğe alma, bırakma.
   - Ardından adım 5 ve 6 tekrarlanır.
8. **Bitiş**: 2 turu alan kazanır. Tur berabere bitmez, çünkü simülasyon gerekirse penaltı atışı oynar.

## Simülasyon (`js/mac.js`)

- **Takım gücü** dört değerden oluşur. Değerler ilk 11'deki ilgili mevkilerdeki reytinglerin ortalamasıdır, yedek etkisi 0,5 çarpanıyla eklenir.
  - `hucum`: SNT, SĞK, SLK, OOS.
  - `orta`: OS, DOS, OOS.
  - `savunma`: STP, SĞB, SLB, DOS.
  - `kaleci`: KL.
- **Kimya**: ilk 11'de aynı kulüpten ya da aynı ülkeden olan her oyuncu çifti +1 sayılır, toplam en fazla 10'dur. Kimya, gücün dört bileşenine `kimya * 0.3` puan olarak eklenir. Bu, "satranç" kararını (hangi kartı tutacağın) anlamlı kılar.
- **Akış**: 90 dakika 18 bloğa bölünür, her blok 5 dakikadır.
  - Her blokta topa sahip olma olasılığı `orta` farkına göre belirlenir: `0.5 + (ortaA - ortaB) / 100`, sonuç 0,3 ile 0,7 arasına sıkıştırılır.
  - Topa sahip olan takım bir atak dener. Pozisyon olasılığı `0.35 + (hucum - savunmaRakip) / 120` olur.
  - Pozisyon gol olur, olasılığı `0.33 + (hucum - kaleciRakip) / 150` olur.
  - Gol olmazsa kurtarış ya da kaçan pozisyon olayı yazılır.
  - Olasılıklar [0,05; 0,9] aralığına sıkıştırılır.
- **Olay**: `{dk, tur: "gol"|"kurtaris"|"kacti"|"penalti", taraf, oyuncuId}`. Golü atan oyuncu, hücum oyuncuları arasından reytinge göre ağırlıklı seçilir.
- **Penaltılar**: skor eşitse 5'er penaltı atılır. Eşitlik sürerse tek tek devam edilir. Gol olasılığı `0.75 + (hucum - kaleciRakip) / 200` olur.
- **Dönen değer**: `{skor: [a, b], penalti: [a, b] | null, kazanan: 0|1, olaylar}`.
- **Kabul ölçütü**: güç farkı 5 puan olan iki kadrodan güçlü olan, 1000 tohumluk denemede en az %65 kazanmalıdır. Testi vardır.

## Kupa ve lig (`js/kupa.js`)

- Galibiyet +30, mağlubiyet −20 kupa verir. Kupa sayısı 0'ın altına düşmez.
- Ligler:
  - Bronz: 0–399.
  - Gümüş: 400–999.
  - Altın: 1000–1999.
  - Şampiyon: 2000 ve üstü.
- Profil `localStorage` içinde `wsl_profil` anahtarında tutulur:
  `{surum: 1, ad, kupa, galibiyet, maglubiyet, bekleyenMac: macId|null, rakipler: {[ad]: {kupa, galibiyet, maglubiyet, son: ISO tarih}}}`.
- Sıralama tablosu, kendini ve rakipleri son bilinen kupaya göre sıralar. Rakip kupaları `merhaba` mesajından güncellenir.
- **Kaçana ceza**:
  - Maç başlarken profile peşin −20 yazılır ve `bekleyenMac` alanı doldurulur.
  - Maç normal biterse kayıp kesinleşir ya da galibiyet +50 ile düzeltilir. Böylece kazanan net +30 alır.
  - Bağlantı koparsa, kalan tarafa 10 saniyelik yeniden bağlanma bekleyişinin ardından galibiyet yazılır (peşin −20 geri alınıp +30 eklenir). Kaçan taraf peşin −20 ile kalır.
  - Sayfa kapatılıp açıldığında `bekleyenMac` doluysa peşin kayıp kesinleşir ve alan temizlenir.
- Bot maçları kupayı etkilemez.

## Ağ (`js/oda.js`, `js/ag.js`)

- `oda.js` saftır. Odanın durum makinesidir: `odaGecis(durum, olay) -> {durum, gonder: [mesaj]}`.
  - Durumlar: `bagliyor`, `bekliyor`, `kura`, `kadro`, `kadroBekliyor`, `mac`, `bitti`, `iptal`.
  - Olaylar: yerel eylemler ve gelen mesajlar.
- `ag.js`, PeerJS üzerine ince bir sarmalayıcıdır: `odaKur(kod, geriCagir)`, `odayaKatil(kod, geriCagir)`, `gonder(mesaj)`, `kapat()`. Test edilmez; elle ve tarayıcıda doğrulanır.
- Mesaj türleri: `merhaba`, `basla`, `kadro`, `sonuc`, `ayril`. Her mesaja `surum` alanı eklenir.
- Oda kodu 5 harftir ve karışmayan harflerden seçilir (`ABCDEFGHJKMNPQRSTUVWXYZ`).

## Ekranlar

- **Menü** (açılış): "Tek Başına" (1. aşama), "Oda Kur", "Odaya Katıl" (kod girişi), "Bota Karşı", "Sıralama". Üstte ad, kupa ve lig rozeti bulunur. Ad ilk açılışta bir kez sorulur.
- **Bekleme**: oda kodu büyük harflerle ve "Kopyala" düğmesiyle gösterilir. Ardından "Rakip bekleniyor…" yazısı görünür.
- **Kadro kurma**: 1. aşama ekranının aynısıdır. Ek olarak tur (1/3), tur skoru, geri sayım ve "Hazır" düğmesi bulunur. Rakibin hazır olup olmadığı görünür.
- **Maç**:
  - İki kulüp logosu, skor tabelası ve hızla ilerleyen dakika sayacı gösterilir. Hızlandırılmış maç yaklaşık 20 saniye sürer, tıklayınca atlanır.
  - Olay akışı satırları yer alır, gol satırında oyuncu adı ve küçük kart görünür.
  - Sonunda iki tarafın güç ve kimya özeti gösterilir.
- **Sonuç**: kazanan, kupa değişimi (+30 / −20) ve lig rozeti gösterilir. "Tekrar oyna" aynı odada yeni maç başlatır.

## Kullanıcının kararları

- Bağlantı yolu hesapsız P2P'dir (PeerJS).
- Akış 3 tur sürer, her turda kadro geliştirilir ve maç otomatik oynanır. Kupa ve lig sistemi vardır. Bu akış, kullanıcı "Phase 2 başla" dedikten sonra önerildi ve bağlantı seçimiyle birlikte onaylandı.

## Benim kararlarım (düzeltilebilir)

- Süreler: tur 1 için 150 sn, tur 2 ve 3 için 60 sn. Tur 2 ve 3'te 3 ek kart çekilir.
- Kupa: +30 / −20. Lig sınırları yukarıdaki gibidir.
- Kaçan kaybeder kuralı ve 10 saniyelik yeniden bağlanma bekleyişi.
- Bot modu eklenir. Bot, kurayı rastgele ve otomatik doldurma ile yapar.
- Kimya kuralı ve simülasyon katsayıları. Katsayılar, "güçlü takım %65 kazanır" testini geçecek şekilde ayarlanabilir.

## Uygulamayı yapana bırakılanlar

- Maç ekranının görsel detayları ve animasyon süreleri.
- Olay metinleri.
- PeerJS bağlantı hatalarının kullanıcıya gösterilen mesajları. Mesajlar Türkçe ve anlaşılır olmalıdır.
