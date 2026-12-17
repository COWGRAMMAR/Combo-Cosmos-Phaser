import { Scene } from 'phaser';
import { AssetKeys } from '../config/AssetKeys';
import { GameEvents } from '../config/GameEvents';
import { DEFAULT_INPUT_BINDINGS } from '../config/InputBindings';
import { PauseConfig } from '../config/PauseConfig';
import { PopupConfig } from '../config/PopupConfig';
import { ScreenConfig } from '../config/ScreenConfig';
import { AssetManager } from '../systems/AssetManager';
import { saveApi } from '../services/SaveApi';
import { InputAction } from '../types/InputAction';
import { bindButtonAudio } from '../ui/bindButtonAudio';
import { Popup } from '../ui/Popup';
import { TranslatedText } from '../ui/TranslatedText';
import { bindDesignCamera } from '../utils/designCamera';

/** Overlay pause di atas gameplay dengan opsi Kembali ke Menu Utama + konfirmasi. */
export class Pause extends Scene
{
    /** Elemen UI menu pause utama (untuk disembunyikan saat popup buka). */
    private pausePanel?: Phaser.GameObjects.Image;
    private pauseTitle?: TranslatedText;
    private pauseHint?: TranslatedText;
    private btnSettings?: TranslatedText;
    private btnMainMenu?: TranslatedText;

    /** Popup konfirmasi kembali ke menu; undefined saat tertutup. */
    private confirmPopup?: Popup;

    /** Mendaftarkan scene Pause. */
    constructor()
    {
        super('Pause');
    }

    /** Menampilkan overlay pause dengan tombol Settings dan Kembali ke Menu Utama. */
    create(): void
    {
        const center = ScreenConfig.center;

        this.confirmPopup = undefined;

        // Overlay gelap full-screen.
        this.add.rectangle(
            center.x,
            center.y,
            ScreenConfig.width,
            ScreenConfig.height,
            PauseConfig.overlay.color,
            PauseConfig.overlay.alpha
        );

        const panelStyle = PopupConfig.styles.pause;
        this.pausePanel = this.add.image(
            center.x + panelStyle.imageOffsetX,
            center.y + panelStyle.imageOffsetY,
            AssetManager.resolve(AssetKeys.UiPause).texture
        ).setDisplaySize(panelStyle.imageWidth, panelStyle.imageHeight);

        // Judul PAUSED.
        this.pauseTitle = new TranslatedText(
            this,
            center.x,
            center.y + PauseConfig.title.offsetY,
            'pause.overlay.title',
            undefined,
            {
                fontFamily: PauseConfig.title.fontFamily,
                fontSize: PauseConfig.title.fontSize,
                color: PauseConfig.title.color,
                stroke: PauseConfig.title.stroke,
                strokeThickness: PauseConfig.title.strokeThickness,
                resolution: 2
            }
        ).setOrigin(0.5);

        // Hint: klik/ESC untuk resume.
        this.pauseHint = new TranslatedText(
            this,
            center.x,
            center.y + PauseConfig.hint.offsetY,
            'pause.overlay.hint',
            undefined,
            {
                fontFamily: PauseConfig.hint.fontFamily,
                fontSize: PauseConfig.hint.fontSize,
                color: PauseConfig.hint.color,
                resolution: 2
            }
        ).setOrigin(0.5);

        // Tombol Settings.
        this.btnSettings = new TranslatedText(this, center.x, center.y + PauseConfig.button.settingsOffsetY, 'pause.button.settings', undefined, {
            fontFamily: PauseConfig.button.fontFamily, fontSize: PauseConfig.button.fontSize, color: PauseConfig.button.color,
            stroke: PauseConfig.button.stroke, strokeThickness: PauseConfig.button.strokeThickness
        }).setOrigin(0.5);
        this.btnSettings.setInteractive({ useHandCursor: true });
        bindButtonAudio(this.btnSettings);
        this.btnSettings.on('pointerdown', (
            _pointer: Phaser.Input.Pointer,
            _localX: number,
            _localY: number,
            event: Phaser.Types.Input.EventData
        ) => {
            event.stopPropagation();
            if (this.confirmPopup !== undefined || this.scene.isActive('Settings'))
            {
                return;
            }
            this.scene.launch('Settings', { caller: 'Pause' });
        });

        // Tombol Kembali ke Menu Utama (di bawah Settings).
        this.btnMainMenu = new TranslatedText(this, center.x, center.y + PauseConfig.button.mainMenuOffsetY, 'pause.button.main_menu', undefined, {
            fontFamily: PauseConfig.button.fontFamily, fontSize: PauseConfig.button.fontSize, color: PauseConfig.button.color,
            stroke: PauseConfig.button.stroke, strokeThickness: PauseConfig.button.strokeThickness
        }).setOrigin(0.5);
        this.btnMainMenu.setInteractive({ useHandCursor: true });
        bindButtonAudio(this.btnMainMenu);
        this.btnMainMenu.on('pointerdown', (
            _pointer: Phaser.Input.Pointer,
            _localX: number,
            _localY: number,
            event: Phaser.Types.Input.EventData
        ) => {
            event.stopPropagation();
            if (this.confirmPopup !== undefined || this.scene.isActive('Settings'))
            {
                return;
            }
            this.openConfirm();
        });

        bindDesignCamera(this);

        // Klik melanjutkan game hanya kalau Settings tidak terbuka DAN popup konfirmasi tidak terbuka.
        this.input.on('pointerdown', () => {
            if (this.scene.isActive('Settings') || this.confirmPopup !== undefined)
            {
                return;
            }
            this.game.events.emit(GameEvents.PAUSE_RESUME);
        });

        // ESC untuk resume (hanya kalau Settings & popup konfirmasi tidak terbuka).
        const pauseKey = DEFAULT_INPUT_BINDINGS[InputAction.Pause][0];
        this.input.keyboard?.on(`keydown-${pauseKey}`, (event: KeyboardEvent) => {
            if (event.repeat || this.scene.isActive('Settings') || this.confirmPopup !== undefined)
            {
                return;
            }
            this.game.events.emit(GameEvents.PAUSE_RESUME);
        });
    }

