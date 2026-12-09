"""2026/27 Şampiyonlar Ligi ve 6 büyük ligin tüm kulüplerini Wikipedia'dan çekip data/*.js ve assets/ üretir.

Kullanım:  python tools/veri_cek.py           (önbellek varsa onu kullanır)
           python tools/veri_cek.py --taze    (önbelleği yok sayar)
"""

import hashlib
import http.client
import json
import os
import re
import sys
import time
import unicodedata
import urllib.error
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ayristir import (  # noqa: E402
    _isim_ve_sayfa,
    sayfa_var_mi,
    bilgi_kutusu_alani,
    fifa_iso2,
    kadro_ayikla,
    kulup_gucu,
    lig_gucu,
    lig_tablosu_ayikla,
    mevki_esle,
    ozellik_uret,
    reyting_hesapla,
    takimlari_ayikla,
    tablo_sablonu,
)

KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ONBELLEK = os.path.join(KOK, "tools", ".onbellek")
API = "https://en.wikipedia.org/w/api.php"
LIG_SAYFASI = "2026–27 UEFA Champions League league phase"
SEZON, ONCEKI_SEZON = "2026–27", "2025–26"
# Ülke ligleri: (ülke kodu, Wikipedia adı, en güçlü kulübün gücü, en zayıfınki).
# Şampiyonlar Ligi kulüpleri UEFA katsayısından gelen güçlerini korur.
ULKE_LIGLERI = [
    ("ENG", "Premier League", 80, 72),
    ("ESP", "La Liga", 79, 70),
    ("ITA", "Serie A", 79, 70),
    ("GER", "Bundesliga", 79, 70),
    ("FRA", "Ligue 1", 77, 68),
    ("TUR", "Süper Lig", 74, 66),
]
USER_AGENT = "ChampionsCardGame/0.1 (educational project)"
GRUP = 25
BEKLEME = 1.0
HIZ_SINIRI_BEKLEME = 15
DENEME = 6
FOTO_GENISLIK = 300
LOGO_GENISLIK = 200
INDIRME_ISCI = 3
TAZE = "--taze" in sys.argv


def _istek(url):
    son_hata = None
    for deneme in range(DENEME):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
            with urllib.request.urlopen(req, timeout=60) as cevap:
                return cevap.read()
        except urllib.error.HTTPError as hata:
            son_hata = hata
            bekle = hata.headers.get("Retry-After") if hata.code == 429 else None
            time.sleep(int(bekle) if bekle and bekle.isdigit() else HIZ_SINIRI_BEKLEME * (deneme + 1))
        except (urllib.error.URLError, TimeoutError, ConnectionError, http.client.IncompleteRead) as hata:
            son_hata = hata
            time.sleep(1 + deneme * 2)
    raise RuntimeError(f"İstek başarısız: {url[:120]} ({son_hata})")


def api(parametreler):
    """Önbellekli Wikipedia API çağrısı; 'continue' sayfalarını birleştirir."""
    parametreler = {**parametreler, "format": "json", "formatversion": "2"}
    anahtar = hashlib.md5(json.dumps(parametreler, sort_keys=True).encode()).hexdigest()
    yol = os.path.join(ONBELLEK, anahtar + ".json")
    if not TAZE and os.path.exists(yol):
        with open(yol, encoding="utf-8") as f:
            return json.load(f)
    birlesik = {"pages": {}, "redirects": [], "normalized": [], "parse": None}
    devam = {}
    while True:
        url = API + "?" + urllib.parse.urlencode({**parametreler, **devam})
        veri = json.loads(_istek(url))
        time.sleep(BEKLEME)
        if "error" in veri:
            raise RuntimeError(f"API hatası: {veri['error']}")
        if "parse" in veri:
            birlesik["parse"] = veri["parse"]
        sorgu = veri.get("query", {})
        for sayfa in sorgu.get("pages", []):
            mevcut = birlesik["pages"].setdefault(sayfa["title"], {})
            for k, v in sayfa.items():
                if k not in mevcut or not mevcut[k]:
                    mevcut[k] = v
        birlesik["redirects"] += sorgu.get("redirects", [])
        birlesik["normalized"] += sorgu.get("normalized", [])
        if "continue" not in veri:
            break
        devam = veri["continue"]
    os.makedirs(ONBELLEK, exist_ok=True)
    with open(yol, "w", encoding="utf-8") as f:
        json.dump(birlesik, f, ensure_ascii=False)
    return birlesik


