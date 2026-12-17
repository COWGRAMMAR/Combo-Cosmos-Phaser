/**
 * Nilai tampilan overlay pause.
 * Konfirmasi kembali ke menu ditangani komponen `Popup` + `PopupConfig`.
 * Teks judul dan hint tidak ada di sini karena berasal dari file bahasa.
 */
export const PauseConfig = {
    overlay: {
        color: 0x000000,
        alpha: 0.6
    },
    title: {
        fontFamily: 'Arial Black',
        fontSize: 55,
        color: '#ffffff',
        stroke: '#000000',
        strokeThickness: 8,
        offsetY: -110
    },
    hint: {
        fontFamily: 'Arial',
        fontSize: 28,
        color: '#cbd5e1',
        offsetY: -30
    },
    button: {
        settingsOffsetY: 60,
        mainMenuOffsetY: 110,
        fontFamily: 'Arial Black',
        fontSize: 28,
        color: '#ffffff',
        stroke: '#000000',
        strokeThickness: 4
    }
} as const;
