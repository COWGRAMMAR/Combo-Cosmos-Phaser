import * as Phaser from 'phaser';
import { PowerUpConfig } from '../../config/PowerUpConfig';
import { AssetKeys } from '../../config/AssetKeys';
import { AssetManager } from '../../systems/AssetManager';
import { computeMovementOffset } from './PowerUpMovement';
import type { PowerUpMovementId, PowerUpMovementParams } from './PowerUpMovement';
import { PowerUpBuffType } from './PowerUpBuffType';

export class PowerUpItem extends Phaser.GameObjects.Image
{
    private buffType: PowerUpBuffType = PowerUpBuffType.Life;
    private movementId: PowerUpMovementId = 'straight';
    private params: PowerUpMovementParams = { speed: 0, amp: 0, ampY: 0, freq: 0, angleDeg: 0 };
    private dir: number = 1;
    private baseX: number = 0;
    private baseY: number = 0;
    private ageMs: number = 0;
    private consumed: boolean = false;
    private blocked: boolean = false;

    constructor (scene: Phaser.Scene)
    {
        super(scene, 0, 0, AssetManager.resolve(AssetKeys.PowerUpIconLife).texture);
        scene.add.existing(this);
        this.setDepth(PowerUpConfig.render.itemDepth);
        this.setDisplaySize(PowerUpConfig.render.worldIconSize, PowerUpConfig.render.worldIconSize);
        this.setActive(false);
        this.setVisible(false);
    }

    public reset (
        buffType: PowerUpBuffType,
        movementId: PowerUpMovementId,
        params: PowerUpMovementParams,
        dir: number,
        baseX: number,
        baseY: number
    ): void
    {
        this.buffType = buffType;
        this.movementId = movementId;
        this.params = params;
        this.dir = dir;
        this.baseX = baseX;
        this.baseY = baseY;
        this.ageMs = 0;
        this.consumed = false;
        this.blocked = false;
        this.setTexture(this.iconTextureFor(buffType));
        this.setDisplaySize(PowerUpConfig.render.worldIconSize, PowerUpConfig.render.worldIconSize);
        this.setAlpha(PowerUpConfig.render.itemAlpha);
        this.setPosition(baseX, baseY);
        this.setActive(true);
        this.setVisible(true);
    }

    public advance (fixedStepMs: number): void
    {
        this.ageMs += fixedStepMs;
        const position = this.predict(this.ageMs);
        this.setPosition(position.x, position.y);
    }

    public predict (ageMs: number): { x: number; y: number }
    {
        const ageSec = ageMs / 1000;
        const offset = computeMovementOffset(this.movementId, ageSec, this.params);
        return {
            x: this.baseX + offset.dx * this.dir,
            y: this.baseY + this.params.speed * ageSec + offset.dy
        };
    }

    public setBlocked (blocked: boolean): void
    {
        if (this.blocked === blocked)
        {
            return;
        }
        this.blocked = blocked;
        this.setAlpha(blocked ? PowerUpConfig.render.blockedAlpha : PowerUpConfig.render.itemAlpha);
    }

    public consume (): void
    {
        this.consumed = true;
    }

    public isConsumed (): boolean
    {
        return this.consumed;
    }

    public getBuffType (): PowerUpBuffType
    {
        return this.buffType;
    }

    public get fillColor (): number
    {
        const colors = PowerUpConfig.render.iconColor;
        return colors[this.buffType as keyof typeof colors];
    }

    public getMovementId (): PowerUpMovementId
    {
        return this.movementId;
    }

    public getDirectionAngleDeg (): number
    {
        return this.params.angleDeg;
    }

    private iconTextureFor(type: PowerUpBuffType): string
    {
        const key = PowerUpConfig.render.iconAssetKey[type as keyof typeof PowerUpConfig.render.iconAssetKey];
        return AssetManager.resolve(AssetKeys[key as keyof typeof AssetKeys]).texture;
    }
}
