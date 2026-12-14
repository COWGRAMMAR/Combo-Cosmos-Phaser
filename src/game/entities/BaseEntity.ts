import * as Phaser from 'phaser';
import { runFixedStepsWithTimeConfig } from '../utils/fixedStep';
import type { AssetRef } from '../types/AssetRef';
import type { DamageSource } from '../types/Combat';
import type { EntityConfig } from '../types/EntityConfig';
import type { Team } from '../types/Team';
import type { IDamageable } from './IDamageable';

/** Kelas dasar entitas bertim dengan HP, damage, dan body fisika Arcade. */
export abstract class BaseEntity extends Phaser.Physics.Arcade.Sprite implements IDamageable
{
    protected _maxHp?: number;
    private _hp: number = 0;
    public moveSpeed: number;
    public readonly team: Team;
    protected invulnerableRemainingMs: number = 0;
    private _accumulatorMs: number = 0;

    /** Menyiapkan sprite, HP, tim, dan body fisika entitas. */
    constructor(scene: Phaser.Scene, x: number, y: number, asset: AssetRef, config: EntityConfig)
    {
        super(scene, x, y, asset.texture, asset.frame);

        this._maxHp = config.maxHp;
        this._hp = config.maxHp ?? 0;
        this.moveSpeed = config.moveSpeed;
        this.team = config.team;

        scene.add.existing(this);
        scene.physics.add.existing(this);

        const body = this.body as Phaser.Physics.Arcade.Body;

        if (config.bodyRadius !== undefined)
        {
            body.setCircle(
                config.bodyRadius,
                this.width / 2 - config.bodyRadius,
                this.height / 2 - config.bodyRadius
            );
        }

        this.setCollideWorldBounds(true);
    }

    /** Nilai HP saat ini. */
    get hp(): number
    {
        return this._hp;
    }

    /** Nilai HP maksimum; 0 bila entitas tidak mendefinisikannya. */
    get maxHp(): number
    {
        return this._maxHp ?? 0;
    }

    /** Rasio HP saat ini terhadap HP maksimum (0–1). */
    get hpRatio(): number
    {
        const max = this._maxHp;
        return max !== undefined && max > 0 ? this._hp / max : 0;
    }

    /** True selama HP masih di atas nol. */
    get isAlive(): boolean
    {
        return this._hp > 0;
    }

    /**
     * Mengurangi HP, memicu onDamaged(), dan memanggil onDeath(source) jika HP habis.
     * Sumber damage diteruskan supaya subclass bisa mencatat asal kematian.
     */
    public takeDamage(amount: number, source: DamageSource): void
    {
        if (!this.isAlive || amount <= 0 || this.isInvulnerable())
        {
            return;
        }

        this._hp = Math.max(0, this._hp - amount);
        this.onDamaged();

        if (this._hp <= 0)
        {
            this.onDeath(source);
        }
    }



    /** True jika sisa durasi kebal masih berjalan. */
    public isInvulnerable(): boolean
    {
        return this.invulnerableRemainingMs > 0;
    }



    /** Mengaktifkan ulang entitas di posisi baru untuk dipakai dari object pool. */
    public resetForPool(x: number, y: number, maxHp?: number): void
    {
        this.setPosition(x, y);
        if (maxHp !== undefined)
        {
            this._maxHp = maxHp;
        }
        this._hp = this._maxHp ?? 0;
        this.invulnerableRemainingMs = 0;
        this.clearTint();
        this.setActive(true);
        this.setVisible(true);

        const body = this.body as Phaser.Physics.Arcade.Body;
        body.enable = true;
        body.reset(x, y);
    }

    /** Tangkap snapshot input sekali per frame sebelum loop fixed-step; override di subclass yang butuh input. */
    protected captureFrameInput(): void {}

    /** Set ulang accumulator fixed-step agar sisa delta tidak menjadi burst setelah pause/reset. */
    public resetAccumulator(): void
    {
        this._accumulatorMs = 0;
    }

    /** Memanggil updateEntity() setiap frame setelah update dasar Phaser. */
    public preUpdate(time: number, delta: number): void
    {
        super.preUpdate(time, delta);

        this.captureFrameInput();

        this._accumulatorMs = runFixedStepsWithTimeConfig(
            this._accumulatorMs,
            delta,
            (fixedStepMs) => {
                if (this.invulnerableRemainingMs > 0)
                {
                    this.invulnerableRemainingMs = Math.max(0, this.invulnerableRemainingMs - fixedStepMs);
                }

                this.updateEntity(time, fixedStepMs);
            }
        );
    }

    /** Logika per-frame khusus subclass; dipanggil otomatis dari preUpdate(). */
    protected abstract updateEntity(time: number, delta: number): void;

    /** Hook opsional yang dijalankan setiap kali entitas menerima damage. */
    protected onDamaged(): void {}

    /**
     * Hook saat HP habis karena damage. Default langsung melepas entitas;
     * subclass bisa menambah umpan balik visual sebelum memanggil die().
     */
    protected onDeath(_source: DamageSource): void
    {
        this.die();
    }

    /** Melepas entitas tanpa efek samping visual; dipakai juga saat despawn atau reset pool. */
    public abstract die(): void;
}
