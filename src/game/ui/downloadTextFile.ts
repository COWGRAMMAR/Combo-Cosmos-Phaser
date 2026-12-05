/** Mengunduh teks sebagai file lewat anchor sementara; tidak butuh storage. */
export function downloadTextFile(filename: string, text: string): void
{
    const blob = new Blob([text], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');

    anchor.href = url;
    anchor.download = filename;
    anchor.click();
    URL.revokeObjectURL(url);
}
