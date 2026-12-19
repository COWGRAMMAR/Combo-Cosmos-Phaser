import { ScreenConfig } from './ScreenConfig';

/** Strategi pemilihan node kosong untuk enemy Tier 2. */
export type NodeSelectionStrategy = 'nearest' | 'random' | 'left-to-right';

/** Pengaturan gerak Tier 2 yang bisa dioverride oleh EnemyManager. */
export interface Tier2MovementSettings
{
    selection: NodeSelectionStrategy;
    tier2PoolSizePerType: number;
    entrySpeed: number;
    overflowSpeed: number;
}

const playArea = ScreenConfig.playArea;
const nodeColumnLeft = playArea.width * 0.25;
const nodeColumnCenter = playArea.width * 0.5;
const nodeColumnRight = playArea.width * 0.75;
const nodeRowTop = 170;
const nodeRowBottom = 310;
const spawnEdgeMargin = 80;

/**
 * Konfigurasi gerak anchoring enemy Tier 2.
 * Semua nilai posisi diturunkan dari play area agar tetap sinkron dengan
 * `ScreenConfig`; tidak ada state runtime di file ini.
 */
export const Tier2MovementConfig = {
    /** Enam titik hinggap tetap: 2 baris × 3 kolom. */
    nodes: [
        { x: nodeColumnLeft, y: nodeRowTop },
        { x: nodeColumnCenter, y: nodeRowTop },
        { x: nodeColumnRight, y: nodeRowTop },
        { x: nodeColumnLeft, y: nodeRowBottom },
        { x: nodeColumnCenter, y: nodeRowBottom },
        { x: nodeColumnRight, y: nodeRowBottom }
    ],

    /** Jumlah node yang aktif; node di luar jumlah ini tidak dipakai. */
    activeNodeCount: 6,

    /** Strategi default saat unit meminta node kosong. */
    selection: 'nearest' as NodeSelectionStrategy,

    /** Jumlah instance yang di-prewarm untuk tiap jenis Tier 2. */
    tier2PoolSizePerType: 8,

    /** Kecepatan unit saat terbang dari atas menuju node, dalam piksel/detik. */
    entrySpeed: 50,

    /** Kecepatan unit saat tidak mendapat node (overflow), dalam piksel/detik. */
    overflowSpeed: 50,

    /** Sudut overflow dari arah bawah; 0 berarti lurus ke bawah. */
    overflowAngleDeg: 0,

    /** Jarak spawn di atas play area, dalam piksel. */
    spawnMargin: 48,

    /** Rentang X tempat unit boleh muncul. */
    spawnXRange: {
        min: spawnEdgeMargin,
        max: playArea.width - spawnEdgeMargin
    },

    /** Batas waktu node tetap berstatus booked sebelum dilepas, dalam milidetik. */
    bookingTimeoutMs: 10000,

    /** Posisi Y tempat unit overflow dihapus, dalam koordinat play area. */
    despawnY: playArea.height + 48
} as const;
