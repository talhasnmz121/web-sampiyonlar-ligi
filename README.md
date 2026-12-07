# Web Şampiyonlar Ligi

Tarayıcıda çalışan, **2026/27 UEFA Şampiyonlar Ligi**'ndeki 36 takımın gerçek kadrolarından kart çekerek kendi takımını kurduğun menajer oyunu. Eski sürümün ("web şampiyonlar ligi", `lowrayder` deposu) sıfırdan yeniden yazılmış hâlidir.

## Nasıl oynanır?

1. Oyun açılınca **kulüp çarkı** döner. Sana rastgele bir Şampiyonlar Ligi kulübü, onun **logosu, teknik direktörü ve hocanın fotoğrafı** gelir. Diziliş de rastgele çekilir (4-3-3, 4-4-2, 4-2-3-1, 3-5-2, 3-4-3 ya da 5-3-2).
2. **Oyuncu Çek**'e bas. Kart açılış animasyonunda sırayla bayrak, mevki ve kulüp görünür, ardından kart döner. Kartın rengi reytinge göre değişir: bronz, gümüş, altın ya da özel. Animasyonu atlamak için ekrana tıkla.
3. Kart havuza düşer ve seçili gelir. Sahada **yalnızca o mevkiye uyan yuvalar parlar**. Kaleci forvete, bek stopere konamaz.
4. İlk 11 bitene kadar yalnızca boş mevkiler için oyuncu çekilir. Sonra 6 kişilik yedek kulübesini doldurursun.
5. Kadroda aynı mevkiden **en fazla 3 oyuncu** olabilir. Aynı oyuncu iki kez gelmez.
6. Sahadaki ya da yedekteki bir karta tıklarsan kart havuza döner. **Seçili kartı bırak** ise kartı havuzdan atar.
7. Oyun otomatik kaydedilir. Sayfayı kapatıp açınca kaldığın yerden devam edersin.

**Mevkiler:** KL (kaleci), SĞB/SLB (sağ/sol bek), STP (stoper), DOS (defansif orta saha), OS (orta saha), OOS (ofansif orta saha), SĞK/SLK (sağ/sol kanat), SNT (santrfor).

## Çalıştırma

`index.html` dosyasına çift tıklaman yeterli. Kurulum ve internet gerekmez, bütün görseller `assets/` klasöründe.

## Veriyi yenileme

Kadrolar Wikipedia'dan bir kez çekilip `data/` klasörüne yazılır. Güncellemek için:

```
python tools/veri_cek.py          # önbellekteki cevapları kullanır
python tools/veri_cek.py --taze   # her şeyi yeniden indirir
```

- Reyting ve 6 özellik hiçbir ücretsiz kaynakta bulunmadığı için hesaplanır. Kulübün UEFA katsayısı 68–86 arası bir güce çevrilir ve oyuncuya özel, her çalıştırmada aynı kalan ±4'lük bir oynama eklenir.
- Tanınmış oyuncuların reytingi `tools/yildizlar.json` dosyasından gelir.
- Özellikler mevki şablonuna göre dağıtılır (`tools/ayristir.py`).

## Testler

```
node --test tests/
python -m unittest tools/test_ayristir.py
```

## Dosyalar

| Klasör | İçerik |
|-|-|
| `js/` | `kura.js` (kurallar), `durum.js` (kayıt), `dizilis.js`, `rastgele.js` (tohumlu rastgele), `kart.js`, `acilis.js` (animasyonlar), `arayuz.js`, `main.js` |
| `css/` | `temel.css`, `saha.css`, `kart.css`, `animasyon.css` |
| `data/` | Otomatik üretilen oyuncu ve kulüp verisi, `kaynaklar.md` (görsel lisansları) |
| `tools/` | Wikipedia veri betiği ve testleri |
| `docs/` | Tasarım belgesi ve uygulama planı |

## Görseller ve lisans

- Oyuncu ve hoca fotoğrafları Wikimedia Commons'tan alınmıştır, her biri kendi lisansıyla yazarına aittir. Liste `data/kaynaklar.md` dosyasında.
- Kulüp logoları ilgili kulüplerin tescilli markalarıdır ve yalnızca eğitim amaçlı kullanılmıştır.
- Bayraklar flagcdn.com'dan alınmıştır.
- Kart tasarımı bu projeye özgüdür.

## Sıradaki adım (2. aşama)

Arkadaşınla oda kurup karşılıklı maç yapma ve Clash Royale tarzı kupa sıralaması. Ayrıntılar `docs/tasarim.md` 6. bölümde.

---
Hazırlayan: Talha Sönmez
