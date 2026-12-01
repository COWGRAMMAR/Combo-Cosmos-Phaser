import { EnemyTestConfig } from '../../config/EnemyTestConfig';
import type { MachineGun } from '../../entities/enemy/MachineGun';
import type { MissileCruiser } from '../../entities/enemy/MissileCruiser';
import type { Sharpshooter } from '../../entities/enemy/Sharpshooter';
import { GruntTestRunner } from './GruntTestRunner';

/**
 * Satu pintu untuk menjalankan seluruh enemy tes sesuai EnemyTestConfig.
 * GruntTestRunner tetap mengurus formasi; runner ini yang memutuskan jenis
 * mana yang boleh muncul dan memastikan keadaan lama dibersihkan.
 */
export class EnemyTestRunner
{
    private readonly grunts: GruntTestRunner;
    private readonly machineGun: MachineGun;
    private readonly sharpshooter: Sharpshooter;
    private readonly missileCruiser: MissileCruiser;

    /** Menyimpan runner Grunt dan instance enemy Tipe 2 yang akan diatur. */
    constructor(
        grunts: GruntTestRunner,
        machineGun: MachineGun,
        sharpshooter: Sharpshooter,
        missileCruiser: MissileCruiser
    )
    {
        this.grunts = grunts;
        this.machineGun = machineGun;
        this.sharpshooter = sharpshooter;
        this.missileCruiser = missileCruiser;
    }

    /** Menyiapkan ulang semua enemy sesuai config yang aktif sekarang. */
    public start(): void
    {
        if (!EnemyTestConfig.enabled)
        {
            this.grunts.reset();
            this.machineGun.die();
            this.sharpshooter.die();
            this.missileCruiser.die();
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
            this.machineGun.spawn();
        }
        else
        {
            this.machineGun.die();
        }

        if (EnemyTestConfig.enemies.sharpshooter.enabled)
        {
            this.sharpshooter.spawn();
        }
        else
        {
            this.sharpshooter.die();
        }

        if (EnemyTestConfig.enemies.missileCruiser.enabled)
        {
            this.missileCruiser.spawn();
        }
        else
        {
            this.missileCruiser.die();
        }
    }

    /** Menjalankan ulang skenario dari awal (dipakai tombol reset). */
    public restart(): void
    {
        this.start();
    }

    /** Memajukan formasi Grunt; enemy Tipe 2 mengatur dirinya sendiri lewat preUpdate. */
    public update(delta: number): void
    {
        this.grunts.update(delta);
    }
}
