# Web Şampiyonlar Ligi — Tasarım (v2, sıfırdan)

Tarih: 2026-12-07 · Eski sürüm: `talhasnmz121/lowrayder` → `web şampiyonlar ligi/`

## 1. Amaç

Eski oyunda butona basınca sahte bir havuza oyuncu düşüyor, kadro kurulup bitiyordu. Yeni sürümde bu döngü aynı kalıyor: oyuncu çekiyorsun, kendi 11'ini ve yedeklerini kuruyorsun. Değişenler şunlar:

- Kura **animasyonlu bir kart açılışıyla** yapılıyor ve kartlar örnek görseldeki düzende: reyting, mevki, bayrak, fotoğraf, isim ve 6 özellik.
- Havuzda **2026/27 Şampiyonlar Ligi'ndeki 36 takımın gerçek kadroları** var.
- Kura rastgele ama **mevki kurallı**.
- Oyun başında **kulüp ve diziliş de rastgele** çekiliyor. Kulübün **logosu, hocası ve hocanın fotoğrafı** otomatik geliyor.

## 2. Hedefler / Hedef dışı / Olmaması gerekenler

**Hedefler (kullanıcının istekleri)**
1. "Oyuncu Çek" butonuna basınca animasyonlu kart açılışı olsun.
2. Kartlarda reyting, mevki, bayrak, fotoğraf, isim ve 6 özellik (HIZ, ŞUT, PAS, DRİ, DEF, FİZ) bulunsun.
3. Havuz, şu anki Şampiyonlar Ligi'nin bütün oyuncularından oluşsun.
4. Aynı mevkiden en fazla 3 oyuncu gelsin. Kaleciler üst üste yığılmasın. Kaleci forvete konamasın.
5. Mevkiler ayrıntılı olsun: bek stoper sayılmasın, kanat forvet sayılmasın.
6. Diziliş rastgele çekilsin.
7. Kulüp rastgele çekilsin, hocası otomatik gelsin. Kulüp logosu ve hoca fotoğrafı ekranda görünsün.

**Hedef dışı (bu sürümde yok)**
- Maç veya turnuva simülasyonu. Eski `takimlar` rakip listesi bir sonraki adımın konusu.
- Puan, para ya da paket ekonomisi. Eski "Kalan Puan" yazısı kaldırılıyor.
- Hesap, sunucu, çok oyunculu oyun.

**Olmaması gerekenler (çalışsa bile başarısız sayılır)**
- Kaleci forvette görünürse ya da bek stoper yuvasına girerse.
- Oyun internetsiz açılınca resimler boş gelirse (eski sürümün sorunu buydu).
- Kart yazıları taşıp üst üste binerse (eski sürümün sorunu buydu).
- EA FC kart görselinin birebir kopyası olursa. Düzen aynı kalabilir ama çerçeve özgün olmalı.

## 3. Kısıtlar

- Saf HTML, CSS ve JavaScript (eski projeyle aynı teknoloji). Kurulum ya da derleme yok, `index.html` dosyasına çift tıklayınca açılmalı.
- `file://` ile açıldığı için `fetch` ve ES modülleri kullanılamaz. Veri, eskisi gibi `<script>` ile yüklenen JS dosyalarında duracak.
- Bütün görseller proje klasörüne indirilecek. Oyun çalışırken internete hiç istek atmayacak.
- Masaüstü ve telefon ekranında düzgün görünecek.

## 4. Yaklaşımlar (veri kaynağı)

| | Yaklaşım | Artısı | Eksisi |
|-|-|-|-|
| A | API-Football (ücretsiz anahtar) | Fotoğraf, logo ve hoca tek kaynakta | Kayıt gerekiyor, ücretsiz planın bu sezonu kapsayıp kapsamadığı belirsiz |
| **B** | **Wikipedia (seçilen)** | Kayıt yok, 36 takım ve kadrolar güncel, ayrıntılı mevki var | Bazı oyuncuların fotoğrafı yok, sayfa düzenleri değişken |
| C | Bilgimden elle yazma | Hızlı | Kadrolar eski kalır, fotoğraf olmaz |

Kullanıcı **B**'yi seçti.

## 5. Nasıl yapılacak

### 5.1 Veri hattı (bir kez çalıştırılır): `tools/veri_cek.py`

Python 3.12 ve yalnızca standart kütüphane (`urllib`, `json`, `re`) kullanılacak.

1. **Takımlar:** `2026–27 UEFA Champions League league phase` sayfasının "Teams and seeding" bölümünden 36 takım, ülkeleri ve UEFA katsayıları alınır.
2. **Kulüp bilgisi:** Her kulübün sayfasındaki bilgi kutusundan şunlar okunur:
   - `manager` / `head coach` alanından hoca.
   - `image` alanından logo dosyası.
   - "Current squad" / "First-team squad" bölümündeki `{{Fs player}}` satırlarından forma numarası, uyruk, kaba mevki (GK/DF/MF/FW) ve oyuncu sayfası. "Out on loan" ve altyapı bölümleri **alınmaz**.
