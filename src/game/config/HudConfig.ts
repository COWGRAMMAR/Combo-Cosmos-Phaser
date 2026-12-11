/**
 * Tampilan HUD gameplay: warna panel, gaya teks, ukuran, dan posisi tiap komponen.
 * Satu-satunya sumber kebenaran untuk seluruh tampilan HUD; komponen UI
 * tidak boleh menyimpan magic number ukuran, posisi, maupun warna.
 */
import { ScreenConfig } from './ScreenConfig';
import { PlayerConfig } from './PlayerConfig';

const safeMargin = 50;
const lifeSlotWidth = 475;
const lifeSlotX = ScreenConfig.rightPanel.width - safeMargin - lifeSlotWidth;
const leftFontSize = Math.round(ScreenConfig.leftPanel.width * 0.06);

export const HudConfig = {
    label: {
        fontFamily: 'Arial' as const,
        color: '#000000' as const,
        sectionFontSize: 30,
        valueFontSize: 30,
        valueColor: '#ffffff' as const,
    },
    left: {
        panel: {
            x: ScreenConfig.leftPanel.x,
            y: ScreenConfig.leftPanel.y,
            width: ScreenConfig.leftPanel.width,
            height: ScreenConfig.leftPanel.height,
            bgColor: 0x111827,
        },
        safeMargin: {
            top: safeMargin,
            right: 0,
            bottom: safeMargin,
            left: safeMargin,
        },
        labelFontSize: leftFontSize,
        valueFontSize: leftFontSize,
        textWrapWidth: 320,
        score: {
            x: safeMargin,
            y: safeMargin,
            gapLabelValue: 4,
        },
        combo: {
            x: safeMargin,
            y: 152,
            gapLabelValue: 4,
            valueOffsetX: 0,
            bar: {
                offsetX: 12,
                offsetY: 0,
                width: 160,
                height: 8,
                radius: 4,
                bgColor: 0x334155,
                bgAlpha: 0.5,
                fillColor: 0x22c55e,
            },
        },
        multiplier: {
            x: safeMargin,
            y: 254,
            gapLabelValue: 4,
        },
        dash: {
            x: safeMargin,
            y: 356,
            gapLabelValue: 4,
            statusOffsetX: 0,
            readyColor: 0x22c55e,
            cooldownColor: 0xef4444,
            label: 'DASH',
        },
        dashFrame: {
            x: 180,
            y: 356,
        },
        dashBar: {
            offsetX: 15,
            offsetY: 10,
        },
    },
    right: {
        panel: {
            x: ScreenConfig.rightPanel.x,
            y: ScreenConfig.rightPanel.y,
            width: ScreenConfig.rightPanel.width,
            height: ScreenConfig.rightPanel.height,
            bgColor: 0x1f2937,
        },
        safeMargin: {
            top: safeMargin,
            right: safeMargin,
            bottom: safeMargin,
            left: 0,
        },
        hpLabel: {
            x: lifeSlotX,
            y: safeMargin,
        },
        lifeSlot: {
            x: lifeSlotX,
            y: 100,
        },
        lifeBar: {
            offsetX: 18,
            offsetY: 12,
            gapX: 85,
            maxSlots: PlayerConfig.maxLives,
        },
        slotLabel: {
            x: 46,
            y: 232,
        },
        itemSlot: {
            offsetX: 46,
            offsetY: 285,
            size: 86,
            activeSize: 66,
            gap: 8,
            count: 3,
        },
        buffRow: {
            x: 36,
            labelOffsetY: 61,
            firstRowOffsetY: 16,
            height: 30,
            gap: 8,
            iconSize: 24,
            progressBarHeight: 8,
            progressBarWidth: 200,
            gapIconBar: 8,
            barBgColor: 0x334155,
            barBgPausedColor: 0x475569,
            barBgPausedAlpha: 0.5,
        },
        slot: {
            padding: 10,
            borderThickness: 0,
            borderColor: 0x64748b,
            bgColor: 0x334155,
            bgAlpha: 0,
            keybindGap: 4,
            keybindFontSize: 22,
            keybindColor: '#000000' as const,
            stackFontSize: 20,
            stackColor: '#ffffff' as const,
        },
    },
} as const;

export type HudLabelConfig = typeof HudConfig.label;
export type HudLeftConfig = typeof HudConfig.left;
export type HudRightConfig = typeof HudConfig.right;
