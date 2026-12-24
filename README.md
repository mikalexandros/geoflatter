# Geoflatter

Online multiplayer aardrijkskundespel voor 2 tot 6 spelers, ook op de telefoon. Peer to peer (WebRTC via PeerJS), geen eigen server, geen account, geen kosten.

## Bestanden

| Bestand | Inhoud |
|---|---|
| `index.html` | Hele spel (HTML, CSS, JS) |
| `data/countries.geojson` | Landgrenzen (Natural Earth 50m, 234 landen, zonder Antarctica) |
| `data/countries.json` | Hintdata per land (continent, talen, valuta, buurlanden, staatsvorm, export, religie, enz.) |
| `data/cities.json` | 7201 steden voor Capital Drop (Natural Earth 10m populated places, publiek domein): naam (en, nl), plek, land, inwoners, kaartrang, hoofdstad of niet |
| `tools/build-cities.py` | Maakt `data/cities.json` opnieuw uit het bestand van Natural Earth |
| `tools/build-art.py` | Tekent het logo, de aarde op het startscherm, de werelddelen, twee modusiconen en de app-iconen opnieuw uit `data/countries.geojson` |
| `art/` | 3D-plaatjes: avatars, emotes, kaarten, kompas, munt. Gemaakt door `tools/art3d` |
| `tools/art3d/` | De 3D-modellen (`models.js`) en de renderer (`render.js`) |
| `icons/` | App-iconen (SVG en PNG), gemaakt door `tools/build-art.py` |

## Online zetten via GitHub Pages

1. Maak een account op github.com (als je die nog niet hebt).
2. Klik rechtsboven op **+** en kies **New repository**. Naam bijvoorbeeld `landenraden`. Zet hem op **Public**. Klik **Create repository**.
3. Klik op **uploading an existing file**. Sleep `index.html`, `README.md` en de map `data` erin. Klik **Commit changes**.
4. Ga naar **Settings**, dan **Pages** (linkermenu).
5. Bij **Source**: kies **Deploy from a branch**. Branch: `main`, map: `/ (root)`. Klik **Save**.
6. Wacht 1 tot 2 minuten. Je link verschijnt bovenaan: `https://JOUWNAAM.github.io/landenraden/`.

## Spelen

* Host: vul naam in, klik **Maak kamer**, deel de link of de 4 letter code.
* Vrienden: open de link (join gaat automatisch) of typ de code en klik **Join**. De hele link in het codeveld plakken werkt ook.
* Verbinden duurt meestal 1 tot 5 seconden. Een code die niet bestaat zegt het spel na ongeveer 5 seconden.
* Terug in de kamer: herladen brengt je vanzelf terug (de code staat in de link). Tabblad dicht of verbinding kwijt? Op het startscherm staat **Terug naar kamer ABCD** (3 uur lang). Je houdt je plek en score.
* Verbinding kort weg (tunnel, telefoon op slot): het spel verbindt zelf opnieuw, 45 seconden lang.
* OP: de host zet in de lobby bij een speler de knop **OP** aan. Een OP kan de instellingen aanpassen en de lobby starten. Kicken, OP geven, volgende ronde en rematch blijven bij de host. OP blijft behouden als de host wisselt.

## Testen

* Twee tabbladen: maak een kamer in tabblad 1, join in tabblad 2 met de code.
* Telefoon op 4G/5G (wifi uit) joinen bij een laptop op wifi. Lukt dat niet, stel extra TURN in (hieronder).
* Hostwissel: sluit het tabblad van de host. Binnen een paar seconden gaat het spel verder bij een andere host, met dezelfde code en dezelfde ronde. Telefoon van de host op slot: na ongeveer 15 seconden. Komt de oude host terug, dan wordt die gewone speler.

## Hoe multiplayer werkt

* De host meldt zich bij de gratis PeerJS server (`0.peerjs.com`) aan onder het adres van de kamer, `landenraden-v2-ABCD`. Spelers vragen de server om dat adres en verbinden daarna rechtstreeks met de host (WebRTC). De server ziet geen spelberichten.
* Ster: iedereen is verbonden met de host, niet met elkaar. Chat en tekeningen stuurt de host door. Met 6 spelers zijn dat 5 verbindingen in plaats van 15.
* Bestaat het adres niet, dan meldt de server dat: "kamer niet gevonden" komt na ongeveer 5 seconden en hoeft niet op een timer te wachten. Een code die al in gebruik is, geeft de server niet nog eens uit.
* Hostwissel: valt de host weg, dan neemt de speler die het langst in de kamer zit de volgende deur, `ABCD-1`. De server laat maar één speler dat adres nemen, dus er komen nooit twee hosts. De oude deur kan nog even bezet blijven als de host zomaar wegviel (telefoon op slot), daarom een nieuwe. Wie met de code joint, klopt op `ABCD` tot `ABCD-5` tegelijk en kiest de hoogste.
* Hartslag: spelers sturen elke 3 seconden een teken, de host stuurt minstens elke 3 seconden de stand. 12 seconden stil is weg. Wie netjes weggaat (Verlaten, tabblad dicht, herladen) zegt dat eerst, dan hoeft niemand te wachten.
* Is de PeerJS server een keer onbereikbaar, dan zie je "De multiplayer server is niet bereikbaar". Solo werkt altijd.

### Eigen PeerJS server (optioneel)

De gratis cloud is genoeg voor een groep vrienden. Wil je hem niet gebruiken: `npx peerjs --port 9000` op een eigen server (achter HTTPS), en zet in `CONFIG.net.server` je eigen `host`, `port`, `path` en `secure`.

## Extra TURN instellen (alleen als verbinden op mobiel faalt)

Sommige mobiele netwerken blokkeren directe verbindingen. PeerJS heeft zelf al een TURN server ingebouwd. Lukt het toch niet, dan kun je er een eigen gratis TURN server bij zetten.

1. Maak een gratis account op metered.ca (Open Relay, 20 GB per maand gratis).
2. Maak een app aan en kopieer je **username** en **credential**.
3. Open `index.html`, zoek `turn: [` in het CONFIG blok bovenaan het script.
4. Haal de `//` weg voor beide regels en vul je gegevens in.
5. Upload `index.html` opnieuw naar GitHub.

## Emotes

In een kamer staat naast de chatknop een knop met een lachende pin. Eén tik opent vijf stickers, een tweede tik verstuurt er één. Dezelfde vijf staan ook onder in het chatpaneel.

| Sticker | NL | EN | Wat Pinnetje doet |
|---|---|---|---|
| `smile` | Blij | Happy | Zwaait en springt |
| `laugh` | Haha! | Haha! | Hand op de buik, tranen van het lachen |
| `cry` | Snik | Sob | Fonteinen uit de ogen, een plas op de grond |
| `angry` | Grr! | Grr! | Stampt, de stoom komt uit zijn oren |
| `dance` | Smooth | Smooth | Zonnebril op, om en om een arm omhoog |

