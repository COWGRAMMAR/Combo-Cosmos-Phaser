import { PlayerConfig } from '../../config/PlayerConfig';
import { PowerUpConfig } from '../../config/PowerUpConfig';
import { RUN_VERSION, type RunInventory, type RunSlotId, type RunSlotItem, type RunValidationResult } from './RunTypes';

/** ID Slotted yang sah, diambil dari config supaya daftar tidak diduplikat. */
const SLOT_IDS: readonly string[] = Object.keys(PowerUpConfig.item.maxStackPerSlot);

/** Membungkus objek biasa menjadi catatan; array, null, dan bukan objek ditolak. */
function asRecord(raw: unknown): Record<string, unknown> | null
{
    if (typeof raw === 'object' && raw !== null && !Array.isArray(raw))
    {
        return raw as Record<string, unknown>;
    }

    return null;
}

/** Memeriksa bilangan bulat dalam rentang inklusif; NaN dan Infinity otomatis gugur. */
function isIntegerBetween(value: unknown, min: number, max: number): value is number
{
    return typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max;
}

/** Memvalidasi satu slot; field asing dibuang dan slot kosong dipertahankan. */
function validateSlot(raw: unknown, index: number): { ok: true; slot: RunSlotItem | null } | { ok: false; reason: string }
{
    if (raw === null)
    {
        return { ok: true, slot: null };
    }

    const record = asRecord(raw);

    if (record === null)
    {
        return { ok: false, reason: `Slot ${index} bukan objek atau null.` };
    }

    if (typeof record.id !== 'string' || !SLOT_IDS.includes(record.id))
    {
        return { ok: false, reason: `Slot ${index} memuat ID tidak sah: ${String(record.id)}.` };
    }

    const id = record.id as RunSlotId;
    const limit = PowerUpConfig.item.maxStackPerSlot[id];

    if (!isIntegerBetween(record.stack, 1, limit))
    {
        return { ok: false, reason: `Slot ${index} stack ${String(record.stack)} di luar 1..${limit}.` };
    }

    return { ok: true, slot: { id, stack: record.stack } };
}

/** Memvalidasi snapshot run secara ketat; field asing dibuang, tanpa repair maupun migrasi. */
export function validateRunSnapshot(raw: unknown): RunValidationResult
{
    const record = asRecord(raw);

    if (record === null)
    {
        return { ok: false, reason: 'Snapshot run bukan objek.' };
    }

    if (record.version !== RUN_VERSION)
    {
        return { ok: false, reason: `Versi run tidak dikenal: ${String(record.version)}.` };
    }

    const wave = record.wave;
    const score = record.score;
    const lives = record.lives;
    const lanes = record.lanes;

    if (!isIntegerBetween(wave, 1, Infinity))
    {
        return { ok: false, reason: `Wave tidak valid: ${String(wave)}.` };
    }

    if (!isIntegerBetween(score, 0, Infinity))
    {
        return { ok: false, reason: `Skor tidak valid: ${String(score)}.` };
    }

    if (!isIntegerBetween(lives, 1, PlayerConfig.maxLives))
    {
        return { ok: false, reason: `Nyawa tidak valid: ${String(lives)}.` };
    }

    if (!isIntegerBetween(lanes, 1, PlayerConfig.weapon.maxLanes))
    {
        return { ok: false, reason: `Lane tidak valid: ${String(lanes)}.` };
    }

    if (!Array.isArray(record.inventory))
    {
        return { ok: false, reason: 'Inventory bukan array.' };
    }

    const slotCount = PowerUpConfig.item.slotCount;

    if (record.inventory.length !== slotCount)
    {
        return { ok: false, reason: `Jumlah slot ${record.inventory.length}, seharusnya ${slotCount}.` };
    }

    const inventory: RunInventory = [];

    for (let index = 0; index < record.inventory.length; index++)
    {
        const result = validateSlot(record.inventory[index], index);

        if (!result.ok)
        {
            return { ok: false, reason: result.reason };
        }

        inventory.push(result.slot);
    }

    return {
        ok: true,
        snapshot: {
            version: RUN_VERSION,
            wave,
            score,
            lives,
            lanes,
            inventory
        }
    };
}
