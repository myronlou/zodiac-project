<div align="center">

# Zodiac Project · 星座命盤與性格解讀

**Discover your Sun, Moon, rising and setting signs with everyday examples in Traditional Chinese.**

### [Open the website · 開啟網站](https://myronlou.github.io/zodiac-project/)

[繁體中文](README.zh-Hant.md) · [Try a chart](#try-a-chart) · [Run locally](#run-locally) · [How it works](METHODOLOGY.md) · [Credit and reuse](#credit-and-reuse)

</div>

Zodiac is the Western astrology sister site of [八字命盤 · BaZi](https://myronlou.github.io/bazi-project/) ([BaZi on GitHub](https://github.com/myronlou/bazi-project)). Both are by [@myronlou](https://github.com/myronlou). Zodiac focuses on personality, from strengths and drawbacks to how a habit can affect the people around you. It offers no forecasts, luck scores or partner rankings.

[![Fictional chart showing a Capricorn Sun, Scorpio Moon, Aries Ascendant and Libra Descendant, followed by the strengths, weaknesses and relationships summary](assets/chart.png)](https://myronlou.github.io/zodiac-project/)

## Try a chart

Use the **fictional example** above. Enter **01/01/2000** (DD/MM/YYYY), **12:00** local time and keep the default city of **Hong Kong**. Select **查看我的解讀**. On a phone or desktop, use the section links to move through the reading.

| Position | Example | What the reading explores |
| --- | --- | --- |
| 太陽 · Sun | 摩羯座 · Capricorn | How you approach a commitment and when taking charge becomes controlling |
| 月亮 · Moon | 天蠍座 · Scorpio | What stays on your mind after a disagreement |
| 上升 · Ascendant | 白羊座 · Aries | How you come across when meeting someone |
| 下降 · Descendant | 天秤座 · Libra | What you expect from a partner or colleague, including how you handle shared decisions |

**性格概覽** puts strengths, drawbacks and relationships together. **情緒與行星** explores the Sun and Moon in one situation, then Mercury, Venus and Mars for communication, affection and conflict. **天體相位** shows the measured angles behind additional examples. Select **修改資料** to change an input or **重新查詢** to start over. To browse the twelve Sun signs without entering anything, open **直接認識十二星座**.

## Time, place and privacy

- **Date only** (clear the city and leave the time blank) checks the possible Sun signs for that birthday worldwide. On a boundary you may see two alternatives. A birthplace without a time narrows the calculation to a local day and adds Moon candidates.
- **Time and place** let the app calculate the Ascendant and Descendant automatically. Search 253 cities and districts in Chinese or English, or enter coordinates and an IANA time zone. Enter the local clock time as recorded. A repeated hour needs confirmation. A skipped time is rejected.
- **Limits** include historical time-zone coverage on the device, city-centre coordinates and uncertain birth times. Even minutes can matter near a boundary. Horizon angles are omitted at latitudes of 66° or more north or south.
- **Privacy** — GitHub Pages serves static files. The app calculates in the browser, with no account, analytics, external location lookup or storage of birth details. Use fictional data when sharing screenshots or issues.

The sky positions are astronomical calculations. The personality descriptions use traditional symbolism. [Research on Sun signs and personality](https://doi.org/10.1016/j.paid.2005.11.017) found no evidence supporting that association. Use the examples for reflection.

## Run locally

Use Git and Node.js 22 or newer. The app runs without installing packages or building a bundle.

```sh
git clone https://github.com/myronlou/zodiac-project.git
cd zodiac-project
node preview.mjs
```

Open [the local preview](http://127.0.0.1:4173/zodiac-project/). Stop it with Ctrl+C. The server exposes only the static files in `site/`.

## Development and deployment

The project uses HTML, CSS, JavaScript modules, the browser's `Intl` time-zone data and [Astronomy Engine](https://github.com/cosinekitty/astronomy). The [method, sources and test guide](METHODOLOGY.md) covers the reference data, browser tests and publication steps.

```sh
node test.mjs
node tests/angles.mjs
node tests/cities.mjs
node tests/editorial.mjs
```

The repository uses `main` for source and `gh-pages` for the contents of `site/`. A change to `main` needs a separate Pages deployment. For a fork, update the public URLs in `site/index.html` and [sitemap.xml](site/sitemap.xml) before publishing.

## Credit and reuse

Read [LICENSE](LICENSE) for the split between [MIT software](LICENSES/MIT.txt) and [CC BY 4.0 original writing, documentation and screenshots](LICENSES/CC-BY-4.0.txt). Keep the original notices for [Astronomy Engine](site/LICENSE-Astronomy.txt), [BaZi styles](site/LICENSE-BaZi.txt) and [adapted GeoNames data](site/LICENSE-Cities.txt). See [CITATION.cff](CITATION.cff) for software citation metadata.

**Suggested credit for shared text**

> [Zodiac Project · 星座命盤與性格解讀](https://github.com/myronlou/zodiac-project) by @myronlou, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

If you adapt or translate the material, describe your changes.
