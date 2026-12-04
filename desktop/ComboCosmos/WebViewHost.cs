using System.IO;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.Wpf;

namespace ComboCosmos;

/// <summary>
/// Menyiapkan WebView2 dengan folder data yang stabil agar localStorage bertahan.
/// </summary>
internal sealed class WebViewHost
{
    private readonly WebView2 view;

    /// <summary>
    /// Membuat host untuk satu kontrol WebView2.
    /// </summary>
    public WebViewHost(WebView2 view)
    {
        this.view = view;
    }

    /// <summary>
    /// Inisialisasi runtime dengan UserDataFolder tetap, lalu buka halaman game.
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

        // ES module dari Vite tidak boleh dimuat lewat file:// karena CORS Chromium.
        // Virtual host memberi origin https://combo.local sehingga modul tetap jalan.
        string distDirectory = StoragePath.ResolveDistDirectory();
        this.view.CoreWebView2.SetVirtualHostNameToFolderMapping(
            "combo.local", distDirectory, CoreWebView2HostResourceAccessKind.Allow);
        this.view.CoreWebView2.Navigate("https://combo.local/index.html");
    }
}
