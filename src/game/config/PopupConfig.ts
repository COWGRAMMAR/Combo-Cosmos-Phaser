/**
 * Nilai tampilan komponen popup resmi. Semua angka visual ada di sini;
 * teks judul/body/hint/tombol berasal dari file bahasa.
 */
export const PopupConfig = {
    scrim: {
        color: 0x000000,
        alpha: 0.45
    },
    panel: {
        width: 760,
        height: 420,
        color: 0x0f172a,
        alpha: 0.96,
        borderColor: 0x60a5fa,
        borderThickness: 3
    },
    title: {
        fontFamily: 'Arial Black',
        fontSize: 40,
        color: '#ffffff',
        offsetY: -145
    },
    body: {
        fontFamily: 'Arial',
        fontSize: 22,
        color: '#cbd5e1',
        offsetY: -80
    },
    input: {
        fontFamily: 'Arial Black',
        fontSize: 34,
        color: '#60a5fa',
        offsetY: -45,
        hintFontFamily: 'Arial',
        hintFontSize: 18,
        hintColor: '#cbd5e1',
        hintOffsetY: 34
    },
    button: {
        fontFamily: 'Arial Black',
        fontSize: 28,
        color: '#ffffff',
        hoverColor: '#93c5fd',
        dangerColor: '#f87171',
        dangerHoverColor: '#fca5a5',
        offsetY: 120,
        gap: 44
    },
    message: {
        fontFamily: 'Arial',
        fontSize: 20,
        color: '#fca5a5',
        offsetY: 240
    },
    recovered: {
        fontFamily: 'Arial',
        fontSize: 22,
        color: '#93c5fd',
        offsetY: -260
    },
    /** Batas panjang nama pemain, sama dengan aturan validator. */
    nameMaxLength: 16,
    depth: 1000
} as const;
