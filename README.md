# Praktikum

Kohalik töölauarakendus õppejõule, mis aitab kontrollida üliõpilaste Jupyteri märkmikke (`.ipynb`): töid hallatakse kursuste ja ülesannete kaupa, rakendus teeb formaalsed kontrollid, valmistab ette anonüümitud koopia ja küsib tehisintellektilt (OpenAI) punktide ja tagasiside ettepaneku. Lõpliku hinde paneb alati õppejõud.

Kasutajaliides on React (JavaScript), tööosa Node.js, andmed SQLite-is ja kest Electron. Lähtekoodi struktuur ja kihtide ülesanded: [projekti kaart](docs/PROJECT_STRUCTURE.md).

## Töötav versioon ja arhiiv

**Rakendus:** `src/`, `backend/`, `desktop/` ja juurkaustas `index.html`. Andmed salvestatakse SQLite-i, mitte brauseri localStorage-isse.

**Arhiivimakett** asub kaustas `Practice_3/archive/mockup-v0/` ega kuulu Giti. See jääb kokkulepitud kujunduse näidiseks; selle andmed on ainult brauseris. Kasutajaliidese muudatused tehakse kaustas `src/`.

**Rakendusevälised materjalid** (kaustas `Practice_3`, mitte Gitis): `documents/`, `literature/`, `testdata/` (õppematerjalid ja kontrollitavad tööd) ning `archive/`.

Rakenduse andmebaas on alguses tühi; näidisüliõpilasi ja -hindeid automaatselt ei looda.

## Käivitamine

Arenduseks on vaja Node.js 24 või uuemat ja npm-i. Käsud käivitatakse kaustas `Apps3`:

```sh
npm ci
npm start
```

`Start-Practicum.cmd` ehitab kasutajaliidese ja avab Electroni. See on käivitamine lähtekoodist, mitte veel paigalduspakett.

Arenduseks brauseris:

```sh
npm run build
npm run preview:local
```

Aadress: `http://127.0.0.1:8314`. Electronis käib suhtlus piiratud IPC-silla kaudu, HTTP-serverit ei ole. Ärge muutke sama andmebaasi korraga Electronis ja brauseris; põhiline kasutusviis on Electron.

## Andmed

- `.local-data/practicum.sqlite3` — arenduse andmebaas.
- `.local-data/files/`, `.local-data/staging/` — märkmike originaalid ja pooleli jäänud impordi vahefailid.
- `.local-data/openai-key.bin` — krüpteeritud OpenAI võti (vt allpool).
- `.test-data/preview/` — eraldi testandmebaas käsuga `node scripts/local-preview.js --test-data`.
- Paigaldatud rakenduses on andmed Electroni kasutajakaustas, lähtekoodist eraldi.

Andmed ja sõltuvused on Gitist välja jäetud. SQLite kasutab võõrvõtmeid, WAL-i ja tehinguid; pooleli jäänud kursuse kopeerimine tühistatakse tervikuna.

## Mis on tehtud

- Kohalikud profiilid, kursused, filtrid ja otsing, külgmenüü päeva- ja sessioonõppe rühmadega.
- Kursuse sõltumatu kopeerimine (reeglid ja ülesanded, ilma üliõpilaste ja hinneteta).
- Üliõpilased, valikuline matriklinumber, samanimeliste eristamine; üliõpilase muutmine ja rühmast eemaldamine.
- Ülesanded, kriteeriumid, selgitused ja lisanõuded; punktid sammuga 0,5, kontroll ka tööosas.
- Reeglite, ülesannete ja kriteeriumide muutumatud versioonid; kaitse aegunud muudatuste eest.
- Järjestikused migratsioonid (nr 1–9) tagasipööramisega vea korral; olemasolevad andmed säilivad.
- Profiili parool: salvestatakse ainult soolaga scrypt-räsi; taastekood; parooli muutmine; 30-sekundiline paus pärast 5 valet katset; pärast taaskäivitust tuleb uuesti sisse logida.
- Paroolipoliitika: range (vähemalt 8 märki ja 1 erimärk) paigaldatud versioonis, testpoliitika (alates 1 märgist) arenduses.
- Ülesannete arhiveerimine ja taastamine.
- Ühe või mitme `.ipynb`-faili üleslaadimine (kuni 5 MB); autori määramine ja muutmine koos ajalooga; korduvad esitused koos numbritega; tööde pehme kustutamine (originaal ja ajalugu säilivad).
- Lähteteksti vaatamine ilma koodi käivitamata; muudetav TI koopia koos redaktsioonide ajalooga.
- Formaalsed kontrollid (vt allpool).
- TI kontroll OpenAI kaudu (vt allpool).
- Õppejõu hindamine: punktid kriteeriumide kaupa, kommentaarid, tagasiside, mustand ja kinnitamine; kinnitatud hinde parandus on uus versioon; TI ettepaneku ülevõtmine kriteeriumi kaupa või korraga; tagasiside kopeerimine Moodle'i jaoks.
- Ettevalmistus Google'iga sisselogimiseks: väliste kontode sidumise tabel (sisselogimist ennast veel pole).