def sayfalar(basliklar, prop, ek=None):
    """İstenen başlık -> sayfa sözlüğü (normalleştirme ve yönlendirmeler çözülür)."""
    sonuc = {}
    benzersiz = list(dict.fromkeys(b for b in basliklar if b))
    for i in range(0, len(benzersiz), GRUP):
        grup = benzersiz[i:i + GRUP]
        veri = api({"action": "query", "titles": "|".join(grup), "prop": prop, "redirects": "1", **(ek or {})})
        esle = {n["from"]: n["to"] for n in veri["normalized"]}
        esle.update({r["from"]: r["to"] for r in veri["redirects"]})
        for baslik in grup:
            hedef = baslik
            for _ in range(3):
                hedef = esle.get(hedef, hedef)
            if sayfa_var_mi(veri["pages"].get(hedef)):
                sonuc[baslik] = veri["pages"][hedef]
    return sonuc


def icerik(sayfa):
    try:
        return sayfa["revisions"][0]["slots"]["main"]["content"]
    except (KeyError, IndexError, TypeError):
        return ""


def slug(metin):
    duz = unicodedata.normalize("NFKD", metin).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", "-", duz).strip("-")


def dosya_adi(ham):
    if not ham:
        return None
    ham = re.sub(r"^\[\[(?:File|Image):", "", ham.strip(), flags=re.I)
    ham = ham.split("|")[0].split("]]")[0].strip()
    return ham or None


def kisa_ad(ad):
    parcalar = ad.split()
    return (parcalar[-1] if parcalar else ad).upper()


def takimlari_getir():
    bolumler = api({"action": "parse", "page": LIG_SAYFASI, "prop": "sections"})["parse"]["sections"]
    no = next(b["index"] for b in bolumler if "Teams" in b["line"])
    wikitext = api({"action": "parse", "page": LIG_SAYFASI, "prop": "wikitext", "section": no})["parse"]["wikitext"]
    takimlar = takimlari_ayikla(wikitext)
    if len(takimlar) != 36:
        raise RuntimeError(f"36 takım bekleniyordu, {len(takimlar)} bulundu")
    return takimlar


def lig_tablosu(sezon, lig):
    """Sezon sayfasının 'League table' bölümü; tablo şablondaysa şablon okunur."""
    sayfa = f"{sezon} {lig}"
    bolumler = api({"action": "parse", "page": sayfa, "prop": "sections"})["parse"]["sections"]
    no = next((b["index"] for b in bolumler if b["line"].strip().lower() in ("league table", "table", "standings")
               and b["index"]), None)
    if no is None:
        raise RuntimeError(f"{sayfa}: puan tablosu bölümü yok")
    wikitext = api({"action": "parse", "page": sayfa, "prop": "wikitext", "section": no})["parse"]["wikitext"]
    sablon = tablo_sablonu(wikitext)
    if sablon:
        wikitext = api({"action": "parse", "page": sablon, "prop": "wikitext"})["parse"]["wikitext"]
    return lig_tablosu_ayikla(wikitext)


def lig_takimlari_getir():
    """Her ligin bu sezonki kulüpleri; güç geçen sezonun son sırasından (yeni çıkanlar en alta)."""
    takimlar = []
    for ulke, lig, ust, alt in ULKE_LIGLERI:
        simdi = lig_tablosu(SEZON, lig)["takimlar"]
        onceki = lig_tablosu(ONCEKI_SEZON, lig)
        onceki_kod = {t["kod"]: t for t in onceki["takimlar"]}
        sira = [onceki_kod[k] for k in onceki["sira"] if k in onceki_kod]
        def sira_no(t):
            # Sayfa adı sezondan sezona değişebilir (yönlendirme); görünen adla da eşlenir.
            for i, o in enumerate(sira):
                if t["sayfa"] == o["sayfa"] or t["ad"] == o["ad"]:
                    return i
            return len(sira) + simdi.index(t)
        sirali = sorted(simdi, key=sira_no)
        if len(sirali) < 16:
            raise RuntimeError(f"{lig}: yalnızca {len(sirali)} takım bulundu")
        print(f"{lig}: {len(sirali)} takım (geçen sezon sırası {'var' if sira else 'yok'})")
        for i, t in enumerate(sirali):
            takimlar.append({"sayfa": t["sayfa"], "ad": t["ad"], "ulke": ulke, "katsayi": 0,
                             "guc": lig_gucu(i, len(sirali), ust, alt)})
    return takimlar


