import * as Phaser from 'phaser';
import { DebugConfig } from './DebugConfig';
import { PowerUpType } from '../types/PowerUpType';

/**
 * Panel debug untuk mode power-up.
 * Hanya menampilkan power-up terakhir yang dipicu; header dan legend ada di DebugOverlay.
 * Aksi aslinya tetap dijalankan Game lewat callback DebugTools.
 */
export class PowerUpDebugPanel
{
    private readonly graphics: Phaser.GameObjects.Graphics;
    private readonly text: Phaser.GameObjects.Text;
    private lastApplied: string = '-';
    private visible: boolean = false;
    private debugActive: boolean = false;

    /** Membuat panel power-up yang menampilkan power-up terakhir. */
    constructor(scene: Phaser.Scene)
    {
        this.graphics = scene.add.graphics();
        this.graphics.setDepth(1000);

        this.text = scene.add.text(16, 16, '', {
            fontFamily: 'monospace',
            fontSize: '14px',
            color: '#ffffff',
            lineSpacing: 4
        });
        this.text.setDepth(1001);
        this.text.setScrollFactor(0);

        this.applyVisibility();
        this.updateText();
    }

    /** Menyamakan status panel dengan state debug dan mode aktif dari DebugTools. */
    public setState(debugActive: boolean, visible: boolean): void
    {
        const changed = this.debugActive !== debugActive || this.visible !== visible;

        this.debugActive = debugActive;
        this.visible = visible;

        if (changed)
        {
            this.applyVisibility();
            this.updateText();
        }
    }

    /** Mencatat jenis power-up terakhir yang diaktifkan lewat slot debug. */
    public setLastApplied(kind: PowerUpType): void
    {
        const index = DebugConfig.keys.powerUps.indexOf(kind);
        this.lastApplied = DebugConfig.unitTestLabels.powerup[index] ?? String(kind);
        this.updateText();
    }

    /** Melepas objek grafis panel saat scene berhenti. */
    public destroy(): void
    {
        this.graphics.destroy();
        this.text.destroy();
    }

    /** Mencocokkan visibilitas graphics/text dengan status panel dan master debug. */
    private applyVisibility(): void
    {
        const shouldShow = this.visible && this.debugActive;
        this.graphics.setVisible(shouldShow);
        this.text.setVisible(shouldShow);
    }

    /** Menyusun ulang teks panel hanya dari power-up terakhir. */
    private updateText(): void
    {
        this.text.setText(`Terakhir: ${this.lastApplied}`);

        this.graphics.clear();

        if (this.visible && this.debugActive)
        {
            const bounds = this.text.getBounds();
            this.graphics.fillStyle(0x000000, 0.7);
            this.graphics.fillRoundedRect(
                bounds.x - 8,
                bounds.y - 8,
                bounds.width + 16,
                bounds.height + 16,
                6
            );
        }
    }
}
