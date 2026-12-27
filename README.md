# Brick-game

Een bouwspel in je browser met ruim 29.000 LEGO-sets. Alles wat je van een set ziet, is echt: de foto, het nummer, het aantal stenen en de onderdelen.

- **3D-sets:** 86 sets bouw je steen voor steen in 3D, zoals de Millennium Falcon, Tower Bridge, de VW-bus en WALL·E.
- **Fotosets:** bij de andere sets zoek je de echte onderdelen uit de doos op. Elke steen onthult een stukje van de echte foto.
- **Munten en levels:** elke steen levert munten op, waarmee je in de winkel spulletjes, kamers, bouwplateaus, klikgeluiden en magneten koopt. Er zijn geen advertenties en je betaalt nooit met echt geld.
- **Mijn verzameling:** alles wat je afbouwt, wordt hier bewaard.
- **Zelf bouwen:** bouw wat je wilt met de stenen uit een set, of met alle stenen zonder limiet.

Je bouwwerken worden in je eigen browser bewaard. Via het tandwiel kun je een deelcode kopiëren of laden.

## Spelen

Zet GitHub Pages aan bij **Settings > Pages**: kies bij **Branch** `main` en `/ (root)`, en klik op **Save**. Na een paar minuten staat het spel op https://twan2017.github.io/Brick-game/.

## Als app op je telefoon

Open het spel op je telefoon en kies in de browser **Zet op beginscherm**. Het opent daarna als een app.

## Lokaal draaien

```
python3 -m http.server
```

Open daarna http://localhost:8000. Dubbelklikken op `index.html` werkt niet, omdat de browser dan de setgegevens blokkeert.

## Nieuwe sets

`.github/workflows/sets-bijwerken.yml` haalt elke maand de nieuwste sets op. Je kunt dit ook zelf starten via **Actions > Sets bijwerken > Run workflow**.

## Goed om te weten

- **Stenen:** aantallen en onderdelenlijsten komen van Rebrickable, zonder reservestenen. Bij enkele sets gebruikt het spel het aantal dat LEGO noemt (`OFFICIEEL` in `js/spel.js`). Bij ruim 360 sets wijkt de onderdelenlijst iets af van het aantal.
- **Onbekend aantal:** van ongeveer 8.700 sets is het aantal stenen niet bekend. Die kun je bekijken, maar niet bouwen.
- **Zakjes:** het spel toont alleen aantallen die in een recensie staan (`js/zakjes.js`, nu 24 sets). Bij andere sets staat dat het niet bekend is.
- **3D-modellen:** sommige modellen missen een paar stenen. Het spel zet dat erbij.

## Code aanpassen

Verhoog na een wijziging het versienummer `?v=2` overal in `index.html` en `js/`. Anders blijven browsers soms nog even de oude bestanden gebruiken.

## Bronnen

- Echte 3D-sets: [LDraw Parts Library en Official Model Repository](https://library.ldraw.org/omr), CC BY 2.0, via [ldraw-parts-library](https://github.com/gkjohnson/ldraw-parts-library). De makers staan per set in `data/echt/index.json` en in het spel achter het tandwiel. De modellen zijn omgezet en vereenvoudigd met `tools/build_echt.py`.
- Foto's van sets en onderdelen: Rebrickable
- Setgegevens: [Rebrickable](https://rebrickable.com/downloads/), via [rb.db](https://github.com/ojuuji/rb.db)
- Lettertypen: Lilita One en Fredoka (SIL Open Font License)
- 3D: [three.js](https://threejs.org) (MIT-licentie, zie `vendor/three-LICENSE.txt`)

LEGO® is een merk van de LEGO Groep, die dit project niet sponsort, goedkeurt of ondersteunt.