def tum_takimlar(kulup_sayfalari, sl_takimlari, lig_takimlari):
    """Şampiyonlar Ligi ve lig listeleri, Wikipedia'daki gerçek sayfa adına göre birleştirilir."""
    gorulen, sonuc = set(), []
    for t in sl_takimlari + lig_takimlari:
        sayfa = kulup_sayfalari.get(t["sayfa"])
        anahtar = sayfa["title"] if sayfa else t["sayfa"]
        if anahtar in gorulen:
            continue
        gorulen.add(anahtar)
        sonuc.append(t)
    return sonuc


def indir(url, hedef):
    if os.path.exists(hedef) and not TAZE:
        return True
    try:
        veri = _istek(url)
    except RuntimeError:
        return False
    os.makedirs(os.path.dirname(hedef), exist_ok=True)
    with open(hedef, "wb") as f:
        f.write(veri)
    return True


def uzanti(url, varsayilan=".jpg"):
    son = os.path.splitext(urllib.parse.urlparse(url).path)[1].lower()
    return son if son in (".jpg", ".jpeg", ".png", ".gif", ".webp") else varsayilan


def js_yaz(yol, ad, veri):
    with open(yol, "w", encoding="utf-8") as f:
        f.write("// Otomatik üretildi: tools/veri_cek.py — elle düzenlemeyin.\n")
        f.write(f"const {ad} = {json.dumps(veri, ensure_ascii=False, separators=(',', ':'))};\n")
        f.write(f'if (typeof module !== "undefined") module.exports = {{ {ad} }};\n')


def kulupleri_hazirla(takimlar, kulup_sayfalari):
    katsayilar = [t["katsayi"] for t in takimlar if "guc" not in t]
    en_dusuk, en_yuksek = min(katsayilar), max(katsayilar)
    kulupler, ham_oyuncular, hoca_sayfalari, logo_dosyalari = [], [], {}, {}
    for t in takimlar:
        wt = icerik(kulup_sayfalari.get(t["sayfa"], {}))
        kid = slug(t["ad"])
        if any(k["id"] == kid for k in kulupler):
            kid = f"{kid}-{t['ulke'].lower()}"
        hoca_ham = bilgi_kutusu_alani(wt, ["manager", "head coach", "headcoach", "coach"]) or ""
        hoca_ad, hoca_sayfa = _isim_ve_sayfa(hoca_ham)
        hoca_sayfalari[kid] = hoca_sayfa
        logo_dosyalari[kid] = dosya_adi(bilgi_kutusu_alani(wt, ["image", "logo", "crest"]))
        guc = t["guc"] if "guc" in t else kulup_gucu(t["katsayi"], en_dusuk, en_yuksek)
        kulupler.append({"id": kid, "ad": t["ad"], "ulke": t["ulke"], "katsayi": t["katsayi"], "guc": guc,
                         "logo": None, "hoca": {"ad": hoca_ad or "Bilinmiyor", "foto": None}})
        for o in kadro_ayikla(wt):
            ham_oyuncular.append({**o, "kulupId": kid, "guc": guc})
    return kulupler, ham_oyuncular, hoca_sayfalari, logo_dosyalari


