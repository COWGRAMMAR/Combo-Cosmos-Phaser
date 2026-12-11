import * as Phaser from 'phaser';
import { AssetKeys } from '../config/AssetKeys';
import { NukeConfig } from '../config/effect/NukeConfig';
import { DepthConfig } from '../config/DepthConfig';
import { GameEvents } from '../config/GameEvents';
import { ScreenConfig } from '../config/ScreenConfig';

/**
 * Feedback visual/audio untuk nuke.
 * Hanya mendengar NUKE_STARTED dan NUKE_IMPACT serta mengelola tampilan,
 * shake, dan ducking; tidak menyentuh logika gameplay atau skor.
 */
export class NukeFeedback
{
    private readonly scene: Phaser.Scene;

    private readonly fireball: Phaser.GameObjects.Image;

    private readonly fireballBaseScale: number;

    private readonly flash: Phaser.GameObjects.Rectangle;

    private fireballTween?: Phaser.Tweens.Tween;

    private flashTween?: Phaser.Tweens.Tween;

    /** Sisa shake yang dihitung manual supaya selaras dengan jam simulasi. */
    private shakeRemainingMs: number = 0;

    /** Sisa ducking; nol berarti volume sudah dikembalikan. */
    private duckingRemainingMs: number = 0;

    private duckedPreviousVolume: number = 1;

    /** Hook BGM; null saat ini karena repo belum punya aset audio. */
    private musicSound: { volume: number } | null = null;

    /** Handler event disimpan supaya bisa dilepas saat destroy. */
    private readonly onNukeStarted = (): void => this.playStarted();

    /** Handler event impact disimpan supaya bisa dilepas saat destroy. */
    private readonly onNukeImpact = (): void => this.playImpact();

    /** Membuat objek feedback dan memasang listener event nuke. */
    constructor (scene: Phaser.Scene)
    {
        this.scene = scene;

        const playArea = ScreenConfig.playArea;
        const fireball = NukeConfig.fireball;
        const flash = NukeConfig.flash;

        this.fireball = scene.add.image(
            playArea.centerX,
            playArea.centerY,
            AssetKeys.FireballNuke
        )
            .setDepth(DepthConfig.nukeFireball)
            .setVisible(false);

        this.fireballBaseScale = fireball.displaySize / this.fireball.width;
        this.fireball
            .setScale(this.fireballBaseScale * fireball.startScale)
            .setAlpha(fireball.startAlpha);

        // Flash di world coordinates (sama dengan play area local), ukuran lebih besar
        // dari play area supaya camera shake tidak membuka tepi putih.
        // setScrollFactor(0) DIBUANG agar posisi mengikuti world, bukan screen.
        const flashSize = Math.max(playArea.width, playArea.height) * 1.5; // ~1590, menutupi shake 1%
        this.flash = scene.add.rectangle(
            playArea.centerX,
            playArea.centerY,
            flashSize,
            flashSize,
            flash.color
        )
            .setDepth(DepthConfig.nukeFlash)
            .setAlpha(0)
            .setVisible(false);

        scene.events.on(GameEvents.NUKE_STARTED, this.onNukeStarted);
        scene.events.on(GameEvents.NUKE_IMPACT, this.onNukeImpact);
    }

    /** Memasang sound BGM untuk ducking; null berarti tidak ada audio. */
    public setMusicSound (sound: { volume: number } | null): void
    {
        this.musicSound = sound;
    }

    /** Memajukan sisa shake dan ducking memakai delta fixed-step. */
    public update (delta: number): void
    {
        if (this.shakeRemainingMs > 0)
        {
            this.shakeRemainingMs = Math.max(0, this.shakeRemainingMs - delta);
        }

        if (this.duckingRemainingMs > 0)
        {
            this.duckingRemainingMs = Math.max(0, this.duckingRemainingMs - delta);

            if (this.duckingRemainingMs === 0)
            {
                this.restoreDucking();
            }
        }
    }

    /** Menghentikan shake saat scene dijeda supaya tidak berjalan di latar. */
    public onPause (): void
    {
        const camera = this.scene.cameras?.main;
        camera?.shakeEffect?.reset();
    }

