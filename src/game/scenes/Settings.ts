import * as Phaser from 'phaser';
import { Scene, GameObjects, Input } from 'phaser';
import { InputManager } from '../systems/InputManager';
import { LanguageManager } from '../systems/LanguageManager';
import { SettingsManager, type KeybindsChangedPayload } from '../systems/SettingsManager';
import { SoundManager } from '../systems/SoundManager';
import { InputAction } from '../types/InputAction';
import { bindButtonAudio } from '../ui/bindButtonAudio';
import { TranslatedText } from '../ui/TranslatedText';
import { GameEvents } from '../config/GameEvents';
import { REBINDABLE_ACTIONS } from '../config/InputBindings';
import { LanguageConfig } from '../config/language/LanguageConfig';
import { ScreenConfig } from '../config/ScreenConfig';
import { computeFit } from '../utils/computeFit';
import { normalizeKeyName } from '../utils/normalizeKeyName';
import type { VolumeType } from '../config/SettingsConfig';
import { AssetKeys } from '../config/AssetKeys';

/**
 * Scene pengaturan game dengan tiga kolom: Keybinds, Audio, dan Language.
 * Di-launch dari MainMenu atau Pause. Pengaturan lewat SettingsManager ke profileService.
 */
export class Settings extends Scene
{
    private inputManager!: InputManager;
    private rebindKeyHandler: ((event: KeyboardEvent) => void) | null = null;
    /** Tombol yang sedang menunggu input; hanya satu yang boleh aktif. */
    private listeningButton: GameObjects.Text | null = null;
    /** Label tombol sebelum masuk mode waiting, dipakai saat pembatalan. */
    private listeningOriginalLabel: string = '';
    /** Tombol label keybind per action, dipakai saat action lain menerima kunci dari swap. */
    private readonly keybindButtons = new Map<InputAction, GameObjects.Text>();
    /** Menyesuaikan label tombol ketika kunci action berubah lewat swap. */
    private readonly onKeybindsChanged = (payload: KeybindsChangedPayload): void => {
        const button = this.keybindButtons.get(payload.action);

        // Tombol yang sedang waiting dibiarkan ditulis finishRebind agar labelnya tidak ditimpa.
        if (button === undefined || button === this.listeningButton)
        {
            return;
        }

        button.setText(payload.keys[0] ?? '-');
        button.setColor('#f8fafc');
    };
    private btnEn: GameObjects.Text | null = null;
    private btnId: GameObjects.Text | null = null;
    private readonly onLanguageChanged = (): void => this.refreshLanguageButtons();
    private centerX: number = 0;
    private centerY: number = 0;

    /** Posisi X untuk ketiga kolom. */
    private colLeftX: number = 0;
    private colCenterX: number = 0;
    private colRightX: number = 0;

    /** Mendaftarkan scene Settings. */
    constructor()
    {
        super('Settings');
    }

    /** Simpan caller scene key untuk Back button. */
    init(data: { caller?: string }): void
    {
        this.callerScene = data?.caller ?? 'MainMenu';
    }

    private callerScene: string = 'MainMenu';

    /** Membuat seluruh UI pengaturan. */
    create(): void
    {
        this.centerX = ScreenConfig.center.x;
        this.centerY = ScreenConfig.center.y;

        // Kolom: kiri, tengah, kanan (setengah lebar layar antar kolom).
        const colGap = ScreenConfig.width / 3;
        this.colLeftX = this.centerX - colGap;
        this.colCenterX = this.centerX;
        this.colRightX = this.centerX + colGap;

        // Inisialisasi InputManager memakai binding tersimpan.
        this.inputManager = new InputManager(this, SettingsManager.getInstance().getBindings());

        // Setup kamera eksplisit: handle kasus scale.width/height = 0 saat launch dari scene paused.
        this.setupCamera();

        this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.handleShutdown, this);
        this.game.events.on(GameEvents.LANGUAGE_CHANGED, this.onLanguageChanged);

        // Peta tombol dibangun ulang saat restart, jadi bersihkan dulu listener lama.
        this.keybindButtons.clear();
        this.game.events.off(GameEvents.KEYBINDS_CHANGED, this.onKeybindsChanged);
        this.game.events.on(GameEvents.KEYBINDS_CHANGED, this.onKeybindsChanged);

