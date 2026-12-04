using System.Windows;

namespace ComboCosmos;

/// <summary>
/// Jendela utama yang merender game di dalam WebView2.
/// </summary>
public partial class MainWindow : Window
{
    private readonly WebViewHost host;

    /// <summary>
    /// Menyiapkan WebView2 dan memulai runtime saat jendela dimuat.
    /// </summary>
    public MainWindow()
    {
        this.InitializeComponent();

        DesktopLogger.Write("INFO", $"Window dibuka: {this.Width}x{this.Height}.");

        this.host = new WebViewHost(this.GameView);
        this.Loaded += this.OnLoaded;
    }

    private async void OnLoaded(object sender, RoutedEventArgs e)
    {
        await this.host.StartAsync();
    }

    private void Exit_Click(object sender, RoutedEventArgs e)
    {
        this.Close();
    }
}
