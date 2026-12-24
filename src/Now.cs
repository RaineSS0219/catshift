// 快捷鍵用的啟動程式：請 Windows 立刻啟動目前設定的螢幕保護程式。
// 由 Windows 啟動（而不是直接執行 .scr），「繼續執行後，顯示登入畫面」才會生效。
// Windows 有幾秒的緩衝：剛啟動就動到滑鼠，不會要求登入。這裡會等到螢幕保護程式結束，馬上補鎖，所以隔多久都一定要登入。
using System;
using System.Diagnostics;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Threading;
using System.Windows.Forms;

[assembly: AssemblyTitle("交班：離開座位")]
[assembly: AssemblyProduct("交班")]
[assembly: AssemblyVersion("1.1.0.0")]

static class Now
{
    [DllImport("user32.dll")] static extern IntPtr DefWindowProc(IntPtr h, uint m, IntPtr w, IntPtr l);
    [DllImport("user32.dll")] static extern short GetAsyncKeyState(int k);
    [DllImport("user32.dll")] static extern bool SystemParametersInfo(uint a, uint b, ref int c, uint d);
    [DllImport("user32.dll")] static extern bool LockWorkStation();

    static bool AnyKeyDown() { for (int k = 1; k < 255; k++) if ((GetAsyncKeyState(k) & 0x8000) != 0) return true; return false; }
    static bool Get(uint what) { int v = 0; return SystemParametersInfo(what, 0, ref v, 0) && v != 0; }
    static bool Running { get { return Get(0x72); } }        // SPI_GETSCREENSAVERRUNNING
    static bool NeedsLogin { get { return Get(0x76); } }     // SPI_GETSCREENSAVESECURE：設定裡有勾「顯示登入畫面」

    [STAThread]
    static void Main()
    {
        bool first; using (var one = new Mutex(true, "CatShiftNow", out first))
        {
            if (!first) return;
            // 等快捷鍵放開，貓才不會一出現就被「放開按鍵」關掉；最多等 3 秒
            for (int i = 0; i < 150 && AnyKeyDown(); i++) Thread.Sleep(20);
            Thread.Sleep(80);
            using (var f = new Form()) DefWindowProc(f.Handle, 0x112, new IntPtr(0xF140), IntPtr.Zero);   // WM_SYSCOMMAND, SC_SCREENSAVE
            var t = Stopwatch.StartNew();
            while (!Running) { if (t.ElapsedMilliseconds > 5000) return; Thread.Sleep(20); }
            t.Restart();
            while (Running) Thread.Sleep(50);
            // 超過緩衝時間的話 Windows 已經自己鎖好了，不用再鎖一次
            if (t.ElapsedMilliseconds > 15000 || !NeedsLogin) return;
            for (int i = 0; i < 20 && !LockWorkStation(); i++) Thread.Sleep(50);
        }
    }
}