* Anderen zien de sticker met jouw naam, avatar en kleur, ongeveer 3,5 seconden, met een eigen animatie en geluid (volgt de geluidsinstelling). Zelf zie je hem in de chat.
* Je kunt er één per 1,5 seconde sturen. Een ontvanger negeert meer dan één per 0,7 seconde per speler en toont maximaal 3 stickers tegelijk.
* Pinnetje is een kaartpin, zijn gezicht zit in het witte rondje. Hij heeft de kleur van wie hem stuurt. Elke emote is een rij van 16 beelden op `art/pin.webp`.
* Een emote toevoegen: een stand in `mood` in `tools/art3d/models.js` en opnieuw renderen, één regel in `EMOTES` (rij en duur), één in `EMO_SFX` en de teksten `em_<id>` in `I18N`.

## Tekeningen

Alles is dezelfde platte aarde: een schijf met een dikke laag land, de zee loopt over de rand. Op het startscherm ligt de noordpool in het midden.

* Logo, aarde, werelddelen, Silhouet- en Grens-icoon en app-iconen komen uit `tools/build-art.py` (`pip install shapely cairosvg`). Pas ze daar aan en draai het script. Het vervangt alleen die symbolen in `index.html`.
* De overige iconen staan met de hand getekend in `index.html` (`<symbol id="m-...">`, `g-`, `i-`, `s-`): 24 bij 24, volle vlakken plus een tweede toon op 45%.
* Avatars, Pinnetje (de emotes), de voorwerpen op de sabotagekaarten, de munt en de kroon zijn 3D-modellen in `tools/art3d/models.js`, gedrukt als etiketten op een luciferdoosje. Er zijn drie inkten: `INK` (zwart), `PAP` (papier) en `COL` (open). Schaduw is arcering, geen verloop. `node tools/art3d/render.js` (met `playwright`) zet ze als spritebladen in `art/`: `<naam>.webp` met de inkt en `<naam>-m.webp` met de omtrek. Waar `COL` ligt schijnt de CSS-kleur `--fill` door, zo krijgt een figuur de kleur van zijn speler. Eén blad opnieuw: `node tools/art3d/render.js avatars`. De volgorde op een blad is de volgorde in `models.js`.
* Geen glans, gloed, verlopen of vage schaduwen op deze tekeningen. Inkt is `--ik`, papier is `--pp`.
* Er is één speld: `PIN_D` in `index.html` en `pin()` in het script hebben dezelfde vorm.
* Kleuren volgen de accentkleur en het thema (`--acc`, `--acc-edge`, `--land`).

## Aanpassen

Alles staat in het `CONFIG` object bovenaan het script in `index.html`:

* `score`: maximum per ronde, tijdfactor, hintaftrek, naam-hint, fout maar dichtbij, vertragingscompensatie (zie Puntentelling)
* `zoom` en `pan`: zoomniveau en bewegingsruimte per moeilijkheid
* `tiles`: kaartlaag. Standaard Esri satelliet (geen labels, geen key nodig). Wil je Mapbox: zet je URL met key in `tiles.main.url` en beperk de key in Mapbox op je GitHub Pages domein.
* `street`: zoekinstellingen voor straatbeeld
* `maxPlayers`, `resultAutoMs`
* `net`: PeerJS server, adresvoorvoegsel en de wachttijden voor joinen, hartslag en hostwissel (zie Hoe multiplayer werkt)
* `CUR_FIX` (valuta-correcties op landcode) en `HINT_DEFS` (alle hinttypes, rang en groep) en `ANCHORS` (ijklanden voor de hint "vanaf")

## Puntentelling

Elke modus gebruikt dezelfde formule. De host rekent, aan het eind van de ronde.

```
punten = 1000 x nauwkeurigheid x hintfactor x tijdfactor
```

| Deel | Regel | Waarom |
|---|---|---|
| Nauwkeurigheid | 0 tot 1, per modus (zie onder), vloeiend | Kennis telt, geen sprongen op een grens |
| Hintfactor | Eerste hint gratis. Alle hints gezien: x0,5. Hint kost 1 + rang (sterker is duurder) | Zelfde aftrek bij 4, 6 of 8 hints |
| Naam-hint | Na de hint met de land- of plaatsnaam: x0,1 (telt wel als goed) | Het antwoord aflezen is geen aardrijkskunde |
| Tijdfactor | 70% plus 30% van je resterende tijd | Hints komen al met de tijd, dus tijd telt lichter dan eerst |
| Vertraging | De host neemt jouw tijd en aantal hints over, maximaal 1,5 s gunstiger dan wat hij zelf ziet | Wie niet host verliest geen punten aan het netwerk |
| Gelijke stand | Meeste goed, dan snelste goede antwoord | Geen willekeurige volgorde |

| Modus | Nauwkeurigheid |
|---|---|
| Satelliet, Straatbeeld | Goed 1. Fout: 0,25 x e^(-d/400 km), d = afstand van de plek tot de grens van jouw land |
| Nederland | Goed 1. Fout: 0,25 x e^(-d/10 km), d = afstand van de plek tot jouw plaats |
| Straatjacht | e^(-(d-20 m)/(0,17 x straal)) x (0,85 + 0,15 x deel ongebruikte scans) |
| Darts | e^(-(d-25 km)/1500 km), geschaald per continent. x2: dubbel binnen de binnenring, anders 0 |
| Capital Drop | e^(-(d-roos)/afval). De afval hangt af van de stad: continent, moeilijkheid, bekendheid en grootte van het land. Wie als enige het dichtst bij zit: +150 |
| Silhouet | Als Satelliet. De plek is het punt in het hoofddeel dat het dichtst bij het midden ligt |
| Tekenen | Raders als Silhouet. Tekenaar: het gemiddelde van de punten van de raders |
| Grens trekken | 0,6 x min(1, (overlap / 0,85)²) + 0,4 x overlap / beste overlap van de ronde. Geen hints en geen tijdbonus |
| Blitz | 100 punten per goed antwoord (`CONFIG.blitz.pts`). Fout en overslaan: 0 |
| Duel (precies 2 spelers) | Bovenop elke modus: rondewinst +200 en inzet x1 tot x2 (zie Duel) |
| Snelle ronde (lobby-optie) | Goed: 100 tot 200, hoe sneller hoe meer. Fout of niets: 0 (zie Snelle ronde) |
| Toernooi | Per ronde als de modus van die ronde. Finale aan: de laatste ronde x2 |
| Anti spieken (lobby-optie) | Weg tijdens een vraag: na 1 s grace -100, daarna elke 2 s weer -100 (zie Anti spieken) |

Fout telt met dezelfde hint- en tijdfactor, dus op hetzelfde moment wint goed altijd van fout. Het juiste continent of de juiste provincie geeft geen vaste punten meer: die staan al in de eerste hint.

Voorbeeld, standaard lobby (60 s, 6 hints, elke 10 s), goed land:

| Antwoord na | Hints | Oud | Nieuw |
|---|---|---|---|
| 5 s | 1 | 967 | 975 |
| 15 s | 2 | 810 | 883 |
| 25 s | 3 | 667 | 776 |
| 35 s | 4 | 537 | 656 |
| 45 s | 5 | 420 | 511 |
| 55 s | 6, hoofdstad | 317 | 363 |
| 55 s | 8, naam | 317 | 73 |

