using System.IO;
using System.Reflection;

namespace ComboCosmos;

/// <summary>
/// Menentukan lokasi index.html hasil build Vite untuk dimuat WebView2.
/// </summary>
internal static class StoragePath
{
    /// <summary>
    /// Mengembalikan folder dist yang berisi index.html hasil build Vite.
    /// Saat publish, folder ada di sebelah executable. Saat debug, folder ada
    /// di lima level di atas output bin/Debug/net11.0-windows.
    /// </summary>
    public static string ResolveDistDirectory()
    {
        string baseDir = Path.GetDirectoryName(Assembly.GetExecutingAssembly().Location)
            ?? AppContext.BaseDirectory;

        string published = Path.Combine(baseDir, "dist");

        if (File.Exists(Path.Combine(published, "index.html")))
        {
            return published;
        }

        string debug = Path.GetFullPath(
            Path.Combine(baseDir, "..", "..", "..", "..", "..", "dist"));

        if (File.Exists(Path.Combine(debug, "index.html")))
        {
            return debug;
        }

        throw new DirectoryNotFoundException(
            "Folder dist/index.html tidak ditemukan. Jalankan npm run build dulu.");
    }
}
