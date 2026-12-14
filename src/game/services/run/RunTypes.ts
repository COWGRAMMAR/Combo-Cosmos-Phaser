import { PowerUpConfig } from '../../config/PowerUpConfig';

/** Versi skema snapshot run; versi lain ditolak tanpa migrasi. */
export const RUN_VERSION = 2;

/** ID yang sah di slot, diturunkan dari kunci batas stack di config. */
export type RunSlotId = keyof typeof PowerUpConfig.item.maxStackPerSlot;

/** Isi satu slot: jenis power-up Slotted dan jumlah stacknya. */
export interface RunSlotItem {
    /** ID stabil dari `PowerUpBuffType`, bukan index array. */
    id: RunSlotId;
    /** Jumlah tumpukan, 1 sampai batas stack ID tersebut. */
    stack: number;
}

/** Inventory berurutan tepat sejumlah slot config; slot kosong sengaja dipertahankan sebagai null. */
export type RunInventory = (RunSlotItem | null)[];

/** Snapshot sekali pakai yang ditulis pada checkpoint clear wave. */
export interface RunSnapshot {
    /** Versi skema snapshot. */
    version: number;
    /** Nomor wave BERIKUTNYA yang akan dimainkan. */
    wave: number;
    /** Skor yang sudah termasuk bonus clear wave. */
    score: number;
    /** Nyawa pemain, bukan HP. */
    lives: number;
    /** Jumlah jalur tembakan pemain (lane) saat checkpoint. */
    lanes: number;
    /** Slot inventory berurutan, termasuk slot kosong. */
    inventory: RunInventory;
}

/** Hasil pembacaan run dari storage untuk dikonsumsi UI. */
export type RunLoadResult =
    | { status: 'empty' }
    | { status: 'valid'; snapshot: RunSnapshot }
    | { status: 'invalid'; reason: string };

/** Hasil validasi snapshot mentah tanpa perbaikan atau migrasi. */
export type RunValidationResult =
    | { ok: true; snapshot: RunSnapshot }
    | { ok: false; reason: string };
