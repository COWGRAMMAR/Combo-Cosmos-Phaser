import { Scene } from 'phaser';
import { GameEvents } from '../config/GameEvents';
import { LanguageConfig } from '../config/language/LanguageConfig';
import { AssetManager } from '../systems/AssetManager';
import { LanguageManager } from '../systems/LanguageManager';
import { SettingsManager, type VolumeChangedPayload } from '../systems/SettingsManager';
import { profileService } from '../services/profile/ProfileService';
import { storageLayer } from '../services/storage/StorageLayer';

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
        // Probe lebih awal supaya flag masalah storage tersedia sebelum scene lain jalan.
        storageLayer.probe();
        profileService.load();

        // Emitter global dipasang sekali di awal supaya perubahan menjangkau scene mana pun.
        LanguageManager.getInstance().attachEvents(this.game.events);
        LanguageManager.getInstance().init(
            profileService.getProfile()?.settings.language ?? LanguageConfig.defaultLanguage
        );
        SettingsManager.getInstance().attachEvents(this.game.events);

        // Volume Master berlaku sebelum scene lain jalan.
        this.sound.volume = SettingsManager.getInstance().getVolume('master') / 100;

        // Perubahan Master, termasuk Reset, langsung berlaku tanpa refresh.
        this.game.events.on(GameEvents.VOLUME_CHANGED, (payload: VolumeChangedPayload) => {
            if (payload.type === 'master')
            {
                this.sound.volume = payload.pct / 100;
            }
        });

        this.scene.start('Preloader');
    }
}