Fout land na 5 s, plek in Brussel: Nederland 216, Frankrijk 208, Duitsland 186, Polen 42, Spanje 24, Japan 0 (oud: 100 voor elk Europees land).

## Hints (landen)

Van vaag naar concreet. De eerste is gratis, de laatste is altijd een sterke (hoofdstad, vlag, domein, vroegere naam of alle buurlanden). De middelste hints komen om de beurt uit elke groep die aan staat, zodat geografie niet elke plek vult. Per familie hoogstens één hint per ronde (bijvoorbeeld valuta, symbool of gedeelde munt).

| Groep | Hints (rang) |
|---|---|
| Geografie | continent (0), halfrond (1), klimaat (1), rijrichting (2), ligging aan zee (2), grootte (2), regio (2), afstand en richting vanaf een bekend land (3), oppervlakte tegenover Nederland (3) |
| Mensen | inwoners (2), talen (3) |
| Geld | gedeelde munt (3), symbool (3), naam van de valuta (4) |
| Codes | eerste cijfer landnummer (2), landnummer (5), domein (6, laatste) |
| Buren | aantal buurlanden (2), één buurland (4), alle buurlanden (6, laatste) |
| Naam en vlag | lengte hoofdstad (4), lengte naam (5), hoofdstad beginletter (6), vlag (6), naam (7, alleen bij 8 hints) |
| Geschiedenis en staat | staatsvorm (1), lid van EU, NAVO, ASEAN, Gemenebest of Afrikaanse Unie (3), jaar van onafhankelijkheid (3), los van welk land (4), hoort bij welk land (4, alleen gebieden), vroegere naam (6, laatste) |
| Economie | BBP per inwoner in 4 klassen (2), de twee grootste exportproducten (4), bekende merken (5) |
| Cultuur en sport | grootste religie (2), schrift (2), geliefde sport (4), gerecht (5), gastland Olympische Spelen (5), gastland WK voetbal (5) |

* Staat het continent vast (lobby of toernooironde), dan vervalt de continent-hint en begint de ronde met de regio.
* Een vage hint die binnen het werelddeel door meer dan 80% van de landen gedeeld wordt, valt weg (`INFO_KEYS`, `hintShare`). Halfrond of klimaat in Europa kost dus geen punten meer voor niets.
* Hints die het antwoord verraden (de landnaam of een afleiding: Thai, Japanse yen, Micronesië, Servië en Montenegro) hangen af van de moeilijkheid (`hintGone`, `leakLevel`, `maskCur`, `DEMONYM`):

| | Makkelijk | Normaal | Moeilijk |
|---|---|---|---|
| Taal (Thai, Hongaars) | blijft | blijft | talen met de landnaam vallen weg, geen taal over is geen hint |
| Munt (Thaise baht) | blijft | zonder land: "baht" | zonder land: "baht" |
| Regio, vroegere naam, onafhankelijk van, sport, merk, export met de hele naam (Micronesië, Transjordanië) | weg | weg | weg |
| Idem met alleen dezelfde stam (Burma, Noord-Amerika, American football) | blijft | weg | weg |
| Domein dat met de landnaam begint (.th, .fr) | blijft | blijft | weg |
| Naam-hint (8 hints) | blijft | blijft | weg |
* Lengte en beginletter van de hoofdstad zijn één familie: samen in één ronde verklapten ze de hoofdstad bijna.
* Talen staan op volgorde van belang (hoofdtaal eerst), hoogstens drie.
* Bronnen van de nieuwe groepen: CIA World Factbook (staatsvorm, onafhankelijkheid, BBP per inwoner in koopkracht, export, religie). Lidmaatschappen, vroegere namen, merken, schrift, sport, gerechten en gastlanden zijn met de hand ingevuld. Sport en gerecht staan alleen bij landen waar ze iets zeggen (geen voetbal). Religie ontbreekt waar geen geloof duidelijk de grootste is (bijvoorbeeld China, Tsjechië, Zuid-Korea).
* Halfrond en klimaat gaan over het midden van het land, niet over de plek van de ronde. Grote landen geven dus elke ronde hetzelfde antwoord.
* "Vanaf" kiest het dichtstbijzijnde land uit `ANCHORS` dat geen buurland is en minstens 300 km weg ligt. Niet voor landen groter dan 2 miljoen km².

## Straatbeeld

Kies in de lobby de modus **Straatbeeld**. De foto's komen van [Panoramax](https://panoramax.xyz) (open data, geen key, geen kosten). De host zoekt de foto, controleert of hij laadt en stuurt hem naar iedereen.

* Dekking wisselt per land. De host zoekt in een willekeurig land en probeert een volgend land als er niets is. Lukt het niet, dan speelt die ronde op satelliet.
* 360-foto's gaan voor. Niet elk land heeft ze, dan krijg je een gewone foto waarin je beperkt kunt rondkijken.
* Moeilijk: je kunt niet rondkijken.
* De maker en licentie van de foto staan op het uitslagscherm.
* **Andere foto**: is de plek slecht (binnen, wazig, niets te zien), tik dan op **Andere foto**. Heeft iedereen gestemd, dan begint dezelfde ronde opnieuw op een andere plek: volle tijd, geen punten, eerdere antwoorden vervallen. Alleen spelen: één tik is genoeg. Werkt bij elke ronde met een straatfoto, dus ook in Nederland en Darts met foto.

Google Street View zit er niet in: dat vraagt een eigen API key met betaalaccount.

## Nederland-modus

Kies in de lobby de modus **Nederland**. Je krijgt een willekeurige plek in Nederland en raadt de plaats.

* Ongeveer 200 plaatsen (steden, dorpen en eilanden), met inwoners, provincie en coördinaten in `NL_RAW` in `index.html`. Een plaats toevoegen is één regel.
* De plek ligt binnen een paar km van de plaats, en de plaats is altijd de dichtstbijzijnde uit de lijst. Dat is het juiste antwoord.
* **Plaatsen**: alle, alleen steden (50.000+) of alleen dorpen. **Beeld**: satelliet of straatbeeld (Panoramax).
* Hints: provincie, landsdeel, inwoners, afstand en richting vanaf een grotere plaats, lengte van de naam, beginletter.
* Goed geeft de volle score. Fout telt naar afstand van jouw plaats tot de plek: maximaal 25%, elke 7 km verder halveert het (`CONFIG.score.nlNearKm`). Dezelfde provincie levert niets extra op, die staat al in de eerste hint.
* Op het uitslagscherm zie je de juiste plek en de gok van elke speler.

## Straatjacht

Kies in de lobby de modus **Straatjacht**. Je krijgt de naam van een straat of gebouw en een satellietkaart zonder namen, en je moet het doel vinden.