## Formaalsed kontrollid

Ülesande redaktoris saab kontrolle seadistada: failinimi mallist `Task1_{Nimi}.ipynb`, esimene markdown-lahter pealkirjaga, nimi ja kuupäev kahes esimeses lahtris, ülesannete pealkirjad `##` ja nende kirjeldused, TI kasutamise vorm. Vaikimisi on kontrollid sees, mall on tühi (failinime ei kontrollita) ja ülesannete arv on 1. Vormi märksõnad on `AI kasutamise vorm`; otsitakse viimasest viiest lahtrist tõstutundetult. Pythoni süntaksit praegu ei kontrollita.

Töö real vajutage „Kontrollid“ → „Käivita kontrollid“. Iga käivitus salvestatakse eraldi; saab valida varasema käivituse ja avada vajaliku lahtri lähteteksti. Kontrollitakse originaali impordil fikseeritud ülesande versiooni seadetega. Tulemused hinnet ei pane. Nime otsimine on heuristika (eraldi rida ees- ja perekonnanimega), mitte isikutuvastus. Teated ei sisalda isikuandmetega tsitaate.

## TI koopia ja anonüümimine

TI-le saadetav koopia valmistatakse ette kohapeal: välja jäetakse metaandmed, väljundid, manused ja raw-lahtrid; asendatakse üliõpilase teadaolev nimi ja number, nimeosad failinimest, e-post ja mõned telefonivormingud (näiteks `[ÜLIÕPILANE]`, `[E-POST]`). Nimesid võrreldakse diakriitikute ja suurtähtedeta. Pythoni lahtrites muudetakse ainult kommentaare ja sõnede tekstiosi; muutujad, funktsioonid ja f-sõnede avaldised jäävad alles.

Anonüümimise 2. versioon tunneb ära ka kokkukirjutatud nimed, ühetähelised trükivead vähemalt 5-täheliste nimeosade puhul, autori allkirjad, kasutajanimed kodukaustade teedes ning GitHubi/GitLabi/Bitbucketi kasutajanimed. Kahtlased kohad jäetakse asendamata ja näidatakse loendis „Kontrollige käsitsi“ koos lahtri numbriga. See on andmete esialgne minimeerimine, mitte anonüümsuse garantii: õppejõud vaatab JSON-i üle, vajadusel parandab ja kinnitab koopia. Ainult kinnitatud koopiat saab TI-le saata. Uued reeglid rakenduvad salvestatud koopiale nupuga „Valmista uuesti ette“ (luuakse uus redaktsioon, ajalugu säilib).

## TI kontroll (OpenAI)

**Ühendamine.** Profiili menüü → „TI ühendus“: kleepige OpenAI API võti, valige mudel (vaikimisi `gpt-6.1-sol`) ja rakenduse kuulimiit (vaikimisi 5 USD), vajutage „Kontrolli ühendust“.

**Kus võtit hoitakse.** Ainult Electroni tööosas, krüpteerituna `safeStorage` kaudu (Windowsis kaitseb seda OS-i kasutajakonto) andmekausta failis `openai-key.bin` (arenduses `.local-data/`, Gitist väljas). Võtit ei kirjutata SQLite-i, logidesse, kasutajaliidesele saadetavatesse vastustesse ega päringute koopiatesse; liideses on näha ainult 4 viimast märki. Brauseris päris TI-d ei ole.

