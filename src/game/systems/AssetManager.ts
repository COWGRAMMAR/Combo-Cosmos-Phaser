import * as Phaser from 'phaser';
import type { AssetKey } from '../config/AssetKeys';
import { AssetKeys } from '../config/AssetKeys';
import type {
    AssetAnimationFrame,
    AssetFileEntry,
    AssetGeneratedEntry
} from '../config/AssetManifest';
import { AssetManifest } from '../config/AssetManifest';
import { EnemyConfig } from '../config/EnemyConfig';
import { MachineGunConfig } from '../config/MachineGunConfig';
import { MissileCruiserConfig } from '../config/MissileCruiserConfig';
import { PlayerConfig } from '../config/PlayerConfig';
import { SharpshooterConfig } from '../config/SharpshooterConfig';
import type { AssetRef } from '../types/AssetRef';

const ENEMY_COLOR = 0xffd60a;
const PLAYER_BULLET_COLOR = 0x7df9ff;
const ENEMY_BULLET_COLOR = 0xff4fd8;
const MACHINE_GUN_TEXTURE_SIZE = (MachineGunConfig.bodyRadius + 4) * 2;
const MACHINE_GUN_TURRET_COLOR = 0x1f2937;
const SHARPSHOOTER_TEXTURE_SIZE = (SharpshooterConfig.bodyRadius + 4) * 2;
const SHARPSHOOTER_BODY_COLOR = 0x4da6ff;
const SHARPSHOOTER_TURRET_COLOR = 0x93c5fd;
const MISSILE_CRUISER_TEXTURE_SIZE = (MachineGunConfig.bodyRadius + 4) * 2;
const MISSILE_CRUISER_BODY_COLOR = 0x4ade80;
const MISSILE_CRUISER_TURRET_COLOR = 0x86efac;
const MISSILE_COLOR = 0x4ade80;

interface PlaceholderRecipe
{
    readonly width: number;
    readonly height: number;
    readonly draw: (graphics: Phaser.GameObjects.Graphics) => void;
}

type AssetManifestEntry = AssetFileEntry | AssetGeneratedEntry;

const PLACEHOLDER_RECIPES: Partial<Record<AssetKey, PlaceholderRecipe>> = {
    [AssetKeys.MachineGunBody]: {
        width: MACHINE_GUN_TEXTURE_SIZE,
        height: MACHINE_GUN_TEXTURE_SIZE,
        draw: (graphics) => {
            graphics.fillStyle(ENEMY_COLOR, 1);
            graphics.fillCircle(MACHINE_GUN_TEXTURE_SIZE / 2, MACHINE_GUN_TEXTURE_SIZE / 2, MachineGunConfig.bodyRadius);
        }
    },
    [AssetKeys.MachineGunTurret]: {
        width: MachineGunConfig.turret.width,
        height: MachineGunConfig.turret.height,
        draw: (graphics) => {
            graphics.fillStyle(MACHINE_GUN_TURRET_COLOR, 1);
            graphics.fillRect(0, 0, MachineGunConfig.turret.width, MachineGunConfig.turret.height);
        }
    },
    [AssetKeys.SharpshooterBody]: {
        width: SHARPSHOOTER_TEXTURE_SIZE,
        height: SHARPSHOOTER_TEXTURE_SIZE,
        draw: (graphics) => {
            graphics.fillStyle(SHARPSHOOTER_BODY_COLOR, 1);
            graphics.fillCircle(SHARPSHOOTER_TEXTURE_SIZE / 2, SHARPSHOOTER_TEXTURE_SIZE / 2, SharpshooterConfig.bodyRadius);
        }
    },
    [AssetKeys.SharpshooterTurret]: {
        width: SharpshooterConfig.turret.width,
        height: SharpshooterConfig.turret.height,
        draw: (graphics) => {
            graphics.fillStyle(SHARPSHOOTER_TURRET_COLOR, 1);
            graphics.fillRect(0, 0, SharpshooterConfig.turret.width, SharpshooterConfig.turret.height);
        }
    },
    [AssetKeys.MissileCruiserBody]: {
        width: MISSILE_CRUISER_TEXTURE_SIZE,
        height: MISSILE_CRUISER_TEXTURE_SIZE,
        draw: (graphics) => {
            graphics.fillStyle(MISSILE_CRUISER_BODY_COLOR, 1);
            graphics.fillCircle(MISSILE_CRUISER_TEXTURE_SIZE / 2, MISSILE_CRUISER_TEXTURE_SIZE / 2, MachineGunConfig.bodyRadius);
        }
    },
    [AssetKeys.MissileCruiserTurret]: {
        width: SharpshooterConfig.turret.width,
        height: SharpshooterConfig.turret.height,
        draw: (graphics) => {
            graphics.fillStyle(MISSILE_CRUISER_TURRET_COLOR, 1);
            graphics.fillRect(0, 0, SharpshooterConfig.turret.width, SharpshooterConfig.turret.height);
        }
    },
    [AssetKeys.Missile]: {
        width: MissileCruiserConfig.weapon.muzzleOffset * 2,
        height: MissileCruiserConfig.weapon.muzzleOffset * 2,
        draw: (graphics) => {
            const w = MissileCruiserConfig.weapon.muzzleOffset * 2;
            const h = w;
            graphics.fillStyle(MISSILE_COLOR, 1);
            graphics.fillTriangle(w / 2, 0, 0, h, w, h);
        }
    },
    [AssetKeys.PlayerBullet]: {
        width: PlayerConfig.weapon.bulletRadius * 2,
        height: PlayerConfig.weapon.bulletRadius * 2,
        draw: (graphics) => {
            const radius = PlayerConfig.weapon.bulletRadius;
            graphics.fillStyle(PLAYER_BULLET_COLOR, 1);
            graphics.fillCircle(radius, radius, radius);
        }
    },
    [AssetKeys.EnemyBullet]: {
        width: EnemyConfig.bullet.radius * 2,
        height: EnemyConfig.bullet.radius * 2,
        draw: (graphics) => {
            const radius = EnemyConfig.bullet.radius;
            graphics.fillStyle(ENEMY_BULLET_COLOR, 1);
            graphics.fillCircle(radius, radius, radius);
        }
    }
};

