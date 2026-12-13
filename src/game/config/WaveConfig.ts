/** Konfigurasi wave runtime (data murni). */
export const WaveConfig = {
    startWave: 1,
    intermissionMs: 5000,
    clearMs: 3000,
    tier2StartWave: 5,
    capWave: 30,
    durationSec: { start: 45, cap: 120 },
    gruntIntervalSec: {
        startMin: 0.5,
        startMax: 4.0,
        capMin: 0.1,
        capMax: 1.0
    },
    tier2IntervalSec: {
        startMin: 5.0,
        startMax: 10.0,
        capMin: 1.0,
        capMax: 3.0
    },
    /** Bobot spread Tier 2 (persen) di wave awal Tier 2 (wave 5) dan cap (wave 30). */
    tier2Spread: {
        machineGun: {
            start: { spread1: 80, spread3: 15, spread5: 5 },
            cap: { spread1: 10, spread3: 40, spread5: 50 }
        },
        missileCruiser: {
            start: { spread1: 80, spread3: 15, spread5: 5 },
            cap: { spread1: 10, spread3: 40, spread5: 50 }
        },
        sharpshooter: {
            start: { spread1: 85, spread3: 15 },
            cap: { spread1: 10, spread3: 90 }
        }
    }
} as const;
