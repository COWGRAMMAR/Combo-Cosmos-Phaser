using System.IO;
using System.Text.Json;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.Wpf;

namespace ComboCosmos;

/// <summary>
/// Menyiapkan WebView2 dengan folder data stabil, autoplay tanpa gesture, dan jembatan pesan game.
/// </summary>
internal sealed class WebViewHost
{
    private const string VirtualHost = "combo.local";

    private readonly WebView2 view;

    /// <summary>Dipanggil saat game meminta toggle fullscreen.</summary>
    public Action? OnFullscreenToggle { get; set; }

    /// <summary>Dipanggil saat game meminta keluar dari fullscreen.</summary>
    public Action? OnFullscreenExit { get; set; }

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

        var options = new CoreWebView2EnvironmentOptions
        {
            // WebView2 mengunci Web Audio sampai ada user gesture. Game memutar BGM
            // saat boot, jadi kunci itu dilepas supaya musik langsung terdengar.
            AdditionalBrowserArguments = "--autoplay-policy=no-user-gesture-required"
        };

        CoreWebView2Environment environment = await CoreWebView2Environment.CreateAsync(
            null, dataFolder, options);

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
            using JsonDocument outer = JsonDocument.Parse(e.WebMessageAsJson);
            JsonElement root = outer.RootElement;

            if (root.ValueKind == JsonValueKind.String)
            {
                string innerJson = root.GetString() ?? string.Empty;

                using JsonDocument payload = JsonDocument.Parse(innerJson);

                string level = payload.RootElement.GetProperty("level").GetString() ?? "INFO";
                string message = payload.RootElement.GetProperty("message").GetString() ?? string.Empty;

                DesktopLogger.Write(level, message);
                return;
            }

            if (root.ValueKind == JsonValueKind.Object &&
                root.TryGetProperty("type", out JsonElement typeElement))
            {
                string? type = typeElement.GetString();

                if (type == "fullscreen-toggle")
                {
                    this.OnFullscreenToggle?.Invoke();
                }
                else if (type == "fullscreen-exit")
                {
                    this.OnFullscreenExit?.Invoke();
                }
            }
        }
        catch
        {
            DesktopLogger.Write("WARN", $"Pesan web tidak terbaca: {e.WebMessageAsJson}");
        }
    }
}
