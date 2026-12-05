import * as Phaser from 'phaser';
import { DebugConfig } from './DebugConfig';
import { PowerUpConfig } from '../config/PowerUpConfig';
import { PlayerConfig } from '../config/PlayerConfig';
import type { DebugMode } from './DebugMode';
import { PowerUpType } from '../types/PowerUpType';
import type { PowerUpItem } from '../systems/power-ups/PowerUpItem';

/** Aksi gameplay yang dipanggil oleh delapan slot unit test debug. */
export interface DebugActions
{
    /** Menjatuhkan sejumlah peluru musuh untuk uji stress. */
    stress: (count: number) => void;
    /** Memutar jumlah jalur tembak pemain. */
    cycleLanes: () => void;
    /** Memulai atau mengulang skenario enemy. */
    startEnemyTest: () => void;
    /** Memberikan power-up tertentu langsung ke pemain. */
    powerUp: (kind: PowerUpType) => void;
    /** Menjalankan aksi skor ke-N (indeks 0..7) sesuai slot mode score. */
    scoreAction: (index: number) => void;
    /** Memaksa pemain mati untuk uji alur game over. */
    killPlayer: () => void;
}

/**
 * Tombol debug bertingkat: F1 menyalakan debug, lalu salah satu tombol mode
 * (`[`/`]`/`\`/`;`) langsung menampilkan panelnya. Hanya satu mode aktif;
 * menekan tombol mode lain diabaikan sampai mode saat ini dimatikan.
 * Tombol dibaca lewat Phaser sehingga otomatis mati saat scene di-pause.
 */
export class DebugTools
{
    private readonly scene: Phaser.Scene;
    private readonly actions: DebugActions;
    private readonly toggleKey: Phaser.Input.Keyboard.Key;
    private readonly modeKeys: {
        stress: Phaser.Input.Keyboard.Key;
        powerup: Phaser.Input.Keyboard.Key;
        score: Phaser.Input.Keyboard.Key;
        panel: Phaser.Input.Keyboard.Key;
    };
    private readonly unitTestKeys: Phaser.Input.Keyboard.Key[];

    /** Status debug global; F1 membalik nilai ini dan menggating semua aksi lain. */
    private debugActive: boolean = DebugConfig.enabled;

    /** Sub-mode yang sedang dipilih setelah debug aktif; `none` berarti tanpa panel. */
    private currentDebugMode: DebugMode = 'none';

    /** Layer gambar prediksi jalur item power-up; berdiri sendiri dari sistem item. */
    private readonly pathGraphics: Phaser.GameObjects.Graphics;

    /** Layer gambar hitbox pemain; terpisah dari pathGraphics supaya bisa dikelola independen. */
    private readonly hitboxGraphics: Phaser.GameObjects.Graphics;

    /** Apakah debug sedang aktif; dibaca scene untuk menggating panel. */
    public get isActive(): boolean
    {
        return this.debugActive;
    }

    /** Mode debug aktif; dibaca scene untuk memilih panel dan aksi. */
    public get mode(): DebugMode
    {
        return this.currentDebugMode;
    }

    /** Legend delapan slot untuk mode aktif; kosong bila mode `none` atau `panel`. */
    public get legend(): ReadonlyArray<string>
    {
        if (this.currentDebugMode === 'none')
        {
            return [];
        }

        return DebugConfig.unitTestLabels[this.currentDebugMode];
    }

    /** Mendaftarkan seluruh tombol debug; melempar error kalau keyboard tidak tersedia. */
    constructor(scene: Phaser.Scene, actions: DebugActions)
    {
        const keyboard = scene.input.keyboard;

        if (!keyboard)
        {
            throw new Error('Keyboard tidak tersedia untuk DebugTools');
        }

        this.scene = scene;
        this.actions = actions;
        this.toggleKey = keyboard.addKey(DebugConfig.keys.masterToggle);
        this.modeKeys = {
            stress: keyboard.addKey(DebugConfig.keys.modes.stress),
            powerup: keyboard.addKey(DebugConfig.keys.modes.powerup),
            score: keyboard.addKey(DebugConfig.keys.modes.score),
            panel: keyboard.addKey(DebugConfig.keys.modes.panel)
        };
        // Urutan slot mengikuti DebugConfig.keys.unitTest agar legend dan aksi tetap sinkron.
        this.unitTestKeys = DebugConfig.keys.unitTest.map((key) => keyboard.addKey(key));

        this.pathGraphics = scene.add.graphics();
        this.pathGraphics.setDepth(PowerUpConfig.render.itemDepth + DebugConfig.graphics.depthOffset);

        // Hitbox debug layer: di atas player (400) supaya terlihat, di bawah effect (500).
        this.hitboxGraphics = scene.add.graphics();
        this.hitboxGraphics.setDepth(450);
    }