* **Tikken is scannen.** Elke tik zet je pin en laat zien wat daar ligt (straat of gebouw), met de omtrek op de kaart. Zo bouw je de kaart zelf op. Warm of koud verschijnt meteen (rekent de telefoon zelf uit), de naam volgt zodra OpenStreetMap antwoordt (Nominatim, na 2,5 s ook Photon als reserve). Een scan gaat altijd voor het opzoeken van de volgende ronde.
* **Warm of koud.** Na elke scan zie je hoe dicht je zit. Makkelijk: temperatuur, afstand en richting. Normaal: temperatuur en warmer/kouder. Moeilijk: alleen warmer of kouder.
* **Scans:** 8, 6 of 4 per ronde. Daarna kun je je pin nog wel verzetten, maar je krijgt geen informatie meer.
* **Raak?** Tik je op het doel (of ergens anders op dezelfde straat), dan ben je meteen klaar. Anders zet je je pin vast, of telt bij het einde van de tijd je laatste pin, zonder tijdbonus.
* **Score:** hoe dichterbij hoe meer, in verhouding tot de straal van het gebied (`falloffFrac`), zodat makkelijk en moeilijk even streng zijn. Ongebruikte scans tellen voor 15% (`scanShare`), naar verhouding en alleen zo zwaar als je dichtbij zit. Hints en tijd tellen zoals in elke modus.
* **Hints:** richting, afstand, buurt, postcode, een straat in de buurt en als laatste een cirkel op de kaart.
* **Waar speel je:** kies een of meer plaatsen (leuk met mensen die er wonen) of laat de lijst leeg voor een willekeurige plaats. Elke gekozen plaats staat als chip onder de keuzelijst; tik erop om hem weg te halen (max 12). Met meer plaatsen komen ze om de beurt aan bod. Moeilijker betekent ook een groter gebied (800, 1200 of 1700 m straal).
* **Hele gemeente:** sommige plaatsen spelen in de hele gemeente in plaats van een cirkel om het centrum (`HUNT_AREAS`). Hoorn: alle 14 wijken (Binnenstad, Venenlaankwartier, Hoorn-Noord, Grote Waal, Hoorn 80, Kersenboogerd-Noord en -Zuid, Bangert en Oosterpolder, Zwaag, Blokker, Risdam-Noord en -Zuid, Nieuwe Steen, Zevenhuis) plus Berkhout (gemeente Koggenland). Het doel komt uit een van die delen (grote delen vaker), het speelveld is de omtrek om alle delen heen, met een stip in het midden voor richting en afstand. Je krijgt 2 scans extra (`areaScans`) en de score schaalt met de grootte van het hele gebied.

