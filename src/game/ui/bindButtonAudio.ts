import type * as Phaser from 'phaser';
import { AudioKeys } from '../config/AssetKeys';
import { SoundManager } from '../systems/SoundManager';

/** Memasang SFX hover dan klik ke tombol UI interaktif. */
export function bindButtonAudio(target: Phaser.GameObjects.GameObject): void
{
    target.on('pointerover', () => {
        SoundManager.getInstance().playSfx(AudioKeys.ButtonHover);
    });

    target.on('pointerdown', () => {
        SoundManager.getInstance().playSfx(AudioKeys.ButtonClick);
    });
}
