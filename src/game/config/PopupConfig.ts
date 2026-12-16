import { AssetKeys } from './AssetKeys';
import type { AssetKey } from './AssetKeys';

export interface PopupStyle
{
    readonly assetKey?: AssetKey;
    readonly imageWidth: number;
    readonly imageHeight: number;
    readonly panelX: number;
    readonly panelY: number;
    readonly panelWidth: number;
    readonly panelHeight: number;
    readonly imageOffsetX: number;
    readonly imageOffsetY: number;
    readonly titleOffsetY: number;
    readonly bodyOffsetY: number;
    readonly inputOffsetY: number;
    readonly buttonOffsetY: number;
    readonly messageOffsetY: number;
}

export type PopupStyleName = 'default' | 'continue' | 'backup' | 'return' | 'gameover' | 'pause';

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
    styles: {
        default: {
            imageWidth: 760,
            imageHeight: 420,
            panelX: 0,
            panelY: 0,
            panelWidth: 760,
            panelHeight: 420,
            imageOffsetX: 0,
            imageOffsetY: 0,
            titleOffsetY: -145,
            bodyOffsetY: -80,
            inputOffsetY: -45,
            buttonOffsetY: 120,
            messageOffsetY: 240
        },
        continue: {
            assetKey: AssetKeys.UiContinue,
            imageWidth: 774,
            imageHeight: 444,
            panelX: 0,
            panelY: 0,
            panelWidth: 774,
            panelHeight: 444,
            imageOffsetX: 0,
            imageOffsetY: 0,
            titleOffsetY: -155,
            bodyOffsetY: -80,
            inputOffsetY: -45,
            buttonOffsetY: 140,
            messageOffsetY: 255
        },
        backup: {
            assetKey: AssetKeys.UiExportImport,
            imageWidth: 752,
            imageHeight: 412,
            panelX: 0,
            panelY: 0,
            panelWidth: 752,
            panelHeight: 412,
            imageOffsetX: 0,
            imageOffsetY: 0,
            titleOffsetY: -140,
            bodyOffsetY: -75,
            inputOffsetY: -45,
            buttonOffsetY: 125,
            messageOffsetY: 235
        },
        return: {
            assetKey: AssetKeys.UiReturn,
            imageWidth: 774,
            imageHeight: 444,
            panelX: 0,
            panelY: 0,
            panelWidth: 774,
            panelHeight: 444,
            imageOffsetX: 0,
            imageOffsetY: 0,
            titleOffsetY: -150,
            bodyOffsetY: -75,
            inputOffsetY: -45,
            buttonOffsetY: 140,
            messageOffsetY: 255
        },
        gameover: {
            assetKey: AssetKeys.UiGameOver,
            imageWidth: 614,
            imageHeight: 308,
            panelX: 0,
            panelY: 0,
            panelWidth: 614,
            panelHeight: 308,
            imageOffsetX: 0,
            imageOffsetY: 0,
            titleOffsetY: -95,
            bodyOffsetY: -35,
            inputOffsetY: -5,
            buttonOffsetY: 90,
            messageOffsetY: 130
        },
        pause: {
            assetKey: AssetKeys.UiPause,
            imageWidth: 598,
            imageHeight: 361,
            panelX: 43,
            panelY: 22,
            panelWidth: 496,
            panelHeight: 338,
            imageOffsetX: 8,
            imageOffsetY: -10.5,
            titleOffsetY: -110,
            bodyOffsetY: -30,
            inputOffsetY: -5,
            buttonOffsetY: 75,
            messageOffsetY: 125
        }
    } satisfies Record<PopupStyleName, PopupStyle>,
    /** Batas panjang nama pemain, sama dengan aturan validator. */
    nameMaxLength: 16,
    depth: 1000
} as const;