    /** Melanjutkan shake dari sisa durasi saat scene aktif lagi. */
    public onResume (): void
    {
        if (this.shakeRemainingMs <= 0)
        {
            return;
        }

        const camera = this.scene.cameras?.main;
        if (!camera)
        {
            return;
        }

        const shake = NukeConfig.shake.nuke;
        camera.shake(this.shakeRemainingMs, shake.intensity, true);
    }

    /** Membersihkan efek yang berjalan tanpa melepas listener event. */
    public reset (): void
    {
        this.clearVisualTweens();
        this.fireball.setVisible(false);
        this.flash.setVisible(false);
        this.shakeRemainingMs = 0;

        const camera = this.scene.cameras?.main;
        camera?.shakeEffect?.reset();

        this.restoreDucking();
    }

    /** Melepas listener dan menghancurkan objek feedback saat scene berhenti. */
    public destroy (): void
    {
        this.reset();
        this.scene.events.off(GameEvents.NUKE_STARTED, this.onNukeStarted);
        this.scene.events.off(GameEvents.NUKE_IMPACT, this.onNukeImpact);
        this.fireball.destroy();
        this.flash.destroy();
    }

    /** Memulai bola api, whoosh, dan ducking ketika nuke ditekan. */
    private playStarted (): void
    {
        this.clearVisualTweens();

        const fireball = NukeConfig.fireball;
        const startScale = this.fireballBaseScale * fireball.startScale;
        const endScale = this.fireballBaseScale * fireball.endScale;
        this.fireball
            .setVisible(true)
            .setScale(startScale)
            .setAlpha(fireball.startAlpha)
            .setAngle(fireball.startAngle);

        this.fireballTween = this.scene.tweens.add({
            targets: this.fireball,
            scaleX: endScale,
            scaleY: endScale,
            alpha: fireball.endAlpha,
            angle: fireball.endAngle,
            duration: fireball.durationMs,
            onComplete: () => this.fireball.setVisible(false)
        });

        this.playSfx(NukeConfig.sfx.whoosh.key);
        this.startDucking();
    }

    /** Menampilkan flash sekali, menggoyang kamera, dan memainkan dentuman. */
    private playImpact (): void
    {
        const flash = NukeConfig.flash;
        this.flash.setVisible(true).setAlpha(flash.alpha);

        this.flashTween = this.scene.tweens.add({
            targets: this.flash,
            alpha: 0,
            duration: flash.durationMs,
            onComplete: () => this.flash.setVisible(false)
        });

        const shake = NukeConfig.shake.nuke;
        this.shakeRemainingMs = shake.durationMs;
        this.scene.cameras.main.shake(shake.durationMs, shake.intensity, true);

        this.playSfx(NukeConfig.sfx.impact.key);
    }

    /** Memainkan SFX hanya bila asetnya ada; tanpa aset tidak terjadi apa-apa. */
    private playSfx (key: string | null): void
    {
        if (!key || !this.scene.cache.audio.exists(key))
        {
            return;
        }

        this.scene.sound.play(key);
    }

    /** Menurunkan volume BGM bila hook sound sudah dipasang. */
    private startDucking (): void
    {
        const sound = this.musicSound;

        if (!sound || NukeConfig.ducking.durationMs <= 0)
        {
            return;
        }

        this.duckedPreviousVolume = sound.volume;
        sound.volume = this.duckedPreviousVolume * NukeConfig.ducking.toRatio;
        this.duckingRemainingMs = NukeConfig.ducking.startMs + NukeConfig.ducking.durationMs;
    }

    /** Mengembalikan volume BGM ke nilai sebelum ducking, sekali saja. */
    private restoreDucking (): void
    {
        if (this.duckingRemainingMs <= 0)
        {
            return;
        }

        this.duckingRemainingMs = 0;

        if (this.musicSound)
        {
            this.musicSound.volume = this.duckedPreviousVolume;
        }
    }

    /** Menghentikan tween visual yang masih berjalan. */
    private clearVisualTweens (): void
    {
        this.fireballTween?.stop();
        this.flashTween?.stop();
        this.fireballTween = undefined;
        this.flashTween = undefined;
    }
}
