# 交班 CatShift：雙螢幕螢幕保護程式

![左螢幕黑貓在睡，右螢幕白貓坐著值班，窗外是夜晚](docs/screenshot.jpg)

*A picture-book Windows screensaver for two monitors: a black cat and a white cat take turns keeping watch by the window. The sky follows your clock. Works offline.*

左螢幕是黑貓，右螢幕是白貓。每 3～5 分鐘交班一次：睡著的先醒來伸懶腰，兩隻隔著螢幕對看，值班的那隻伸個懶腰，再捲起來睡。醒來的貓有時會走下坐墊，坐到長椅上看雨，輪到睡覺時再走回去。

窗外的天光跟著電腦的時間變化：清晨、白天、黃昏、夜晚。天氣每小時隨機一次，可能是晴天、陰天或雨天，和真正的天氣無關，也不會連網。

## 需要什麼

- 64 位元的 Windows 10 或 11。
- Microsoft Edge WebView2 執行階段（Windows 11 內建）。
- 為兩台 1920×1080 的螢幕設計。只有一台時會顯示白貓那一邊；其他尺寸會放大填滿。

## 安裝

先按本頁的 **Code → Download ZIP** 下載。**解壓縮前**，在 ZIP 上按右鍵 →「內容」，勾選「解除封鎖」再按「確定」，否則 Windows 會擋住裡面的元件。解壓縮到你打算長期放置的位置，然後：

1. 在 `CatShift.scr` 上按右鍵，選「安裝」（Windows 11 要先點「顯示更多選項」）。
2. 在跳出的視窗設定等候幾分鐘。
3. 勾選「繼續執行後，顯示登入畫面」，回來時才需要輸入密碼。
4. 按「確定」。

程式沒有數位簽章，Windows 可能會跳出警告。不放心的話，可以看過 `src` 和 `web` 的原始碼，再自己編譯。

安裝後，整個資料夾要留在原處；搬動或改名後，請重新安裝一次。如果做了下面的快捷鍵，捷徑的目標也要改成新位置。

如果有會浮在最上層的桌寵或小工具，沒勾第 3 步時，它們可能會疊在畫面上。

## 離開座位時立刻啟動

`CatShiftNow.exe` 會立刻啟動螢幕保護程式，不用等閒置時間。可以替它設一個快捷鍵，例如 **Pause**（鍵盤右上角，Scroll Lock 旁邊）：

1. 在 `CatShiftNow.exe` 上按右鍵，建立捷徑，並把捷徑改名為 `CatShift`。
2. 按 Win + R，輸入 `shell:programs`，把捷徑移到開啟的資料夾。
3. 在捷徑上按右鍵選「內容」，點一下「快速鍵」欄位，按下想用的鍵，再按「確定」。

它是請 Windows 啟動目前設定的螢幕保護程式，所以回來時一樣會依設定要求登入。Windows 本來有幾秒的緩衝，太快動到滑鼠就不用登入；用快捷鍵啟動時會補鎖，隔多久都要登入。

## 移除

1. 開啟 Windows 的「螢幕保護裝置設定」，改選「(無)」或別的，按「確定」。
2. 如果做了快捷鍵，刪除 `shell:programs` 裡的 `CatShift` 捷徑。
3. 刪除解壓縮出來的資料夾。
4. 刪除 `%LOCALAPPDATA%\CatShift`（執行時的暫存與紀錄）。

## 先在瀏覽器看

用 Edge 或 Chrome 打開 `web\preview.html`，兩邊會並排成一個房間，下方按鈕可以直接跳到交班、伸懶腰、走下坐墊或舔手等動作，也可以切換窗外的時間和天氣。

## 想自己調整

改完存檔就生效，不用重新安裝。

| 想改什麼 | 檔案 | 位置 |
| --- | --- | --- |
| 貓的顏色 | `web\cats.js` | 最上面的 `COATS` |
| 線條粗細 | `web\cats.js` | `LINE` |
| 交班間隔 | `web\cats.js` | `SLOT`（平均秒數，預設 240） |
| 醒來後走下坐墊的機率 | `web\cats.js` | `STROLL`（0～1，0 是永遠待在坐墊上） |
| 坐墊的位置 | `web\room.js` | `HOME`（左、右坐墊的中心） |
| 多久換一次天氣、晴天和陰天的機率 | `web\sky.js` | `WEATHER`（`hold` 是秒數；剩下的機率是雨天） |
| 各時段的天空顏色 | `web\sky.js` | `TONE` |
| 日出日落（緯度） | `web\sky.js` | `LAT`（預設 24，台灣） |
| 牆壁顏色 | `web\room.js` | `paintRoom` 裡的 `#e6d3b1` |
| 筆觸濃淡 | `web\art.js` | `TEXTURE`（0 是完全平塗） |

改過 `src` 裡的程式，才需要執行 `src\build.ps1` 重新產生 `.scr` 和 `CatShiftNow.exe`。編譯需要 Visual Studio（或 Build Tools）的 C# 編譯器。

## 出問題時

畫面只有靜態圖時，看 `%LOCALAPPDATA%\CatShift\log.txt`，裡面有原因。這個檔案也會記下最近幾次啟動和結束的時間，以及是按鍵還是滑鼠讓它結束的。

## 使用的元件

`Microsoft.Web.WebView2.*.dll` 和 `WebView2Loader.dll` 來自微軟的 [Microsoft.Web.WebView2](https://www.nuget.org/packages/Microsoft.Web.WebView2/1.0.3595.46) 1.0.3595.46，授權條款在 [`licenses`](licenses) 資料夾。貓、房間和天空都是用程式畫的，沒有使用外部圖片素材。

## 授權

[MIT](LICENSE)，不包含上面列出的微軟元件。
