"""Wikipedia wikitext ayrıştırma ve oyun değerleri hesaplama (saf fonksiyonlar, ağ yok)."""

import hashlib
import re

KALECI_ETIKETLERI = ["DAL", "TUT", "VUR", "REF", "HIZ", "POZ"]
SAHA_ETIKETLERI = ["HIZ", "ŞUT", "PAS", "DRİ", "DEF", "FİZ"]
OZELLIK_ALT, OZELLIK_UST = 25, 99
REYTING_ALT, REYTING_UST = 50, 99
GUC_ALT, GUC_UST = 68, 86
REYTING_OYNAMA = 4
OZELLIK_OYNAMA = 3

# Mevkiye göre özellik ağırlıkları (etiket sırasıyla).
OZELLIK_AGIRLIKLARI = {
    "KL": [1.00, 0.98, 0.88, 1.04, 0.60, 1.02],
    "STP": [0.75, 0.50, 0.70, 0.68, 1.08, 1.04],
    "SĞB": [0.96, 0.62, 0.86, 0.84, 0.98, 0.90],
    "SLB": [0.96, 0.62, 0.86, 0.84, 0.98, 0.90],
    "DOS": [0.78, 0.70, 0.95, 0.86, 1.00, 1.00],
    "OS": [0.82, 0.84, 1.02, 0.96, 0.80, 0.88],
    "OOS": [0.86, 0.92, 1.04, 1.06, 0.55, 0.76],
    "SĞK": [1.08, 0.92, 0.92, 1.06, 0.45, 0.74],
    "SLK": [1.08, 0.92, 0.92, 1.06, 0.45, 0.74],
    "SNT": [1.00, 1.08, 0.84, 0.98, 0.42, 0.96],
}

KABA_VARSAYILAN = {"GK": "KL", "DF": "STP", "MF": "OS", "FW": "SNT"}

# (desen, mevki): metinde en önce geçen desen kazanır; aynı noktada başlayanlarda listedeki ilk.
# "BEK" ve "KANAT" taraf belirtilmemiş mevkilerdir; taraf oyuncuya göre sabit seçilir.
MEVKI_DESENLERI = [
    (r"goal\s*keeper", "KL"),
    (r"right[\s-]*wing[\s-]*back", "SĞB"),
    (r"left[\s-]*wing[\s-]*back", "SLB"),
    (r"wing[\s-]*back", "BEK"),
    (r"right[\s-]*back", "SĞB"),
    (r"left[\s-]*back", "SLB"),
    (r"full[\s-]*back", "BEK"),
    (r"cent(?:re|er)[\s-]*back", "STP"),
    (r"sweeper", "STP"),
    (r"defensive[\s-]*midfield", "DOS"),
    (r"attacking[\s-]*midfield", "OOS"),
    (r"right[\s-]*(?:winger|midfielder|wing\b)", "SĞK"),
    (r"left[\s-]*(?:winger|midfielder|wing\b)", "SLK"),
    (r"wide[\s-]*midfield", "KANAT"),
    (r"winger", "KANAT"),
    (r"striker", "SNT"),
    (r"cent(?:re|er)[\s-]*forward", "SNT"),
    (r"forward", "SNT"),
    (r"midfield", "OS"),
    (r"defender", "STP"),
]

