import { Scene } from 'phaser';
import { AssetKeys } from '../config/AssetKeys';
import { LanguageConfig } from '../config/language/LanguageConfig';
import { PopupConfig } from '../config/PopupConfig';
import { ScreenConfig } from '../config/ScreenConfig';
import { saveApi } from '../services/SaveApi';
import { profileService } from '../services/profile/ProfileService';
import { storageLayer } from '../services/storage/StorageLayer';
import { AssetManager } from '../systems/AssetManager';
import { LanguageManager } from '../systems/LanguageManager';
import { SettingsManager } from '../systems/SettingsManager';
import { SoundManager } from '../systems/SoundManager';
import { Popup } from '../ui/Popup';
import { TranslatedText } from '../ui/TranslatedText';
import { bindDesignCamera } from '../utils/designCamera';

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

    /** Menyiapkan save, bahasa, volume, dan popup nama bila profil belum ada. */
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

        // Volume diterapkan sebelum scene lain jalan, termasuk setelah Reset.
        SoundManager.getInstance().attach(this.game, this.sound);

        bindDesignCamera(this);

        // Background sama seperti menu utama supaya popup nama punya latar yang terlihat.
        const center = ScreenConfig.center;
        this.add.image(center.x, center.y, AssetKeys.Background)
            .setDisplaySize(ScreenConfig.width, ScreenConfig.height);

        const boot = saveApi.getBootState();

        if (boot.recovered)
        {
            new TranslatedText(this, center.x, center.y + PopupConfig.recovered.offsetY, 'save.boot.recovered', undefined, {
                fontFamily: PopupConfig.recovered.fontFamily,
                fontSize: PopupConfig.recovered.fontSize,
                color: PopupConfig.recovered.color,
                align: 'center',
                resolution: 2
            }).setOrigin(0.5).setDepth(PopupConfig.depth);
        }

        if (!boot.hasProfile)
        {
            this.showNamePopup();
            return;
        }

        this.scene.start('Preloader');
    }

    /** Menampilkan popup nama; lanjut ke Preloader hanya setelah profil berhasil dibuat. */
    private showNamePopup(): void
    {
        const popup = new Popup(this, {
            titleKey: 'save.popup.name.title',
            inputMaxLength: PopupConfig.nameMaxLength,
            actions: [{
                labelKey: 'save.button.ok',
                onClick: (value: string) => {
                    if (!saveApi.createProfile(value))
                    {
                        popup.showMessage('save.popup.name.invalid');
                        return;
                    }

                    this.scene.start('Preloader');
                }
            }]
        });
    }
}
