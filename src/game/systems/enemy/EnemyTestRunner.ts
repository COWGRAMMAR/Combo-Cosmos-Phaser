import { EnemyTestConfig } from '../../config/EnemyTestConfig';
import { GruntTestRunner } from './GruntTestRunner';
import type { Tier2SpawnManager } from './Tier2SpawnManager';

/**
 * Satu pintu untuk menjalankan seluruh enemy tes sesuai EnemyTestConfig.
 * GruntTestRunner tetap mengurus formasi; runner ini yang memutuskan jenis
 * mana yang boleh muncul otomatis dan memastikan keadaan lama dibersihkan.
 *
 * Tier 2 sekarang dipegang oleh Tier2SpawnManager: spawn normal lewat hotkey,
 * sedangkan flag `enabled` hanya dipakai kalau ingin auto-spawn saat reset.
 */
export class EnemyTestRunner
{
    private readonly grunts: GruntTestRunner;
    private readonly tier2: Tier2SpawnManager;

    /** Menyimpan runner Grunt dan manager pool Tier 2 yang akan diatur. */
    constructor(grunts: GruntTestRunner, tier2: Tier2SpawnManager)
    {
        this.grunts = grunts;
        this.tier2 = tier2;
    }

    /** Menyiapkan ulang semua enemy sesuai config yang aktif sekarang. */
    public start(): void
    {
        // Reset selalu membersihkan Tier 2 dan node, termasuk yang lahir dari hotkey.
        this.tier2.reset();

        if (!EnemyTestConfig.enabled)
        {
            this.grunts.reset();
            return;
        }

        if (EnemyTestConfig.enemies.grunt.enabled)
        {
            this.grunts.start();
        }
        else
        {
            this.grunts.reset();
        }

        if (EnemyTestConfig.enemies.machineGun.enabled)
        {
            this.tier2.spawn('machineGun');
        }

        if (EnemyTestConfig.enemies.sharpshooter.enabled)
        {
            this.tier2.spawn('sharpshooter');
        }

        if (EnemyTestConfig.enemies.missileCruiser.enabled)
        {
            this.tier2.spawn('missileCruiser');
        }
    }

    /** Menjalankan ulang skenario dari awal (dipakai tombol reset). */
    public restart(): void
    {
        this.start();
    }

    /** Memajukan formasi Grunt dan timeout node Tier 2. */
    public update(delta: number): void
    {
        this.grunts.update(delta);
        this.tier2.update(delta);
    }
}
