import { Scene, GameObjects } from 'phaser';
import { AssetKeys } from '../config/AssetKeys';
import { PopupConfig } from '../config/PopupConfig';
import { ScreenConfig } from '../config/ScreenConfig';
import { backupService } from '../services/backup/BackupService';
import type { Profile } from '../services/profile/ProfileTypes';
import { profileService } from '../services/profile/ProfileService';
import { saveApi } from '../services/SaveApi';
import { downloadTextFile } from '../ui/downloadTextFile';
import { PlaceholderPopup, type PlaceholderPopupOptions } from '../ui/PlaceholderPopup';
import { TranslatedText } from '../ui/TranslatedText';
import { bindDesignCamera } from '../utils/designCamera';

const LOGO_OFFSET_Y = -240;
const TITLE_OFFSET_Y = -80;
const START_OFFSET_Y = 40;
const SETTINGS_OFFSET_Y = 100;
const BACKUP_OFFSET_Y = 160;
const WARNING_OFFSET_Y = 210;
const BACKUP_FILENAME = 'cosmos-profile-backup.json';

/** Menu utama yang menunggu klik untuk memulai game. */
export class MainMenu extends Scene
{
    background: GameObjects.Image;
    logo: GameObjects.Image;
    title: GameObjects.Text;

    private popup: PlaceholderPopup | undefined;

    private message: TranslatedText | undefined;

    /** Mendaftarkan scene MainMenu. */
    constructor ()
    {
        super('MainMenu');
    }

    /** Menampilkan background, logo, judul, dan tombol menu. */
    create ()
    {
        const center = ScreenConfig.center;

        this.popup = undefined;
        this.message = undefined;

        this.background = this.add.image(center.x, center.y, AssetKeys.Background)
            .setDisplaySize(ScreenConfig.width, ScreenConfig.height);

        this.logo = this.add.image(center.x, center.y + LOGO_OFFSET_Y, AssetKeys.Logo)
            .setDisplaySize(500, 108);

        this.title = new TranslatedText(this, center.x, center.y + TITLE_OFFSET_Y, 'main_menu.screen.title', undefined, {
            fontFamily: 'Arial Black', fontSize: 38, color: '#ffffff',
            stroke: '#000000', strokeThickness: 8,
            align: 'center', resolution: 2
        }).setOrigin(0.5);

        // Tombol Start Game di bawah judul.
        const btnStart = new TranslatedText(this, center.x, center.y + START_OFFSET_Y, 'main_menu.button.start', undefined, {
            fontFamily: 'Arial Black', fontSize: 32, color: '#ffffff',
            stroke: '#000000', strokeThickness: 4
        }).setOrigin(0.5);
        btnStart.setInteractive({ useHandCursor: true });
        btnStart.on('pointerdown', () => {

            // Ada checkpoint: tanya lanjut atau mulai baru. Tanpa checkpoint langsung mulai.
            if (saveApi.hasValidRun())
            {
                this.showRunPopup();
                return;
            }

            this.scene.start('Game');

        });

        // Tombol Settings di bawah Start Game.
        const btnSettings = new TranslatedText(this, center.x, center.y + SETTINGS_OFFSET_Y, 'main_menu.button.settings', undefined, {
            fontFamily: 'Arial Black', fontSize: 28, color: '#ffffff',
            stroke: '#000000', strokeThickness: 4
        }).setOrigin(0.5);
        btnSettings.setInteractive({ useHandCursor: true });
        btnSettings.on('pointerdown', () => {

            // Buka scene pengaturan, beri tahu caller.
            this.scene.start('Settings', { caller: 'MainMenu' });

        });

        // Tombol backup profil: export atau import.
        const btnBackup = new TranslatedText(this, center.x, center.y + BACKUP_OFFSET_Y, 'save.button.backup', undefined, {
            fontFamily: 'Arial Black', fontSize: 24, color: '#ffffff',
            stroke: '#000000', strokeThickness: 4
        }).setOrigin(0.5);
        btnBackup.setInteractive({ useHandCursor: true });
        btnBackup.on('pointerdown', () => this.showBackupPopup());

        // Warning storage hanya sekali per sesi.
        if (saveApi.consumeStorageWarning())
        {
            new TranslatedText(this, center.x, center.y + WARNING_OFFSET_Y, 'save.warning.storage', undefined, {
                fontFamily: 'Arial', fontSize: 18, color: '#fca5a5',
                align: 'center', resolution: 2
            }).setOrigin(0.5);
        }

        bindDesignCamera(this);
    }

