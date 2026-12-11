import * as Phaser from 'phaser';
import { PowerUpBuffType } from '../systems/power-ups/PowerUpBuffType';
import { PowerUpConfig } from '../config/PowerUpConfig';
import { AssetKeys } from '../config/AssetKeys';
import { AssetManager } from '../systems/AssetManager';
import { HudConfig } from '../config/HudConfig';
import { PowerUpSlotBox } from './PowerUpSlotBox';
import { ActiveBuffRow } from './ActiveBuffRow';
import { TranslatedText } from './TranslatedText';
import { HudDataProvider } from '../systems/HudDataProvider';

export class HudRightPanel extends Phaser.GameObjects.Container
{
    private readonly provider: HudDataProvider;
    private readonly slotBoxes: PowerUpSlotBox[] = [];
    private readonly buffRows: ActiveBuffRow[] = [];
    private readonly buffRowStartY: number;
    private readonly lifeBars: Phaser.GameObjects.Image[] = [];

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

        const right = HudConfig.right;
        const label = HudConfig.label;
        const textStyle = {
            fontFamily: label.fontFamily,
            fontSize: label.sectionFontSize,
            color: label.color
        };

        const bg = scene.add.image(0, 0, AssetManager.resolve(AssetKeys.UiIngameRight).texture).setOrigin(0);
        bg.setDisplaySize(width, height);
        const hpLabel = new TranslatedText(scene, right.hpLabel.x, right.hpLabel.y, 'hud.right.hp_label', undefined, textStyle).setOrigin(0, 0);
        const lifeSlot = scene.add.image(right.lifeSlot.x, right.lifeSlot.y, AssetManager.resolve(AssetKeys.LifeSlot).texture).setOrigin(0, 0);
        for (let i = 0; i < right.lifeBar.maxSlots; i++)
        {
            const bar = scene.add.image(
                right.lifeSlot.x + right.lifeBar.offsetX + i * right.lifeBar.gapX,
                right.lifeSlot.y + right.lifeBar.offsetY,
                AssetManager.resolve(AssetKeys.LifeBar).texture
            ).setOrigin(0, 0);
            bar.setVisible(false);
            this.lifeBars.push(bar);
        }
        this.add([bg, hpLabel, lifeSlot, ...this.lifeBars]);

        const slotLabel = new TranslatedText(scene, right.slotLabel.x, right.slotLabel.y, 'hud.right.slot_label', undefined, textStyle).setOrigin(0, 0);
        this.add(slotLabel);

        const slotStrip = scene.add.image(right.itemSlot.offsetX, right.itemSlot.offsetY, AssetManager.resolve(AssetKeys.ItemSlot).texture).setOrigin(0, 0);
        this.add(slotStrip);

        const slotCount = Math.min(PowerUpConfig.item.slotCount, right.itemSlot.count);
        for (let i = 0; i < slotCount; i++)
        {
            const box = new PowerUpSlotBox(
                scene,
                right.itemSlot.offsetX + i * (right.itemSlot.size + right.itemSlot.gap) + right.itemSlot.size / 2,
                right.itemSlot.offsetY + right.itemSlot.size / 2,
                right.itemSlot.size
            );
            box.setSlotActiveSize(right.itemSlot.activeSize);
            box.setEmpty(String(i + 1));
            this.slotBoxes.push(box);
            this.add(box);
        }

        const buffLabelY = right.itemSlot.offsetY + right.itemSlot.size + right.buffRow.labelOffsetY;
        const buffLabel = new TranslatedText(scene, right.buffRow.x, buffLabelY, 'hud.right.buff_label', undefined, textStyle).setOrigin(0, 0);
        this.add(buffLabel);
        this.buffRowStartY = buffLabelY + label.sectionFontSize + right.buffRow.firstRowOffsetY;
    }

    public update(_time: number, _delta: number): void
    {
        const right = HudConfig.right;

        if (this.provider.hasSlots)
        {
            for (let i = 0; i < this.slotBoxes.length; i++)
            {
                const type = this.provider.getSlotType(i);
                const count = this.provider.getSlotCountAt(i);
                const keybind = this.provider.getSlotKeybind(i);
                if (type === null)
                {
                    this.slotBoxes[i].setEmpty(keybind);
                }
                else
                {
                    this.slotBoxes[i].setFilled(this.iconTextureFor(type), count, keybind);
                }
            }
        }

        if (this.provider.hasPlayer)
        {
            const lives = Phaser.Math.Clamp(this.provider.lives, 0, this.lifeBars.length);
            for (let i = 0; i < this.lifeBars.length; i++)
            {
                this.lifeBars[i].setVisible(i < lives);
            }
        }

        const activeTypes = this.provider.getActiveBuffTypes();
        if (activeTypes !== undefined)
        {
            const isPaused = this.provider.isBuffsPaused();
            while (this.buffRows.length < activeTypes.length)
            {
                const row = new ActiveBuffRow(
                    this.scene,
                    right.buffRow.x,
                    this.buffRowStartY + this.buffRows.length * (right.buffRow.height + right.buffRow.gap),
                    right.buffRow.progressBarWidth
                );
                this.buffRows.push(row);
                this.add(row);
            }
            for (let i = activeTypes.length; i < this.buffRows.length; i++)
            {
                this.buffRows[i].setVisible(false);
            }
            for (let i = 0; i < activeTypes.length; i++)
            {
                const type = activeTypes[i];
                const row = this.buffRows[i];
                row.setVisible(true);
                row.setY(this.buffRowStartY + i * (right.buffRow.height + right.buffRow.gap));
                row.setBuffData(
                    this.iconTextureFor(type),
                    this.iconColorFor(type),
                    this.provider.getBuffRemainingMs(type),
                    this.provider.getBuffTotalMs(type),
                    isPaused
                );
            }
        }
    }

    private iconTextureFor(type: PowerUpBuffType): string
    {
        const key = PowerUpConfig.render.iconAssetKey[type as keyof typeof PowerUpConfig.render.iconAssetKey];
        return AssetManager.resolve(AssetKeys[key as keyof typeof AssetKeys]).texture;
    }

    private iconColorFor(type: PowerUpBuffType): number
    {
        return PowerUpConfig.render.iconColor[type as keyof typeof PowerUpConfig.render.iconColor];
    }
}
