# Bouwdoos

Een 3D-bouwspel met steentjes in je browser. Zoek een van de ruim 29.000 LEGO-sets op en ga bouwen.

- **Echte sets:** 86 sets zijn steen voor steen nagebouwd, zoals de Millennium Falcon, Tower Bridge, de VW-bus en WALL·E.
- **Bouwen:** kies een doos, scheur een zakje open en zoek steeds het juiste steentje in de bak. Er zijn 67 eigen bouwwerken, zoals een oceaanstomer, piratenschip, Eiffeltoren, stadion, motor en draak. Het spel kiest het bouwwerk op naam en thema van de set (de regels staan in `js/modellen2.js`), in de kleuren van de set. Elk bouwwerk heeft precies zoveel stenen als de echte set (volgens Rebrickable, zonder reservestenen); bij **Ander model** kun je een korte versie kiezen.
- **Munten en levels:** elke steen levert munten op, waarmee je in de winkel spulletjes, kamers, bouwplateaus, klikgeluiden en magneten koopt. Er zijn geen advertenties en je betaalt nooit met echt geld.
- **Mijn verzameling:** alles wat je afbouwt, wordt hier bewaard.
- **Zelf bouwen:** bouw wat je wilt met de stenen uit de set.
- **Alle stenen:** alle vormen in 25 kleuren, zonder limiet.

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

De map `.github` is op sommige computers verborgen. Staat hij na het uploaden niet in je repository, maak het bestand dan aan via **Add file > Create new file**.

## Goed om te weten

- Alleen van de 86 sets met het label **Echt 3D** is een open 3D-model gebruikt. De andere sets krijgen een eigen ontwerp dat bij de naam past, met het echte aantal stenen en de kleuren van de set.
- Van ruim 70 sets is het echte aantal genummerde zakjes bekend (`js/zakjes.js`). Bij de andere is het een schatting; daar staat ± voor.
- Van ongeveer 8.700 sets staat er geen aantal stenen in de database. Die bouw je in de korte versie.

## Bronnen

- Echte 3D-sets: [LDraw Parts Library en Official Model Repository](https://library.ldraw.org/omr), CC BY 2.0, via [ldraw-parts-library](https://github.com/gkjohnson/ldraw-parts-library). De makers staan per set in `data/echt/index.json` en in het spel achter het tandwiel. De modellen zijn omgezet en vereenvoudigd met `tools/build_echt.py`.
- Setfoto's: Rebrickable
- Setgegevens: [Rebrickable](https://rebrickable.com/downloads/), via [rb.db](https://github.com/ojuuji/rb.db)
- Lettertypen: Lilita One en Fredoka (SIL Open Font License)
- 3D: [three.js](https://threejs.org) (MIT-licentie, zie `vendor/three-LICENSE.txt`)

LEGO® is een merk van de LEGO Groep, die dit project niet sponsort, goedkeurt of ondersteunt.
