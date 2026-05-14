using System;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.IO;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Threading;
using System.Windows.Forms;

class LoaderForm : Form
{
    private const string SIGNAL_ENV = "GESTANTE_LOADER_PID";

    [DllImport("kernel32.dll")]
    static extern IntPtr GetConsoleWindow();

    [DllImport("user32.dll")]
    static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);

    private Label statusLabel;
    private System.Windows.Forms.Timer animTimer;
    private System.Windows.Forms.Timer statusTimer;
    private int offset;
    private int statusIndex;
    private Process electronProcess;
    private bool closing;

    private static readonly string[] STATUSES = {
        "Inicializando modulos do sistema",
        "Conectando ao banco de dados",
        "Carregando configuracoes",
        "Preparando interface clinica",
        "Sincronizando dados",
        "Verificando atualizacoes",
        "Pronto"
    };

    public LoaderForm(string exePath)
    {
        SetupForm();
        SetupTimers();
        StartElectron(exePath);
    }

    private void SetupForm()
    {
        IntPtr hwnd = GetConsoleWindow();
        if (hwnd != IntPtr.Zero)
            ShowWindow(hwnd, 0);

        Text = "GestanteSaude";
        StartPosition = FormStartPosition.CenterScreen;
        FormBorderStyle = FormBorderStyle.FixedSingle;
        MaximizeBox = false;
        ClientSize = new Size(380, 220);
        BackColor = Color.White;

        this.SetStyle(ControlStyles.AllPaintingInWmPaint | ControlStyles.UserPaint | ControlStyles.DoubleBuffer | ControlStyles.ResizeRedraw, true);

        statusLabel = new Label();
        statusLabel.Text = STATUSES[0] + "...";
        statusLabel.TextAlign = ContentAlignment.MiddleCenter;
        statusLabel.Location = new Point(40, 148);
        statusLabel.Size = new Size(300, 36);
        statusLabel.Font = new Font("Segoe UI", 11, FontStyle.Regular);
        statusLabel.ForeColor = Color.FromArgb(107, 107, 122);

        Panel barOuter = new Panel();
        barOuter.Location = new Point(40, 140);
        barOuter.Size = new Size(300, 4);
        barOuter.BackColor = Color.FromArgb(255, 214, 222);

        Panel barInner = new Panel();
        barInner.Width = 90;
        barInner.Height = 4;
        barInner.BackColor = Color.FromArgb(242, 78, 120);
        barInner.Location = new Point(0, 0);
        barOuter.Controls.Add(barInner);

        Controls.Add(statusLabel);
        Controls.Add(barOuter);
    }

    protected override void OnPaint(PaintEventArgs e)
    {
        base.OnPaint(e);
        Graphics g = e.Graphics;
        g.SmoothingMode = SmoothingMode.AntiAlias;

        int cx = ClientSize.Width / 2;
        Rectangle rect = new Rectangle(cx - 26, 28, 52, 52);
        using (LinearGradientBrush brush = new LinearGradientBrush(
            rect, Color.FromArgb(255, 125, 160), Color.FromArgb(122, 173, 250), 45f))
        {
            FillRoundedRect(g, brush, rect, 12);
        }

        using (Font font = new Font("Segoe UI", 22, FontStyle.Regular))
        using (SolidBrush b = new SolidBrush(Color.White))
        {
            StringFormat sf = new StringFormat();
            sf.Alignment = StringAlignment.Center;
            sf.LineAlignment = StringAlignment.Center;
            RectangleF rf = new RectangleF(rect.X, rect.Y - 2, rect.Width, rect.Height);
            g.DrawString("\U0001F338", font, b, rf, sf);
        }

        using (Font font = new Font("Segoe UI", 10, FontStyle.Regular))
        using (SolidBrush b = new SolidBrush(Color.FromArgb(155, 155, 168)))
        {
            StringFormat sf = new StringFormat();
            sf.Alignment = StringAlignment.Center;
            g.DrawString("Painel Clinico", font, b, cx, 92, sf);
        }
    }

    private void SetupTimers()
    {
        animTimer = new System.Windows.Forms.Timer();
        animTimer.Interval = 40;
        animTimer.Tick += OnAnimTick;
        animTimer.Start();

        statusTimer = new System.Windows.Forms.Timer();
        statusTimer.Interval = 2000;
        statusTimer.Tick += OnStatusTick;
        statusTimer.Start();
    }

    private void OnAnimTick(object sender, EventArgs e)
    {
        offset = (offset + 3) % 390;
        foreach (Control c in Controls)
        {
            Panel outer = c as Panel;
            if (outer != null)
            {
                foreach (Control inner in outer.Controls)
                {
                    Panel bar = inner as Panel;
                    if (bar != null)
                    {
                        bar.Location = new Point(offset - 90, 0);
                    }
                }
            }
        }
    }

    private void OnStatusTick(object sender, EventArgs e)
    {
        statusIndex = (statusIndex + 1) % STATUSES.Length;
        statusLabel.Text = STATUSES[statusIndex] + "...";
    }

    private void StartElectron(string exePath)
    {
        if (!File.Exists(exePath)) return;

        ProcessStartInfo psi = new ProcessStartInfo();
        psi.FileName = exePath;
        psi.UseShellExecute = true;
        psi.WorkingDirectory = Path.GetDirectoryName(exePath);
        psi.EnvironmentVariables[SIGNAL_ENV] = Process.GetCurrentProcess().Id.ToString();

        electronProcess = Process.Start(psi);

        Thread watcher = new Thread(WatchSignal);
        watcher.IsBackground = true;
        watcher.Start();
    }

    private void WatchSignal()
    {
        string signalPath = Path.Combine(Path.GetTempPath(), ".gestante_ready");
        while (true)
        {
            if (closing) return;
            if (File.Exists(signalPath))
            {
                try { File.Delete(signalPath); }
                catch { }
                if (!IsDisposed)
                {
                    try { BeginInvoke(new Action(Close)); }
                    catch { }
                }
                return;
            }
            if (electronProcess != null && electronProcess.HasExited)
            {
                try { BeginInvoke(new Action(() => { if (!IsDisposed) Close(); })); }
                catch { }
                return;
            }
            Thread.Sleep(300);
        }
    }

    protected override void OnFormClosed(FormClosedEventArgs e)
    {
        closing = true;
        if (animTimer != null) { animTimer.Stop(); animTimer.Dispose(); }
        if (statusTimer != null) { statusTimer.Stop(); statusTimer.Dispose(); }
        base.OnFormClosed(e);
    }

    private static void FillRoundedRect(Graphics g, Brush brush, Rectangle rect, int r)
    {
        using (GraphicsPath path = new GraphicsPath())
        {
            path.AddArc(rect.X, rect.Y, r * 2, r * 2, 180, 90);
            path.AddArc(rect.Right - r * 2, rect.Y, r * 2, r * 2, 270, 90);
            path.AddArc(rect.Right - r * 2, rect.Bottom - r * 2, r * 2, r * 2, 0, 90);
            path.AddArc(rect.X, rect.Bottom - r * 2, r * 2, r * 2, 90, 90);
            path.CloseFigure();
            g.FillPath(brush, path);
        }
    }

    [STAThread]
    static void Main()
    {
        string dir = Path.GetDirectoryName(Assembly.GetEntryAssembly().Location);
        string corePath = Path.Combine(dir, "GestanteSaude-Core.exe");

        if (!File.Exists(corePath))
        {
            MessageBox.Show(
                "Arquivo GestanteSaude-Core.exe nao encontrado ao lado do lancador.",
                "Erro", MessageBoxButtons.OK, MessageBoxIcon.Error);
            return;
        }

        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        Application.Run(new LoaderForm(corePath));
    }
}