FIFA_ISO2 = {
    "AFG": "af", "ALB": "al", "ALG": "dz", "AND": "ad", "ANG": "ao", "ARG": "ar", "ARM": "am",
    "AUS": "au", "AUT": "at", "AZE": "az", "BEL": "be", "BEN": "bj", "BFA": "bf", "BIH": "ba",
    "BLR": "by", "BOL": "bo", "BRA": "br", "BUL": "bg", "BDI": "bi", "CAN": "ca", "CHI": "cl",
    "CHN": "cn", "CIV": "ci", "CMR": "cm", "COD": "cd", "CGO": "cg", "COL": "co", "CPV": "cv",
    "CRC": "cr", "CRO": "hr", "CTA": "cf", "CUB": "cu", "CUW": "cw", "CYP": "cy", "CZE": "cz",
    "DEN": "dk", "DOM": "do", "ECU": "ec", "EGY": "eg", "ENG": "gb-eng", "EQG": "gq", "ESP": "es",
    "EST": "ee", "ETH": "et", "FIN": "fi", "FRA": "fr", "FRO": "fo", "GAB": "ga", "GAM": "gm",
    "GEO": "ge", "GER": "de", "GHA": "gh", "GIB": "gi", "GLP": "gp", "GNB": "gw", "GRE": "gr",
    "GRN": "gd", "GUA": "gt", "GUI": "gn", "GUY": "gy", "HAI": "ht", "HON": "hn", "HUN": "hu",
    "IDN": "id", "IND": "in", "IRL": "ie", "IRN": "ir", "IRQ": "iq", "ISL": "is", "ISR": "il",
    "ITA": "it", "JAM": "jm", "JOR": "jo", "JPN": "jp", "KAZ": "kz", "KEN": "ke", "KOR": "kr",
    "KOS": "xk", "KSA": "sa", "LBY": "ly", "LIE": "li", "LTU": "lt", "LUX": "lu", "LVA": "lv",
    "MAD": "mg", "MAR": "ma", "MDA": "md", "MEX": "mx", "MKD": "mk", "MLI": "ml", "MLT": "mt",
    "MNE": "me", "MOZ": "mz", "MRI": "mu", "MTN": "mr", "MTQ": "mq", "NED": "nl", "NGA": "ng",
    "NIG": "ne", "NIR": "gb-nir", "NOR": "no", "NZL": "nz", "PAN": "pa", "PAR": "py", "PER": "pe",
    "PHI": "ph", "POL": "pl", "POR": "pt", "PUR": "pr", "QAT": "qa", "ROU": "ro", "RSA": "za",
    "RUS": "ru", "RWA": "rw", "SCO": "gb-sct", "SEN": "sn", "SLE": "sl", "SLV": "sv", "SMR": "sm",
    "SRB": "rs", "SUI": "ch", "SUR": "sr", "SVK": "sk", "SVN": "si", "SWE": "se", "SYR": "sy",
    "TAN": "tz", "TOG": "tg", "TRI": "tt", "TUN": "tn", "TUR": "tr", "UAE": "ae", "UGA": "ug",
    "UKR": "ua", "URU": "uy", "USA": "us", "UZB": "uz", "VEN": "ve", "WAL": "gb-wls", "ZAM": "zm",
    "ZIM": "zw", "GUF": "gf", "COM": "km", "SUD": "sd", "LBR": "lr", "NCL": "nc", "MSR": "ms",
}

ATLANACAK_BOLUM = re.compile(
    r"loan|academy|youth|reserve|women|under|u-?\d|former|retired|b team|second team|notable|captain",
    re.I,
)
KADRO_BOLUMU = re.compile(r"squad|first[\s-]*team|current", re.I)
BASLIK = re.compile(r"^(=+)\s*(.*?)\s*\1\s*$", re.M)
YORUM = re.compile(r"<!--.*?-->", re.S)


def _md5_tamsayi(metin):
    return int(hashlib.md5(metin.encode("utf-8")).hexdigest()[:8], 16)


def _oynama(anahtar, genislik):
    """anahtar'a bağlı, her çalıştırmada aynı olan [-genislik, +genislik] tamsayı."""
    return _md5_tamsayi(anahtar) % (2 * genislik + 1) - genislik


def _kirp(deger, alt, ust):
    return max(alt, min(ust, deger))


def takimlari_ayikla(wikitext):
    desen = re.compile(
        r"fbaicon\|(\w+)\}\}\s*\[\[([^\]|]+)(?:\|([^\]]+))?\]\][^\n]*\n\|\s*([\d.]+)"
    )
    return [
        {"sayfa": sayfa.strip(), "ad": (ad or sayfa).strip(), "ulke": ulke, "katsayi": float(katsayi)}
        for ulke, sayfa, ad, katsayi in desen.findall(wikitext)
    ]