        this.createBackground();
        this.createTitle();
        this.createKeybindsColumn();
        this.createAudioColumn();
        this.createLanguageColumn();
        this.createResetButton();
        this.createBackButton();
    }

    /** Setup kamera manual agar tahan saat scene di-launch dari paused game. */
    private setupCamera(): void
    {
        const camera = this.cameras.main;
        const gameScale = this.scale;

        // Gunakan ukuran game aktual, fallback ke ScreenConfig jika 0.
        const width = gameScale.width > 0 ? gameScale.width : ScreenConfig.width;
        const height = gameScale.height > 0 ? gameScale.height : ScreenConfig.height;

        const fit = computeFit(width, height);
        camera.setZoom(fit.scale);
        camera.centerOn(this.centerX, this.centerY);

        // Listen resize untuk update kamera nanti.
        const apply = (): void => {
            const w = gameScale.width > 0 ? gameScale.width : ScreenConfig.width;
            const h = gameScale.height > 0 ? gameScale.height : ScreenConfig.height;
            const f = computeFit(w, h);
            camera.setZoom(f.scale);
            camera.centerOn(this.centerX, this.centerY);
        };
        gameScale.on('resize', apply);
        this.events.once('shutdown', () => gameScale.off('resize', apply));
    }

    /** Membuat latar belakang gelap. */
    private createBackground(): void
    {
        this.add.rectangle(
            0, 0,
            ScreenConfig.width, ScreenConfig.height,
            0x0f172a, 1
        ).setOrigin(0);

        this.add.image(this.centerX, this.centerY, AssetKeys.UiSettings).setOrigin(0.5);
    }

    /** Membuat judul scene. */
    private createTitle(): void
    {
        new TranslatedText(
            this,
            this.centerX,
            this.centerY - 300,
            'settings.screen.title',
            undefined,
            {
                fontFamily: 'Arial Black', fontSize: 48, color: '#ffffff',
                stroke: '#000000', strokeThickness: 8, align: 'center', resolution: 2
            }
        ).setOrigin(0.5);
    }

    /** Membuat kolom Keybinds (kiri). */
    private createKeybindsColumn(): void
    {
        const startY = this.centerY - 180;

        new TranslatedText(
            this,
            this.colLeftX,
            startY,
            'settings.section.keybinds',
            undefined,
            { fontFamily: 'Arial', fontSize: 30, color: '#ffffff' }
        ).setOrigin(0.5);

        REBINDABLE_ACTIONS.forEach((action, index) => {
            const y = startY + 40 + index * 42;
            this.createKeybindRow(action, y, this.colLeftX);
        });
    }

    /** Membuat satu baris keybind: nama action dan tombol terkait. */
    private createKeybindRow(action: InputAction, y: number, colX: number): void
    {
        const labelX = colX - 200;
        const keyX = colX + 20;

        new TranslatedText(
            this,
            labelX, y,
            `settings.keybind.${action}`,
            undefined,
            { fontFamily: 'Arial', fontSize: 22, color: '#f8fafc' }
        ).setOrigin(0, 0.5);

        // Tombol kunci saat ini.
        const currentBinding = this.inputManager.getBinding(action);
        const keyDisplay = currentBinding.length > 0 ? currentBinding[0] : '-';

        const keyButton = this.add.text(
            keyX, y, keyDisplay,
            { fontFamily: 'Arial', fontSize: 22, color: '#ffffff', stroke: '#000000', strokeThickness: 3 }
        ).setOrigin(0, 0.5);
        keyButton.setInteractive({ useHandCursor: true });
        bindButtonAudio(keyButton);
        this.keybindButtons.set(action, keyButton);

        // Klik tombol kunci untuk memulai listening mode.
        keyButton.on('pointerdown', () => {
            this.startListening(action, keyButton);
        });
    }

    /** Memulai mode listening untuk rebind satu action; hanya satu tombol boleh menunggu. */
    private startListening(action: InputAction, button: GameObjects.Text): void
    {
        // Klik tombol yang sama membatalkan waiting tanpa mengubah binding.
        if (this.listeningButton === button)
        {
            this.stopListening(true);
            return;
        }

        // Kembalikan label tombol lama agar tidak ada dua tombol "Waiting..." bersamaan.
        this.stopListening(true);

        const bindingSebelumnya = this.inputManager.getBinding(action)[0] ?? '-';

        this.listeningButton = button;
        this.listeningOriginalLabel = bindingSebelumnya;

        // Tampilkan petunjuk menunggu input dengan bahasa aktif.
        button.setText(LanguageManager.getInstance().t('settings.keybind.waiting'));
        button.setColor('#22c55e');

        const onKey = (event: KeyboardEvent): void => {
            if (event.repeat) return;

            // ESC membatalkan rebind dan tidak pernah dijadikan binding.
            if (event.key === 'Escape')
            {
                this.stopListening(true);
                return;
            }

            // Tombol tak dikenal menggagalkan rebind; label lama dikembalikan.
            if (!this.finishRebind(action, button, event.key))
            {
                this.stopListening(true);
                return;
            }

            // Rebind berhasil: lepas listener tanpa menimpa label baru.
            this.stopListening(false);
        };

        this.rebindKeyHandler = onKey;
        this.input.keyboard?.on('keydown', onKey);
    }

    /** Melepas handler keyboard dan mengembalikan label tombol bila diminta. */
    private stopListening(restore: boolean = true): void
    {
        if (this.rebindKeyHandler !== null)
        {
            this.input.keyboard?.off('keydown', this.rebindKeyHandler);
            this.rebindKeyHandler = null;
        }

        if (restore && this.listeningButton !== null)
        {
            this.listeningButton.setText(this.listeningOriginalLabel);
            this.listeningButton.setColor('#f8fafc');
        }

        this.listeningButton = null;
        this.listeningOriginalLabel = '';
    }

    /** Menyimpan binding baru; mengembalikan false bila tombol tidak dikenal. */
    private finishRebind(action: InputAction, button: GameObjects.Text, newKey: string): boolean
    {
        const keyName = normalizeKeyName(newKey);

        if (keyName === null)
        {
            return false;
        }

        SettingsManager.getInstance().setBinding(action, [keyName]);
        button.setText(keyName);
        button.setColor('#f8fafc');
        return true;
    }

    /** Membuat kolom Audio (tengah) dengan slider volume. */
    private createAudioColumn(): void
    {
        const startY = this.centerY - 180;

        new TranslatedText(
            this,
            this.colCenterX,
            startY,
            'settings.section.audio',
            undefined,
            { fontFamily: 'Arial', fontSize: 30, color: '#ffffff' }
        ).setOrigin(0.5);

        const sliders = [
            { labelKey: 'settings.audio.master', volumeType: 'master' as const },
            { labelKey: 'settings.audio.music', volumeType: 'music' as const },
            { labelKey: 'settings.audio.sfx', volumeType: 'sfx' as const }
        ];

        sliders.forEach((slider, index) => {
            const y = startY + 70 + index * 90;
            this.createVolumeSlider(slider.labelKey, slider.volumeType, y, this.colCenterX);
        });
    }

    /** Membuat satu slider volume. */
    private createVolumeSlider(labelKey: string, volumeType: VolumeType, y: number, colX: number): void
    {
        const labelX = colX - 180;
        const sliderWidth = 260;
        const sliderHeight = 8;
        const sliderX = colX - sliderWidth / 2;
        const initialPct = SettingsManager.getInstance().getVolume(volumeType);

        // Label.
        new TranslatedText(
            this,
            labelX, y,
            labelKey,
            undefined,
            { fontFamily: 'Arial', fontSize: 22, color: '#f8fafc' }
        ).setOrigin(0, 0.5);

        // Nilai persen.
        const valueText = this.add.text(
            colX + 150, y + 40, `${initialPct}%`,
            { fontFamily: 'Arial', fontSize: 20, color: '#ffffff' }
        ).setOrigin(0, 0.5);

        // Background slider (posisi x di tepi kiri, origin 0). Klik di track memindahkan slider.
        const bgBar = this.add.rectangle(
            sliderX, y + 40, sliderWidth, sliderHeight, 0x334155, 1
        ).setOrigin(0, 0.5).setInteractive();

        bgBar.on('pointerdown', (pointer: Input.Pointer) => {
            updateSlider(pointer.worldX);
            isDragging = true;
        });

        // Fill slider.
        const fill = this.add.rectangle(
            sliderX, y + 40, (initialPct / 100) * sliderWidth, sliderHeight, 0x22c55e, 1
        ).setOrigin(0, 0.5);

        // Knob mengikuti nilai tersimpan.
        const knob = this.add.circle(
            sliderX + (initialPct / 100) * sliderWidth, y + 40, 6, 0xffffff, 1
        ).setOrigin(0.5, 0.5).setInteractive({ useHandCursor: true });

        // Interaksi slider.
        let isDragging = false;

        const updateSlider = (pointerX: number) => {
            const relativeX = pointerX - sliderX;
            const pct = Phaser.Math.Clamp(relativeX / sliderWidth, 0, 1);
            const pctInt = Math.round(pct * 100);

            // Update visual.
            fill.setSize(pct * sliderWidth, sliderHeight);
            knob.x = sliderX + pct * sliderWidth;
            valueText.setText(`${pctInt}%`);

            // Update volume Phaser secara real-time via SoundManager.
            SoundManager.getInstance().apply(volumeType, pctInt);
        };

        knob.on('pointerdown', (pointer: Input.Pointer) => {
            updateSlider(pointer.worldX);
            isDragging = true;
        });
        this.input.on('pointermove', (pointer: Input.Pointer) => {
            if (isDragging) updateSlider(pointer.worldX);
        });
        this.input.on('pointerup', () => {
            if (isDragging) {
                isDragging = false;
                // Tulis sekali saat dilepas lewat SettingsManager.
                const pct = Phaser.Math.Clamp((knob.x - sliderX) / sliderWidth, 0, 1);
                SettingsManager.getInstance().setVolume(volumeType, Math.round(pct * 100));
            }
        });
    }

    /** Membuat kolom Language (kanan) dengan tombol EN dan IND. */
    private createLanguageColumn(): void
    {
        const startY = this.centerY - 60;

        new TranslatedText(
            this,
            this.colRightX,
            startY,
            'settings.section.language',
            undefined,
            { fontFamily: 'Arial', fontSize: 30, color: '#ffffff' }
        ).setOrigin(0.5);

        // Tombol EN.
        const btnEn = this.add.text(
            this.colRightX, startY + 60,
            'EN',
            { fontFamily: 'Arial Black', fontSize: 36, color: '#ffffff', stroke: '#000000', strokeThickness: 4 }
        ).setOrigin(0.5);
        btnEn.setInteractive({ useHandCursor: true });
        bindButtonAudio(btnEn);
        btnEn.on('pointerdown', () => {
            LanguageManager.getInstance().setLanguage('en');
        });
        this.btnEn = btnEn;

        // Tombol IND.
        const btnId = this.add.text(
            this.colRightX, startY + 120,
            'IND',
            { fontFamily: 'Arial Black', fontSize: 36, color: '#ffffff', stroke: '#000000', strokeThickness: 4 }
        ).setOrigin(0.5);
        btnId.setInteractive({ useHandCursor: true });
        bindButtonAudio(btnId);
        btnId.on('pointerdown', () => {
            LanguageManager.getInstance().setLanguage('id');
        });
        this.btnId = btnId;

        this.refreshLanguageButtons();
    }

    /** Menandai tombol bahasa yang aktif. */
    private refreshLanguageButtons(): void
    {
        if (this.btnEn === null || this.btnId === null)
        {
            return;
        }

        const active = LanguageManager.getInstance().getLanguage();
        this.btnEn.setColor(active === 'en' ? '#22c55e' : '#ffffff');
        this.btnId.setColor(active === 'id' ? '#22c55e' : '#ffffff');
    }

    /** Membuat tombol Reset di atas tombol Back. */
    private createResetButton(): void
    {
        const btn = new TranslatedText(
            this,
            this.centerX, this.centerY + 260,
            'settings.button.reset',
            undefined,
            { fontFamily: 'Arial Black', fontSize: 28, color: '#f8fafc', stroke: '#000000', strokeThickness: 4 }
        ).setOrigin(0.5);
        btn.setInteractive({ useHandCursor: true });
        bindButtonAudio(btn);

        btn.on('pointerdown', () => {
            SettingsManager.getInstance().resetAll();
            LanguageManager.getInstance().setLanguage(LanguageConfig.defaultLanguage);
            this.scene.restart({ caller: this.callerScene });
        });
    }

    /** Membuat tombol Back di bagian bawah tengah. */
    private createBackButton(): void
    {
        const btn = new TranslatedText(
            this,
            this.centerX, this.centerY + 320,
            'settings.button.back',
            undefined,
            { fontFamily: 'Arial Black', fontSize: 32, color: '#ffffff', stroke: '#000000', strokeThickness: 4 }
        ).setOrigin(0.5);
        btn.setInteractive({ useHandCursor: true });
        bindButtonAudio(btn);

        btn.on('pointerdown', () => {

            // Kembali ke caller (MainMenu atau Pause).
            if (this.callerScene === 'Pause')
            {
                this.scene.stop(); // tutup Settings, Pause tetap tampil
            }
            else
            {
                this.scene.start('MainMenu'); // dari MainMenu, ganti scene
            }
        });
    }

    /** Melepas listener dan InputManager saat scene berhenti. */
    private handleShutdown(): void
    {
        // Label tidak dikembalikan: DisplayList sudah menghancurkan objek Text lebih dulu saat shutdown.
        this.stopListening(false);
        this.game.events.off(GameEvents.KEYBINDS_CHANGED, this.onKeybindsChanged);
        this.game.events.off(GameEvents.LANGUAGE_CHANGED, this.onLanguageChanged);
        this.inputManager.destroy();
    }
}