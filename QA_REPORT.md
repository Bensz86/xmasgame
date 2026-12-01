# Böngészős QA

A production buildet Chrome-ban, Playwrighttal ellenőriztem. Tíz teszt ment át, nyolc futtatás kimaradt a célzott nézeteken kívül. Az útvonal, az akadálygenerálás és az M4A-billentyűzet teszt az asztali projekthez tartozik, a forgatási teszt álló mobilnézetből indul.

| Nézet | Méret | Vezérlés és ellenőrzés |
| --- | --- | --- |
| Asztali | 1440 × 900 | Billentyűzet, sebzés, gyógyulás, mind a nyolc helyszín, gyorsítás a 15. tempószintig, sűrűbb akadályok és sebzés csúcssebességnél, sebességcsíkok, tárgybónusz, rekord, Secret Santa |
| Mobil, álló | 390 × 844 | TAP TAP jelzés, érintés, tárgyfelvétel, szünet, újrakezdés, rekord, Secret Santa, forgatás futás közben |
| Mobil, fekvő | 844 × 390 | TAP TAP jelzés, érintés, tárgyfelvétel, szünet, újrakezdés, rekord, Secret Santa |

A lejátszás, a számváltás, a némítás és a hangerő visszatöltése mindhárom nézetben átment a tesztben használt próbasávokkal. Az EP mindhárom M4A fájlja asztali Chrome-ban elindult. A játékfolyam-tesztek a böngészőhibákat és a hibás HTTP-válaszokat is figyelik.

## Javított hibák

| Súlyosság | Reprodukció és megfigyelés | Elvárt eredmény és újratesztelés |
| --- | --- | --- |
| Közepes | 1280 × 720-as vagy fekvő mobil nézetben nyisd meg a rajtképernyőt. A pálya jobb oldalán üres sáv maradt, amikor a CSS korlátozta a színpad magasságát. | A pálya szélessége egyezik az arcade keret belső szélességével. Ellenőrizve a képeken és automatikus szélességméréssel. |
| Közepes | Nyisd meg a rajtképernyőt álló telefonon. Az indítógomb ráért a futóra. | Külön olvasható gomb és látható karakter. Szűk pályán balra került a futó, és kisebb lett a gomb belső margója. Ellenőrizve a rajtképen. |
| Közepes | Fekvő mobilon fejezd be a futamot, majd nyisd meg a kívánságlistát. A panel lelógott a játéktér aljához. | A lista és az összes vezérlő elfér görgetés nélkül. Három oszlop és kisebb függőleges térköz. Ellenőrizve képen és görgetési magasságméréssel. |
| Alacsony | Friss megnyitásnál a böngésző favicon kérése 404-et kapott. | A játék saját PNG ikont szolgál ki. A hálózati ellenőrzés tisztán futott. |

Az újrafuttatható teszt a `qa/game.spec.ts` fájlban van. A `test-results/` alatt nézetenként készül rajt-, ugrás-, szünet-, eredmény- és kívánságlistakép. Az asztali gyógyulás és helyszínváltás külön képeket kap.