def _sablonlari_bul(metin, ad):
    """{{ad|...}} şablonlarının iç kısımlarını, iç içe parantezleri sayarak döndürür."""
    sonuc = []
    for eslesme in re.finditer(r"\{\{\s*" + ad + r"\s*\|", metin, re.I):
        derinlik, i = 1, eslesme.end()
        while i < len(metin) and derinlik > 0:
            if metin.startswith("{{", i):
                derinlik += 1
                i += 2
            elif metin.startswith("}}", i):
                derinlik -= 1
                i += 2
            else:
                i += 1
        sonuc.append(metin[eslesme.end(): i - 2])
    return sonuc


def _parametreler(ic):
    """Üst düzey '|' ile böler; [[...]] ve {{...}} içindekilere dokunmaz."""
    parcalar, derinlik, bas, i = [], 0, 0, 0
    while i < len(ic):
        iki = ic[i:i + 2]
        if iki in ("[[", "{{"):
            derinlik += 1
            i += 2
            continue
        if iki in ("]]", "}}"):
            derinlik -= 1
            i += 2
            continue
        if ic[i] == "|" and derinlik == 0:
            parcalar.append(ic[bas:i])
            bas = i + 1
        i += 1
    parcalar.append(ic[bas:])
    sozluk = {}
    for parca in parcalar:
        if "=" in parca:
            anahtar, deger = parca.split("=", 1)
            sozluk[anahtar.strip().lower()] = deger.strip()
    return sozluk


def _isim_ve_sayfa(ham):
    link = re.search(r"\[\[([^\]|]+)(?:\|([^\]]+))?\]\]", ham)
    if link:
        return (link.group(2) or link.group(1)).strip(), link.group(1).strip()
    sortname = re.search(r"\{\{\s*sortname\s*\|([^|}]+)\|([^|}]+)(?:\|([^|}]+))?", ham, re.I)
    if sortname:
        ad = f"{sortname.group(1).strip()} {sortname.group(2).strip()}"
        return ad, (sortname.group(3) or ad).strip()
    duz = re.sub(r"<[^>]+>|\{\{[^}]*\}\}", "", ham).strip()
    return duz, None


def _bolumler(wikitext):
    basliklar = list(BASLIK.finditer(wikitext))
    for i, baslik in enumerate(basliklar):
        son = basliklar[i + 1].start() if i + 1 < len(basliklar) else len(wikitext)
        yield baslik.group(2), wikitext[baslik.end():son]


def _oyunculari_oku(metin):
    kadro = []
    for ic in _sablonlari_bul(metin, r"(?:fs|football squad) player"):
        p = _parametreler(ic)
        ad, sayfa = _isim_ve_sayfa(p.get("name", ""))
        if not ad:
            continue
        kadro.append({
            "no": re.sub(r"\D", "", p.get("no", "")),
            "uyruk_fifa": p.get("nat", "").upper(),
            "kaba": p.get("pos", "").upper(),
            "sayfa": sayfa,
            "ad": ad,
        })
    return kadro


def kadro_ayikla(wikitext):
    """İlk uygun kadro bölümündeki oyuncular (kiralık/altyapı/rezerv bölümleri atlanır)."""
    wikitext = YORUM.sub("", wikitext)
    for baslik, govde in _bolumler(wikitext):
        if KADRO_BOLUMU.search(baslik) and not ATLANACAK_BOLUM.search(baslik):
            kadro = _oyunculari_oku(govde)
            if kadro:
                return kadro
    return []


def bilgi_kutusu_alani(wikitext, adlar):
    wikitext = YORUM.sub("", wikitext)
    for ad in adlar:
        eslesme = re.search(r"^\s*\|\s*" + re.escape(ad) + r"\s*=\s*(.+?)\s*$", wikitext, re.M | re.I)
        if eslesme and eslesme.group(1).strip():
            return eslesme.group(1).strip()
    return None


def _detayli_mevki(pozisyon_metni):
    metin = re.sub(r"\[\[[^\]|]*\|", "", pozisyon_metni).lower()
    en_iyi = None
    for sira, (desen, mevki) in enumerate(MEVKI_DESENLERI):
        bulunan = re.search(desen, metin)
        if bulunan and (en_iyi is None or (bulunan.start(), sira) < en_iyi[:2]):
            en_iyi = (bulunan.start(), sira, mevki)
    return en_iyi[2] if en_iyi else None


