// Otomatik üretildi: tools/veri_cek.py — elle düzenlemeyin.
const KULUPLER = [
 {
  "id": "paris-saint-germain",
  "ad": "Paris Saint-Germain",
  "ulke": "FRA",
  "katsayi": 132.0,
  "guc": 84,
  "logo": "assets/logo/paris-saint-germain.png",
  "hoca": {
   "ad": "Luis Enrique",
   "foto": "assets/hoca/paris-saint-germain.jpg"
  }
 },
 {
  "id": "bayern-munich",
  "ad": "Bayern Munich",
  "ulke": "GER",
  "katsayi": 147.5,
  "guc": 86,
  "logo": "assets/logo/bayern-munich.png",
  "hoca": {
   "ad": "Vincent Kompany",
   "foto": "assets/hoca/bayern-munich.jpg"
  }
 },
 {
  "id": "real-madrid",
  "ad": "Real Madrid",
  "ulke": "ESP",
  "katsayi": 144.5,
  "guc": 86,
  "logo": "assets/logo/real-madrid.png",
  "hoca": {
   "ad": "José Mourinho",
   "foto": "assets/hoca/real-madrid.jpg"
  }
 },
 {
  "id": "liverpool",
  "ad": "Liverpool",
  "ulke": "ENG",
  "katsayi": 130.0,
  "guc": 84,
  "logo": "assets/logo/liverpool.png",
  "hoca": {
   "ad": "Andoni Iraola",
   "foto": "assets/hoca/liverpool.jpg"
  }
 },
 {
  "id": "inter-milan",
  "ad": "Inter Milan",
  "ulke": "ITA",
  "katsayi": 127.0,
  "guc": 83,
  "logo": "assets/logo/inter-milan.png",
  "hoca": {
   "ad": "Cristian Chivu",
   "foto": "assets/hoca/inter-milan.jpg"
  }
 },
 {
  "id": "manchester-city",
  "ad": "Manchester City",
  "ulke": "ENG",
  "katsayi": 125.5,
  "guc": 83,
  "logo": "assets/logo/manchester-city.png",
  "hoca": {
   "ad": "Enzo Maresca",
   "foto": "assets/hoca/manchester-city.jpg"
  }
 },
 {
  "id": "arsenal",
  "ad": "Arsenal",
  "ulke": "ENG",
  "katsayi": 119.0,
  "guc": 82,
  "logo": "assets/logo/arsenal.png",
  "hoca": {
   "ad": "Mikel Arteta",
   "foto": "assets/hoca/arsenal.jpg"
  }
 },
 {
  "id": "barcelona",
  "ad": "Barcelona",
  "ulke": "ESP",
  "katsayi": 113.25,
  "guc": 82,
  "logo": "assets/logo/barcelona.png",
  "hoca": {
   "ad": "Hansi Flick",
   "foto": "assets/hoca/barcelona.jpg"
  }
 },
 {
  "id": "atletico-madrid",
  "ad": "Atlético Madrid",
  "ulke": "ESP",
  "katsayi": 104.75,
  "guc": 81,
  "logo": "assets/logo/atletico-madrid.png",
  "hoca": {
   "ad": "Diego Simeone",
   "foto": "assets/hoca/atletico-madrid.jpg"
  }
 },
 {
  "id": "borussia-dortmund",
  "ad": "Borussia Dortmund",
  "ulke": "GER",
  "katsayi": 100.75,
  "guc": 80,
  "logo": "assets/logo/borussia-dortmund.png",
  "hoca": {
   "ad": "Niko Kovač",
   "foto": "assets/hoca/borussia-dortmund.jpg"
  }
 },
 {
  "id": "roma",
  "ad": "Roma",
  "ulke": "ITA",
  "katsayi": 97.75,
  "guc": 80,
  "logo": "assets/logo/roma.png",
  "hoca": {
   "ad": "Gian Piero Gasperini",
   "foto": "assets/hoca/roma.jpg"
  }
 },
 {
  "id": "sporting-cp",
  "ad": "Sporting CP",
  "ulke": "POR",
  "katsayi": 84.0,
  "guc": 78,
  "logo": "assets/logo/sporting-cp.png",
  "hoca": {
   "ad": "Paulo Fonseca",
   "foto": "assets/hoca/sporting-cp.png"
  }
 },
 {
  "id": "aston-villa",
  "ad": "Aston Villa",
  "ulke": "ENG",
  "katsayi": 83.0,
  "guc": 78,
  "logo": "assets/logo/aston-villa.png",
  "hoca": {
   "ad": "Unai Emery",
   "foto": "assets/hoca/aston-villa.jpg"
  }
 },
 {
  "id": "porto",
  "ad": "Porto",
  "ulke": "POR",
  "katsayi": 80.75,
  "guc": 78,
  "logo": "assets/logo/porto.png",
  "hoca": {
   "ad": "Francesco Farioli",
   "foto": "assets/hoca/porto.jpg"
  }
 },
 {
  "id": "manchester-united",
  "ad": "Manchester United",
  "ulke": "ENG",
  "katsayi": 76.5,
  "guc": 77,
  "logo": "assets/logo/manchester-united.png",
  "hoca": {
   "ad": "Mauricio Pochettino",
   "foto": "assets/hoca/manchester-united.jpg"
  }
 },
 {
  "id": "club-brugge",
  "ad": "Club Brugge",
  "ulke": "BEL",
  "katsayi": 75.25,
  "guc": 77,
  "logo": "assets/logo/club-brugge.png",
  "hoca": {
   "ad": "Ivan Leko",
   "foto": "assets/hoca/club-brugge.png"
  }
 },
 {
  "id": "real-betis",
  "ad": "Real Betis",
  "ulke": "ESP",
  "katsayi": 74.5,
  "guc": 77,
  "logo": "assets/logo/real-betis.png",
  "hoca": {
   "ad": "Manuel Pellegrini",
   "foto": "assets/hoca/real-betis.jpg"
  }
 },
 {
  "id": "psv-eindhoven",
  "ad": "PSV Eindhoven",
  "ulke": "NED",
  "katsayi": 71.25,
  "guc": 76,
  "logo": "assets/logo/psv-eindhoven.png",
  "hoca": {
   "ad": "Peter Bosz",
   "foto": "assets/hoca/psv-eindhoven.jpg"
  }
 },
 {
  "id": "feyenoord",
  "ad": "Feyenoord",
  "ulke": "NED",
  "katsayi": 71.0,
  "guc": 76,
  "logo": "assets/logo/feyenoord.png",
  "hoca": {
   "ad": "Giovanni van Bronckhorst",
   "foto": "assets/hoca/feyenoord.jpg"
  }
 },
 {
  "id": "lille",
  "ad": "Lille",
  "ulke": "FRA",
  "katsayi": 68.75,
  "guc": 76,
  "logo": "assets/logo/lille.png",
  "hoca": {
   "ad": "Davide Ancelotti",
   "foto": "assets/hoca/lille.jpg"
  }
 },
 {
  "id": "bod-glimt",
  "ad": "Bodø/Glimt",
  "ulke": "NOR",
  "katsayi": 64.0,
  "guc": 75,
  "logo": "assets/logo/bod-glimt.png",
  "hoca": {
   "ad": "Kjetil Knutsen",
   "foto": "assets/hoca/bod-glimt.jpg"
  }
 },
 {
  "id": "napoli",
  "ad": "Napoli",
  "ulke": "ITA",
  "katsayi": 63.0,
  "guc": 75,
  "logo": "assets/logo/napoli.png",
  "hoca": {
   "ad": "Massimiliano Allegri",
   "foto": "assets/hoca/napoli.jpg"
  }
 },
 {
  "id": "rb-leipzig",
  "ad": "RB Leipzig",
  "ulke": "GER",
  "katsayi": 61.0,
  "guc": 75,
  "logo": "assets/logo/rb-leipzig.png",
  "hoca": {
   "ad": "Martín Demichelis",
   "foto": "assets/hoca/rb-leipzig.jpg"
  }
 },
 {
  "id": "villarreal",
  "ad": "Villarreal",
  "ulke": "ESP",
  "katsayi": 59.0,
  "guc": 75,
  "logo": "assets/logo/villarreal.png",
  "hoca": {
   "ad": "Iñigo Pérez",
   "foto": "assets/hoca/villarreal.jpg"
  }
 },
 {
  "id": "fenerbahce",
  "ad": "Fenerbahçe",
  "ulke": "TUR",
  "katsayi": 57.75,
  "guc": 75,
  "logo": "assets/logo/fenerbahce.png",
  "hoca": {
   "ad": "Emre Belözoğlu",
   "foto": "assets/hoca/fenerbahce.jpg"
  }
 },
 {
  "id": "shakhtar-donetsk",
  "ad": "Shakhtar Donetsk",
  "ulke": "UKR",
  "katsayi": 56.25,
  "guc": 74,
  "logo": "assets/logo/shakhtar-donetsk.png",
  "hoca": {
   "ad": "Arda Turan",
   "foto": "assets/hoca/shakhtar-donetsk.webp"
  }
 },
 {
  "id": "galatasaray",
  "ad": "Galatasaray",
  "ulke": "TUR",
  "katsayi": 53.5,
  "guc": 74,
  "logo": "assets/logo/galatasaray.png",
  "hoca": {
   "ad": "Okan Buruk",
   "foto": "assets/hoca/galatasaray.jpg"
  }
 },
 {
  "id": "slavia-prague",
  "ad": "Slavia Prague",
  "ulke": "CZE",
  "katsayi": 44.0,
  "guc": 73,
  "logo": "assets/logo/slavia-prague.png",
  "hoca": {
   "ad": "Jindřich Trpišovský",
   "foto": "assets/hoca/slavia-prague.jpg"
  }
 },
 {
  "id": "slovan-bratislava",
  "ad": "Slovan Bratislava",
  "ulke": "SVK",
  "katsayi": 36.0,
  "guc": 72,
  "logo": "assets/logo/slovan-bratislava.png",
  "hoca": {
   "ad": "Yaya Touré",
   "foto": "assets/hoca/slovan-bratislava.jpg"
  }
 },
 {
  "id": "vfb-stuttgart",
  "ad": "VfB Stuttgart",
  "ulke": "GER",
  "katsayi": 27.5,
  "guc": 71,
  "logo": "assets/logo/vfb-stuttgart.png",
  "hoca": {
   "ad": "Sebastian Hoeneß",
   "foto": "assets/hoca/vfb-stuttgart.jpg"
  }
 },
 {
  "id": "aek-athens",
  "ad": "AEK Athens",
  "ulke": "GRE",
  "katsayi": 24.0,
  "guc": 70,
  "logo": "assets/logo/aek-athens.png",
  "hoca": {
   "ad": "Marko Nikolić",
   "foto": "assets/hoca/aek-athens.jpg"
  }
 },
 {
  "id": "lask",
  "ad": "LASK",
  "ulke": "AUT",
  "katsayi": 21.0,
  "guc": 70,
  "logo": "assets/logo/lask.png",
  "hoca": {
   "ad": "Dietmar Kühbauer",
   "foto": "assets/hoca/lask.jpg"
  }
 },
 {
  "id": "como",
  "ad": "Como",
  "ulke": "ITA",
  "katsayi": 19.989,
  "guc": 70,
  "logo": "assets/logo/como.png",
  "hoca": {
   "ad": "Cesc Fàbregas",
   "foto": "assets/hoca/como.jpg"
  }
 },
 {
  "id": "lens",
  "ad": "Lens",
  "ulke": "FRA",
  "katsayi": 16.699,
  "guc": 69,
  "logo": "assets/logo/lens.png",
  "hoca": {
   "ad": "Didier Digard",
   "foto": "assets/hoca/lens.jpg"
  }
 },
 {
  "id": "viking",
  "ad": "Viking",
  "ulke": "NOR",
  "katsayi": 8.247,
  "guc": 68,
  "logo": "assets/logo/viking.png",
  "hoca": {
   "ad": "Bjarte Lunde Aarsheim",
   "foto": "assets/hoca/viking.jpg"
  }
 },
 {
  "id": "sabah",
  "ad": "Sabah",
  "ulke": "AZE",
  "katsayi": 6.0,
  "guc": 68,
  "logo": "assets/logo/sabah.png",
  "hoca": {
   "ad": "Valdas Dambrauskas",
   "foto": "assets/hoca/sabah.jpg"
  }
 }
];
if (typeof module !== "undefined") module.exports = { KULUPLER };
