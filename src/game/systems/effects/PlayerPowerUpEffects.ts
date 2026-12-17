import * as Phaser from 'phaser';
import { AssetKeys } from '../../config/AssetKeys';
import { DepthConfig } from '../../config/DepthConfig';
import { PlayerConfig } from '../../config/PlayerConfig';
import { AssetManager } from '../AssetManager';
import { AnimKeys } from '../../config/AssetManifest';

type PlayerEffectType = 'atk-speed' | 'lane' | 'life' | 'shield';

export class PlayerPowerUpEffects
{
    private readonly sprites = new Map<PlayerEffectType, Phaser.GameObjects.Sprite>();
    private readonly hideEvents = new Map<PlayerEffectType, Phaser.Time.TimerEvent>();

    constructor(scene: Phaser.Scene)
    {
        this.createSprite(scene, 'atk-speed', AssetKeys.PowerUpEffectAtkSpeed, AnimKeys.PowerUpEffectAtkSpeed);
        this.createSprite(scene, 'lane', AssetKeys.PowerUpEffectLane, AnimKeys.PowerUpEffectLane);
        this.createSprite(scene, 'life', AssetKeys.PowerUpEffectLife, AnimKeys.PowerUpEffectLife);
        this.createSprite(scene, 'shield', AssetKeys.PowerUpEffectShield, AnimKeys.PowerUpEffectShield);
    }

    private createSprite(scene: Phaser.Scene, type: PlayerEffectType, key: (typeof AssetKeys)[keyof typeof AssetKeys], animKey: string): void
    {
        const sprite = scene.add.sprite(0, 0, AssetManager.resolve(key).texture);
        sprite.setDepth(DepthConfig.effect);
        sprite.setDisplaySize(PlayerConfig.visual.effectDisplaySize, PlayerConfig.visual.effectDisplaySize);
        sprite.setVisible(false);
        sprite.setActive(false);
        sprite.play(animKey);
        this.sprites.set(type, sprite);
    }

    public show(type: PlayerEffectType, x: number, y: number, durationMs: number): void
    {
        const sprite = this.sprites.get(type);
        if (!sprite) return;
        const existing = this.hideEvents.get(type);
        if (existing) existing.remove(false);
        sprite.setPosition(x, y);
        sprite.setActive(true);
        sprite.setVisible(true);
        sprite.setAlpha(1);
        sprite.anims.stop();
        sprite.play(this.animKeyFor(type));
        const event = sprite.scene.time.delayedCall(durationMs, () => {
            sprite.setVisible(false);
            sprite.setActive(false);
        });
        this.hideEvents.set(type, event);
    }

    public showPersistent(type: PlayerEffectType, x: number, y: number): void
    {
        const sprite = this.sprites.get(type);
        if (!sprite) return;
        const existing = this.hideEvents.get(type);
        if (existing) existing.remove(false);
        sprite.setPosition(x, y);
        sprite.setActive(true);
        sprite.setVisible(true);
        sprite.setAlpha(1);
        if (!sprite.anims.isPlaying)
        {
            sprite.play(this.animKeyFor(type), true);
        }
    }

    public hide(type: PlayerEffectType): void
    {
        const sprite = this.sprites.get(type);
        if (!sprite) return;
        const existing = this.hideEvents.get(type);
        if (existing) existing.remove(false);
        sprite.setVisible(false);
        sprite.setActive(false);
    }

    public reset(): void
    {
        for (const type of this.sprites.keys())
        {
            this.hide(type);
        }
    }

    public updatePosition(x: number, y: number): void
    {
        for (const sprite of this.sprites.values())
        {
            if (sprite.visible)
            {
                sprite.setPosition(x, y);
            }
        }
    }

    public destroy(): void
    {
        for (const event of this.hideEvents.values()) event.remove(false);
        for (const sprite of this.sprites.values()) sprite.destroy();
        this.sprites.clear();
        this.hideEvents.clear();
    }

    private animKeyFor(type: PlayerEffectType): string
    {
        switch (type)
        {
            case 'atk-speed': return AnimKeys.PowerUpEffectAtkSpeed;
            case 'lane': return AnimKeys.PowerUpEffectLane;
            case 'life': return AnimKeys.PowerUpEffectLife;
            case 'shield': return AnimKeys.PowerUpEffectShield;
        }
    }
}