    /** Membuka popup, menutup popup sebelumnya bila ada. */
    private openPopup(options: PlaceholderPopupOptions): void
    {
        this.popup?.close();
        this.popup = new PlaceholderPopup(this, options);
    }

    /** Menampilkan teks pesan di bawah panel popup. */
    private showMessage(key: string): void
    {
        if (this.message === undefined)
        {
            this.message = new TranslatedText(
                this,
                ScreenConfig.center.x,
                ScreenConfig.center.y + PopupConfig.message.offsetY,
                key,
                undefined,
                {
                    fontFamily: PopupConfig.message.fontFamily,
                    fontSize: PopupConfig.message.fontSize,
                    color: PopupConfig.message.color,
                    align: 'center',
                    resolution: 2
                }
            ).setOrigin(0.5).setDepth(PopupConfig.depth + 1);
            return;
        }

        this.message.setKey(key).setVisible(true);
    }

    /** Popup Lanjut / Mulai baru saat ada run tersimpan. */
    private showRunPopup(): void
    {
        this.openPopup({
            titleKey: 'save.popup.run.title',
            actions: [
                {
                    labelKey: 'save.button.continue',
                    onClick: () => {
                        saveApi.continueRun();
                        // shortcut: snapshot dibuang, restore wave nunggu tahap 3b
                        this.scene.start('Game');
                    }
                },
                {
                    labelKey: 'save.button.new_run',
                    onClick: () => {
                        saveApi.startNewRun();
                        this.scene.start('Game');
                    }
                }
            ]
        });
    }

    /** Popup pilihan export / import profil. */
    private showBackupPopup(): void
    {
        this.openPopup({
            titleKey: 'save.popup.backup.title',
            actions: [
                {
                    labelKey: 'save.button.export',
                    onClick: () => {
                        const text = backupService.exportProfile();

                        if (text !== null)
                        {
                            downloadTextFile(BACKUP_FILENAME, text);
                        }

                        this.popup?.close();
                    }
                },
                {
                    labelKey: 'save.button.import',
                    onClick: () => this.pickImportFile()
                },
                {
                    labelKey: 'save.button.cancel',
                    onClick: () => this.popup?.close()
                }
            ]
        });
    }

    /** Membuka file picker browser lalu membaca isi file sebagai teks. */
    private pickImportFile(): void
    {
        const input = document.createElement('input');

        input.type = 'file';
        input.accept = '.json,application/json';
        input.addEventListener('change', () => {
            const file = input.files?.[0];

            if (file === undefined)
            {
                return;
            }

            const reader = new FileReader();

            reader.onload = () => {
                this.handleImportText(typeof reader.result === 'string' ? reader.result : '');
            };
            reader.readAsText(file);
        });

        input.click();
    }

    /** Memvalidasi teks backup lalu membuka konfirmasi import. */
    private handleImportText(raw: string): void
    {
        const result = backupService.parseBackupFile(raw);

        if (!result.ok)
        {
            this.showMessage('save.import.invalid');
            return;
        }

        this.showImportConfirm(result.profile.name, result.profile.highScore, result.profile);
    }

    /** Popup konfirmasi menampilkan data file vs profil aktif sebelum menimpa. */
    private showImportConfirm(name: string, score: number, profile: Profile): void
    {
        const current = profileService.getProfile();

        this.openPopup({
            titleKey: 'save.popup.import.title',
            titleParams: { name, score },
            bodyKey: 'save.popup.import.current',
            bodyParams: {
                name: current?.name ?? '',
                score: current?.highScore ?? 0
            },
            actions: [
                {
                    labelKey: 'save.button.import',
                    onClick: () => {
                        if (!backupService.importProfile(profile))
                        {
                            this.showMessage('save.import.failed');
                            return;
                        }

                        this.scene.restart();
                    }
                },
                {
                    labelKey: 'save.button.cancel',
                    onClick: () => this.popup?.close()
                }
            ]
        });
    }
}