    /** Memeriksa tombol debug sekali per frame dengan urutan F1 → mode → slot. */
    public update(): void
    {
        if (Phaser.Input.Keyboard.JustDown(this.toggleKey))
        {
            // F1: nyalakan/matikan semua debug; saat mati mode ikut di-reset.
            this.debugActive = !this.debugActive;

            if (!this.debugActive)
            {
                this.currentDebugMode = 'none';
            }

            return;
        }

        if (!this.debugActive)
        {
            return;
        }

        // Bacaan JustDown terjadi untuk keempat tombol agar flag tidak tertinggal di frame berikutnya.
        const stressDown = Phaser.Input.Keyboard.JustDown(this.modeKeys.stress);
        const powerupDown = Phaser.Input.Keyboard.JustDown(this.modeKeys.powerup);
        const scoreDown = Phaser.Input.Keyboard.JustDown(this.modeKeys.score);
        const panelDown = Phaser.Input.Keyboard.JustDown(this.modeKeys.panel);

        let pressedMode: DebugMode | null = null;

        // Prioritas urutan stress → powerup → score → panel bila dua tombol bersamaan.
        if (stressDown)
        {
            pressedMode = 'stress';
        }
        else if (powerupDown)
        {
            pressedMode = 'powerup';
        }
        else if (scoreDown)
        {
            pressedMode = 'score';
        }
        else if (panelDown)
        {
            pressedMode = 'panel';
        }

        if (pressedMode !== null)
        {
            // Tombol yang sama mematikan mode; tombol lain diabaikan sampai mode kembali `none`.
            if (pressedMode === this.currentDebugMode)
            {
                this.currentDebugMode = 'none';
            }
            else if (this.currentDebugMode === 'none')
            {
                this.currentDebugMode = pressedMode;
            }
        }

        for (let i = 0; i < this.unitTestKeys.length; i++)
        {
            if (Phaser.Input.Keyboard.JustDown(this.unitTestKeys[i]))
            {
                // Makna tombol ditentukan mode aktif, bukan tombolnya sendiri.
                this.runUnitTest(i);
            }
        }

        // Selalu render hitbox saat debug aktif (visual permanen untuk kalibrasi).
        this.renderHitbox();
    }

    /** Gambar lingkaran hitbox pemain dari config; dipanggil tiap frame saat debug aktif. */
    private renderHitbox(): void
    {
        this.hitboxGraphics.clear();

        // Warna: hijau greenscreen (kontras dengan player merah), style outline.
        this.hitboxGraphics.lineStyle(2, 0x00ff00, 0.8);
        this.hitboxGraphics.strokeCircle(0, 0, PlayerConfig.hitRadius);
    }

    /** Menyetel posisi hitbox graphics mengikuti pemain. */
    public setHitboxPosition(x: number, y: number): void
    {
        this.hitboxGraphics.setPosition(x, y);
    }

    /**
     * Menggambar visual debug item power-up: kotak zona spawn, ring jarak spawn player,
     * prediksi jalur tiap item, dan garis arah untuk pola straight.
     * layer dibersihkan lebih dulu lalu dibatalkan bila mode power-up tidak aktif.
     */
    public renderPowerUpPaths (
        items: ReadonlyArray<PowerUpItem>,
        enabled: boolean,
        zone: { x: number; y: number; width: number; height: number } | null,
        playerPos: { x: number; y: number }
    ): void
    {
        this.pathGraphics.clear();

        if (!this.debugActive || this.currentDebugMode !== 'powerup' || !enabled)
        {
            return;
        }

        this.renderSpawnZone(zone);
        this.renderPlayerSpawnRing(playerPos);
        this.renderItemPaths(items);
    }