def oyunculari_hazirla(ham_oyuncular, oyuncu_sayfalari, yildizlar, indirmeler, kaynak_dosyalari, rapor):
    oyuncular, gorulen = [], set()
    for o in ham_oyuncular:
        sayfa = oyuncu_sayfalari.get(o["sayfa"]) if o["sayfa"] else None
        anahtar = sayfa["title"] if sayfa else f'{o["kulupId"]}:{o["ad"]}'
        if anahtar in gorulen:
            continue
        gorulen.add(anahtar)
        if not sayfa:
            rapor["sayfasiz"].append(anahtar)
        pozisyon = bilgi_kutusu_alani(icerik(sayfa), ["position", "positions"]) if sayfa else None
        if not pozisyon and o["kaba"] != "GK":
            rapor["mevki_tahmini"].append(anahtar)
        mevki = mevki_esle(pozisyon, o["kaba"], anahtar)
        reyting = reyting_hesapla(anahtar, o["guc"], yildizlar)
        oid = "p" + hashlib.md5(anahtar.encode("utf-8")).hexdigest()[:8]
        foto = None
        thumb = (sayfa or {}).get("thumbnail", {}).get("source")
        if thumb:
            foto = f"assets/oyuncu/{oid}{uzanti(thumb)}"
            indirmeler.append((thumb, foto))
            kaynak_dosyalari.add(sayfa.get("pageimage"))
        else:
            rapor["fotosuz"].append(anahtar)
        iso = fifa_iso2(o["uyruk_fifa"])
        if iso:
            indirmeler.append((f"https://flagcdn.com/w80/{iso}.png", f"assets/bayrak/{iso}.png"))
        oyuncular.append({
            "id": oid, "ad": o["ad"], "kisaAd": kisa_ad(o["ad"]), "mevki": mevki, "uyruk": iso,
            "kulupId": o["kulupId"], "reyting": reyting,
            "ozellikler": ozellik_uret(anahtar, mevki, reyting), "foto": foto, "sayfa": anahtar,
        })
    return oyuncular


def kulup_gorselleri(kulupler, hoca_sayfalari, logo_dosyalari, hoca_bilgi, logo_bilgi, indirmeler, kaynaklar):
    for k in kulupler:
        hs = hoca_bilgi.get(hoca_sayfalari.get(k["id"]))
        thumb = (hs or {}).get("thumbnail", {}).get("source")
        if thumb:
            k["hoca"]["foto"] = f"assets/hoca/{k['id']}{uzanti(thumb)}"
            indirmeler.append((thumb, k["hoca"]["foto"]))
            kaynaklar.add(hs.get("pageimage"))
        dosya = logo_dosyalari.get(k["id"])
        ls = logo_bilgi.get("File:" + dosya) if dosya else None
        info = ((ls or {}).get("imageinfo") or [{}])[0]
        url = info.get("thumburl") or info.get("url")
        if url:
            k["logo"] = f"assets/logo/{k['id']}{uzanti(url, '.png')}"
            indirmeler.append((url, k["logo"]))


def hepsini_indir(indirmeler, oyuncular, kulupler):
    benzersiz = list(dict(((yol, url) for url, yol in indirmeler)).items())
    print(f"İndirilecek görsel: {len(benzersiz)}")
    with ThreadPoolExecutor(INDIRME_ISCI) as havuz:
        sonuclar = list(havuz.map(lambda yu: indir(yu[1], os.path.join(KOK, yu[0])), benzersiz))
    basarisiz = {yol for (yol, _), tamam in zip(benzersiz, sonuclar) if not tamam}
    for o in oyuncular:
        if o["foto"] in basarisiz:
            o["foto"] = None
        if o["uyruk"] and f"assets/bayrak/{o['uyruk']}.png" in basarisiz:
            o["uyruk"] = None
    for k in kulupler:
        if k["logo"] in basarisiz:
            k["logo"] = None
        if k["hoca"]["foto"] in basarisiz:
            k["hoca"]["foto"] = None
    return basarisiz


def raporla(kulupler, oyuncular, rapor, basarisiz):
    print(f"Kulüp: {len(kulupler)}  Oyuncu: {len(oyuncular)}  Başarısız indirme: {len(basarisiz)}")
    for k in kulupler:
        kadro = [o for o in oyuncular if o["kulupId"] == k["id"]]
        kl = sum(o["mevki"] == "KL" for o in kadro)
        isaret = "  <-- AZ" if len(kadro) < 15 or kl == 0 else ""
        print(f"  {k['ad'][:24]:24} oyuncu={len(kadro):3} KL={kl} logo={'+' if k['logo'] else '-'} "
              f"hoca={k['hoca']['ad'][:22]:22} foto={'+' if k['hoca']['foto'] else '-'}{isaret}")
    toplam = max(len(oyuncular), 1)
    print(f"Fotoğrafsız: {len(rapor['fotosuz'])} (%{100 * len(rapor['fotosuz']) // toplam})  "
          f"Mevki tahmini: {len(rapor['mevki_tahmini'])}  Sayfasız: {len(rapor['sayfasiz'])}")
    sayim = {}
    for o in oyuncular:
        sayim[o["mevki"]] = sayim.get(o["mevki"], 0) + 1
    print("Mevki dağılımı:", dict(sorted(sayim.items())))


