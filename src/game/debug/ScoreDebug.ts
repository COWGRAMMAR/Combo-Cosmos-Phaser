import * as Phaser from 'phaser';
import { ScoreSystem } from '../systems/ScoreSystem';

/** Aksi debug untuk sistem skor. */
export interface ScoreDebugActions
{
    /** Simulasikan kill common/elite/boss dengan source bullet. */
    simulateKill: (tier: 'common' | 'elite' | 'boss') => void;
    /** Simulasikan kill laser atau ram. */
    simulateKillBySource: (source: 'laser' | 'ram') => void;
    /** Simulasikan graze. */
    simulateGraze: () => void;
    /** Simulasikan batch nuke dengan N kill common. */
    simulateNukeBatch: (count: number) => void;
}

/**
 * Panel debug untuk sistem skor.
 * Panel tidak memiliki tombol sendiri: tombol berasal dari DebugTools dan
 * diteruskan lewat `runAction`, sehingga semua mode memakai delapan slot yang sama.
 */
export class ScoreDebug
{
    private readonly scoreSystem: ScoreSystem;
    private readonly graphics: Phaser.GameObjects.Graphics;
    private readonly text: Phaser.GameObjects.Text;
    private readonly actions: ScoreDebugActions;
    private visible: boolean = false;
    private debugActive: boolean = false;

    /** Membuat panel skor; state awalnya tersembunyi sampai mode `score` aktif. */
    constructor(scene: Phaser.Scene, scoreSystem: ScoreSystem)
    {
        this.scoreSystem = scoreSystem;
        this.actions = {
            simulateKill: (tier) => this.scoreSystem.registerKill(tier, 'bullet'),
            simulateKillBySource: (source) => this.scoreSystem.registerKill('common', source),
            simulateGraze: () => this.scoreSystem.addGraze(),
            simulateNukeBatch: (count) => {
                this.scoreSystem.beginBatch();

                for (let i = 0; i < count; i++)
                {
                    this.scoreSystem.registerKill('common', 'nuke');
                }

                this.scoreSystem.endBatch();
            }
        };

        // Graphics untuk background overlay.
        this.graphics = scene.add.graphics();
        this.graphics.setDepth(1000);

        // Teks panel mode skor; header dan legend digambar DebugOverlay.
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

    /** Menjalankan aksi skor untuk indeks slot 0..7 saat panel dan debug aktif. */
    public runAction(index: number): void
    {
        if (!this.debugActive || !this.visible)
        {
            return;
        }

        switch (index)
        {
            case 0: this.actions.simulateKill('common'); break;
            case 1: this.actions.simulateKill('elite'); break;
            case 2: this.actions.simulateKill('boss'); break;
            case 3: this.actions.simulateKillBySource('laser'); break;
            case 4: this.actions.simulateKillBySource('ram'); break;
            case 5: this.actions.simulateGraze(); break;
            case 6: this.actions.simulateNukeBatch(10); break;
            case 7: this.actions.simulateNukeBatch(60); break;
            default: break;
        }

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

    /** Menyusun ulang teks panel dari state skor terkini. */
    private updateText(): void
    {
        const score = this.scoreSystem;
        const timerSec = (score.comboTimerRatio * 2).toFixed(1); // timerMs default 2000

        this.text.setText([
            `Score: ${score.score}`,
            `Combo: ${score.combo} (x${(score.multiplier / 100).toFixed(1)})`,
            `Timer: ${timerSec}s`,
            `Batch: ${score.isBatchActive ? 'ACTIVE' : 'off'}`
        ].join('\n'));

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
