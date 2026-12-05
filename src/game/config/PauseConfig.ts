/**
 * Nilai tampilan overlay pause.
 * Menu pause masih placeholder untuk verifikasi mekanisme pause.
 * Teks judul dan hint tidak ada di sini karena berasal dari file bahasa.
 */
export const PauseConfig = {
    overlay: {
        color: 0x000000,
        alpha: 0.6
    },
    title: {
        fontFamily: 'Arial Black',
        fontSize: 72,
        color: '#ffffff',
        stroke: '#000000',
        strokeThickness: 8,
        offsetY: -40
    },
    hint: {
        fontFamily: 'Arial',
        fontSize: 28,
        color: '#cbd5e1',
        offsetY: 50
    },
    /** Dialog konfirmasi "Kembali ke Menu Utama". */
    confirmDialog: {
        panelColor: 0x0f172a,
        panelAlpha: 0.95,
        panelStrokeColor: 0x334155,
        panelStrokeWidth: 2,
        panelWidth: 520,
        panelHeight: 280,
        panelRadius: 12,
        titleOffsetY: -80,
        bodyOffsetY: -10,
        buttonGap: 20,
        buttonOffsetY: 80,
        buttonWidth: 180,
        buttonHeight: 48,
        buttonRadius: 8,
        cancelColor: 0x475569,
        cancelHoverColor: 0x64748b,
        exitColor: 0xdc2626,
        exitHoverColor: 0xef4444,
        textColor: '#f8fafc',
        textFontFamily: 'Arial',
        textFontSize: 22,
        buttonFontFamily: 'Arial Black',
        buttonFontSize: 20,
        buttonStroke: '#000000',
        buttonStrokeThickness: 3
    }
} as const;
