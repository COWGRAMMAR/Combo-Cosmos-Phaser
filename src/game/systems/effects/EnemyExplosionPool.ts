import * as Phaser from 'phaser';
import { DepthConfig } from '../../config/DepthConfig';
import { EnemyConfig } from '../../config/EnemyConfig';
import { AnimKeys } from '../../config/AssetManifest';
import type { AssetRef } from '../../types/AssetRef';

export class EnemyExplosionPool
{
    private readonly sprites: Phaser.GameObjects.Sprite[] = [];
    private readonly remainingMs: Float32Array;
    private readonly durationMs: number = EnemyConfig.explosion.durationMs;

    constructor(scene: Phaser.Scene, asset: AssetRef)
    {
        const count = EnemyConfig.explosion.poolSize;
        this.remainingMs = new Float32Array(count);
        for (let i = 0; i < count; i++)
        {
            const sprite = scene.add.sprite(0, 0, asset.texture, asset.frame);
            sprite.setDepth(DepthConfig.effect);
            sprite.setActive(false);
            sprite.setVisible(false);
            this.sprites.push(sprite);
        }
    }

    public spawn(x: number, y: number): void
    {
        for (let i = 0; i < this.sprites.length; i++)
        {
            const sprite = this.sprites[i];
            if (sprite.active)
            {
                continue;
            }
            this.remainingMs[i] = this.durationMs;
            sprite.setPosition(x, y);
            sprite.setScale(1);
            sprite.setAlpha(1);
            sprite.setActive(true);
            sprite.setVisible(true);
            sprite.play(AnimKeys.EnemyExplode);
            return;
        }
    }

    public update(delta: number): void
    {
        for (let i = 0; i < this.sprites.length; i++)
        {
            const sprite = this.sprites[i];
            if (!sprite.active)
            {
                continue;
            }
            const remaining = this.remainingMs[i] - delta;
            if (remaining <= 0)
            {
                this.remainingMs[i] = 0;
                sprite.anims.stop();
                sprite.setActive(false);
                sprite.setVisible(false);
                continue;
            }
            this.remainingMs[i] = remaining;
        }
    }

    public reset(): void
    {
        for (let i = 0; i < this.sprites.length; i++)
        {
            this.remainingMs[i] = 0;
            this.sprites[i].anims.stop();
            this.sprites[i].setActive(false);
            this.sprites[i].setVisible(false);
        }
    }

    public destroy(): void
    {
        for (let i = 0; i < this.sprites.length; i++)
        {
            this.sprites[i].destroy();
        }
        this.sprites.length = 0;
    }
}
