/**
 * Hasil pembacaan storage: data valid JSON, key tidak ada, atau teks rusak.
 * Layer storage tidak memvalidasi isi `data`; itu tugas lapisan di atasnya.
 */
export type StorageResult =
    | { status: 'ok'; data: unknown }
    | { status: 'empty' }
    | { status: 'corrupt'; raw: string };
