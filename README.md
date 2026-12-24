# CatShift (交班)

![A black cat sleeping on the left screen and a white cat keeping watch on the right, with a night sky outside the window](docs/screenshot.jpg)

A picture-book screensaver for Windows with two monitors. The black cat lives on the left screen and the white cat on the right, and they take turns keeping watch by the window.

Every 3 to 5 minutes they change shifts. The sleeping cat wakes up and stretches, the two look at each other across the screens, and the one that was on duty stretches and curls up to sleep. Sometimes the cat on duty steps off its cushion, sits on the bench to watch the window, and walks back when it is time to sleep.

The sky outside follows your computer's clock through dawn, day, dusk and night. The weather is picked at random every hour (clear, cloudy or rainy). It has nothing to do with the real weather, and the screensaver never goes online.

## Requirements

- 64-bit Windows 10 or 11.
- The Microsoft Edge WebView2 Runtime (included with Windows 11).
- It is designed for two 1920×1080 monitors. On a single monitor you get the white cat's side. Other sizes are scaled to fill the screen.

## Install

Choose **Code → Download ZIP** on this page. **Before extracting it**, right-click the ZIP, open **Properties**, tick **Unblock** and click **OK**. Otherwise Windows may block the files inside. Extract it to a folder where it can stay, then:

1. Right-click `CatShift.scr` and choose **Install** (on Windows 11, click **Show more options** first).
2. In the window that opens, set how many minutes to wait.
3. Tick **On resume, display logon screen** if you want Windows to ask you to sign in when you come back.
4. Click **OK**.

The program is not digitally signed, so Windows may show a warning. If you would rather not trust the built files, you can read the source in `src` and `web` and build it yourself.

Keep the whole folder where it is after installing. If you move or rename it, install it again. If you set up the shortcut key below, update the shortcut's target too.

If you use a desktop pet or another always-on-top gadget and skip step 3, it may show up on top of the cats.

## Start it right away when you leave your desk

`CatShiftNow.exe` starts the screensaver immediately, without waiting for the idle time. You can give it a shortcut key, such as **Pause** (near the top right of the keyboard, next to Scroll Lock):

1. Right-click `CatShiftNow.exe`, create a shortcut, and rename the shortcut to `CatShift`.
2. Press Win + R, enter `shell:programs`, and move the shortcut into the folder that opens.
3. Right-click the shortcut, choose **Properties**, click the **Shortcut key** box, press the key you want, and click **OK**.

It asks Windows to start whichever screensaver is currently set, so your sign-in setting still applies. Windows normally skips the sign-in if you move the mouse within the first few seconds. When you start the screensaver this way, CatShift closes that gap and locks the computer however soon you come back.

## Uninstall

1. Open the Windows **Screen Saver Settings**, choose **(None)** or another screensaver, and click **OK**.
2. If you set up the shortcut key, delete the `CatShift` shortcut from `shell:programs`.
3. Delete the extracted folder.
4. Delete `%LOCALAPPDATA%\CatShift`, which holds temporary files and the log.

## Preview in a browser

Open `web\preview.html` in Edge or Chrome to see both sides joined into one room. The buttons, labelled in Chinese, jump to moments such as the shift change, the stretch, the walk or the paw licking, and switch the time of day and the weather.

## Customize

Edit a file in `web`, save it, and the change appears the next time the screensaver starts. There is no need to reinstall. The comments in the code are in Chinese.

| What to change | File | Where |
| --- | --- | --- |
| Cat colours | `web\cats.js` | `COATS` |
| Outline thickness | `web\cats.js` | `LINE` |
| Time between shifts | `web\cats.js` | `SLOT` (average in seconds, 240 by default) |
| Chance of stepping off the cushion after waking | `web\cats.js` | `STROLL` (0 to 1; 0 means always staying on the cushion) |
| Cushion positions | `web\room.js` | `HOME` (centres of the left and right cushions) |
| How often the weather changes, and the odds | `web\sky.js` | `WEATHER` (`hold` is in seconds; whatever `clear` and `cloudy` leave over is rain) |
| Sky colours through the day | `web\sky.js` | `TONE` |
| Sunrise and sunset | `web\sky.js` | `LAT` (your latitude; the default is 24, for Taiwan) |
| Wall colour | `web\room.js` | `#e6d3b1` in `paintRoom` |
| Strength of the pencil texture | `web\art.js` | `TEXTURE` (0 is completely flat) |

You only need to run `src\build.ps1`, which rebuilds `CatShift.scr` and `CatShiftNow.exe`, if you change the code in `src`. It needs the C# compiler from Visual Studio or its Build Tools.

## Troubleshooting

If you only see a still picture, `%LOCALAPPDATA%\CatShift\log.txt` will say why. The log also records when the last few runs started and ended, and whether a key or the mouse ended them. Its messages are in Chinese.

## Third-party components

`Microsoft.Web.WebView2.*.dll` and `WebView2Loader.dll` come from Microsoft's [Microsoft.Web.WebView2](https://www.nuget.org/packages/Microsoft.Web.WebView2/1.0.3595.46) package, version 1.0.3595.46. Their licence and notices are in the [`licenses`](licenses) folder. The cats, the room and the sky are all drawn in code, with no external artwork.

## License

[MIT](LICENSE), except for the Microsoft components listed above.
