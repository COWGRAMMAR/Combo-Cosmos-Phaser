import { NukeConfig } from '../config/effect/NukeConfig';

/** Semua turunan timing nuke yang dipakai gameplay maupun feedback. */
export interface NukeTiming {
    readonly killDelayMs: number;
    readonly interruptMs: number;
    readonly totalMs: number;
    readonly immunityMs: number;
    readonly guardMs: number;
}

/** Menghitung seluruh timing nuke dari config; tidak ada angka turunan yang ditulis manual. */
export function computeNukeTiming(): NukeTiming
{
    const config = NukeConfig;
    const killDelayMs = config.fireball.durationMs;
    const interruptMs = Math.max(
        config.flash.startMs + config.flash.durationMs,
        config.shake.nuke.startMs + config.shake.nuke.durationMs
    );
    const totalMs = Math.max(
        interruptMs,
        config.ducking.startMs + config.ducking.durationMs,
        config.fireball.durationMs
    );

    return {
        killDelayMs,
        interruptMs,
        totalMs,
        immunityMs: interruptMs + config.immunity.bufferMs,
        guardMs: totalMs
    };
}
