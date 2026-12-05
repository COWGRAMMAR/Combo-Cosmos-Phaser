import { Scene, GameObjects } from 'phaser';
import { GameEvents } from '../config/GameEvents';
import { DEFAULT_INPUT_BINDINGS } from '../config/InputBindings';
import { PauseConfig } from '../config/PauseConfig';
import { ScreenConfig } from '../config/ScreenConfig';
import { InputAction } from '../types/InputAction';
import { saveApi } from '../services/SaveApi';
import { TranslatedText } from '../ui/TranslatedText';
import { bindDesignCamera } from '../utils/designCamera';

/** Overlay pause di atas gameplay dengan opsi Kembali ke Menu Utama + konfirmasi. */
export class Pause extends Scene
{
    /** Elemen UI menu pause utama (untuk disembunyikan saat dialog buka). */
    private pauseTitle?: TranslatedText;
    private pauseHint?: TranslatedText;
    private btnSettings?: TranslatedText;
    private btnMainMenu?: TranslatedText;

    /** Overlay blocking full-screen saat dialog buka (depth 999). */
    private dialogBlocker?: GameObjects.Rectangle;

    /** Elemen dialog konfirmasi (depth 1000+). */
    private dialogPanel?: GameObjects.Rectangle;
    private dialogTitle?: TranslatedText;
    private dialogBody?: TranslatedText;
    private btnCancelLabel?: TranslatedText;
    private btnExitLabel?: TranslatedText;

    /** Handler ESC saat dialog buka. */
    private dialogEscHandler?: (event: KeyboardEvent) => void;

    /** Mendaftarkan scene Pause. */
    constructor()
    {
        super('Pause');
    }

    /** Menampilkan overlay pause dengan tombol Settings dan Kembali ke Menu Utama. */
    create(): void
    {
        const center = ScreenConfig.center;

        // Overlay gelap full-screen.
        this.add.rectangle(
            center.x,
            center.y,
            ScreenConfig.width,
            ScreenConfig.height,
            PauseConfig.overlay.color,
            PauseConfig.overlay.alpha
        );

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
        this.btnSettings = new TranslatedText(this, center.x, center.y + PauseConfig.hint.offsetY + 60, 'pause.button.settings', undefined, {
            fontFamily: 'Arial Black', fontSize: 28, color: '#ffffff',
            stroke: '#000000', strokeThickness: 4
        }).setOrigin(0.5);
        this.btnSettings.setInteractive({ useHandCursor: true });
        this.btnSettings.on('pointerdown', (
            _pointer: Phaser.Input.Pointer,
            _localX: number,
            _localY: number,
            event: Phaser.Types.Input.EventData
        ) => {
            event.stopPropagation();
            this.scene.launch('Settings', { caller: 'Pause' });
        });

        // Tombol Kembali ke Menu Utama (di bawah Settings).
        this.btnMainMenu = new TranslatedText(this, center.x, center.y + PauseConfig.hint.offsetY + 110, 'pause.button.main_menu', undefined, {
            fontFamily: 'Arial Black', fontSize: 28, color: '#ffffff',
            stroke: '#000000', strokeThickness: 4
        }).setOrigin(0.5);
        this.btnMainMenu.setInteractive({ useHandCursor: true });
        this.btnMainMenu.on('pointerdown', (
            _pointer: Phaser.Input.Pointer,
            _localX: number,
            _localY: number,
            event: Phaser.Types.Input.EventData
        ) => {
            event.stopPropagation();
            this.showConfirmDialog();
        });

        bindDesignCamera(this);

        // Klik melanjutkan game hanya kalau Settings tidak terbuka DAN dialog konfirmasi tidak terbuka.
        this.input.on('pointerdown', () => {
            if (this.scene.isActive('Settings') || this.dialogPanel !== undefined)
            {
                return;
            }
            this.game.events.emit(GameEvents.PAUSE_RESUME);
        });

        // ESC untuk resume (hanya kalau Settings & dialog konfirmasi tidak terbuka).
        const pauseKey = DEFAULT_INPUT_BINDINGS[InputAction.Pause][0];
        this.input.keyboard?.on(`keydown-${pauseKey}`, (event: KeyboardEvent) => {
            if (event.repeat || this.scene.isActive('Settings') || this.dialogPanel !== undefined)
            {
                return;
            }
            this.game.events.emit(GameEvents.PAUSE_RESUME);
        });
    }

