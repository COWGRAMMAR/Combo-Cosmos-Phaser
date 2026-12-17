import { AudioKeys } from '../AssetKeys';

/**
 * Data murni untuk feedback nuke: bola api, flash, shake, audio, dan imun.
 * Folder `effect/` sengaja disiapkan supaya efek power-up lain bisa
 * menambah preset tanpa mengubah struktur config yang sudah ada.
 * Semua angka di sini satu-satunya sumber kebenaran timing nuke.
 */
export const NukeConfig = {
    fireball: {
        durationMs: 250,
        displaySize: 48,
        startScale: 0.4,
        endScale: 3.2,
        startAlpha: 0.9,
        endAlpha: 0,
        startAngle: 0,
        endAngle: 180
    },
    flash: {
        startMs: 250,
        durationMs: 650,
        color: 0xffffff,
        alpha: 1
    },
    shake: {
        nuke: {
            startMs: 250,
            durationMs: 400,
            intensity: 0.01
        }
    },
    sfx: {
        whoosh: {
            startMs: 0,
            key: AudioKeys.DeployNuke
        },
        impact: {
            startMs: 250,
            key: null
        }
    },
    ducking: {
        startMs: 0,
        durationMs: 900,
        toRatio: 0.35
    },
    immunity: {
        bufferMs: 150
    }
} as const;
