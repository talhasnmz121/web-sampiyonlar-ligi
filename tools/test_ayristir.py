import os
import sys
import unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from ayristir import (  # noqa: E402
    bilgi_kutusu_alani,
    fifa_iso2,
    kadro_ayikla,
    kulup_gucu,
    mevki_esle,
    ozellik_uret,
    reyting_hesapla,
    takimlari_ayikla,
)

TAKIM_TABLOSU = """
{| class="wikitable"
|+Pot 1
|-
|{{#invoke:flag|fbaicon|TUR}} [[Galatasaray S.K. (football)|Galatasaray]] ||
|70.500
|-
|{{#invoke:flag|fbaicon|ITA}} [[Inter Milan]] || {{Cref2|TH}}
|127.000
|}
"""

KULUP_SAYFASI = """
{{Infobox football club
| clubname = Örnek
| image    = Ornek logo.svg
| manager  = [[Okan Buruk]]
}}
==Players==
===Current squad===
{{Fs start}}
{{Fs player|no=1|nat=TUR|pos=GK|name=[[Uğurcan Çakır]]}}
{{Fs player|no=45|nat=NGA|pos=FW|name=[[Victor Osimhen]]|other=vice-captain}}
{{Fs end}}
===Academy players with first team shirt numbers===
{{Fs start}}
{{Fs player|no=70|nat=TUR|pos=MF|name=[[Genç Oyuncu]]}}
{{Fs end}}
===Out on loan===
{{Fs start}}
{{Fs player|no=—|nat=FRA|pos=DF|name=[[Kiralık Adam|K. Adam]]}}
{{Fs end}}
"""


class TakimTesti(unittest.TestCase):
    def test_takimlari_ayikla(self):
        sonuc = takimlari_ayikla(TAKIM_TABLOSU)
        self.assertEqual(
            sonuc[0],
            {"sayfa": "Galatasaray S.K. (football)", "ad": "Galatasaray", "ulke": "TUR", "katsayi": 70.5},
        )
        self.assertEqual(sonuc[1]["ad"], "Inter Milan")
        self.assertEqual(sonuc[1]["katsayi"], 127.0)
        self.assertEqual(len(sonuc), 2)


class KadroTesti(unittest.TestCase):
    def test_kadro_kiralik_bolumu_atlar(self):
        kadro = kadro_ayikla(KULUP_SAYFASI)
        self.assertEqual(len(kadro), 2)
        self.assertEqual(kadro[1]["sayfa"], "Victor Osimhen")
        self.assertEqual(kadro[1]["kaba"], "FW")
        self.assertEqual(kadro[1]["uyruk_fifa"], "NGA")
        self.assertEqual(kadro[0]["no"], "1")

    def test_bilgi_kutusu_alani(self):
        self.assertEqual(bilgi_kutusu_alani(KULUP_SAYFASI, ["manager", "head coach"]), "[[Okan Buruk]]")
        self.assertEqual(bilgi_kutusu_alani(KULUP_SAYFASI, ["image"]), "Ornek logo.svg")
        self.assertIsNone(bilgi_kutusu_alani(KULUP_SAYFASI, ["chairman"]))


class MevkiTesti(unittest.TestCase):
    def test_mevki_esle(self):
        self.assertEqual(mevki_esle("[[Right-back]]", "DF", "a"), "SĞB")
        self.assertEqual(mevki_esle("[[Left-back]]", "DF", "a"), "SLB")
        self.assertEqual(
            mevki_esle("[[Defender (association football)#Centre-back|Centre-back]]", "DF", "a"), "STP"
        )
        self.assertEqual(mevki_esle("[[Defensive midfielder]]", "MF", "a"), "DOS")
        self.assertEqual(mevki_esle("[[Attacking midfielder]]", "MF", "a"), "OOS")
        self.assertEqual(mevki_esle("[[Striker (association football)|Striker]]", "FW", "a"), "SNT")
        self.assertEqual(mevki_esle("[[Winger (association football)#Right|Right winger]]", "FW", "a"), "SĞK")
        self.assertEqual(mevki_esle(None, "GK", "a"), "KL")
        self.assertEqual(mevki_esle(None, "MF", "a"), "OS")
        self.assertEqual(mevki_esle(None, "DF", "a"), "STP")
        self.assertEqual(mevki_esle(None, "FW", "a"), "SNT")

    def test_kaba_kaleci_her_zaman_kaleci(self):
        self.assertEqual(mevki_esle("[[Midfielder]]", "GK", "a"), "KL")

    def test_tek_basina_winger_sabit_taraf(self):
        ilk = mevki_esle("[[Winger (association football)|Winger]]", "FW", "Oyuncu X")
        self.assertIn(ilk, ("SĞK", "SLK"))
        for _ in range(5):
            self.assertEqual(mevki_esle("[[Winger (association football)|Winger]]", "FW", "Oyuncu X"), ilk)


class ReytingTesti(unittest.TestCase):
    def test_kulup_gucu_sinirlari(self):
        self.assertEqual(kulup_gucu(10.0, 10.0, 150.0), 68)
        self.assertEqual(kulup_gucu(150.0, 10.0, 150.0), 86)

    def test_yildiz_listesi_onceliklidir(self):
        self.assertEqual(reyting_hesapla("Kylian Mbappé", 80, {"Kylian Mbappé": 92}), 92)

    def test_yildiz_olmayan_kulup_gucune_yakin_ve_sabit(self):
        r = reyting_hesapla("Bilinmeyen Oyuncu", 75, {})
        self.assertTrue(71 <= r <= 79)
        self.assertEqual(reyting_hesapla("Bilinmeyen Oyuncu", 75, {}), r)