def mevki_esle(pozisyon_metni, kaba, anahtar):
    kaba = (kaba or "").upper()
    if kaba == "GK":
        return "KL"
    secim = _detayli_mevki(pozisyon_metni) if pozisyon_metni else None
    if secim is None or secim == "KL":
        return KABA_VARSAYILAN.get(kaba, "OS")
    sag = _md5_tamsayi(anahtar) % 2 == 0
    if secim == "BEK":
        return "SĞB" if sag else "SLB"
    if secim == "KANAT":
        return "SĞK" if sag else "SLK"
    return secim


def kulup_gucu(katsayi, en_dusuk, en_yuksek):
    if en_yuksek <= en_dusuk:
        return GUC_ALT
    oran = _kirp((katsayi - en_dusuk) / (en_yuksek - en_dusuk), 0.0, 1.0)
    return round(GUC_ALT + oran * (GUC_UST - GUC_ALT))


def reyting_hesapla(anahtar, guc, yildizlar):
    if anahtar in yildizlar:
        return int(yildizlar[anahtar])
    return _kirp(guc + _oynama(anahtar, REYTING_OYNAMA), REYTING_ALT, REYTING_UST)


def ozellik_uret(anahtar, mevki, reyting):
    etiketler = KALECI_ETIKETLERI if mevki == "KL" else SAHA_ETIKETLERI
    agirliklar = OZELLIK_AGIRLIKLARI.get(mevki, OZELLIK_AGIRLIKLARI["OS"])
    return [
        [etiket, _kirp(round(reyting * agirlik) + _oynama(anahtar + etiket, OZELLIK_OYNAMA),
                       OZELLIK_ALT, OZELLIK_UST)]
        for etiket, agirlik in zip(etiketler, agirliklar)
    ]


def fifa_iso2(kod):
    return FIFA_ISO2.get((kod or "").upper())


def sayfa_var_mi(sayfa):
    """API sayfası kullanılabilir mi? Commons'taki dosyalar yerelde 'missing' ama 'known' gelir."""
    if not sayfa:
        return False
    return not sayfa.get("missing") or bool(sayfa.get("known") or sayfa.get("imageinfo"))


TABLO_TAKIMI = re.compile(r"\|\s*name_(\w+)\s*=\s*\[\[([^\]|]+)(?:\|([^\]]+))?\]\]")
TABLO_SIRASI = re.compile(r"\|\s*team_order\s*=\s*([^\n|]+)")
TABLO_SABLONU = re.compile(r"\{\{\s*(\d{4}[–-]\d{2}\s+[^{}|]*?\btable)\s*\}\}")


def lig_tablosu_ayikla(wikitext):
    """Sports table modülünden takımlar (kod, sayfa, ad) ve varsa sıralama (kod listesi)."""
    temiz = YORUM.sub("", wikitext)
    takimlar = [
        {"kod": kod, "sayfa": sayfa.strip(), "ad": (ad or sayfa).strip()}
        for kod, sayfa, ad in TABLO_TAKIMI.findall(temiz)
    ]
    sira = TABLO_SIRASI.search(temiz)
    return {"takimlar": takimlar, "sira": [k.strip() for k in sira.group(1).split(",") if k.strip()] if sira else []}


def tablo_sablonu(wikitext):
    """Tablo ayrı bir şablondaysa ({{2025–26 La Liga table}}) şablonun sayfa adı."""
    if TABLO_TAKIMI.search(wikitext):
        return None
    bulunan = TABLO_SABLONU.search(wikitext)
    return "Template:" + bulunan.group(1).strip() if bulunan else None


def lig_gucu(sira, toplam, ust, alt):
    """Ligde sıra 0 en güçlü: üst sınırdan alt sınıra doğrusal iner."""
    if toplam <= 1:
        return ust
    return round(ust - _kirp(sira / (toplam - 1), 0.0, 1.0) * (ust - alt))