3. **Oyuncu ayrıntısı:** Oyuncu sayfaları 50'şerli gruplar hâlinde istenir (`prop=revisions|pageimages`). Bilgi kutusundaki `position` alanından ayrıntılı mevki, sayfa görselinden fotoğraf alınır. Hoca sayfaları da aynı yolla işlenir.
4. **Mevki eşleme:** Kaynaktaki mevkiler oyunun 10 mevkisine çevrilir. Ayrıntılı mevki bulunamazsa kaba mevkiye göre varsayılan atanır: DF→STP, MF→OS, FW→SNT.

   | Oyun kodu | Kaynak örnekleri |
   |-|-|
   | KL | Goalkeeper |
   | SĞB / SLB | Right-back, Right wing-back / Left-back, Left wing-back |
   | STP | Centre-back, Defender |
   | DOS | Defensive midfielder |
   | OS | Central midfielder, Midfielder |
   | OOS | Attacking midfielder |
   | SĞK / SLK | Right winger / Left winger. "Winger" tek başına yazılıyorsa rastgele ama oyuncuya göre hep aynı taraf seçilir |
   | SNT | Striker, Centre-forward, Forward |
5. **Görseller:** Oyuncu ve hoca fotoğrafları (300 piksel), kulüp logoları ve bayraklar `assets/` altına indirilir. Fotoğrafı olmayanlara yerel bir siluet görseli gösterilir.
6. **Reyting ve özellikler:** Hiçbir ücretsiz kaynakta bulunmadığı için hesaplanır.
   - Genel reyting = kulüp gücü (UEFA katsayısından 68–86 aralığına ölçeklenir) + oyuncuya özel, tekrar çalıştırınca değişmeyen bir oynama (±4).
   - Tanınmış yaklaşık 150 yıldız için reyting `tools/yildizlar.json` dosyasından elle verilir. Örnek: Mbappé 92, Haaland 91.
   - 6 özellik mevki şablonuna göre dağıtılır. Örnek: STP'de DEF ve FİZ yüksek, SĞK'de HIZ ve DRİ yüksek. Kalecilerde kartta 6 kaleci özelliği gösterilir.
7. **Çıktılar:**
   - `data/oyuncular.js`: `const OYUNCULAR = [...]`
   - `data/kulupler.js`: `const KULUPLER = [...]`
   - `data/kaynaklar.md`: fotoğrafların lisans ve yazar bilgileri
   - Konsola bir rapor: takım başına oyuncu sayısı, fotoğrafı eksik olanlar, mevkisi tahmin edilenler.

### 5.2 Oyun akışı

1. **Yeni oyun:** Kulüp çarkı döner ve rastgele bir kulüpte durur. Logo, kulüp adı, hoca adı ve hoca fotoğrafı üst panele yerleşir. Ardından rastgele bir diziliş çekilir.
2. **Dizilişler** ve mevki yuvaları:

   | Diziliş | Defans | Orta saha | Hücum |
   |-|-|-|-|
   | 4-3-3 | SLB, STP, STP, SĞB | OS, DOS, OS | SLK, SNT, SĞK |
   | 4-4-2 | SLB, STP, STP, SĞB | SLK, OS, OS, SĞK | SNT, SNT |
   | 4-2-3-1 | SLB, STP, STP, SĞB | DOS, DOS, SLK, OOS, SĞK | SNT |
   | 3-5-2 | STP, STP, STP | SLB, DOS, OOS, OS, SĞB | SNT, SNT |
   | 3-4-3 | STP, STP, STP | SLB, OS, OS, SĞB | SLK, SNT, SĞK |
   | 5-3-2 | SLB, STP, STP, STP, SĞB | OS, DOS, OS | SNT, SNT |

   Her dizilişin başında bir KL yuvası da var.
3. **Oyuncu Çek kuralları:**
   - İlk 11 tamamlanana kadar yalnızca **dizilişte boş kalan bir mevkiye uyan** oyuncu çekilir.
   - 11 tamamlanınca 6 kişilik yedek kulübesi için çekilir.
   - Kadroda (ilk 11 + yedek + havuz) **aynı mevkiden en fazla 3** oyuncu olur.
   - Aynı oyuncu iki kez gelmez.
   - Uygun aday kalmazsa buton kapanır ve nedenini gösterir.
4. **Kart açılışı (yaklaşık 3,5 saniye, tıklayınca atlanır):**
   - Ekran kararır ve ışık efektiyle kapalı bir kart gelir.
   - Sırayla bayrak, mevki ve kulüp logosu açılır.
   - Kart döner ve tam yüzü görünür.
   - Işığın rengi reytinge göre değişir: bronz (<70), gümüş (70–79), altın (80–86), özel (87+).
   - Ardından kart havuza düşer.
