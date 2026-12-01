# Grafikai és hangassetek

Az alábbi útvonalak mind a `public/assets/` mappából értendők. Azonos névvel és mérettel a PNG-k forráskód-módosítás nélkül cserélhetők. A technikai betöltési manifest a `src/config/assets.ts`, a zenék és a kívánságlista játékosnak megjelenő adatai a `content.json` fájlban vannak.

## Sprites

Átlátszó RGBA PNG, szűrés és simított kontúr nélkül. A méretek natív pixelben értendők.

| Fájl | Méret | Horgony és tartalom |
| --- | --- | --- |
| `sprites/runner.png` | 672 × 56 | 14 egymás melletti 48 × 56 frame. Közel azonos súlypont. A talp alsó sora a teljes frame aljától 1–2 pixelre legyen. |
| `sprites/beer.png`, `bober.png`, `snack.png`, `spirit.png` | egyenként 24 × 24 | A tárgy a középponthoz igazodik. Hagyj 1–2 pixel játékteret a széleken. |
| `sprites/alarm.png`, `mail.png`, `deadline.png`, `office.png`, `police.png`, `factory.png`, `coal.png`, `switch.png` | egyenként 64 × 40 | Az alakzat közepe x = 32, a talp y = 39. A látható méretet az alábbi táblázat rögzíti. |

| Karakteranimáció | Frame-ek (0-tól) | Sebesség |
| --- | --- | --- |
| Idle | 0–3 | 4 fps, ismétlődő |
| Futás | 4–9 | 12 fps, ismétlődő |
| Ugrás és levegő | 10–11 | 6 fps, a második frame marad fenn a landolásig |
| Sérülés | 12–13 | 9 fps, egyszeri |

A karakter husibb, kerek szemüveges, mikulássapkás és DSLR-t visel a nyakában. A gép pántja és teste együtt leng a lépésekkel. Ha készül arcfotós verzió, a pixelesre mintavételezett fotóréteg a sprite sheetbe kerüljön. A játékos ütközési téglalapja 20 × 41 logikai pixel. A táblázat az exportált PNG méreteit rögzíti, a futás közbeni nagyítás a játék konfigurációjában van.

| Akadály | Név | Látható célméret |
| --- | --- | --- |
| `alarm` | 7:00 AM ébresztőóra | 31 × 29 |
| `mail` | E-mail, piros felkiáltójellel | 32 × 28 |
| `deadline` | Határidőnaptár, bekarikázott DEADLINE | 40 × 33 |
| `office` | Kormányablak | 39 × 34 |
| `police` | Trafipaxoló rendőrök | 47 × 30 |
| `factory` | Debreceni akkumulátorgyár | 38 × 37 |
| `coal` | Marék szén | 36 × 23 |
| `switch` | Virgács | 28 × 37 |

## Helyszínek

A felület a `ui/` mappából tölti a szívet, a gombkereteket, a szünetet és a két hangerőállapotot. Az életerő-kijelző egyetlen szívsprite-ot ismétel az aktuális HP alapján.

Minden helyszín négy vízszintesen ismétlődő PNG-rétegből áll. A széleken a szín és a talajszint folytonos legyen. A távoli és közeli réteg felső, üres része átlátszó.

| Fájlnév | Méret | Függőleges horgony | Sebesség a futáshoz képest |
| --- | --- | --- | --- |
| `backgrounds/<hely>-sky.png` | 640 × 196 | y = 0 | 5% |
| `backgrounds/<hely>-far.png` | 640 × 136 | alja y = 196 | 16% |
| `backgrounds/<hely>-near.png` | 640 × 111 | alja y = 196 | 32% |
| `backgrounds/<hely>-ground.png` | 128 × 36 | teteje y = 196 | 100% |

- `hortobagy` – hideg kék horizont, havas puszta és jól felismerhető kilenclyukú híd.
- `bekescsaba` – podsztyenás házak, az Evangélikus Nagytemplom és a CsabaPark fesztiválbódéi. [Öregház](https://visitbekescsaba.com/hu/l/oreghaz) · [Nagytemplom](https://visitbekescsaba.com/hu/l/evangelikus-nagytemplom) · [CsabaPark](https://visitbekescsaba.com/hu/l/csabapark)
- `napoly` – a Vezúv, a vízpart és Amalfi lépcsőzetes házai egy panorámában.
- `eszakisark` – fenyők, fénnyel teli havas házak és sarki fény.
- `cinqueterre` – színes, egymás fölé épült házak, sziklás hegyoldal és tenger. [Manarola](https://app.visitcinqueterre.eu/en/villages/manarola/)
- `debrecen` – a Református Nagytemplom, a Csonkatemplom tornya és a Debreceni Egyetem Főépülete. [Egyetem](https://unideb.hu/helyszin) · [Csonkatemplom](https://visitdebrecen.com/hu/experiences/toronytura-a-csonkatemplomban/)
- `toszkana` – a Val d’Orcia lankái, ciprusok és terrakotta tetős vidéki házak. [Visit Tuscany](https://www.visittuscany.com/en/areas/val-d-orcia/)
- `szentpetervar` – téli vízpart, palotahomlokzat és színes hagymakupolák. [A Megváltó vére templom](https://visit-petersburg.ru/en/leisure/places/muzey-pamyatnik-spas-na-krovi/)

A `--backgrounds --overwrite` kapcsolók együtt csak a háttereket generálják újra.

Az alap PNG-k újragenerálásához indítsd el az `npm run dev` parancsot, majd másik terminálban futtasd a `node scripts/generate-art.mjs` parancsot. Alapból csak a hiányzó fájlokat hozza létre. A `--overwrite` kapcsoló visszaállítja a generált képeket, beleértve a kézzel cserélt pályasprite-okat. A dokumentált `BKR_BROWSER` a generálásnál is használható.

## Zene és hangeffektek

- Az EP jelenlegi fájljai `music/ezcsak.m4a`, `music/megjo.m4a` és `music/mrnaz.m4a`. Cserekor a `tracks` listában add meg a pontos fájlneveket.
- A `content.json` fájl `tracks` mezőjében írd át a címeket. Minden végleges zeneszámnál töröld a `demo` mezőt. Amelyik sávnál megmarad, ott a beépített szintetizált próbazene szól.
- A `sfx/` mappába kerülhetnek a mono Ogg Vorbis effektek, köztük a `jump.ogg`, `hurt.ogg`, `heal.ogg`, `beer.ogg`, `bober.ogg`, `snack.ogg` és `spirit.ogg`. Csak az elkészült fájlok kiterjesztés nélküli kulcsát add a `content.json` `sounds` tömbjéhez. Az alapjáték rövid szintetizált effekteket biztosít. Javasolt hossz 60–450 ms.
- A valódi Secret Santa lista a `wishIntro` és `wishes` mezőben szerkeszthető. A `wishes` elemek mezői `title`, `detail` és `icon`. A választható ikonok a `beer`, `bober`, `snack` és `spirit`.
