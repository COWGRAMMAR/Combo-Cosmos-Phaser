using System.IO;
using System.Text.Json;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.Wpf;

namespace ComboCosmos;

/// <summary>
/// Menyiapkan WebView2 dengan folder data stabil dan meneruskan log game ke file.
/// </summary>
internal sealed class WebViewHost
{
    private const string VirtualHost = "combo.local";

    private readonly WebView2 view;

    /// <summary>
    /// Membuat host untuk satu kontrol WebView2.
    /// </summary>
    public WebViewHost(WebView2 view)
    {
        this.view = view;
    }

    /// <summary>
    /// Inisialisasi runtime, pasang logging, lalu buka halaman game.
    /// </summary>
    public async Task StartAsync()
    {
        string dataFolder = Path.Combine(
            Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
            "ComboCosmos",
            "WebView2");

        CoreWebView2Environment environment = await CoreWebView2Environment.CreateAsync(
            userDataFolder: dataFolder);

        await this.view.EnsureCoreWebView2Async(environment);

        CoreWebView2 core = this.view.CoreWebView2;

        core.NavigationCompleted += this.OnNavigationCompleted;
        core.WebMessageReceived += this.OnWebMessageReceived;

        await core.AddScriptToExecuteOnDocumentCreatedAsync(
            "const _log=console.log;console.log=(...a)=>{_log(...a);" +
            "window.chrome.webview.postMessage(JSON.stringify({level:'INFO'," +
            "message:a.map(x=>String(x)).join(' ')}));};" +
            "const _err=console.error;console.error=(...a)=>{_err(...a);" +
            "window.chrome.webview.postMessage(JSON.stringify({level:'ERROR'," +
            "message:a.map(x=>String(x)).join(' ')}));};");

        // ES module dari Vite tidak boleh dimuat lewat file:// karena CORS Chromium.
        // Virtual host memberi origin https://combo.local sehingga modul tetap jalan.
        string distDirectory = StoragePath.ResolveDistDirectory();
        core.SetVirtualHostNameToFolderMapping(
            VirtualHost, distDirectory, CoreWebView2HostResourceAccessKind.Allow);
        core.Navigate($"https://{VirtualHost}/index.html");

        DesktopLogger.Write("INFO", "WebView2 siap, membuka halaman game.");
    }

    private void OnNavigationCompleted(object? sender, CoreWebView2NavigationCompletedEventArgs e)
    {
        DesktopLogger.Write(
            e.IsSuccess ? "INFO" : "ERROR",
            $"Navigasi selesai: status {e.HttpStatusCode}, success={e.IsSuccess}");
    }

    private void OnWebMessageReceived(object? sender, CoreWebView2WebMessageReceivedEventArgs e)
    {
        try
        {
            using JsonDocument envelope = JsonDocument.Parse(e.WebMessageAsJson);
            string innerJson = envelope.RootElement.GetString() ?? e.WebMessageAsJson;

            using JsonDocument payload = JsonDocument.Parse(innerJson);

            string level = payload.RootElement.GetProperty("level").GetString() ?? "INFO";
            string message = payload.RootElement.GetProperty("message").GetString() ?? string.Empty;

            DesktopLogger.Write(level, message);
        }
        catch
        {
            DesktopLogger.Write("WARN", $"Pesan web tidak terbaca: {e.WebMessageAsJson}");
        }
    }
}
