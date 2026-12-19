using System.Windows;

namespace ComboCosmos;

/// <summary>
/// Jendela utama yang merender game di dalam WebView2.
/// </summary>
public partial class MainWindow : Window
{
    private readonly WebViewHost host;

    private WindowStyle savedStyle = WindowStyle.SingleBorderWindow;
    private WindowState savedState = WindowState.Normal;
    private bool isFullscreen;

    /// <summary>
    /// Menyiapkan WebView2 dan memulai runtime saat jendela dimuat.
    /// </summary>
    public MainWindow()
    {
        this.InitializeComponent();

        DesktopLogger.Write("INFO", $"Window dibuka: {this.Width}x{this.Height}.");

        this.host = new WebViewHost(this.GameView);
        this.host.OnFullscreenToggle = this.ToggleFullscreen;
        this.host.OnFullscreenExit = this.ExitFullscreen;

        this.Loaded += this.OnLoaded;
    }

    private async void OnLoaded(object sender, RoutedEventArgs e)
    {
        await this.host.StartAsync();
    }

    private void ToggleFullscreen()
    {
        if (this.isFullscreen)
        {
            this.ExitFullscreen();
            return;
        }

        this.savedStyle = this.WindowStyle;
        this.savedState = this.WindowState;

        this.WindowStyle = WindowStyle.None;
        this.WindowState = WindowState.Maximized;
        this.isFullscreen = true;

        DesktopLogger.Write("INFO", "Fullscreen aktif.");
    }

    private void ExitFullscreen()
    {
        if (!this.isFullscreen)
        {
            return;
        }

        this.WindowState = this.savedState;
        this.WindowStyle = this.savedStyle;
        this.isFullscreen = false;

        DesktopLogger.Write("INFO", "Fullscreen dimatikan.");
    }
}