    /** Membuka popup konfirmasi kembali ke menu dengan menu pause disembunyikan. */
    private openConfirm(): void
    {
        if (this.confirmPopup !== undefined)
        {
            return;
        }

        this.setPauseMenuVisible(false);
        const bodyKey = saveApi.hasValidRun() ? 'pause.confirm.has_run' : 'pause.confirm.no_run';
        this.confirmPopup = new Popup(this, {
            titleKey: 'pause.confirm.title',
            style: 'return',
            bodyKey,
            actions: [
                { labelKey: 'pause.confirm.cancel', onClick: () => this.closeConfirm(true) },
                {
                    labelKey: 'pause.confirm.exit',
                    variant: 'danger',
                    onClick: () => {
                        this.closeConfirm(false);
                        this.game.events.emit(GameEvents.EXIT_TO_MAIN_MENU);
                    }
                }
            ],
            onEscape: () => this.closeConfirm(true)
        });
    }

    /** Menutup popup konfirmasi; bila `restore`, tampilkan kembali menu pause. */
    private closeConfirm(restore: boolean): void
    {
        const popup = this.confirmPopup;
        this.confirmPopup = undefined;
        popup?.close();

        if (restore)
        {
            this.setPauseMenuVisible(true);
        }
    }

    /** Menampilkan/menyembunyikan elemen menu pause sekaligus mengatur interaktivitasnya. */
    private setPauseMenuVisible(visible: boolean): void
    {
        this.pausePanel?.setVisible(visible);
        this.pauseTitle?.setVisible(visible);
        this.pauseHint?.setVisible(visible);

        if (this.btnSettings !== undefined)
        {
            this.btnSettings.setVisible(visible);

            if (visible)
            {
                this.btnSettings.setInteractive({ useHandCursor: true });
            }
            else
            {
                this.btnSettings.disableInteractive();
            }
        }

        if (this.btnMainMenu !== undefined)
        {
            this.btnMainMenu.setVisible(visible);

            if (visible)
            {
                this.btnMainMenu.setInteractive({ useHandCursor: true });
            }
            else
            {
                this.btnMainMenu.disableInteractive();
            }
        }
    }
}
