import type { GruntAimMode } from '../GruntConfig';

/** Parameter preset spawn Grunt (data murni, tanpa import ke systems). */
export interface GruntSpawnPresetParams
{
    maxHP?: number;
    moveSpeed?: number;
    aimMode?: GruntAimMode;
    fireInterval?: number;
    bulletSpeed?: number;
    spawnX?: number;
    formasi?: 'single' | 'wall' | 'stream';
    count?: number;
    spacing?: number;
    streamDelayMs?: number;
    moveAngleDeg?: number;
}

/** Paket spawn Grunt untuk dipakai SpawnManager/WaveManager. */
export interface GruntSpawnPreset
{
    kind: 'grunt';
    weight: number;
    params: GruntSpawnPresetParams;
}

/** Preset spawn Grunt (fixed, semua wave). */
export const GRUNT_SPAWN_PRESETS: GruntSpawnPreset[] = [
    // single (75%)
    { kind: 'grunt', weight: 18, params: { aimMode: 'down',     moveSpeed: 90,  formasi: 'single' } },
    { kind: 'grunt', weight: 18, params: { aimMode: 'down',     moveSpeed: 140, formasi: 'single' } },
    { kind: 'grunt', weight: 18, params: { aimMode: 'down',     moveSpeed: 220, formasi: 'single' } },
    { kind: 'grunt', weight: 18, params: { aimMode: 'targeted', moveSpeed: 90,  formasi: 'single' } },
    { kind: 'grunt', weight: 18, params: { aimMode: 'targeted', moveSpeed: 140, formasi: 'single' } },
    { kind: 'grunt', weight: 18, params: { aimMode: 'targeted', moveSpeed: 220, formasi: 'single' } },

    // wall count 3 (8.33%)
    { kind: 'grunt', weight: 2, params: { aimMode: 'down',     moveSpeed: 90,  formasi: 'wall', count: 3 } },
    { kind: 'grunt', weight: 2, params: { aimMode: 'down',     moveSpeed: 140, formasi: 'wall', count: 3 } },
    { kind: 'grunt', weight: 2, params: { aimMode: 'down',     moveSpeed: 220, formasi: 'wall', count: 3 } },
    { kind: 'grunt', weight: 2, params: { aimMode: 'targeted', moveSpeed: 90,  formasi: 'wall', count: 3 } },
    { kind: 'grunt', weight: 2, params: { aimMode: 'targeted', moveSpeed: 140, formasi: 'wall', count: 3 } },
    { kind: 'grunt', weight: 2, params: { aimMode: 'targeted', moveSpeed: 220, formasi: 'wall', count: 3 } },

    // wall count 5 (4.17%)
    { kind: 'grunt', weight: 1, params: { aimMode: 'down',     moveSpeed: 90,  formasi: 'wall', count: 5 } },
    { kind: 'grunt', weight: 1, params: { aimMode: 'down',     moveSpeed: 140, formasi: 'wall', count: 5 } },
    { kind: 'grunt', weight: 1, params: { aimMode: 'down',     moveSpeed: 220, formasi: 'wall', count: 5 } },
    { kind: 'grunt', weight: 1, params: { aimMode: 'targeted', moveSpeed: 90,  formasi: 'wall', count: 5 } },
    { kind: 'grunt', weight: 1, params: { aimMode: 'targeted', moveSpeed: 140, formasi: 'wall', count: 5 } },
    { kind: 'grunt', weight: 1, params: { aimMode: 'targeted', moveSpeed: 220, formasi: 'wall', count: 5 } },

    // stream count 3 (8.33%)
    { kind: 'grunt', weight: 2, params: { aimMode: 'down',     moveSpeed: 90,  formasi: 'stream', count: 3 } },
    { kind: 'grunt', weight: 2, params: { aimMode: 'down',     moveSpeed: 140, formasi: 'stream', count: 3 } },
    { kind: 'grunt', weight: 2, params: { aimMode: 'down',     moveSpeed: 220, formasi: 'stream', count: 3 } },
    { kind: 'grunt', weight: 2, params: { aimMode: 'targeted', moveSpeed: 90,  formasi: 'stream', count: 3 } },
    { kind: 'grunt', weight: 2, params: { aimMode: 'targeted', moveSpeed: 140, formasi: 'stream', count: 3 } },
    { kind: 'grunt', weight: 2, params: { aimMode: 'targeted', moveSpeed: 220, formasi: 'stream', count: 3 } },

    // stream count 5 (4.17%)
    { kind: 'grunt', weight: 1, params: { aimMode: 'down',     moveSpeed: 90,  formasi: 'stream', count: 5 } },
    { kind: 'grunt', weight: 1, params: { aimMode: 'down',     moveSpeed: 140, formasi: 'stream', count: 5 } },
    { kind: 'grunt', weight: 1, params: { aimMode: 'down',     moveSpeed: 220, formasi: 'stream', count: 5 } },
    { kind: 'grunt', weight: 1, params: { aimMode: 'targeted', moveSpeed: 90,  formasi: 'stream', count: 5 } },
    { kind: 'grunt', weight: 1, params: { aimMode: 'targeted', moveSpeed: 140, formasi: 'stream', count: 5 } },
    { kind: 'grunt', weight: 1, params: { aimMode: 'targeted', moveSpeed: 220, formasi: 'stream', count: 5 } }
];