**Mida saadetakse.** Ainult õppejõu kinnitatud TI koopia: anonüümitud lahtrid, ülesande tekst, reeglid, kriteeriumid võtmetega `C1…Cn`, formaalsete kontrollide tulemused ja juhis `review-v2` (ühine kõigile ülesannetele, `backend/ai/prompts/`). Enne saatmist näidatakse täpset päringut, mudelit ja hinnangulist maksumust; koopia või seadete muutmine nõuab uut kinnitust. Päring saadetakse valikuga `store: false`. Üliõpilase koodi ei käivitata.

**Tulemus.** Punktid kriteeriumide kaupa, märkused koos lahtri viitega, tagasiside, tokenid ja hinnanguline maksumus salvestatakse kontrolli käivitusena; rakendus kontrollib vastust skeemi ja punktivahemike järgi. Hindamisaknas on TI ettepanek õppejõu otsusest eraldi: punktid võetakse üle alles nupuga „Võta üle“ või „Võta kõik üle“.

**Kulud.** Hinnad failis `backend/ai/pricing.js` on hinnangulised (seisuga 08.11.2026). Rakenduse kuulimiiti arvestatakse lõpetatud ja ebaõnnestunud käivitused, mille kulu on teada. Peamine kaitse ülekulu vastu on OpenAI ettemakstud saldo ilma automaatse täiendamiseta.

## Praegused piirangud

- **Parool ja andmekaitse.** Parool piirab ligipääsu profiilile rakenduse kaudu, kuid andmebaasifail kettal ei ole krüpteeritud: Windowsi kontole ligipääsuga inimene saab andmebaasi ja töid lugeda muude programmidega. Andmete krüpteerimine on eraldi tulevane etapp. Valede katsete loendur on mälus ja nullitakse rakenduse taaskäivitamisel. Ilma parooli ja taastekoodita ei saa profiilile rakenduse kaudu ligipääsu taastada.
- Google'iga sisselogimist pole; olemas on ainult sidumise tabel (vt docs/ARCHITECTURE.md).
- Fail seotakse impordi hetke ülesande versiooniga. Kui kursuse reeglid muutuvad, salvestage ülesanne uuesti, et järgmised esitused kasutaksid uusi reegleid. Originaal säilib muutmatuna koos SHA-256 kontrollsummaga.
- Hinne viitab esitusega seotud ülesande versioonile; uus maksimum vanu hindeid ei muuda.
- Paigalduspakett, varundamine ja analüütika on järgmised etapid. Andmebaasis on semestri ja õppevormi väärtused ajaloolistel põhjustel venekeelsed; liides näitab neid eesti keeles.

## Kontrollid ja versioonid

```sh
npm test
npm run format:check
npm run build
npm run test:electron
```

Testid (95) kasutavad eraldi ajutisi andmebaase. Kontrollitakse andmete säilimist korduval avamisel, paroole ja sisselogimist, hindamist, ülesannete arhiivi, migratsioone 1 → 9, kursuse koopia sõltumatust, ajaloo kaitset, aegunud muudatusi, valesid punkte, profiili omandiõigust, anonüümimist, TI vastuse valideerimist (testteenusepakkuja ja OpenAI vastuste imitatsioon) ning tehingute ja migratsioonide tagasipööramist.

Fikseeritud versioonid: React 19.3.0, React DOM 19.3.0, Vite 8.3.0, Electron 44.3.0. Sõltuvuspuu on lukustatud failis `package-lock.json`; korratav paigaldus käsuga `npm ci`. Electron 44.3.0 sees on kontrollitud Node.js 24.20.0 ja SQLite 3.53.4.

## Dokumendid (vene keeles)

- [Arhitektuur](docs/ARCHITECTURE.md)
- [Andmemudel](docs/DATA_MODEL.md)
- [Etappide seis](docs/IMPLEMENTATION_STATUS.md)
- [Projekti kaart](docs/PROJECT_STRUCTURE.md)
- [Täienduste loend](docs/BACKLOG.md)
- [TI ühendamise plaan](docs/AI_PLAN.md)

Arhitektuuridokument kirjeldab ka tulevasi osi; tegelik seis on kirjas siin ja etappide seisu dokumendis.