class OzellikTesti(unittest.TestCase):
    def test_kaleci_etiketleri(self):
        etiketler = [e for e, _ in ozellik_uret("a", "KL", 80)]
        self.assertEqual(etiketler, ["DAL", "TUT", "VUR", "REF", "HIZ", "POZ"])

    def test_saha_oyuncusu_etiketleri_ve_stoper_defansi(self):
        ozellik = dict(ozellik_uret("b", "STP", 80))
        self.assertEqual(list(ozellik), ["HIZ", "ŞUT", "PAS", "DRİ", "DEF", "FİZ"])
        self.assertGreaterEqual(ozellik["DEF"], ozellik["ŞUT"])

    def test_degerler_sinirda(self):
        for mevki in ["KL", "SĞB", "STP", "SLB", "DOS", "OS", "OOS", "SĞK", "SLK", "SNT"]:
            for reyting in (50, 99):
                for _, deger in ozellik_uret("c" + mevki, mevki, reyting):
                    self.assertTrue(25 <= deger <= 99, (mevki, reyting, deger))


class BayrakTesti(unittest.TestCase):
    def test_fifa_iso2(self):
        self.assertEqual(fifa_iso2("TUR"), "tr")
        self.assertEqual(fifa_iso2("ENG"), "gb-eng")
        self.assertEqual(fifa_iso2("NGA"), "ng")
        self.assertIsNone(fifa_iso2("XXX"))


if __name__ == "__main__":
    unittest.main()


class SayfaVarTesti(unittest.TestCase):
    def test_commons_dosyasi_var_sayilir(self):
        from ayristir import sayfa_var_mi
        self.assertTrue(sayfa_var_mi({"missing": True, "known": True, "imageinfo": [{"thumburl": "x"}]}))

    def test_gercekten_eksik_sayfa_yok_sayilir(self):
        from ayristir import sayfa_var_mi
        self.assertFalse(sayfa_var_mi({"missing": True}))
        self.assertFalse(sayfa_var_mi(None))

    def test_normal_sayfa_var(self):
        from ayristir import sayfa_var_mi
        self.assertTrue(sayfa_var_mi({"title": "A"}))


LIG_TABLOSU = """==League table==
<onlyinclude>{{#invoke:Sports table|main|style=WDL
|team_order=ARS, CHE, BHA
|name_ARS=[[Arsenal F.C.|Arsenal]]
|name_BHA=[[Brighton & Hove Albion F.C.|Brighton & Hove Albion]]
|name_CHE=[[Chelsea F.C.]]
<!--|name_XXX=[[Yorum F.C.|Yorum]]-->
}}"""


class LigTablosuTesti(unittest.TestCase):
    def test_takimlar_ve_sira_okunur(self):
        from ayristir import lig_tablosu_ayikla
        tablo = lig_tablosu_ayikla(LIG_TABLOSU)
        self.assertEqual(tablo["takimlar"], [
            {"kod": "ARS", "sayfa": "Arsenal F.C.", "ad": "Arsenal"},
            {"kod": "BHA", "sayfa": "Brighton & Hove Albion F.C.", "ad": "Brighton & Hove Albion"},
            {"kod": "CHE", "sayfa": "Chelsea F.C.", "ad": "Chelsea F.C."},
        ])
        self.assertEqual(tablo["sira"], ["ARS", "CHE", "BHA"])

    def test_sirasiz_tablo_bos_sira_doner(self):
        from ayristir import lig_tablosu_ayikla
        tablo = lig_tablosu_ayikla("|name_GAL=[[Galatasaray S.K. (football)|Galatasaray]]\n")
        self.assertEqual(tablo["sira"], [])
        self.assertEqual(len(tablo["takimlar"]), 1)

    def test_sablon_cagrisi_bulunur(self):
        from ayristir import tablo_sablonu
        self.assertEqual(tablo_sablonu("==League table==\n{{2025–26 La Liga table}}\n"),
                         "Template:2025–26 La Liga table")
        self.assertIsNone(tablo_sablonu(LIG_TABLOSU))

    def test_lig_gucu_siraya_gore_azalir(self):
        from ayristir import lig_gucu
        self.assertEqual(lig_gucu(0, 20, 80, 72), 80)
        self.assertEqual(lig_gucu(19, 20, 80, 72), 72)
        self.assertTrue(80 > lig_gucu(9, 20, 80, 72) > 72)
        self.assertEqual(lig_gucu(0, 1, 80, 72), 80)


class UzunSablonAdiTesti(unittest.TestCase):
    def test_football_squad_player_de_okunur(self):
        metin = ("==Players==\n===Current squad===\n{{Fs start}}\n"
                 "{{football squad player|no=2|nat=CIV|pos=DF|name=[[Ousmane Diomande]]}}\n"
                 "{{Fs player|no=5|nat=BRA|pos=DF|name=[[Murillo (footballer)|Murillo]]}}\n{{Fs end}}\n")
        self.assertEqual([o["ad"] for o in kadro_ayikla(metin)], ["Ousmane Diomande", "Murillo"])
