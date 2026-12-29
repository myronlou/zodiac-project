# 計算方法與資料來源 · Methods and sources

[開啟網站](https://myronlou.github.io/zodiac-project/) · [繁體中文](README.zh-Hant.md) · [English](README.md)

## 從出生紀錄到星座

公曆生日採日、月、年次序，接受 1900 年至裝置所示今天，程式上限為 2100 年。輸入的時分按出生地當時的鐘面解讀。網頁由裝置的 `Intl.DateTimeFormat` 取得地方時差，再把每個可能的 UTC 時刻轉回當地時間，逐項核對年月日時分。沒有對應就拒絕，有兩個對應就請使用者選擇。裝置的歷史資料和時區版本會影響結果，尤其是 1970 年以前。以分鐘為輸入單位，按小時取樣時差，極短暫的改時制度可能遺漏。

| 資料 | 顯示範圍 |
| --- | --- |
| 只有日期 | 由 UTC+14 的當日零時到 UTC−12 的次日零時之前，涵蓋 50 小時，保守檢查太陽。這個時差範圍以現代民用時間為準。 |
| 日期和時區 | 逐分鐘找出當地曆日存在的時段，檢查各段首尾的太陽和月亮。跨界列出候選，不代入正午。 |
| 另有時間 | 算出天體位置和相位。若缺少地理座標，仍會省略上升和下降。 |
| 另有地點 | 利用當地地平圈求上升、下降。以同一地點前後五分鐘示範交界敏感度。 |

[香港天文台的夏令時間紀錄](https://www.hko.gov.hk/tc/gts/time/Summertime.htm) 與 [IANA 2026a 的香港規則](https://data.iana.org/time-zones/tzdb-2026a/asia) 提供測試例子。香港 1979 年 5 月 13 日 03:45 並不存在。同年 10 月 21 日 02:45 先後出現兩次，分別對應 10 月 20 日 17:45 及 18:45 UTC。在北緯 22.3193°、東經 114.1694°，前者上升獅子、下降水瓶，後者上升處女、下降雙魚。

## 黃道及地平線

依[香港天文台的黃經說明](https://www.hko.gov.hk/tc/gts/time/24solarterms.htm)及[中央氣象署的星座介紹](https://pweb.cwa.gov.tw/PopularScience/kids/as/as_11.html)，本站以春分點為 0°，每 30° 一個回歸黃道星座，與天球上面積不等的天文星座有別。[Astronomy Engine](https://github.com/cosinekitty/astronomy/blob/master/source/js/README.md) 以地心向量轉成當日真黃道座標。先按未取整黃經分座，之後才截取顯示位數。相位按五個天體的最短角距，採 0°、60°、90°、120°、180° 各 ±4°。這個容許度是本站的編輯選擇。

上升是黃道與地平圈在東半邊天空的交點。下降在西側，黃經相差 180°。採用地理緯度、東正西負經度和幾何地平面，沒有加入地勢或大氣折射。緯度絕對值達 66° 或交點不穩定時，保守省略兩角。沒有計算宮位。時分有誤、出生地偏離市中心或位置接近交界，都有機會令星座不同。請核對出生紀錄。

## 解讀依據

- [香港星舍十二座文章](https://www.hkastrologyclub.hk/blog_astro)、[心理占星入門](https://hkastrologyclub.hk/postid/401260219)和[元素與性質節選](https://www.thenewslens.com/article/89456)幫助分開行星的作用、星座的風格、元素和模式。
- 國際占星研究院的[日月](https://www.aoa.co/?p=668)、[上升與下降](https://www.aoa.co/?p=662)及[元素與關係](https://www.aoa.co/?p=653)公開節選，配合 Astrodienst 的[行星](https://www.astro.com/astrology/in_planets1_z.htm)、[地平交點](https://www.astro.com/astrology/in_house1_z.htm)與[相位](https://www.astro.com/astrology/in_aspect_z.htm)，提供象徵解讀的背景。
- 生活情境是原創示例。太陽用來談做事方式，月亮談情緒，上升談初見印象，下降談一對一的期待。沒有用星座推斷職業、健康或命運。[Hartmann 等人的研究](https://doi.org/10.1016/j.paid.2005.11.017) 未支持太陽星座與人格相關的假設。天文位置計算的準確度不能用來證明性格描述。

## Technical references and validation

- [chart.mjs](site/chart.mjs) uses the browser build of Astronomy Engine 2.1.19. For each body, `GeoVector(body, time, true)` followed by `Ecliptic` yields geocentric longitude in the true ecliptic of date. Results use the engine's time model and UTC approximation to UT1. The app makes no topocentric adjustment to lunar longitude.
- For the horizon, the ecliptic plane rotates through true equatorial to horizontal coordinates. The code solves for zero altitude and selects the eastern intersection. [tests/angles.mjs](tests/angles.mjs) independently checks the vector geometry with the scalar equation below. It shares sidereal time and obliquity with the engine. Let θ be [Greenwich apparent sidereal time](https://aa.usno.navy.mil/faq/GAST) in degrees plus east longitude, φ geographic latitude and ε true obliquity.

```text
A = cos φ cos θ
B = cos φ sin θ cos ε + sin φ sin ε
A cos λ + B sin λ = 0
East test: −sin θ cos λ + cos θ cos ε sin λ > 0
DSC = (ASC + 180°) mod 360°
```

- The twenty independent horizon fixtures use numerical output from [Swiss Ephemeris](https://www.astro.com/swisseph/swephprg.htm) 2.10.03 via pyswisseph 2.10.3.2, Gregorian UTC Julian day and `houses_ex(jd, lat, lon, b'E', 0)`. The ascendant and seventh equal-house cusp were recorded as numerical references. The separate four five-body fixtures use the Moshier ephemeris. No Swiss software or ephemeris files are distributed. The [2026 Hong Kong almanac, p. 23](https://www.hko.gov.hk/en/gts/astron2026/files/HKO_almanac_2026.pdf#page=23) gives minute-resolution solar boundary checks.
- [GeoNames](https://download.geonames.org/export/dump/readme.txt) supplies the WGS84 coordinates and IANA zones. [cities.mjs](site/cities.mjs) contains an edited subset of 253 populated places from cities15000, HK and TW with Chinese and English names and aliases. Coordinates represent a locality. See [attribution and changes](site/LICENSE-Cities.txt). Time conversion relies on the device's [time-zone data](https://www.iana.org/time-zones).
- [profiles](site/profiles.mjs), [axis interpretations](site/axis.mjs), [planet and combined readings](site/words.mjs) and [aspect examples](site/aspects.mjs) are separate from the calculator. [Editorial checks](tests/editorial.mjs) test coverage, uniqueness and conditional display. They cannot establish individual personality accuracy.

## Browser checks · 瀏覽器測試

Start `node preview.mjs` in one terminal. In a second terminal, run the following from the project root with Node.js, npm and Google Chrome installed. These test dependencies stay outside the project.

```sh
qa_dir=$(mktemp -d)
npm install --prefix "$qa_dir" --ignore-scripts --no-audit --no-fund playwright-core@1.66.1 axe-core@4.14.1
export NODE_PATH="$qa_dir/node_modules"
node tests/browser.cjs
node tests/navigation.cjs
node tests/smoke.cjs
```

For WebKit, use a matching installation of Playwright Core and WebKit. Set `WEBKIT_PATH` only for a custom launcher. With `NODE_PATH` pointing at the test packages, run `node tests/webkit.cjs`, `WEBKIT=1 node tests/navigation.cjs` and `WEBKIT=1 node tests/smoke.cjs`. The smoke test accepts `--public` to check the live project with fictional data.

## Publishing · 發布

The public site is served at <https://myronlou.github.io/zodiac-project/>. After testing the source on `main`, check that `site/` contains only static public files, including `.nojekyll` and license notices. For later deployments from a clone with an existing Pages branch, use the committed tree directly. This preserves Pages history and a concurrent update will reject the push.

```sh
git fetch origin gh-pages
git ls-tree -r --name-only main:site
pages_commit=$(git commit-tree main:site -p origin/gh-pages -m "Publish Zodiac site from $(git rev-parse --short main)")
git push origin "$pages_commit:refs/heads/gh-pages"
```

[GitHub Pages settings](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site) use **Deploy from a branch**, `gh-pages`, `/(root)`. Check the deployment run and repeat the public smoke test. GitHub Pages serves the published static files. Birth information is never included in a URL or sent to the server.

The static [title](https://developers.google.com/search/docs/appearance/title-link), description, canonical, sharing image and [single-URL sitemap](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap) describe the homepage. Google controls crawling, indexing and the displayed title. [Site names](https://developers.google.com/search/docs/appearance/site-names) are assigned at domain or subdomain level. A project subdirectory does not get a separate site name. Personal reports exist only in browser memory.