    /** Menampilkan dialog konfirmasi di layer Pause yang sama (bukan scene baru). */
    private showConfirmDialog(): void
    {
        const center = ScreenConfig.center;
        const cfg = PauseConfig.confirmDialog;

        // 1) Sembunyikan elemen menu pause utama.
        this.pauseTitle?.setVisible(false);
        this.pauseHint?.setVisible(false);
        this.btnSettings?.setVisible(false).disableInteractive();
        this.btnMainMenu?.setVisible(false).disableInteractive();

        // 2) Blocker full-screen di depth 999 (di bawah dialog, di atas menu pause).
        // Ini mencegah klik bocor ke elemen di belakang.
        this.dialogBlocker = this.add.rectangle(
            center.x, center.y,
            ScreenConfig.width, ScreenConfig.height,
            0x000000, 0.4
        ).setOrigin(0.5).setDepth(999).setInteractive();

        // 3) Panel dialog di depth 1000.
        this.dialogPanel = this.add.rectangle(
            center.x, center.y,
            cfg.panelWidth, cfg.panelHeight,
            cfg.panelColor, cfg.panelAlpha
        ).setStrokeStyle(cfg.panelStrokeWidth, cfg.panelStrokeColor).setOrigin(0.5).setDepth(1000);

        // 4) Judul dialog.
        this.dialogTitle = new TranslatedText(this, center.x, center.y + cfg.titleOffsetY, 'pause.confirm.title', undefined, {
            fontFamily: 'Arial Black', fontSize: 28, color: '#ffffff',
            stroke: '#000000', strokeThickness: 4, resolution: 2
        }).setOrigin(0.5).setDepth(1001);

        // 5) Body: pilih teks berdasarkan apakah ada run tersimpan.
        const hasRun = saveApi.hasValidRun();
        const bodyKey = hasRun ? 'pause.confirm.has_run' : 'pause.confirm.no_run';
        this.dialogBody = new TranslatedText(this, center.x, center.y + cfg.bodyOffsetY, bodyKey, undefined, {
            fontFamily: cfg.textFontFamily, fontSize: cfg.textFontSize, color: cfg.textColor,
            align: 'center', wordWrap: { width: cfg.panelWidth - 60 }, resolution: 2
        }).setOrigin(0.5).setDepth(1001);

        // 6) Tombol Batal (kiri) - SINGLE TranslatedText seperti Settings "Kembali".
        // Label DAN target klik adalah objek yang sama.
        const cancelX = center.x - cfg.buttonGap - cfg.buttonWidth;
        const cancelY = center.y + cfg.buttonOffsetY;
        this.btnCancelLabel = new TranslatedText(this, cancelX, cancelY, 'pause.confirm.cancel', undefined, {
            fontFamily: cfg.buttonFontFamily, fontSize: cfg.buttonFontSize, color: cfg.textColor,
            stroke: cfg.buttonStroke, strokeThickness: cfg.buttonStrokeThickness, resolution: 2
        }).setOrigin(0.5).setDepth(1001);
        this.btnCancelLabel.setInteractive({ useHandCursor: true });

        // 7) Tombol Keluar (kanan) - SINGLE TranslatedText seperti Settings "Kembali".
        const exitX = center.x + cfg.buttonGap;
        const exitY = center.y + cfg.buttonOffsetY;
        this.btnExitLabel = new TranslatedText(this, exitX, exitY, 'pause.confirm.exit', undefined, {
            fontFamily: cfg.buttonFontFamily, fontSize: cfg.buttonFontSize, color: cfg.textColor,
            stroke: cfg.buttonStroke, strokeThickness: cfg.buttonStrokeThickness, resolution: 2
        }).setOrigin(0.5).setDepth(1001);
        this.btnExitLabel.setInteractive({ useHandCursor: true });

        // 8) Event handlers untuk Batal (pada label yang sudah interactive).
        this.btnCancelLabel.on('pointerdown', (
            _pointer: Phaser.Input.Pointer,
            _localX: number,
            _localY: number,
            event: Phaser.Types.Input.EventData
        ) => {
            event.stopPropagation();
            this.hideConfirmDialog();
        });

        // 9) Event handlers untuk Keluar (pada label yang sudah interactive).
        this.btnExitLabel.on('pointerdown', (
            _pointer: Phaser.Input.Pointer,
            _localX: number,
            _localY: number,
            event: Phaser.Types.Input.EventData
        ) => {
            event.stopPropagation();
            this.exitToMainMenu();
        });

        // 10) Blocker juga consume klik (tidak bocor ke resume).
        this.dialogBlocker.on('pointerdown', (_pointer: Phaser.Input.Pointer, _localX: number, _localY: number, event: Phaser.Types.Input.EventData) => {
            event.stopPropagation();
        });

        // 11) ESC saat dialog terbuka = Batal (tutup dialog, JANGAN resume).
        const pauseKey = DEFAULT_INPUT_BINDINGS[InputAction.Pause][0];
        this.dialogEscHandler = (event: KeyboardEvent): void => {
            if (event.repeat) return;
            this.hideConfirmDialog();
        };
        this.input.keyboard?.on(`keydown-${pauseKey}`, this.dialogEscHandler);
    }

    /** Menutup dialog konfirmasi, kembali ke menu pause. */
    private hideConfirmDialog(): void
    {
        if (!this.dialogPanel)
        {
            return;
        }

        // Lepas ESC handler.
        if (this.dialogEscHandler)
        {
            const pauseKey = DEFAULT_INPUT_BINDINGS[InputAction.Pause][0];
            this.input.keyboard?.off(`keydown-${pauseKey}`, this.dialogEscHandler);
            this.dialogEscHandler = undefined;
        }

        // Hapus elemen dialog.
        this.dialogBlocker?.destroy();
        this.dialogBlocker = undefined;
        this.dialogPanel?.destroy();
        this.dialogPanel = undefined;
        this.dialogTitle?.destroy();
        this.dialogTitle = undefined;
        this.dialogBody?.destroy();
        this.dialogBody = undefined;
        this.btnCancelLabel?.destroy();
        this.btnCancelLabel = undefined;
        this.btnExitLabel?.destroy();
        this.btnExitLabel = undefined;

        // Tampilkan kembali elemen menu pause utama.
        this.pauseTitle?.setVisible(true);
        this.pauseHint?.setVisible(true);
        this.btnSettings?.setVisible(true).setInteractive({ useHandCursor: true });
        this.btnMainMenu?.setVisible(true).setInteractive({ useHandCursor: true });
    }

    /** Keluar ke Main Menu: emit event, Game scene handle transisi sendiri (mirip GameOver flow). */
    private exitToMainMenu(): void
    {
        // Tutup dialog dulu (cleanup handler, tampilkan pause menu lagi).
        this.hideConfirmDialog();

        // Emit event; Game.handleExitToMainMenu akan panggil scene.start('MainMenu')
        // yang otomatis shutdown Game (handleShutdown stop Hud & Pause).
        this.game.events.emit(GameEvents.EXIT_TO_MAIN_MENU);
    }
}