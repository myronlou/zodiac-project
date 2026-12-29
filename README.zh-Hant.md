<div align="center">

# 星座命盤與性格解讀 · Zodiac Project

**從太陽、月亮、上升和下降星座，看日常習慣如何影響自己和身邊的人。**

### [開啟網站 · Open the website](https://myronlou.github.io/zodiac-project/)

[English](README.md) · [試排星盤](#試排星盤) · [本機執行](#本機執行) · [計算與來源](METHODOLOGY.md) · [引用與授權](#引用與授權)

</div>

這是 [八字命盤 · BaZi](https://myronlou.github.io/bazi-project/) 的西洋占星姊妹網站，由 [@myronlou](https://github.com/myronlou) 製作。[八字專案原始碼](https://github.com/myronlou/bazi-project) 另行公開。這裏專注十二星座的性格、優缺點及相處方式，沒有運勢預測、幸運分數或配對排名。

[![虛構星盤示例，太陽摩羯、月亮天蠍、上升白羊、下降天秤，下方列出優點、缺點及相處方式](assets/chart.png)](https://myronlou.github.io/zodiac-project/)

## 試排星盤

用圖中的虛構例子試一次。公曆生日輸入 **01/01/2000**（日／月／年），當地時間 **12:00**，出生城市保留預設的 **香港**，按「查看我的解讀」。手機和電腦都可以用頁頂目錄跳到不同段落。

| 位置 | 示例 | 可以留意甚麼 |
| --- | --- | --- |
| 太陽 | 摩羯座 | 你怎樣安排工作，甚麼時候會因為不肯放手而令同伴難以參與 |
| 月亮 | 天蠍座 | 跟人意見不合之後，哪句說話讓你一直掛心 |
| 上升 | 白羊座 | 初次見面時，別人如何看待你主動作決定的習慣 |
| 下降 | 天秤座 | 你想對方怎樣跟你商量，自己又有沒有給他表達意見的機會 |

「性格概覽」把優點、缺點與相處放在一起。「情緒與行星」用同一件事說明日月怎樣互相影響，再看水星的溝通、金星的示愛和火星的衝突反應。「天體相位」列出實際夾角和例子。按「修改資料」可以更改輸入，按「重新查詢」清空表單。只想看各座介紹，首頁可直接打開「直接認識十二星座」。

## 時間、地點與私隱

- **只有生日**時，清空城市並留空時間，網站會按全球時差估算太陽星座。遇到交界會列出兩個候選。知道出生地但不清楚時間，可用當地全日範圍查看太陽與月亮。
- **有時間和地點**就能自動算出上升和下降。以中英文搜尋 253 個城市和地區，或自訂經緯度與 IANA 時區。請填出生地當時鐘面所示時間。遇到夏令時間重複時段，網站會請你確認是哪一次，遇到跳過的時間則會提示修正。
- **計算限制**包括裝置的歷史時區資料、市中心代表座標及出生時間誤差。接近交界時，幾分鐘就可以改變結果。南北緯達 66° 時不列上升或下降。
- **出生資料留在瀏覽器**。GitHub Pages 只提供靜態檔案。網站毋須登入，不會儲存或上傳出生資料，也不用外部定位或分析服務。分享截圖或回報問題時請使用虛構資料。

天體位置可按天文計算覆核。性格解讀沿用占星傳統，供自我觀察。[太陽星座與人格研究](https://doi.org/10.1016/j.paid.2005.11.017) 未發現支持兩者有關聯的證據。

## 本機執行

使用 Git 及 Node.js 22 或以上版本，毋須安裝網站套件或編譯。

```sh
git clone https://github.com/myronlou/zodiac-project.git
cd zodiac-project
node preview.mjs
```

開啟[本機預覽](http://127.0.0.1:4173/zodiac-project/)，按 Ctrl+C 停止。伺服器只提供 `site/` 的靜態檔案。

## 開發與發布

網站使用 HTML、CSS、JavaScript 模組、瀏覽器的 `Intl` 時區資料和 [Astronomy Engine](https://github.com/cosinekitty/astronomy)。

```sh
node test.mjs
node tests/angles.mjs
node tests/cities.mjs
node tests/editorial.mjs
```

`main` 保存原始碼，`gh-pages` 根目錄保存 `site/` 的內容。更新原始碼後要另外發布。另建網站前，請更新 `site/index.html` 和 [sitemap.xml](site/sitemap.xml) 的公開網址。[計算、來源、瀏覽器測試及發布步驟](METHODOLOGY.md) 有詳細說明。

## 引用與授權

[授權範圍](LICENSE) 分為 [MIT 程式碼](LICENSES/MIT.txt) 和 [CC BY 4.0 原創解讀、說明文件及截圖](LICENSES/CC-BY-4.0.txt)。請保留 [Astronomy Engine](site/LICENSE-Astronomy.txt)、[八字專案樣式](site/LICENSE-BaZi.txt) 及 [GeoNames 城市資料](site/LICENSE-Cities.txt) 的原有署名。引用軟件可用 [CITATION.cff](CITATION.cff)。

**轉載文字時可使用以下署名**

> [星座命盤與性格解讀 · Zodiac Project](https://github.com/myronlou/zodiac-project)，作者 @myronlou，採用 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 授權。

如有改寫或翻譯，請一併註明改動。