De namen komen van [OpenStreetMap](https://www.openstreetmap.org/copyright) via [Nominatim](https://nominatim.org/release-docs/latest/api/Reverse/): geen key, geen kosten. Het spel doet per speler maximaal één verzoek per seconde, zoals hun [gebruiksregels](https://operations.osmfoundation.org/policies/nominatim/) vragen, en onthoudt antwoorden. Is Nominatim niet bereikbaar, dan speelt de ronde als gewone Nederland-ronde. Instellingen staan in `CONFIG.hunt`.

## Darts

Kies in de lobby de modus **Darts**. Je ziet een plek (satelliet of straatfoto) en gooit een pijltje op de wereldkaart waar jij denkt dat hij ligt.

* **Kaart** opent de wereldkaart, **Plek** brengt je terug. Tik op de kaart om je pijltje te zetten (verzetten mag), **Gooi** zet hem vast.
* **Punten** lopen vloeiend af met de afstand, zonder sprongen op de ringgrenzen: vol tot 25 km, daarna halveert het per 1040 km (`plateauKm`, `falloffKm`).
* **Ringen** rond de echte plek (wereld): roos 150 km, binnenring 400, middenring 800, buitenring 1600, rand 3200. Ze bepalen x2 en de kleur.
* **Per continent** schalen ringen en afval mee (`scale`): Europa 0,33 (roos 50 km), Afrika 0,6, Oceanië 0,55, Azië 0,75, Amerika 0,85. Anders zit in Europa iedereen in de roos en beslist alleen de snelheid.
* Hints en tijd tellen zoals in elke modus.
* **x2, dubbel of niks**: zet hem aan voor je gooit. Roos of binnenring telt dubbel, daarbuiten krijg je 0.
* Niet gegooid? Dan telt je pijltje bij het einde van de tijd, zonder tijdbonus.
* **Makkelijk** toont namen op de wereldkaart, normaal en moeilijk niet. Moeilijk zet de plek op slot, de wereldkaart kun je altijd bewegen.
* Continent, landkeuze, kleine landen en soorten hints werken zoals bij Satelliet. **Beeld** kiest satelliet of straatbeeld (Panoramax).
* Op het uitslagscherm zie je het dartbord rond de plek en ieders pijltje met afstand.
* Ringen en afval staan in `CONFIG.darts`. Afstand is over de bol (`gcKm`), niet plat.

## Capital Drop

Kies in de lobby de modus **Capital Drop**. Je krijgt de naam van een stad en zet je speld op een lege kaart (land en zee, zonder namen).

* **Tik** op de kaart om je speld te zetten (verzetten mag), **Drop** zet hem vast. Niet vastgezet? Dan telt je speld bij het einde van de tijd, zonder tijdbonus.
* **Steden** komen uit `data/cities.json`: 7201 plaatsen uit Natural Earth, van Tokio tot kleine plaatsen. Er staat nergens een lijst met makkelijke of moeilijke steden. Het spel rekent per stad een **bekendheid** uit (0 tot 1) uit de gegevens zelf: hoe groot de stad op kaarten staat (kaartrang), het aantal inwoners en of het een hoofdstad is (`CONFIG.drop.fame`, `dropFame`).
* **Moeilijkheid** kiest waar de steden vandaan komen (`CONFIG.drop.pick`): makkelijk vooral hoofdsteden en wereldsteden, normaal ook grote steden en kleine hoofdsteden, moeilijk vooral onbekende plaatsen. Bekende steden blijven op elk niveau af en toe komen (`known`). Landen met honderden steden (VS, Rusland, China) worden gedempt (`spread`), zodat ze niet elke ronde vullen.
* **Punten**: binnen de roos alles, daarna e^(-afstand/afval). De afval (en dus de roos en de ringen) is per stad anders: basis 700 km op de wereldkaart, keer het continent (zelfde schaal als Darts), keer de moeilijkheid (makkelijk 1,35, moeilijk 0,75), ruimer voor een onbekende stad (tot 1,8 keer) en naar de grootte van het land of eiland waar de stad op ligt (0,6 tot 1,6 keer). Zo is 300 km ernaast in Rusland knap en in Nederland ver mis. Zie `dropSpec`.
* **Dichtst bij**: met minstens twee spelden krijgt wie als enige het dichtst bij zit +150 (`closest`), ook als de rest beter is in hints en tijd. In een duel niet: daar is de rondewinst er al.
* **Hints** kosten punten zoals overal: werelddeel, regio, soort stad en inwoners, vlag, land, en de ligging ten opzichte van de bekendste andere stad in dat land. Makkelijk geeft het land meteen, moeilijk geeft geen ligging.
* **Kaart**: onze eigen landvormen, geen tegels. Makkelijk en normaal tonen landsgrenzen, moeilijk alleen land en zee.
* **Sabotage**: Blackout laat het land bijna in de zee wegzakken en haalt de grenzen weg. Delusion geeft hints over een andere stad in een ander land.
* Op het uitslagscherm zie je de ringen van die stad en ieders speld met afstand.

## Silhouet

Kies in de lobby de modus **Silhouet**. Je ziet alleen de omtrek van een land op een leeg vel, en je raadt het land.

* Elke speler tekent de vorm zelf uit `data/countries.geojson`. De host stuurt alleen hoe hij getoond wordt (draaiing, spiegeling, welke delen), dus er gaat geen extra data over het netwerk.
* De vorm is op schaal: lengtegraden worden versmald met de cosinus van de breedte, zodat Rusland en Canada niet uitrekken. Landen over de datumgrens (Rusland, Fiji) blijven één geheel.
* Overzeese delen vallen weg: alleen delen binnen 1,5 keer de grootte van het hoofddeel (5 tot 25 graden) tellen mee. Frankrijk zonder Frans-Guyana, de VS zonder Alaska en Hawaï, Nederland zonder de Caribische eilanden.

| Moeilijkheid | Draaiing | Delen | Extra |
|---|---|---|---|
| Makkelijk | Noord boven | Alle delen vanaf 0,2% van het hoofddeel | Lengte en breedtelijnen zonder getallen, schaalbalk in km |
| Normaal | 15 tot 60 graden, links of rechts | Delen vanaf 1% | Geen |
| Moeilijk | Willekeurig, de helft van de keren gespiegeld | Alleen het grootste deel | Geen |

* Een label linksboven zegt of noord boven is, of dat de vorm gedraaid (en misschien gespiegeld) is.
* De vorm tekent zichzelf in ongeveer 1,5 seconde: eerst de omtrek, dan de vulling. Met "minder beweging" aan staat hij er meteen.
* Continent, landkeuze, kleine landen en soorten hints werken zoals bij Satelliet. Kleine landen staan standaard uit, want een stadstaat is een vlek.
* Op het uitslagscherm zie je het land op de kaart en naast de vlag de vorm zoals jij hem zag.
* Instellingen staan in `CONFIG.shape`.

## Blitz

Kies in de lobby de modus **Blitz**. Eén ronde van 60 seconden (`CONFIG.blitz.ms`): zoveel mogelijk landen goed.

* De host maakt een rij van 150 landen uit het gekozen continent. Iedereen krijgt dezelfde rij en werkt die in eigen tempo af.
* Goed: meteen de volgende. Fout: het beeld schudt, je probeert opnieuw. **Overslaan** mag altijd, het kost alleen tijd.
* **Makkelijk**: vlaggen. **Normaal**: vlaggen en silhouetten door elkaar. **Moeilijk**: gedraaide silhouetten.
* In de lijst met landen staan geen vlaggen, anders zoek je de vlag gewoon op.
* Geen hints, geen Sabotage. Rondes en rondetijd staan vast. Duel werkt wel (rondewinst +200).
* Op het uitslagscherm zie je jouw rij op de kaart: groen goed, oranje overgeslagen.

## Tekenen

Kies in de lobby de modus **Tekenen**. Eén speler tekent de vlag van een land uit het hoofd, de rest ziet de vlag live ontstaan en raadt het land.

* **Om de beurt.** Elke ronde tekent de speler die het minst heeft getekend (bij gelijke stand wie het langst geleden tekende).
* **De tekenaar** ziet onderin de naam van het land en tekent op een vel van 3:2. Acht vaste kleuren (zwart, wit, rood, oranje, geel, groen, lichtblauw, blauw), drie kwasten, een rechthoek en een rondje, terug (ook Ctrl+Z) en wissen. Wit is de kleur van het vel en werkt als gum.
* **Vormen klikken vast** op de randen, de helft en een derde van het vel (`CONFIG.draw.snap`), zodat een driekleur strak wordt. De streepjes rond het vel wijzen die plekken aan.
* **De raders** krijgen hints zoals bij Satelliet, zonder de hint met de vlag.

| Moeilijkheid | Tekenaar |
|---|---|
| Makkelijk | Ziet de echte vlag als voorbeeld (tik om te vergroten) |
| Normaal | Alleen de naam |
| Moeilijk | Alleen de naam, alleen de kwast (geen vormen) |

**Punten.** Raders als Silhouet. De tekenaar krijgt het gemiddelde van de raders. Raadt minstens de helft het (`CONFIG.draw.half`), dan telt de ronde voor de tekenaar als goed.

**Netwerk.** Kwaststreken gaan elke 50 ms in stukjes naar iedereen, een vorm gaat bij loslaten als één stukje. Elk stukje heeft een volgnummer: mist een speler er een, dan vraagt hij de hele tekening op. Op het uitslagscherm staat de tekening naast de echte vlag.

* Met één speler wordt elke ronde Silhouet.
* Instellingen staan in `CONFIG.draw`.

## Grens trekken

Kies in de lobby de modus **Grens trekken**. Iedereen ziet dezelfde landnaam en een lege kaart van de omgeving: land en zee, zonder grenzen. Teken de grens van het land op de goede plek. Wie het dichtst bij de echte grens zit, krijgt de meeste punten.

* **Lege kaart:** al het land in beeld is één vlak, de zee een ander. Kustlijnen zie je dus, landsgrenzen niet. Het land ligt op een willekeurige plek op de kaart, niet in het midden.
* **Tekenen:** elke lijn die je trekt sluit zichzelf tot een lus en wordt een vlak. Eilanden teken je als losse lussen. Een tik of een streepje telt niet. Terug (ook Ctrl+Z) en wissen staan naast **Klaar**.
* **Klaar** zet je tekening vast. Druk je niet, dan telt je laatste tekening bij het einde van de tijd. De host kent die steeds (zoals een pin bij Darts).
* **Plek en grootte tellen mee.** Tekening en echt land liggen op dezelfde kaart. De host schuift je tekening hoogstens 3 pixels op een raster van 240 (`shift`, `grid`) en telt de overlap: doorsnede gedeeld door vereniging.
* **Dynamische punten:** 60% komt uit je eigen overlap, 40% uit jouw overlap gedeeld door de beste van de ronde (`rel`). Bij een moeilijk land verdient de beste dus nog steeds goed, en elk procent dichter bij de beste telt.

```
eigen  = min(1, (overlap / 0,85)²)
ronde  = overlap / beste overlap x min(1, eigen van de beste / 0,3)
punten = 1000 x (0,6 x eigen + 0,4 x ronde)
```

| Tekening | Overlap | Eigen | Punten als beste | Punten als de beste 85% haalt |
|---|---|---|---|---|
| Strak langs de grens | 85% | 1,00 | 1000 | 1000 |
| Redelijk | 65% | 0,58 | 751 | 657 |
| Kader om het land | 55% | 0,42 | 651 | 510 |
| Verkeerde plek | 25% | 0,09 | 167 | 170 |

* Is de beste tekening zelf slecht (eigen onder 0,3, `relMin`), dan krimpt het rondedeel mee. Een krabbel wint dus geen 400 punten.
* Alleen, of als enige met een tekening: alleen je eigen overlap telt.
* **Geen hints en geen tijdbonus.** Vanaf 0,6 eigen telt de ronde als goed, vanaf 0,25 als half (`good`, `half`).
* **Echte vorm:** noord boven, lengte geschaald met cos(breedte). Overzeese delen vallen weg, eilanden tellen mee vanaf een deel van het hoofddeel.
* **Geen eilandstaten:** landen zonder landgrens doen niet mee, daar staat het antwoord al op de kaart.

| Moeilijkheid | Landen | Kaart (x lange kant van het land) | Eilanden tellen vanaf |
|---|---|---|---|
| Makkelijk | Vanaf 250.000 km² | 1,5 | 8% van het hoofddeel |
| Normaal | Vanaf 60.000 km² | 2,1 | 3% |
| Moeilijk | Vanaf 8.000 km² | 3 | 1% |

* Op het uitslagscherm zie je per speler de tekening over het echte land, op de lege kaart. De beste krijgt een gouden rand.
* Continent, kleine landen en verdeling (gelijk of naar oppervlakte) werken zoals bij Satelliet. Aantal hints, hint elke en soorten hints zijn hier verborgen.
* **Sabotage:** Blackout laat de kaart staan maar verbergt je eigen lijnen (blind tekenen). Plunder werkt gewoon. Delusion wacht op de volgende ronde met hints.
* **Netwerk:** de host stuurt het stuk kaart (drie getallen) en na afloop de lussen (gehele getallen op een vel van 1000 x 1000, hoogstens 30 lussen en 1200 punten). Elke speler bouwt kaart en uitslag zelf uit de eigen GeoJSON.
* Instellingen staan in `CONFIG.trace`.

## Duel

Staat **Duel** aan in de lobby (standaard aan) en zijn er precies 2 verbonden spelers, dan gelden twee extra regels. Met 1 of met 3 of meer spelers verandert er niets.

| Regel | Wat | Waarom |
|---|---|---|
| Rondewinst | Wie als enige de meeste punten haalt, krijgt +200 (`CONFIG.duel.win`). Gelijk: niemand | Raden jullie allebei goed, dan is het verschil anders een paar punten tijdbonus |
| Oplopende inzet | Ronde 1 telt x1, de laatste x2, daartussen gelijkmatig in stappen van 0,25 (`rise`, `step`) | Een voorsprong uit de eerste rondes beslist het potje niet, de laatste ronde doet er altijd toe |

* Punten van een ronde = (punten + rondewinst) x inzet. De inzet staat naast de rondeteller en op het uitslagscherm, de rondewinst achter het antwoord van de winnaar.
* Toernooifinale (x2) en inzet stapelen niet: de hoogste van de twee telt.
* Valt een speler weg of komt er een derde bij, dan geldt dat vanaf de volgende ronde.

## Snelle ronde

Lobby-optie, standaard uit. Na elke ronde (elke modus, ook de laatste) is er 1 op 3 kans op een bonusvraag over het land of de plaats van die ronde. De vraag ligt over het uitslagscherm heen, zodat de hoofdstad en het werelddeel daar niet voorzeggen.

* Vier keuzes, 8 seconden (na 2 s intro). Klaar zodra iedereen koos.
* Soorten: buurland (telt dubbel in de loting), hoofdstad, werelddeel, vlag, officiële taal. Nederland en Straatjacht: provincie. Blitz: een land uit de rij.
* Soorten die niet passen vallen weg: een eiland zonder landgrens krijgt geen buurlandvraag. Foute keuzes komen zoveel mogelijk uit hetzelfde werelddeel.
* Goed: 200 x (0,5 + 0,5 x resterende tijd). De bonus gaat bij de stand op en staat als bliksem-badge in de uitslag. Telt niet mee in duel, x2 of vuurreeks.
* Daarna 3,5 s het antwoord, dan loopt de gewone tijd van het uitslagscherm opnieuw.
* Instellen: `CONFIG.fast` (chance, introMs, ms, showMs, pts).

## Anti spieken

Lobby-optie, standaard aan. Alleen met minstens één andere speler (niet solo).

* Weg = de pagina is verborgen (ander tabblad, andere app, scherm op slot) of een ander venster heeft de focus (`visibilitychange`, `blur`, `focus`).
* Elke speler meldt zelf aan de host of hij weg is (`away`). De host telt alleen tijd waarin er voor die speler een vraag openstaat: een ronde waarin hij nog moet antwoorden (niet als tekenaar, niet tijdens het zoeken naar een foto) of een open snelle ronde.
* Per keer weg: na 1 s de eerste -100, daarna elke 2 s weer -100. Gaat direct van de stand af, ook onder nul.
* Anderen zien live een rode badge "weg" bij de naam en een zwevende -100. Wie terugkomt krijgt een melding met het totaal. In de uitslag staat de straf als rode badge.
* Ziet niet: een tweede telefoon of laptop, of een gesplitst scherm waarin de game zichtbaar blijft. Telt wel: een binnenkomend gesprek, een melding openen, het scherm op slot.
* Na een hostwissel meldt elke speler zijn stand opnieuw.
* Instellen: `CONFIG.ac` (graceMs, everyMs, pts).

## Sabotage

Zet in de lobby **Sabotage** aan (vanaf 2 spelers). Spelers krijgen kaarten en spelen die op elkaar.

| Kaart | Wat het doet | Wanneer |
|---|---|---|
| **Blackout** | Het doelwit ziet de kaart, foto, vorm of tekening niet meer. Hints werken nog. Straatjacht: alleen het satellietbeeld valt weg | Meteen, of de hele volgende ronde als je hem op het uitslagscherm speelt |
| **Delusion** | Alle hints van het doelwit gaan over een ander, willekeurig land uit hetzelfde werelddeel (zelfde soorten hints, andere antwoorden). Het doelwit hoort niets | Altijd de volgende ronde. Komt uit op het uitslagscherm |
| **Plunder** | Wie de kaart speelt kaapt 30% van de punten die het doelwit die ronde haalt (na duel, x2 en vuurreeks). Het doelwit levert dat in. Raakt ook wie al geantwoord heeft. Wie niets haalt, verliest niets | Meteen, of de hele volgende ronde als je hem op het uitslagscherm speelt |

* **Varianten:** willekeurige speler (wit papier), kies een speler (blauwgrijs), iedereen (geel).
* **Kaarten krijgen (lader):** elke speler heeft een lader van 0 tot 100, het lege kaartje naast je hand. Hij begint op 60 en krijgt er na elke ronde 30 (koploper) tot 50 (laatste) bij, ertussen gelijkmatig. Vol is een kaart, wat over is schuift door. Hoogstens 3 kaarten in je hand: is die vol, dan blijft de lader vol staan tot er plek is.
* **Hoe vaak:** niemand heeft een kaart in ronde 1. Over 10 rondes krijgt de koploper er 3, het midden 4 en de laatste 5 (was 5 voor iedereen). Over 5 rondes: 1 voor de koploper, 2 voor de rest (was 3). Na de laatste ronde komt er niets meer.
* **Instellen:** `CONFIG.sab.charge` (`start`, `lead`, `last`). Hogere getallen is vaker kaarten. In de lobby kies je Veel (standaard) of Minder: bij Minder telt de lading voor `CONFIG.sab.less` procent (45), dus 55% minder vaak een kaart. Wie achter staat krijgt ook vaker een sterke variant (`CONFIG.sab.odds`).
* **Spelen:** hoogstens één kaart per ronde. Tik op een kaartje naast de chatknop.
* De tekenaar is niet te raken: een kaart die op hem wacht, wacht een ronde langer.
* **Plunder instellen:** `CONFIG.sab.loot` is het percentage, `CONFIG.sab.maxLoot` het aantal kapers dat hetzelfde doelwit in één ronde kan raken (2, samen dus hoogstens 60%). Het doelwit ziet het aan zijn score in beeld, de buit staat op het uitslagscherm bij de punten.
* **Kaarten in beeld:** elke kaart is een etiket van papier met een gekleurd vlak en een gedrukt 3D-voorwerp dat over de lijn steekt: de maan voor de zon (Blackout), een dolgedraaid kompas (Delusion), een schatkist (Plunder). De kaart kantelt vanzelf of met je vinger of muis mee (`--mx`, `--my`, `sabTilt`). Een gespeelde kaart komt met de rug naar voren binnen en draait om, en er trekt kort iets over het scherm (maan, kaperschip, kompas). Dat laatste staat uit als bewegingen uit staan. In de lobby speelt een tik op een kaart het voorproefje af.
* `CONFIG.sab.mix: true` laat Delusion elke hint uit een ander land halen (losse onzin in plaats van één vals spoor).
* Alles staat in de gewone snapshot, net als de plek van de ronde. Wie in de browser zoekt kan het vinden.
* Het eindscherm toont de saboteur, het mikpunt en het aantal gespeelde kaarten.

## Overgangen

Bij elke schermwissel (ook van ronde naar uitslag en naar de volgende ronde) brengt een dier het logo door beeld, om de beurt van links en van rechts. Vier soorten, nooit twee keer dezelfde achter elkaar:

| Soort | Dier | Wat je ziet |
|---|---|---|
| **trek** | Nijlpaard | Trekt de kar met het logo aan een touw langs de rivier. Schuine rand (/) met twee strepen ervoor en erachter |
| **duw** | Neushoorn | Duwt de kar met zijn hoorn over de savanne. Schuine rand de andere kant op (\\) |
| **zwem** | Nijlpaard | Het water komt op van onderen, het nijlpaard zwemt met het logo op een vlot, daarna zakt het water |
| **rond** | Een van de twee | Een cirkel die met het dier meeloopt, met de ringen en spaken van de platte kaart als achtergrond |

* De wissel zelf gebeurt meteen: alleen het beeld wacht. Het oude scherm blijft staan tot de achtergrond alles bedekt.
* Duur: `SW_MS` (1150 ms). Bedekt van 30% tot 70% daarvan.
* Uit met **Animaties** in de instellingen en bij "minder beweging" op het apparaat.
* Elke soort heeft eigen vaste kleuren (los van het thema). De wereldbol volgt de accentkleur.
* Een soort toevoegen: een achtergrond in `SW_SCENE`, een luchtkleur in `SW_SKY` en een tak in `swipe()`. Een dier toevoegen: een tekening in `SW_ANI` (van opzij, kijkend naar rechts, poten op y = 110).

## Toernooi

Kies in de lobby **Toernooi** (de gouden knop onderaan). Eén potje met meerdere modi, met eigen regels.

| Instelling | Opties | Wat het doet |
|---|---|---|
| Modi | Satelliet, Straatbeeld, Nederland, Straatjacht, Darts, Capital Drop, Silhouet, Tekenen, Grens trekken (minstens één) | Welke modi meedoen. Tekenen valt weg als je alleen speelt |
| Volgorde | Door elkaar, Om de beurt, Per blok | Door elkaar: evenveel per modus, nooit twee keer dezelfde na elkaar als het kan. Om de beurt: vaste rij die herhaalt. Per blok: eerst alle rondes van de ene modus, dan de volgende |
| Rondes | 3 tot 30 (teller, vasthouden gaat sneller) | Eronder staat hoeveel rondes elke modus krijgt |
| Moeilijkheid | Makkelijk, Normaal, Moeilijk, Oplopend | Oplopend: eerste derde makkelijk, dan normaal, laatste derde moeilijk |
| Continenten | Europa, Amerika, Azië, Oceanië, Afrika | Voor Satelliet, Straatbeeld, Darts, Capital Drop, Silhouet, Tekenen en Grens trekken. Per ronde één continent, naar het aantal landen (of oppervlakte), zodat de ringen bij Darts kloppen |
| Provincies | De 12 provincies | Voor Nederland en Straatjacht. Raken de plaatsen op, dan eerst andere plaatsen in die provincies, pas daarna een herhaling |
| Plaatsen, Straatjacht speelt in, Beeld | Als in de losse modi | Alleen zichtbaar als een modus die ze gebruikt meedoet |
| Finale telt dubbel | Aan of uit | Laatste ronde x2 punten |

* Tik bij continenten of provincies vanuit "alles aan" op één tegel: dan staat alleen die aan. Tik meer om toe te voegen, **Alle** zet alles terug.
* De host maakt het schema bij de start. Elke ronde begint met een kaartje (ronde, modus, uitleg) en de rondechip toont de modus.
* Op het uitslagscherm zie je het schema (gespeeld, nu, nog te gaan) en de volgende modus op de knop. Het eindscherm toont punten per modus, de beste per modus in goud.
* Geen foto of straatdata: die ronde wordt Satelliet of Nederland en telt ook zo.
* Statistieken tellen een toernooi als eigen modus. Instellingen staan in `CONFIG.tour`.

## Avatars en kleuren

Avatar en kleur kies je in twee uitklapmenu's in de lobby. De avatarlijst heeft 24 opties: letter, hengelaarsvis, vliegenzwam, dwaallicht, gekke bek, sterrenslak, appel, ufo, badeend, cactus, uil, spook, robot, schedel, boterham, deftige inktvis, huilende ui, kabouter, klomp met tulp, kwal, cycloop, wolk op laarzen, xavi en joe. Een opgeslagen avatar die niet meer bestaat valt terug op de letter (`avKey`). De kleurlijst heeft 24 kleuren en een kleurkiezer voor elke `#rrggbb`. Elk figuur is gedrukt in de kleur van de speler, op een lichtere schijf. Donkere kleuren gaan iets omhoog (`inkable` in `index.html`), anders zie je de inktlijnen niet. De letter wordt donker op een lichte kleur (`isLight`).

Een avatar toevoegen: een model `av.<id>` achteraan in `tools/art3d/models.js`, `node tools/art3d/render.js avatars`, de id achteraan in `AV3` en in `AVATARS`, en de tekst `av_<id>` in `I18N`. Het blad is 6 breed en 4 hoog (24 plekken, 21 bezet). Komt er een rij bij, pas dan `--ps` van `.av3` en de rijberekening in `avaInner` aan.

## Opslag en statistieken

Alles staat in de browser (localStorage). Geen account, geen server. Cookies zijn hier niet geschikt: maximaal 4 KB per cookie en ze gaan bij elk verzoek mee naar de server.

| Sleutel | Inhoud |
|---|---|
| `lr_name`, `lr_color`, `lr_avatar` | Profiel |
| `lr_pid` | Speler-id om terug te komen in een kamer. Per apparaat, zit niet in de back-up |
| `lr_lang`, `lr_sound`, `lr_theme` | Voorkeuren |
| `lr_settings` | Laatste lobby-instellingen als host |
| `lr_stats` | Totalen, beste score per modus en de laatste 25 potjes (JSON, enkele KB) |

* **Statistieken**: knop linksboven op het startscherm. Potjes, gewonnen (alleen met anderen), goed, punten, gemiddelde per ronde, beste potje (gemiddeld per ronde), beste ronde, snelste goed, per modus en de laatste 10 potjes.
* Gemiddelde en records tellen per ronde: een potje van 15 rondes heeft altijd meer punten dan een van 5, dus het totaal zegt niets.
* Een potje telt zodra je het eindscherm ziet. Elk potje heeft een id, dus herladen of een hostwissel telt niet dubbel. Wie halverwege vertrekt, telt niet mee.
* **Back-up**: **Kopieer code** geeft een tekst die begint met `GF1`. Plak die op een ander apparaat en kies **Herstel**. Dat vervangt profiel, instellingen en statistieken op dat apparaat.
* Blokkeert de browser opslag (cookies uit, sommige privévensters), dan werkt het spel gewoon en meldt het statistiekenscherm dat er niets bewaard wordt.
* Safari wist opslag van een site die je 7 dagen (Safari-gebruik) niet opent. Op iPhone helpt **Zet op beginscherm**. Bewaar daarnaast een back-up code.

## Kaart zonder API key

Er is geen API key nodig. De wereldkaart bij Darts gebruikt CARTO-tegels. Laden die niet, dan schakelt de kaart na drie fouten over op Esri World Imagery. Wil je Mapbox of Google, pas dan `CONFIG.tiles` en `dartTiles()` aan.

## Logo

Een platte aardschijf met een pin erin: de wereld als schijf met dikte, de pin is je gok. Het staat naast de titel op het startscherm, op de kar in de overgangen en als favicon.

* **Gemaakt** met de beeldgenerator van ElevenLabs (GPT Image 2.5). Daarna uitgesneden en opgeschoond: kustlijnen vereenvoudigd, de zijkant van de schijf een tint donkerder dan het land.
* **Geen los bestand.** De tekening staat als PNG (base64) in `index.html`, in `<symbol id="logo">` van de sprite bovenin. Gebruik: `<svg class="logo" viewBox="0 0 58.5 64"><use href="#logo"/></svg>`.
* **Vier lagen.** De PNG's zijn maskers (wit met doorzichtigheid, 234 bij 256). Elke laag krijgt een themakleur, dus het logo volgt licht en donker en de accentkleur uit de instellingen:

| Masker | Kleur | Wat |
|---|---|---|
| `lg-acc` | `--acc` | Bovenkant van de schijf (de zee) |
| `lg-edge` | `--acc-edge` | Land, zijkant van de schijf en de schaduw van de pin |
| `lg-dark` | zwart, 24% | Maakt de zijkant en de schaduw donkerder dan het land |
| `lg-pin` | `currentColor` | De pin: de tekstkleur, net als "GEO" in de titel |

* **Maat**: `.logo` rekent in `em` met de lettergrootte van de titel. De schijf staat op de regel, de pin steekt boven de letters uit.
* **Favicon**: dezelfde tekening in oranje op een donker vlak (PNG van 64 bij 64, base64 in de `<link rel="icon">`). Die volgt thema en accentkleur niet.
* **Vervangen**: maak per laag een masker en zet ze in de vier `<image>`-regels van het symbool. Bij een andere verhouding: pas de `viewBox` aan (symbool en `.brand`), de breedte van `.logo` in de CSS en de maat van het logo op de kar (`SW_CART`).

## Font

De fonts staan als base64 in `index.html`, dus ze laden meteen en zijn voor iedereen gelijk.

* **The Logo Font** (demo, © The Bold Font, Sven Pels): titels, knoppen en grote tekst. De demo heeft alleen letters.
* **The Bold Font** (gratis versie, © Sven Pels): vult de cijfers en leestekens aan die in de demo van The Logo Font ontbreken.
* **Madani** (demo, NamelaType): uitleg, hints, labels, invoer en chat. Teruggebracht tot Latijnse letters om de pagina klein te houden. De cijfers in de demo zijn doorgestreepte blokjes en leestekens als `- ' ( ) : / ? !` ontbreken: die komen uit The Bold Font. Met een gekochte versie kun je de cijfers en leestekens gewoon meenemen.

**Let op, licentie.** De demo van The Logo Font mag volgens zijn licentie niet in een website worden ingebed of worden verspreid, ook niet gratis. Koop de volledige versie op [the-bold-font.com](https://www.the-bold-font.com/) voordat je dit online zet (die heeft ook cijfers). De demo van Madani is alleen voor persoonlijk gebruik: koop een licentie op [namelatype.com](https://namelatype.com) voor promotioneel of commercieel gebruik.

## Vormtaal: de schijf

Het logo is een platte aardschijf met een zijkant. Die vorm komt overal terug.

* **Plak.** Knoppen, modustegels, de gekozen optie in een segment, schakelaars en avatars hebben een zijkant en zakken bij indrukken. Kleur en hoogte: `--side` en `--dz` in `:root`.
* **Rand van de wereld.** Onder het startscherm ligt de schijf (`.edge`), het water loopt over de rand. De kaart is `#fe-land`: de landen uit `data/countries.geojson`, van boven gezien met de noordpool in het midden. De pin staat op Nederland en heeft jouw kleur (`--me`). Op een laag scherm steekt alleen de bovenrand uit en scrol je ernaartoe.
* **Geen bollen.** De iconen voor werelddelen, de sticker Kaartkoning en de overgang "rond" zijn schijven. Het taalicoon en het hinticoon met de tafelglobe zijn bollen gebleven.
* **Zonlamp.** Het thema wissel je met een knop waarin zon en maan boven de schijf draaien (`lampDraw`, `lampGo`). Wie vooraan hangt is aan. In het donkere thema valt een zachte plas licht op de titel (`.brand::before`, één regel om weg te halen).
* **Podium.** De eindstand is een stapel schijven per speler (`podStack`) op een sokkel van goud, zilver of brons, met zijn avatar er bovenop. De winnaar krijgt er `POD_N` (7), de rest naar verhouding van de punten, minstens één.

## Goed om te weten

* De host bepaalt alles (locatie, hints, timer, score). Valt de host weg, dan neemt de speler die het eerst joinde het over (binnen een paar seconden als de host netjes weggaat, anders ongeveer 15 seconden).
* Iemand die wegvalt kan terugkomen via dezelfde link of de knop **Terug naar kamer** en houdt zijn score.
* De coördinaten van de ronde gaan naar elke speler (de kaart heeft ze nodig). Wie wil valsspelen kan ze in de browser opzoeken. Bij vrienden prima.
* Lokaal openen door dubbelklikken werkt niet (de browser blokkeert het laden van de data). Gebruik GitHub Pages, of lokaal `python -m http.server` in de map.

## Bronnen

Natural Earth (publiek domein), world-countries (ODbL), Esri World Imagery, OpenStreetMap en Nominatim (ODbL), CARTO, Panoramax, Leaflet, Pannellum, PeerJS, The Logo Font, The Bold Font.