def kaynaklari_yaz(dosyalar):
    satirlar = ["# Görsel kaynakları", "",
                "Oyuncu ve hoca fotoğrafları Wikimedia Commons / Wikipedia'dan alınmıştır; "
                "her biri kendi lisansıyla (çoğunlukla CC BY / CC BY-SA) yazarına aittir. "
                "Kulüp logoları ilgili kulüplerin tescilli markalarıdır ve yalnızca eğitim amaçlı "
                "kullanılmıştır. Bayraklar: flagcdn.com.", ""]
    for i in range(0, len(dosyalar), GRUP):
        grup = ["File:" + d for d in dosyalar[i:i + GRUP]]
        bilgi = sayfalar(grup, "imageinfo", {"iiprop": "extmetadata",
                                             "iiextmetadatafilter": "Artist|LicenseShortName"})
        for baslik in grup:
            meta = (((bilgi.get(baslik) or {}).get("imageinfo") or [{}])[0]).get("extmetadata", {})
            yazar = re.sub(r"<[^>]+>", "", meta.get("Artist", {}).get("value", "?")).strip()
            lisans = meta.get("LicenseShortName", {}).get("value", "?")
            sayfa = "https://commons.wikimedia.org/wiki/" + urllib.parse.quote(baslik.replace(" ", "_"))
            satirlar.append(f"- [{baslik[5:]}]({sayfa}) — {yazar} — {lisans}")
    with open(os.path.join(KOK, "data", "kaynaklar.md"), "w", encoding="utf-8") as f:
        f.write("\n".join(satirlar) + "\n")


def main():
    yildizlar_yolu = os.path.join(KOK, "tools", "yildizlar.json")
    yildizlar = {}
    if os.path.exists(yildizlar_yolu):
        with open(yildizlar_yolu, encoding="utf-8") as f:
            yildizlar = json.load(f)

    sl_takimlari = takimlari_getir()
    lig_takimlari = lig_takimlari_getir()
    kulup_sayfalari = sayfalar([t["sayfa"] for t in sl_takimlari + lig_takimlari], "revisions",
                               {"rvprop": "content", "rvslots": "main"})
    takimlar = tum_takimlar(kulup_sayfalari, sl_takimlari, lig_takimlari)
    print(f"Takım: {len(takimlar)}")
    kulupler, ham_oyuncular, hoca_sayfalari, logo_dosyalari = kulupleri_hazirla(takimlar, kulup_sayfalari)
    print(f"Ham oyuncu: {len(ham_oyuncular)}")

    foto_ek = {"piprop": "thumbnail|name", "pithumbsize": str(FOTO_GENISLIK)}
    oyuncu_sayfalari = sayfalar([o["sayfa"] for o in ham_oyuncular], "revisions|pageimages",
                                {"rvprop": "content", "rvslots": "main", **foto_ek})
    hoca_bilgi = sayfalar(list(hoca_sayfalari.values()), "pageimages", foto_ek)
    logo_bilgi = sayfalar(["File:" + d for d in logo_dosyalari.values() if d], "imageinfo",
                          {"iiprop": "url", "iiurlwidth": str(LOGO_GENISLIK)})

    indirmeler, kaynak_dosyalari = [], set()
    rapor = {"fotosuz": [], "mevki_tahmini": [], "sayfasiz": []}
    oyuncular = oyunculari_hazirla(ham_oyuncular, oyuncu_sayfalari, yildizlar, indirmeler, kaynak_dosyalari, rapor)
    kulup_gorselleri(kulupler, hoca_sayfalari, logo_dosyalari, hoca_bilgi, logo_bilgi, indirmeler, kaynak_dosyalari)
    basarisiz = hepsini_indir(indirmeler, oyuncular, kulupler)

    os.makedirs(os.path.join(KOK, "data"), exist_ok=True)
    js_yaz(os.path.join(KOK, "data", "kulupler.js"), "KULUPLER", kulupler)
    js_yaz(os.path.join(KOK, "data", "oyuncular.js"), "OYUNCULAR", oyuncular)
    kaynaklari_yaz(sorted(d for d in kaynak_dosyalari if d))
    raporla(kulupler, oyuncular, rapor, basarisiz)


if __name__ == "__main__":
    main()
