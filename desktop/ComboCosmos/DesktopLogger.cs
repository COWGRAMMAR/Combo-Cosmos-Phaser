using System.IO;

namespace ComboCosmos;

/// <summary>
/// Menulis log wrapper dan console game ke satu file di folder sementara.
/// </summary>
internal static class DesktopLogger
{
    private static readonly string LogPath = Path.Combine(
        Path.GetTempPath(),
        "ComboCosmos",
        "desktop.log");

    private static readonly object Gate = new();

    /// <summary>
    /// Menulis satu baris log dengan timestamp lokal.
    /// </summary>
    public static void Write(string level, string message)
    {
        try
        {
            string? directory = Path.GetDirectoryName(LogPath);

            if (directory is not null)
            {
                Directory.CreateDirectory(directory);
            }

            string line = $"{DateTime.Now:yyyy-MM-dd HH:mm:ss} [{level}] {message}{Environment.NewLine}";

            lock (Gate)
            {
                File.AppendAllText(LogPath, line);
            }
        }
        catch
        {
            // Logging gagal tidak boleh menghentikan aplikasi.
        }
    }
}
