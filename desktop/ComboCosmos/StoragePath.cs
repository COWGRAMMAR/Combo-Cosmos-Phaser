using System.IO;
using System.Reflection;

namespace ComboCosmos;

/// <summary>
/// Menentukan lokasi index.html hasil build Vite untuk dimuat WebView2.
/// </summary>
internal static class StoragePath
{
    /// <summary>
    /// Mengembalikan path absolat ke dist/index.html.
    /// Saat publish, file ada di sebelah executable. Saat debug, file ada di
    /// lima level di atas folder output bin/Debug/net11.0-windows.
    /// </summary>
    public static string ResolveIndexHtml()
    {
        string baseDir = Path.GetDirectoryName(Assembly.GetExecutingAssembly().Location)
            ?? AppContext.BaseDirectory;

        string published = Path.Combine(baseDir, "dist", "index.html");

        if (File.Exists(published))
        {
            return published;
        }

        string debug = Path.GetFullPath(
            Path.Combine(baseDir, "..", "..", "..", "..", "..", "dist", "index.html"));

        if (File.Exists(debug))
        {
            return debug;
        }

        throw new FileNotFoundException(
            "dist/index.html tidak ditemukan. Jalankan npm run build dulu.",
            published);
    }
}