    /** Menjalankan aksi unit test ke-N sesuai mode aktif. */
    private runUnitTest (index: number): void
    {
        switch (this.currentDebugMode)
        {
            case 'stress':
                if (index === 0)
                {
                    this.actions.startEnemyTest();
                }
                else if (index === 1)
                {
                    this.actions.stress(DebugConfig.stress.light);
                }
                else if (index === 2)
                {
                    this.actions.stress(DebugConfig.stress.heavy);
                }
                else if (index === 3)
                {
                    this.actions.cycleLanes();
                }
                else if (index === 4)
                {
                    this.actions.killPlayer();
                }
                break;

            case 'powerup': {
                const kind = DebugConfig.keys.powerUps[index];

                if (kind !== undefined)
                {
                    this.actions.powerUp(kind);
                }
                break;
            }

            case 'score':
                this.actions.scoreAction(index);
                break;

            default:
                break;
        }
    }

    /** Gambar kotak zona spawn beserta titik pusatnya. */
    private renderSpawnZone (zone: { x: number; y: number; width: number; height: number } | null): void
    {
        if (!zone)
        {
            return;
        }

        this.pathGraphics.lineStyle(
            DebugConfig.graphics.lineWidth,
            DebugConfig.graphics.spawnZone.color,
            DebugConfig.graphics.spawnZone.alpha
        );
        this.pathGraphics.strokeRect(
            zone.x - zone.width / 2,
            zone.y - zone.height / 2,
            zone.width,
            zone.height
        );

        this.pathGraphics.fillStyle(
            DebugConfig.graphics.spawnZone.color,
            DebugConfig.graphics.spawnZone.alpha
        );
        this.pathGraphics.fillCircle(zone.x, zone.y, DebugConfig.graphics.spawnZone.centerRadius);
    }

    /** Gambar ring jarak minimum spawn di sekitar posisi player. */
    private renderPlayerSpawnRing (playerPos: { x: number; y: number }): void
    {
        this.pathGraphics.lineStyle(
            DebugConfig.graphics.lineWidth,
            DebugConfig.graphics.playerRing.color,
            DebugConfig.graphics.playerRing.alpha
        );
        this.pathGraphics.strokeCircle(
            playerPos.x,
            playerPos.y,
            PowerUpConfig.spawn.minPlayerSpawnDistance
        );
    }

    /** Gambar titik prediksi lintasan tiap item lalu garis arahnya bila straight. */
    private renderItemPaths (items: ReadonlyArray<PowerUpItem>): void
    {
        const durationMs = DebugConfig.graphics.path.durationMs;
        const stepMs = DebugConfig.graphics.path.stepMs;

        for (const item of items)
        {
            // Warna titik mengikuti warna isi item agar jalur tiap jenis mudah dibedakan.
            this.pathGraphics.fillStyle(item.fillColor, DebugConfig.graphics.path.alpha);

            for (let ageMs = 0; ageMs <= durationMs; ageMs += stepMs)
            {
                const position = item.predict(ageMs);
                this.pathGraphics.fillCircle(
                    position.x,
                    position.y,
                    DebugConfig.graphics.path.dotRadius
                );
            }

            this.renderStraightDirection(item);
        }
    }

    /** Garis pendek dari posisi item mengikuti sudut diagonal pola straight. */
    private renderStraightDirection (item: PowerUpItem): void
    {
        // Pola sine/infinity tidak punya sudut arah, jadi tidak digambar.
        if (item.getMovementId() !== 'straight')
        {
            return;
        }

        const rad = Phaser.Math.DegToRad(item.getDirectionAngleDeg());
        const length = DebugConfig.graphics.direction.length;

        this.pathGraphics.lineStyle(
            DebugConfig.graphics.lineWidth,
            item.fillColor,
            DebugConfig.graphics.direction.alpha
        );
        this.pathGraphics.lineBetween(
            item.x,
            item.y,
            item.x + Math.sin(rad) * length,
            item.y + Math.cos(rad) * length
        );
    }

    /** Melepas seluruh tombol debug dari keyboard saat scene berhenti. */
    public destroy(): void
    {
        this.pathGraphics.destroy();
        this.hitboxGraphics.destroy();

        const keyboard = this.scene.input.keyboard;

        if (!keyboard)
        {
            return;
        }

        keyboard.removeKey(this.toggleKey);
        keyboard.removeKey(this.modeKeys.stress);
        keyboard.removeKey(this.modeKeys.powerup);
        keyboard.removeKey(this.modeKeys.score);
        keyboard.removeKey(this.modeKeys.panel);

        for (let i = 0; i < this.unitTestKeys.length; i++)
        {
            keyboard.removeKey(this.unitTestKeys[i]);
        }
    }
}