export class AssetManager
{
    private static readonly PHYSICAL_ENTRIES: readonly AssetManifestEntry[] = [
        ...AssetManifest.boot,
        ...AssetManifest.main,
        ...AssetManifest.placeholders
    ];

    public static preloadBoot(scene: Phaser.Scene): void
    {
        AssetManager.loadEntries(scene, AssetManifest.boot);
    }

    public static preloadMain(scene: Phaser.Scene): void
    {
        AssetManager.loadEntries(scene, AssetManifest.main);
    }

    public static ensurePlaceholders(scene: Phaser.Scene): void
    {
        const graphics = scene.make.graphics({}, false);
        for (const entry of AssetManifest.placeholders)
        {
            if (scene.textures.exists(entry.key))
            {
                continue;
            }
            const recipe = PLACEHOLDER_RECIPES[entry.key];
            if (recipe === undefined)
            {
                continue;
            }
            graphics.clear();
            recipe.draw(graphics);
            graphics.generateTexture(entry.key, recipe.width, recipe.height);
        }
        graphics.destroy();
    }

    public static ensureAnimations(scene: Phaser.Scene): void
    {
        for (const animation of Object.values(AssetManifest.animations))
        {
            if (scene.anims.exists(animation.key))
            {
                continue;
            }
            scene.anims.create({
                key: animation.key,
                frames: animation.frames.map((frame: AssetAnimationFrame) => (
                    frame.frame === undefined
                        ? { key: frame.texture }
                        : { key: frame.texture, frame: frame.frame }
                )),
                frameRate: animation.frameRate,
                repeat: animation.repeat
            });
        }
    }

    public static resolve(key: AssetKey): AssetRef
    {
        const entry = AssetManager.PHYSICAL_ENTRIES.find((item) => item.key === key);
        if (entry?.frame === undefined)
        {
            return { texture: entry?.key ?? key };
        }
        return { texture: entry.key, frame: entry.frame };
    }

    private static loadEntries(scene: Phaser.Scene, entries: readonly AssetFileEntry[]): void
    {
        for (const entry of entries)
        {
            if (typeof entry.frameWidth === 'number' && typeof entry.frameHeight === 'number')
            {
                scene.load.spritesheet(entry.key, entry.path, {
                    frameWidth: entry.frameWidth,
                    frameHeight: entry.frameHeight
                });
                continue;
            }
            scene.load.image(entry.key, entry.path);
        }
    }
}
