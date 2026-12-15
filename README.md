# Site Builder v5: 15 საიტი × 2 ვერსია (ვები + ტელეფონი) + 5 Multiplayer, 7 აწყობის სტილი

```bash
npm install
npm run dev          # ლაუნჩერი: ზემოთ ჩანართები Web / Phone / Multiplayer
npm run dev:crowd    # პირდაპირ Multiplayer გალერეა
npm run dev:reel     # ათივე ტელეფონის ვერსია ზედიზედ, 9:16
```

## სტრუქტურა
| გზა | რა არის |
|---|---|
| `/web/<id>.html` | დესკტოპის ვერსია (ფართო მაკეტი, დიზაინერის კურსორი) |
| `/crowd/<id>.html` | **Multiplayer**: დიზაინის კანვასი, 10 ფერადი სახელიანი კურსორი რიგრიგობით აწყობს ბლოკებს, Dev Mode-ში კოდი იწერება; ბოლოს სრული შედეგი (noir, lumen, offset, solstice, bloom) |
| `/phone/<id>.html` | ტელეფონის ვერსია: აპის სტილი (sticky ზედა ზოლი, მცურავი ტაბ-ბარი, სვაიპი), „შეხების“ კურსორით |
| `/device.html?site=<id>` | ტელეფონის ვერსია iPhone-ის ჩარჩოში, კოდი და სტატუსი გვერდით (დესკტოპზე ჩასაწერად) |
| `/reel.html?site=<id>` | ტელეფონის ვერსია სრულ ეკრანზე, 9:16 (რილსისთვის) |
| `?site=all` ან `?site=a,b,c` | მონტაჟი სათაურის ბარათებით (device.html-შიც და reel.html-შიც) |

`device.html`-ში ← → ისრებით საიტებს შორის გადახვალ.

## საიტები (`<id>`)
noir · lumen · terra · koyo · volt · offset · nova · solstice · aura · qvevri (ქართული) · **atlas** (მოგზაურობა) · **pixel** (თამაშების სტუდია) · **bloom** (ყვავილები) · **forma** (ავეჯი) · **pulse** (ფიტნეს-აპი)

## ფოტოები

[photos](photos/README.md) საქაღალდეში თითოეულ საიტს თავისი ადგილი აქვს. მაგალითად, Atlas-ის მთავარი ფოტო ჩააგდე `photos/atlas/hero.jpg` ფაილად. თუ გინდა, ტელეფონისთვის ცალკე კადრი დაამატე სახელით `hero-phone.jpg`. თითოეული საიტის README.md-ში მოცემულია სახელების სრული სია. ფოტოს გარეშე ძველი დიზაინი რჩება.

`npm run dev`-ის შემდეგ ლაუნჩერში გახსენი **Photos**. აირჩიე საიტი, ნახე ილუსტრაცია და დააჭირე ფაილის სახელს მის დასაკოპირებლად. კომპიუტერში გახსენი შესაბამისი საქაღალდე და ჩაანაცვლე ფაილი იმავე სახელით. ბოლოს განაახლე გვერდი.

## აწყობა: კოდი წინ მიდის, საიტი მას მიჰყვება
კოდის პანელი გვერდის HTML-ს აჩქარებულად ბეჭდავს. ყოველი ელემენტი ზუსტად მაშინ ჩნდება, როცა მისი ხაზი დაიბეჭდება. პანელში ჩანს ხაზების ნომრები და მიმდინარე ხაზის მონიშვნა.

| სტილი | როგორ იწყობა | საიტები |
|---|---|---|
| `blueprint` | ბადე → wireframe → ფერი; დიზაინერის კურსორი ფრეიმებს ხაზავს | atlas |
| `classic` | წინა ვერსიის (v3) რიტმი: wireframe → ფერი → ელემენტები კასკადით, კოდი პარალელურად იწერება | terra, forma, aura |
| `code` | VS Code-ის სტილის split: რედაქტორი მარცხნივ, ცოცხალი preview მარჯვნივ; ყოველი ელემენტი „hot-reload“ ციმციმით ჩნდება; ბოლოს preview მთელ ეკრანზე იშლება | lumen, pulse |
| `ink` | ნელი, ელეგანტური: ტექსტის ჩონჩხი, მარცხნიდან გადაფარვა, ბუნდოვნიდან გამოჩენა | noir, koyo |
| `glitch` | სიმბოლოები იშიფრება და იხსნება, RGB-ციმციმი, მწვანე ტერმინალი | volt, pixel |
| `stack` | ბლოკები ზემოდან ცვივა და ხტება, სექციები ქვემოდან ამოდის | offset, solstice, bloom |
| `devtools` | Chrome DevTools: margin/padding/content ჩარჩოები და tooltip ყოველ ელემენტზე, Elements პანელი ქვემოთ | nova, qvevri |

Multiplayer-ში ყოველ სექციას ერთი კურსორი ჩარჩოთი ხაზავს, ბლოკებს სხვები გვერდიდან მოათრევენ, ტექსტზე კი დააწკაპუნებენ და ნელა ბეჭდავენ. ახალი საიტის დამატება: `crowd/<id>.html` (web-ის ასლი) + `src/sites/<id>/crowd.js` (`build({ crowd: true })`) + `crowd: true` registry-ში.

სტილის შეცვლა: `registry.js`-ში `style: '...'`, ან URL-ით: `?style=glitch`.

## ჩაწერა (MP4)
- `/reel.html?site=volt&record` → წითელი ღილაკი → „This tab“ → Share. დასრულებისას ფაილი თავისით ჩამოიტვირთება.
- `/device.html?site=volt&record`: იწერება მთელი ფანჯარა (ტელეფონი და კოდი ერთად), 16:9-ზე.
- საუკეთესო ხარისხისთვის ჩართე F11.

## მართვა
Space პაუზა · R თავიდან · H HUD-ის დამალვა · S ბოლოში გადახტომა
URL: `?speed=1.5` `?name=Tornike` `?cursor=0` `?overview=0` `?hud=0` `?code=0` `?intro=0` `?wire=0` `?record` `?loop` `?static`

## ახალი საიტის დამატება
1. `web/<id>.html` და/ან `phone/<id>.html`: სექციებს `data-scene`, ელემენტებს `data-b`
   (`box` `title` `text` `type` `media` `pop` `line` `fade` `stagger` `grow` `draw` `count`)
2. `src/sites/<id>/web.js`, `web.css`, `phone.js`, `phone.css` (გამოიყენე არსებული შაბლონები)
3. ერთი ხაზი `src/sites/registry.js`-ში და საიტი ლაუნჩერში, device-სა და მონტაჟში თავისით გამოჩნდება

ტელეფონის კომპონენტები: `src/phone/kit.css` (`p-top`, `p-tabs`, `p-scroll`, `p-row`, `p-seg`…) და `src/phone/icons.js` (`<i data-i="home">`).
ძრავის ფიქსირებული ზოლები: `data-sticky="top"` / `data-fixed="bottom"`. რკალის ნაწილობრივი დახატვა: `data-p="0.8"`.

ძრავი: `src/engine/` (builder, hud, cursor, recorder) · სცენა: `src/stage/` (runner, device)
