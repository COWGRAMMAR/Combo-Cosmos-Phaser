import * as Phaser from 'phaser';
import { HudConfig } from '../config/HudConfig';
import { AssetKeys } from '../config/AssetKeys';
import { AssetManager } from '../systems/AssetManager';
import { HudDataProvider } from '../systems/HudDataProvider';
import { TranslatedText } from './TranslatedText';

export class HudLeftPanel extends Phaser.GameObjects.Container
{
    private readonly provider: HudDataProvider;
    private readonly scoreValue: Phaser.GameObjects.Text;
    private readonly comboValue: Phaser.GameObjects.Text;
    private readonly comboBarBg: Phaser.GameObjects.Graphics;
    private readonly comboBarFill: Phaser.GameObjects.Graphics;
    private readonly multiplierValue: Phaser.GameObjects.Text;
    private readonly dashStatus: TranslatedText;
    private readonly dashBar: Phaser.GameObjects.Image;
    private readonly dashBarMaxWidth: number;

    constructor(
        scene: Phaser.Scene,
        provider: HudDataProvider,
        x: number,
        y: number,
        width: number,
        height: number
    )
    {
        super(scene, x, y);
        this.provider = provider;

        const left = HudConfig.left;
        const label = HudConfig.label;
        const textStyle = {
            fontFamily: label.fontFamily,
            fontSize: left.labelFontSize,
            color: label.color,
            wordWrap: { width: left.textWrapWidth }
        };
        const valueStyle = {
            fontFamily: label.fontFamily,
            fontSize: left.valueFontSize,
            color: label.valueColor
        };

        const bg = scene.add.image(0, 0, AssetManager.resolve(AssetKeys.UiIngameLeft).texture).setOrigin(0);
        bg.setDisplaySize(width, height);

        const scoreLabel = new TranslatedText(scene, left.score.x, left.score.y, 'hud.left.score_label', undefined, textStyle).setOrigin(0, 0);
        this.scoreValue = scene.add.text(left.score.x, left.score.y + scoreLabel.height + left.score.gapLabelValue, '0', valueStyle).setOrigin(0, 0);

        const comboLabel = new TranslatedText(scene, left.combo.x, left.combo.y, 'hud.left.combo_label', undefined, textStyle).setOrigin(0, 0);
        this.comboValue = scene.add.text(left.combo.x + left.combo.valueOffsetX, left.combo.y + comboLabel.height + left.combo.gapLabelValue, 'x0', valueStyle).setOrigin(0, 0);
        this.comboBarBg = scene.add.graphics();
        this.comboBarBg.fillStyle(left.combo.bar.bgColor, left.combo.bar.bgAlpha);
        this.comboBarBg.fillRoundedRect(0, 0, left.combo.bar.width, left.combo.bar.height, left.combo.bar.radius);
        this.comboBarFill = scene.add.graphics();
        this.layoutComboBar();

        const multiplierLabel = new TranslatedText(scene, left.multiplier.x, left.multiplier.y, 'hud.left.multiplier_label', undefined, textStyle).setOrigin(0, 0);
        this.multiplierValue = scene.add.text(left.multiplier.x, left.multiplier.y + multiplierLabel.height + left.multiplier.gapLabelValue, 'x1.0', valueStyle).setOrigin(0, 0);

        const dashLabel = new TranslatedText(scene, left.dash.x, left.dash.y, 'hud.left.dash_label', undefined, textStyle).setOrigin(0, 0);
        this.dashStatus = new TranslatedText(scene, left.dash.x + left.dash.statusOffsetX, left.dash.y + dashLabel.height + left.dash.gapLabelValue, 'hud.left.dash_ready', undefined, {
            fontFamily: label.fontFamily,
            fontSize: left.valueFontSize,
            color: this.colorToHex(left.dash.readyColor)
        }).setOrigin(0, 0);

        const dashFrame = scene.add.image(left.dashFrame.x, left.dashFrame.y, AssetManager.resolve(AssetKeys.DashFrame).texture).setOrigin(0, 0);
        this.dashBar = scene.add.image(left.dashFrame.x + left.dashBar.offsetX, left.dashFrame.y + left.dashBar.offsetY, AssetManager.resolve(AssetKeys.DashBar).texture).setOrigin(0, 0);
        this.dashBarMaxWidth = this.dashBar.width;

        this.add([
            bg,
            scoreLabel,
            this.scoreValue,
            comboLabel,
            this.comboValue,
            this.comboBarBg,
            this.comboBarFill,
            multiplierLabel,
            this.multiplierValue,
            dashLabel,
            this.dashStatus,
            dashFrame,
            this.dashBar
        ]);
    }

    private colorToHex(color: number): string
    {
        return '#' + color.toString(16).padStart(6, '0');
    }

    private layoutComboBar(): void
    {
        const bar = HudConfig.left.combo.bar;
        const x = this.comboValue.x + this.comboValue.width + bar.offsetX;
        const y = this.comboValue.y + (this.comboValue.height - bar.height) / 2 + bar.offsetY;
        this.comboBarBg.setPosition(x, y);
        this.comboBarFill.setPosition(x, y);
    }

    public update(_time: number, _delta: number): void
    {
        const left = HudConfig.left;

        if (this.provider.hasScore)
        {
            this.scoreValue.setText(this.provider.score.toLocaleString());
            this.comboValue.setText(`x${this.provider.combo}`);
            this.layoutComboBar();
            const ratio = Phaser.Math.Clamp(this.provider.comboTimerRatio, 0, 1);
            this.comboBarFill.clear();
            if (ratio > 0)
            {
                this.comboBarFill.fillStyle(left.combo.bar.fillColor, 1);
                this.comboBarFill.fillRoundedRect(0, 0, left.combo.bar.width * ratio, left.combo.bar.height, left.combo.bar.radius);
            }
            this.multiplierValue.setText(`x${(this.provider.multiplierPercent / 100).toFixed(1)}`);
        }

        if (this.provider.hasPlayer)
        {
            const ready = this.provider.dashReady;
            if (ready)
            {
                this.dashStatus.setKey('hud.left.dash_ready');
                this.dashStatus.setColor(this.colorToHex(left.dash.readyColor));
            }
            else
            {
                this.dashStatus.setText(`${Math.ceil(this.provider.dashCooldownRemainingMs / 1000)}s`);
                this.dashStatus.setColor(this.colorToHex(left.dash.cooldownColor));
            }

            const fillRatio = 1 - Phaser.Math.Clamp(this.provider.dashCooldownRatio, 0, 1);
            this.dashBar.setDisplaySize(this.dashBarMaxWidth * fillRatio, this.dashBar.height);
            this.dashBar.setVisible(fillRatio > 0);
        }
    }
}