5. **Yerleştirme:**
   - Havuzdaki bir kart seçilince **yalnızca uyumlu yuvalar** parlar. Diğer yuvalara tıklanamaz.
   - Yedek kulübesine her mevki konabilir.
   - Sahadaki ya da yedekteki bir karta tıklanınca kart havuza döner.
   - "Bırak" butonu kartı havuzdan atar ve oyuncu genel havuza geri döner.
6. **Takım reytingi:** İlk 11 tam ağırlıkla, yedekler yarım ağırlıkla sayılır (eski oyunla aynı).
7. **Kayıt:** Oyun durumu `localStorage`'da tutulur. Sayfa yenilenince kaldığın yerden devam edersin.

### 5.3 Görünüm

- **Kart:** Örnek görseldeki düzen kullanılır: sol üstte reyting ve mevki, altında bayrak, sağda fotoğraf, ortada isim, altta 2×3 özellik.
  - Çerçeve ve doku özgün olacak, CSS ile çizilecek ve renk reyting kademesine göre değişecek. EA kart görseli kopyalanmayacak.
  - Sahada kartın küçük hâli, havuzda ve açılışta büyük hâli gösterilecek. Yazılar kartın boyutuna göre ölçeklenecek ve taşmayacak.
- **Saha:** Çizgileri, ceza sahaları ve orta yuvarlağı olan bir saha. Yuvalar diziliş koordinatlarına göre yerleşir.
- **Üst panel:** Kulüp logosu, kulüp adı, hoca fotoğrafı ve adı, diziliş, takım reytingi, Oyuncu Çek ve Yeni Oyun butonları.
- **Telefon:** Saha üstte, yedekler ve havuz altta yatay kaydırılabilir.

### 5.4 Dosya yapısı

```
web şampiyonlar ligi/
  index.html
  css/  temel.css  kart.css  saha.css  animasyon.css
  js/   durum.js (durum + kayıt)  kura.js (kurallar)  dizilis.js
        kart.js (kart çizimi)  acilis.js (animasyon)  arayuz.js  main.js
  data/ oyuncular.js  kulupler.js  kaynaklar.md
  assets/ oyuncu/ hoca/ logo/ bayrak/ siluet.svg
  tools/ veri_cek.py  yildizlar.json
  tests/ testler.html  (tarayıcıda çalışan kura kuralı testleri)
  docs/ tasarim.md
  README.md
```

### 5.5 2. aşamaya hazırlık (1. aşamada uyulacak kurallar)

- Kura kuralları, kadro durumu ve reyting hesabı **ekrana dokunmayan saf fonksiyonlar** olarak yazılacak (`kura.js`, `durum.js`). 2. aşamada aynı kod sunucuda ya da iki oyuncuda aynen çalışacak.
- Rastgelelik tohumlu bir üreteçle (`rastgele(tohum)`) yapılacak. Aynı tohumu alan iki oyuncu aynı kurayı görür.

## 6. 2. aşama: Arkadaşla oda ve kupa sıralaması (taslak, ayrıca tasarlanacak)

Kullanıcının isteği: "arkadaşımla oda kurup karşılıklı kapıştırabileceğim ve bunun sıralaması olcak bişi aynı clash royaldeki gibi kupa kasma şeyi ama loldeki satranç şeyi gibi de". Taslak olarak anladığım:

- **Oda:** Bir oyuncu oda kurar ve kodu arkadaşına verir, arkadaşı kodla katılır.
- **Maç (LoL'deki "satranç" modu, yani TFT tarzı otomatik savaş):** İki oyuncu aynı anda kura çekip kadro kurar. Ardından maç kendi kendine oynanır ve sonuç kadroların gücüne, mevki uyumuna ve biraz şansa göre belirlenir.
- **Kupa (Clash Royale tarzı):** Galibiyet kupa kazandırır, mağlubiyet kupa kaybettirir. Kupa sayısına göre lig kademeleri ve bir sıralama tablosu olur.

Açık konular (1. aşamadan sonra konuşulacak):
- Sunucu seçimi. Örneğin ücretsiz bir gerçek zamanlı veritabanı (Firebase ya da Supabase) veya kendi küçük sunucumuz. Bu seçim hesap açmayı gerektirir ve hesabı kullanıcı açar.
- Oyuncu kimliği ve hile önleme.
- Maçın tam akışı: tur sayısı, kura sırası, ortak ya da ayrı havuz.

## 7. Uygulamayı yapana bırakılanlar

- Animasyonun tam zamanlaması ve efektleri.
- Renk tonları.
- Kart çerçevesinin süs detayları.
- Bilinmeyen Wikipedia mevki ifadelerinin eşlemeye eklenmesi.
- Yıldız listesindeki reyting değerleri. Makul olmaları ve bir oyuncunun kulübünün gücünden çok sapmaması yeterli.
