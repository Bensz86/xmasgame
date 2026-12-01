# Benszitó Krisztmas Run

Karácsonyi pixel art endless runner és Secret Santa kívánságlista. Ugord át a 7:00-s ébresztőt, a határidőket és a többi akadályt, közben gyűjts zsákmányt. A futam végén az eredmény mellett megnyitható a kívánságlista.

A nyolc helyszín körbe-körbe ismétlődik. Eleinte három régió kell a következő gyorsításhoz, a 3. tempószinttől kettő, a 6. tempószinttől egy. A célsebesség minden váltáskor 15%-kal nő a 15. szintig. A negyedik gyorsítás után sebességcsíkok jelennek meg a futó mögött. A generátor az aktuális sebességtől függően üres szakaszt vagy legfeljebb három, egy ugrással teljesíthető akadályt rak egymás közelébe. A 10. szint célsebessége fölött tovább rövidülnek a csoportközök és az ugrások ideje. Időnként hosszabb szabad szakasz jön. A tárgybónuszok az aktuális sebességgel nőnek, legfeljebb az alapérték háromszorosáig. A futam akkor ér véget, amikor elfogy a három életpont.

## Helyi indítás

Node.js 22.12 vagy újabb ajánlott.

~~~sh
npm ci
npm run dev
~~~

Nyisd meg a Vite által kiírt címet. Asztalon a szóköz vagy a felfelé nyíl indítja a futamot és ugrat. Az Esc és a P szüneteltet és folytat. Mobilon a pályát érintsd meg az ugráshoz. A szünetgombbal elérhető a folytatás és az újrakezdés.

~~~sh
npm run build
npm run preview
~~~

A build TypeScript-ellenőrzéssel indul, és a statikus oldalt a `dist/` mappába írja. A játék az eredményeket és a hangbeállításokat az adott böngészőben menti.

## Böngészős ellenőrzés

~~~sh
npx playwright install chromium
npm run build
npm run test:qa
~~~

A tesztek a production preview-t használják, és a `test-results/` mappába mentik az állapotképeket. Telepített Chrome vagy Edge esetén a `BKR_BROWSER` környezeti változó értéke lehet `chrome` vagy `msedge`. PowerShellben például `$env:BKR_BROWSER = 'chrome'`.

A nézetmátrix és az újratesztelt hibák a [QA-jegyzőkönyvben](QA_REPORT.md) szerepelnek.

## Publikálás Vercelre

Importáld a projekt Git-repozitóriumát a Vercelbe a Vite presettel és a Hobby csomaggal. A repo gyökere a projektkönyvtár, a buildparancs `npm run build`, a kimenet `dist`. Ezeket a `vercel.json` is rögzíti. A telepítéshez nincs szükség környezeti változókra vagy háttérszolgáltatásra. A QR-kód célja a Vercel által kiadott stabil production URL legyen. [Vite on Vercel](https://vercel.com/docs/frameworks/frontend/vite)

## Tartalomcsere

A három M4A zeneszám, a kívánságlista és a hangeffektek beállításai a [content.json](public/assets/content.json) fájlban szerkeszthetők. A projekt jelenleg illusztratív kívánságokat használ. A zeneszámok és a személyes lista cseréjéhez lásd az [asset specifikációt](ASSET_REQUIREMENTS.md).
