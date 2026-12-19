import * as Phaser from 'phaser';
import type { AudioKey } from '../config/AssetKeys';
import { AssetKeys } from '../config/AssetKeys';
import { NukeConfig } from '../config/effect/NukeConfig';
import { DepthConfig } from '../config/DepthConfig';
import { GameEvents } from '../config/GameEvents';
import { ScreenConfig } from '../config/ScreenConfig';
import { SoundManager } from './SoundManager';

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

    /** Sisa ducking dalam milidetik. */
    private duckingRemainingMs: number = 0;

    /** Status apakah ducking nuke sedang aktif agar restore berjalan sekali saja. */
    private isDucking: boolean = false;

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

    /** Memasang pengali ducking melalui SoundManager (dipertahankan bila pemanggil masih memakai null). */
    public setMusicSound (_sound: { volume: number } | null): void
    {
        // Ducking kini dikelola SoundManager.setNukeDuck agar sinkron dengan slider Music Volume.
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

    /** Memainkan SFX lewat SoundManager agar mengikuti volume SFX dan throttle. */
    private playSfx (key: AudioKey | null): void
    {
        if (!key)
        {
            return;
        }

        SoundManager.getInstance().playSfx(key);
    }

    /** Menurunkan volume BGM sementara lewat SoundManager saat nuke berjalan. */
    private startDucking (): void
    {
        if (NukeConfig.ducking.durationMs <= 0)
        {
            return;
        }

        this.isDucking = true;
        this.duckingRemainingMs = NukeConfig.ducking.startMs + NukeConfig.ducking.durationMs;
        SoundManager.getInstance().setNukeDuck(NukeConfig.ducking.toRatio);
    }

    /** Mengembalikan volume BGM ke rasio normal setelah ducking nuke selesai. */
    private restoreDucking (): void
    {
        if (!this.isDucking)
        {
            return;
        }

        this.isDucking = false;
        this.duckingRemainingMs = 0;
        SoundManager.getInstance().setNukeDuck(1);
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
