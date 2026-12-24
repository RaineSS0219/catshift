// 「交班」螢幕保護程式外殼
//   /s         全螢幕播放（每台螢幕一個視窗，最左邊那台是黑貓，右邊是白貓）
//   /p <hwnd>  設定視窗裡的小預覽（兩張圖輪流淡入淡出，不啟動瀏覽器元件）
//   /c 或無參數 說明視窗
using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.IO;
using System.Linq;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

[assembly: AssemblyTitle("交班")]
[assembly: AssemblyProduct("交班")]
[assembly: AssemblyVersion("1.0.0.0")]

static class Program
{
    public static readonly string Dir = Path.GetDirectoryName(Assembly.GetExecutingAssembly().Location);
    public static readonly string Data = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "CatShift");

    [STAThread]
    static void Main(string[] args)
    {
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        // Windows 會用 /s、/p 1234、/p:1234、/c:1234 這幾種寫法
        string a = args.Length > 0 ? args[0].Trim().ToLowerInvariant() : "/c", rest = args.Length > 1 ? args[1] : "";
        int colon = a.IndexOf(':'); if (colon > 0) { rest = a.Substring(colon + 1); a = a.Substring(0, colon); }
        switch (a.TrimStart('/', '-'))
        {
            case "s": RunFull(); break;
            case "p": long h; if (long.TryParse(rest, out h) && h != 0) { try { Native.SetThreadDpiAwarenessContext(Native.GetWindowDpiAwarenessContext(new IntPtr(h))); } catch { } Application.Run(new PreviewForm(new IntPtr(h))); } break;
            default:
                MessageBox.Show("一扇下雨的大窗，兩隻輪流值班的貓。\n\n左螢幕是黑貓，右螢幕是白貓，每 3～5 分鐘交班一次。\n移動滑鼠、點一下或按任意鍵就會結束。\n\n這個螢幕保護程式沒有需要調整的選項。", "交班", MessageBoxButtons.OK, MessageBoxIcon.Information);
                break;
        }
    }

    static void RunFull()
    {
        // 紀錄保留最近幾次執行，才查得到之前發生什麼事
        try { Directory.CreateDirectory(Data); var old = File.Exists(LogFile) ? File.ReadAllLines(LogFile, Encoding.UTF8) : new string[0]; File.WriteAllLines(LogFile, old.Skip(Math.Max(0, old.Length - 200)).Concat(new[] { "", "== " + DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss") + " 啟動" }), Encoding.UTF8); } catch { }
        AppDomain.CurrentDomain.UnhandledException += (s, e) => Log("未處理的錯誤：" + e.ExceptionObject);
        Application.ThreadException += (s, e) => Log("錯誤：" + e.Exception);
        // 以實際座標由左到右排，不管哪一台是主螢幕
        var screens = Screen.AllScreens.OrderBy(x => x.Bounds.Left).ThenBy(x => x.Bounds.Top).ToList();
        var forms = new List<SaverForm>();
        for (int i = 0; i < screens.Count; i++)
        {
            string side = screens.Count == 1 ? "right" : (i % 2 == 0 ? "left" : "right");   // 只有一台時，用有檯燈的那一邊
            forms.Add(new SaverForm(screens[i].Bounds, side));
            Log("螢幕 " + screens[i].DeviceName + " " + screens[i].Bounds + " → " + side);
        }
        foreach (var f in forms) f.Show();
        forms[0].Activate();
        Cursor.Hide();
        var watch = new InputWatch();
        // 不先收視窗，直接結束程式：貓的畫面會留到最後一刻，登入畫面出現前才不會閃一下空的桌面
        watch.Input += why => { Log("結束：" + why); Native.Quit(); };
        foreach (var f in forms) watch.Attach(f);
        watch.Start();
        // 桌寵之類的程式也會搶最上層，所以每秒把自己拉回最上面（不搶焦點）
        var top = new Timer { Interval = 1000 };
        top.Tick += (s, e) => { foreach (var f in forms) if (f.Visible) Native.SetWindowPos(f.Handle, new IntPtr(-1), 0, 0, 0, 0, 0x13); };
        top.Start();
        StartWeb(forms);
        Application.Run();
        foreach (var f in forms) f.Dispose();
    }

    static async void StartWeb(List<SaverForm> forms)
    {
        try
        {
            CoreWebView2Environment.SetLoaderDllFolderPath(Dir);
            // 有設定登入畫面時，Windows 會在另一個桌面上執行；資料夾分開，才不會連到別的桌面的瀏覽器元件
            string desk = new string(Native.DesktopName().Where(char.IsLetterOrDigit).ToArray());
            var opt = new CoreWebView2EnvironmentOptions("--disable-background-networking --disable-component-update --disable-sync --no-pings --disk-cache-size=1048576");
            var env = await CoreWebView2Environment.CreateAsync(null, Path.Combine(Data, "view-" + desk), opt);
            Log("桌面 " + desk + "，WebView2 " + env.BrowserVersionString);
            await Task.WhenAll(forms.Select(f => f.LoadScene(env)));
        }
        catch (Exception e) { Log("WebView2 無法啟動，改顯示靜態圖：" + e); foreach (var f in forms) f.ShowStill(); }
    }

    static string LogFile { get { return Path.Combine(Data, "log.txt"); } }
    public static void Log(string s) { try { File.AppendAllText(LogFile, DateTime.Now.ToString("HH:mm:ss.fff ") + s + "\r\n", Encoding.UTF8); } catch { } }
    public static Image Picture(string name) { using (var s = Assembly.GetExecutingAssembly().GetManifestResourceStream(name)) using (var b = new Bitmap(s)) return new Bitmap(b); }
}

class SaverForm : Form
{
    readonly string side; readonly Rectangle area; WebView2 web; Panel cover;
    public SaverForm(Rectangle r, string side)
    {
        this.side = side; area = r;
        AutoScaleMode = AutoScaleMode.None; FormBorderStyle = FormBorderStyle.None; StartPosition = FormStartPosition.Manual;
        ShowInTaskbar = false; TopMost = true; KeyPreview = true; BackColor = Color.FromArgb(0xe6, 0xd3, 0xb1); Bounds = r; Text = "交班";
    }
    protected override CreateParams CreateParams { get { var c = base.CreateParams; c.ExStyle |= 0x80; return c; } }
    protected override void OnShown(EventArgs e) { base.OnShown(e); Bounds = area; }

    public async Task LoadScene(CoreWebView2Environment env)
    {
        // Enabled = false：滑鼠和鍵盤都不會被網頁吃掉，直接交給外面的視窗
        web = new WebView2 { Dock = DockStyle.Fill, DefaultBackgroundColor = BackColor, Enabled = false, TabStop = false };
        // 瀏覽器元件剛載入時會露出一瞬間的深色底，先用同色的牆蓋住，第一張畫面畫好才掀開
        cover = new Panel { Bounds = ClientRectangle, BackColor = BackColor, Enabled = false };
        Controls.Add(cover); Controls.Add(web); cover.BringToFront();
        Uncover(6000);   // 萬一一直沒收到通知，也不會永遠蓋著
        await web.EnsureCoreWebView2Async(env);
        var c = web.CoreWebView2; var s = c.Settings;
        s.AreDefaultContextMenusEnabled = s.AreDevToolsEnabled = s.IsStatusBarEnabled = s.IsZoomControlEnabled = s.AreBrowserAcceleratorKeysEnabled = s.IsReputationCheckingRequired = false;
        c.SetVirtualHostNameToFolderMapping("catshift.example", Path.Combine(Program.Dir, "web"), CoreWebView2HostResourceAccessKind.Allow);
        // 除了本機資料夾，其他網址一律擋掉
        c.AddWebResourceRequestedFilter("*", CoreWebView2WebResourceContext.All);
        c.WebResourceRequested += (o, e) => { if (!e.Request.Uri.StartsWith("https://catshift.example/")) e.Response = env.CreateWebResourceResponse(null, 403, "Blocked", ""); };
        c.WebMessageReceived += (o, e) => { Program.Log(side + "：" + e.TryGetWebMessageAsString()); Uncover(120); };
        c.ProcessFailed += (o, e) => { Program.Log(side + " 畫面程序中斷：" + e.ProcessFailedKind); if (e.ProcessFailedKind == CoreWebView2ProcessFailedKind.RenderProcessExited) c.Reload(); };
        c.Navigate("https://catshift.example/scene.html?side=" + side);
        if (Form.ActiveForm == null) Activate();
    }

    async void Uncover(int ms)
    {
        await Task.Delay(ms);
        if (cover != null && !IsDisposed) { Controls.Remove(cover); cover.Dispose(); cover = null; }
    }

    public void ShowStill()
    {
        Uncover(0);
        if (web != null) { Controls.Remove(web); web.Dispose(); web = null; }
        BackgroundImage = Program.Picture("previewA.png"); BackgroundImageLayout = ImageLayout.Zoom;
    }
}

// 任何輸入就結束；滑鼠要移動超過一點點才算
class InputWatch
{
    public event Action<string> Input;
    const int Tolerance = 12;
    readonly Timer timer = new Timer { Interval = 50 }; readonly DateTime start = DateTime.UtcNow; Point origin; bool settled, done; int ticks;

    public void Start() { origin = Cursor.Position; for (int k = 1; k < 255; k++) Native.GetAsyncKeyState(k); timer.Tick += (s, e) => Poll(); timer.Start(); }
    public void Attach(Form f) { f.KeyDown += (s, e) => Fire("按鍵"); f.MouseDown += (s, e) => Fire("滑鼠點擊"); f.MouseWheel += (s, e) => Fire("滾輪"); }
    void Fire(string why) { if (done || !settled) return; done = true; timer.Stop(); if (Input != null) Input(why); }
    void Poll()
    {
        if (!settled)
        {   // 剛出現的 0.4 秒先不理會，避免啟動時的那一下就把自己關掉
            origin = Cursor.Position; for (int k = 1; k < 255; k++) Native.GetAsyncKeyState(k);
            if ((DateTime.UtcNow - start).TotalMilliseconds > 400) settled = true;
            return;
        }
        var p = Cursor.Position;
        if (Math.Abs(p.X - origin.X) > Tolerance || Math.Abs(p.Y - origin.Y) > Tolerance) { Fire("滑鼠移動 " + (p.X - origin.X) + "," + (p.Y - origin.Y)); return; }
        if (++ticks % 20 == 0) origin = p;   // 每秒重新定位：只算一秒內的移動，滑鼠放著慢慢漂移不會把貓關掉
        for (int k = 1; k < 255; k++) if (Native.GetAsyncKeyState(k) != 0) { Fire("按鍵或點擊 " + k); return; }
    }
}

class PreviewForm : Form
{
    readonly IntPtr host; readonly Image a = Program.Picture("previewA.png"), b = Program.Picture("previewB.png"); double t;
    public PreviewForm(IntPtr host)
    {
        this.host = host; FormBorderStyle = FormBorderStyle.None; ShowInTaskbar = false; DoubleBuffered = true; AutoScaleMode = AutoScaleMode.None;
        Native.RECT r; Native.GetClientRect(host, out r); StartPosition = FormStartPosition.Manual; Bounds = new Rectangle(0, 0, r.R, r.B);
        var timer = new Timer { Interval = 100 };
        timer.Tick += (s, e) => { if (!Native.IsWindow(host)) { Application.Exit(); return; } t += .1; double m = t % 10; if ((m > 4 && m < 5.2) || (m > 9 || m < .2)) Invalidate(); };
        timer.Start();
    }
    protected override void OnLoad(EventArgs e)
    {
        base.OnLoad(e);
        Native.SetWindowLong(Handle, -16, (Native.GetWindowLong(Handle, -16) & 0x7FFFFFFF) | 0x40000000);   // 變成設定視窗裡的子視窗
        Native.SetParent(Handle, host);
        Native.RECT r; Native.GetClientRect(host, out r); Native.MoveWindow(Handle, 0, 0, r.R, r.B, true);
    }
    protected override void OnPaint(PaintEventArgs e)
    {
        double m = t % 10; float k = (float)(m < 4 ? 0 : m < 5 ? m - 4 : m < 9 ? 1 : 10 - m);
        e.Graphics.InterpolationMode = InterpolationMode.HighQualityBicubic;
        Draw(e.Graphics, a, 1); if (k > 0) Draw(e.Graphics, b, k);
    }
    void Draw(Graphics g, Image im, float alpha)
    {
        double s = Math.Max((double)Width / im.Width, (double)Height / im.Height); int w = (int)Math.Ceiling(im.Width * s), h = (int)Math.Ceiling(im.Height * s);
        using (var at = new ImageAttributes()) { at.SetColorMatrix(new ColorMatrix { Matrix33 = alpha }); g.DrawImage(im, new Rectangle((Width - w) / 2, (Height - h) / 2, w, h), 0, 0, im.Width, im.Height, GraphicsUnit.Pixel, at); }
    }
}

static class Native
{
    [StructLayout(LayoutKind.Sequential)] public struct RECT { public int L, T, R, B; }
    [DllImport("user32.dll")] public static extern bool GetClientRect(IntPtr h, out RECT r);
    [DllImport("user32.dll")] public static extern bool SetWindowPos(IntPtr h, IntPtr after, int x, int y, int w, int t, uint f);
    [DllImport("user32.dll")] public static extern IntPtr SetParent(IntPtr h, IntPtr p);
    [DllImport("user32.dll")] public static extern int GetWindowLong(IntPtr h, int i);
    [DllImport("user32.dll")] public static extern int SetWindowLong(IntPtr h, int i, int v);
    [DllImport("user32.dll")] public static extern bool MoveWindow(IntPtr h, int x, int y, int w, int t, bool r);
    [DllImport("user32.dll")] public static extern IntPtr GetWindowDpiAwarenessContext(IntPtr h);
    [DllImport("user32.dll")] public static extern IntPtr SetThreadDpiAwarenessContext(IntPtr c);
    [DllImport("user32.dll")] public static extern bool IsWindow(IntPtr h);
    [DllImport("user32.dll")] public static extern short GetAsyncKeyState(int k);
    [DllImport("kernel32.dll")] static extern IntPtr GetCurrentProcess();
    [DllImport("kernel32.dll")] static extern bool TerminateProcess(IntPtr h, uint code);
    public static void Quit() { TerminateProcess(GetCurrentProcess(), 0); }
    [DllImport("user32.dll")] static extern IntPtr GetThreadDesktop(uint id);
    [DllImport("kernel32.dll")] static extern uint GetCurrentThreadId();
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern bool GetUserObjectInformation(IntPtr h, int i, StringBuilder s, int n, out int need);
    public static string DesktopName() { var s = new StringBuilder(256); int n; return GetUserObjectInformation(GetThreadDesktop(GetCurrentThreadId()), 2, s, 512, out n) ? s.ToString() : "Default"; }
}
