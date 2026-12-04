import { Scene } from 'phaser';
import { AssetManager } from '../systems/AssetManager';
import { LanguageManager } from '../systems/LanguageManager';
import { SettingsManager } from '../systems/SettingsManager';
import { SoundManager } from '../systems/SoundManager';

export class Boot extends Scene
{
    /** Mendaftarkan scene Boot. */
    constructor ()
    {
        super('Boot');
    }

    /** Memuat aset minimal yang dibutuhkan Preloader. */
    preload ()
    {
        //  The Boot Scene is typically used to load in any assets you require for your Preloader, such as a game logo or background.
        //  The smaller the file size of the assets, the better, as the Boot Scene itself has no preloader.

        AssetManager.preloadBoot(this);
    }

    /** Lanjut ke scene Preloader setelah aset Boot selesai dimuat. */
    create ()
    {
        // Emitter global dipasang sekali di awal supaya perubahan menjangkau scene mana pun.
        LanguageManager.getInstance().attachEvents(this.game.events);
        SettingsManager.getInstance().attachEvents(this.game.events);

        // Volume diterapkan sebelum scene lain jalan, termasuk setelah Reset.
        SoundManager.getInstance().attach(this.game, this.sound);

        this.scene.start('Preloader');
    }
}
