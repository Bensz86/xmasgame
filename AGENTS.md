# Benszitó Krisztmas Run

A projekt egy magyar nyelvű, mobilbarát karácsonyi endless runner és a futam végén elérhető interaktív Secret Santa kívánságlista. A Vite statikus buildet állít elő, a Phaser 3 Canvas renderert használ, az alkalmazás TypeScriptben készül.

## Architektúra

- `src/main.ts` tölti be a nyilvános tartalomfájlt, összeköti a Phaser scene-eket, a hangrendszert és a DOM-felületet, és hozzáigazítja a natív játékszélességet a pályához.
- `src/scenes/boot.ts` tölti be a képeket. `src/scenes/run.ts` kezeli a futam állapotait, az ütközést és az effekteket. A játékos mozgása és animációja a `src/entities/runner.ts` fájlban van.
- `src/systems/` tartalmazza a generálást, a rétegelt hátteret, a hangot és a böngészős tárolást. `src/ui/` kezeli az akadálymentes DOM-vezérlőket. A játékszabályok és az asset manifest a `src/config/` mappában vannak.

## Játékszabályok

- A futás automatikus. Egy talajról indított ugrás használható, rövid ugráspufferrel. A sebesség fokozatosan nő a konfigurált plafonig.
- Három HP jár a rajtnál. Akadály találatakor egy HP elvész, és rövid sérthetetlenség következik. A HáziPálinka legfeljebb háromra tölti vissza az életet. Nulla HP véget vet a futamnak.
- A pontszám a távolságpontokból és a sör, a hód és a diákcsemege bónuszaiból áll. Az alap bónusz a felvételkori sebesség függvényében legfeljebb háromszorosára nő. Az összes felvett tárgy külön számlálót kap, a teljes életerőnél felvett pálinka is.
- Az első csoport ébresztőórát és sört tartalmaz. Utána sebességfüggően nulla és három közötti akadályból állhat egy csoport, és járhat hozzá egy levegőbe helyezett tárgy. Egy csoport akadályainak el kell férniük egy biztonsági ráhagyással számolt ugrásban. A csoportok között marad köz, időnként hosszabb szabad szakasszal.
- A rajt Hortobágy. Békéscsaba, Nápoly, az Északi-sark, Cinque Terre, Debrecen, Toszkána és Szentpétervár távolságalapon követi, majd újraindul a kör. A célsebesség tempószintenként 15%-kal nő a 15. szintig. A következő váltáshoz eleinte három régió kell, a 3. szinttől kettő, a 6. szinttől egy. A 10. tempó célsebessége fölött sűrűbb a generálás és rövidebb a levegőben töltött idő. A nagyobb képkockánkénti elmozdulást a szimuláció kisebb ütközésvizsgálati lépésekre bontja. A negyedik gyorsítás után a sebességcsíkok az animációs beállítás szerint látszanak. A lap elrejtése szünetelteti a játékot.
- A rekord, a hangerő, a némítás és a kiválasztott szám `bkr:` előtagú localStorage-kulcsokat használ. A zene gombnyomásra indul.

## Fejlesztés és ellenőrzés

- Tartsd a játékmeneti állandókat a konfigurációban. Az ugrást és az ütközést natív logikai pixelekben számold. A canvas szélessége változhat, a magassága állandó.
- A feliratok magyarul készülnek. A játéktér fölötti UI valódi DOM-gombokat, látható billentyűzetfókuszt és magyar hozzáférhető címkéket használ.
- A sprite-okat átlátszó PNG-ként, a [specifikációban](ASSET_REQUIREMENTS.md) rögzített méretekkel és horgonyzással cseréld. A próbagrafika generátora a `src/art.ts` fájlban van, a production játék a `public/assets/` alatti képeket tölti.
- Futtasd az `npm run build` és `npm run test:qa` parancsot. A `visual_qa` projektagent a Chromium képernyőképeket, az érintést, a billentyűzetet, a hibákat és a javítás utáni újratesztelést kezeli. Böngészőmátrix és telepítés a [README-ban](README.md).
- A Vercel Vite preset a `dist/` mappát publikálja. A QR-kód a production URL-re mutasson.
