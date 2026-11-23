import { Scene, GameObjects, Input } from 'phaser';
import { InputManager } from '../systems/InputManager';
import { LanguageManager } from '../systems/LanguageManager';
import { DEFAULT_INPUT_BINDINGS } from '../config/InputBindings';
import { InputAction } from '../types/InputAction';
import { TranslatedText } from '../ui/TranslatedText';
import { ScreenConfig } from '../config/ScreenConfig';
import { GameEvents } from '../config/GameEvents';
import { bindDesignCamera } from '../utils/designCamera';

/**
 * Scene pengaturan game dengan tiga section: Keybinds, Audio, dan Language.
 * Di-launch dari MainMenu atau Pause. Semua pengaturan tersimpan ke localStorage.
 */
export class Settings extends Scene
{
    private inputManager!: InputManager;
    private centerX: number = 0;
    private centerY: number = 0;

    // State listening untuk rebind keybind.
    private listeningAction: InputAction | null = null;

    /** Mendaftarkan scene Settings. */
    constructor()
    {
        super('Settings');
    }

    /** Membuat seluruh UI pengaturan. */
    create(): void
    {
        this.centerX = ScreenConfig.center.x;
        this.centerY = ScreenConfig.center.y;

        // Inisialisasi InputManager untuk membaca dan mengubah keybind.
        this.inputManager = new InputManager(this);

        bindDesignCamera(this);

        this.createBackground();
        this.createTitle();
        this.createKeybindsSection();
        this.createAudioSection();
        this.createLanguageSection();
        this.createBackButton();
    }

    /** Membuat latar belakang gelap. */
    private createBackground(): void
    {
        this.add.rectangle(
            0, 0,
            ScreenConfig.width, ScreenConfig.height,
            0x0f172a, 1
        ).setOrigin(0);
    }

    /** Membuat judul scene. */
    private createTitle(): void
    {
        new TranslatedText(
            this,
            this.centerX,
            this.centerY - 220,
            'settings.screen.title',
            undefined,
            {
                fontFamily: 'Arial Black', fontSize: 48, color: '#ffffff',
                stroke: '#000000', strokeThickness: 8, align: 'center', resolution: 2
            }
        ).setOrigin(0.5);
    }

    /** Membuat section Keybinds. */
    private createKeybindsSection(): void
    {
        const startY = this.centerY - 140;

        new TranslatedText(
            this,
            this.centerX,
            startY,
            'settings.section.keybinds',
            undefined,
            { fontFamily: 'Arial', fontSize: 30, color: '#94a3b8' }
        ).setOrigin(0.5);

        // Daftar action yang bisa di-rebind (kecuali Pause dan DiscardModifier).
        const rebindableActions: InputAction[] = [
            InputAction.MoveUp,
            InputAction.MoveDown,
            InputAction.MoveLeft,
            InputAction.MoveRight,
            InputAction.Fire,
            InputAction.Dash,
            InputAction.Slot1,
            InputAction.Slot2,
            InputAction.Slot3
        ];

        rebindableActions.forEach((action, index) => {
            const y = startY + 40 + index * 42;
            this.createKeybindRow(action, y);
        });
    }

    /** Membuat satu baris keybind: nama action dan tombol terkait. */
    private createKeybindRow(action: InputAction, y: number): void
    {
        const labelX = this.centerX - 150;
        const keyX = this.centerX + 50;

        // Label nama action.
        const actionName = this.getActionDisplayName(action);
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
            { fontFamily: 'Arial', fontSize: 22, color: '#2563eb' }
        ).setOrigin(0, 0.5).setInteractive({ useHandCursor: true });

        // Klik tombol kunci untuk memulai listening mode.
        keyButton.on('pointerdown', () => {
            this.startListening(action, keyButton);
        });
    }

    /** Memulai mode listening untuk rebind satu action. */
    private startListening(action: InputAction, button: GameObjects.Text): void
    {
        this.listeningAction = action;

        // Tampilkan indikator listening pada tombol.
        button.setText('...');
        button.setColor('#22c55e');

        // Listener sekali untuk tombol baru.
        const onKey = (event: KeyboardEvent) => {
            if (event.repeat) return;
            this.finishRebind(action, button, event.key);
            this.input.keyboard?.off('keydown', onKey);
        };

        const onPointer = (pointer: Input.Pointer) => {
            // Mapping tombol mouse ke nama string sederhana.
            const mouseName = this.getMouseButtonName(pointer);
            this.finishRebind(action, button, mouseName);
            this.input.off('pointerdown', onPointer);
        };

        this.input.keyboard?.on('keydown', onKey);
        this.input.once('pointerdown', onPointer);

        // ESC untuk batal.
        const onEsc = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                this.cancelListening(button);
                this.input.keyboard?.off('keydown', onEsc);
                this.input.keyboard?.off('keydown', onKey);
                this.input.off('pointerdown', onPointer);
            }
        };
        this.input.keyboard?.on('keydown', onEsc);
    }

    /** Selesai rebind: simpan binding baru dan perbarui tampilan. */
    private finishRebind(action: InputAction, button: GameObjects.Text, newKey: string): void
    {
        // Jika newKey adalah tombol mouse, translate ke nama yang dikenali Phaser.
        const keyName = this.normalizeKeyName(newKey);

        if (keyName)
        {
            this.inputManager.rebind(action, [keyName]);
            button.setText(keyName);
            button.setColor('#f8fafc');
        }

        this.listeningAction = null;
    }

    /** Batal listening, kembalikan tampilan tombol ke semula. */
    private cancelListening(button: GameObjects.Text): void
    {
        this.listeningAction = null;
        button.setColor('#2563eb');
    }

    /** Normalisasi nama tombol agar sesuai dengan Phaser KeyboardPlugin.addKey. */
    private normalizeKeyName(key: string): string | null
    {
        const upper = key.toUpperCase();

        // Tombol mouse.
        if (upper === 'MOUSELEFT') return 'MOUSE_LEFT';
        if (upper === 'MOUSERIGHT') return 'MOUSE_RIGHT';

        // Tombol tungkat A-Z, 0-9, F1-F12, arah, dll.
        const validKeys = [
            'A','B','C','D','E','F','G','H','I','J','K','L','M',
            'N','O','P','Q','R','S','T','U','V','W','X','Y','Z',
            '0','1','2','3','4','5','6','7','8','9',
            'F1','F2','F3','F4','F5','F6','F7','F8','F9','F10','F11','F12',
            'UP','DOWN','LEFT','RIGHT',
            'SPACE','ESC','ENTER','TAB','SHIFT','CTRL','ALT',
            'MOUSE_LEFT','MOUSE_RIGHT'
        ];

        return validKeys.includes(upper) ? upper : null;
    }

    /** Dapatkan nama tombol mouse dari pointer. */
    private getMouseButtonName(pointer: Input.Pointer): string
    {
        // pointer.leftButtonDown, rightButtonDown, middleButtonDown.
        // Ini dipanggil dari pointerdown, kita cek which button.
        // Phaser Pointer tidak langsung expose button yang ditekan di handler,
        // jadi kita gunakan default MOUSE_LEFT.
        return 'MOUSE_LEFT';
    }

    /** Dapatkan nama display untuk action. */
    private getActionDisplayName(action: InputAction): string
    {
        const names: Record<InputAction, string> = {
            [InputAction.MoveUp]: 'Move Up',
            [InputAction.MoveDown]: 'Move Down',
            [InputAction.MoveLeft]: 'Move Left',
            [InputAction.MoveRight]: 'Move Right',
            [InputAction.Fire]: 'Fire',
            [InputAction.Dash]: 'Dash',
            [InputAction.Slot1]: 'Slot 1',
            [InputAction.Slot2]: 'Slot 2',
            [InputAction.Slot3]: 'Slot 3'
        };
        return names[action] ?? action;
    }

    /** Membuat section Audio dengan slider volume. */
    private createAudioSection(): void
    {
        const startY = this.centerY + 60;

        new TranslatedText(
            this,
            this.centerX,
            startY,
            'settings.section.audio',
            undefined,
            { fontFamily: 'Arial', fontSize: 30, color: '#94a3b8' }
        ).setOrigin(0.5);

        const sliders = [
            { labelKey: 'settings.audio.master', volumeType: 'master' },
            { labelKey: 'settings.audio.music', volumeType: 'music' },
            { labelKey: 'settings.audio.sfx', volumeType: 'sfx' }
        ];

        sliders.forEach((slider, index) => {
            const y = startY + 40 + index * 50;
            this.createVolumeSlider(slider.labelKey, slider.volumeType, y);
        });
    }

    /** Membuat satu slider volume. */
    private createVolumeSlider(labelKey: string, volumeType: 'master' | 'music' | 'sfx', y: number): void
    {
        const labelX = this.centerX - 150;
        const sliderX = this.centerX;
        const sliderWidth = 200;
        const sliderHeight = 8;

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
            this.centerX + 130, y, '100%',
            { fontFamily: 'Arial', fontSize: 20, color: '#94a3b8' }
        ).setOrigin(0, 0.5);

        // Background slider.
        const bg = this.add.rectangle(
            sliderX, y, sliderWidth, sliderHeight, 0x334155, 1
        ).setOrigin(0.5, 0.5);

        // Fill slider.
        const fill = this.add.rectangle(
            sliderX - sliderWidth / 2 + sliderWidth / 2, y, sliderWidth / 2, sliderHeight, 0x22c55e, 1
        ).setOrigin(0, 0.5);

        // Knob.
        const knob = this.add.circle(
            sliderX, y, 6, 0xffffff, 1
        ).setOrigin(0.5, 0.5).setInteractive({ useHandCursor: true });

        // Simpan referensi untuk update.
        const sliderData = { fill, knob, valueText, volumeType, sliderX, sliderWidth };

        // Interaksi slider.
        let isDragging = false;

        const updateSlider = (pointer: Input.Pointer) => {
            const relativeX = pointer.x - (sliderX - sliderWidth / 2);
            const pct = Phaser.Math.Clamp(relativeX / sliderWidth, 0, 1);
            const pctInt = Math.round(pct * 100);

            // Update visual.
            fill.width = pct * sliderWidth;
            knob.x = sliderX - sliderWidth / 2 + pct * sliderWidth;
            valueText.setText(`${pctInt}%`);

            // Update volume Phaser secara real-time.
            const volume = pctInt / 100;
            this.setVolume(volumeType, volume);
        };

        knob.on('pointerdown', () => { isDragging = true; });
        this.input.on('pointermove', (pointer: Input.Pointer) => {
            if (isDragging) updateSlider(pointer);
        });
        this.input.on('pointerup', () => {
            if (isDragging) {
                isDragging = false;
                // Simpan ke localStorage saat selesai drag.
                const pct = Phaser.Math.Clamp((knob.x - (sliderX - sliderWidth / 2)) / sliderWidth, 0, 1);
                this.saveVolume(volumeType, Math.round(pct * 100));
            }
        });
    }

    /** Atur volume Phaser untuk tipe tertentu. */
    private setVolume(type: 'master' | 'music' | 'sfx', volume: number): void
    {
        if (type === 'master')
        {
            this.sound.volume = volume;
        }
        // Music dan SFX diatur melalui volume individual saat diputar;
        // untuk sekarang, master volume dijadikan referensi utama.
    }

    /** Simpan volume ke localStorage. */
    private saveVolume(type: 'master' | 'music' | 'sfx', pct: number): void
    {
        try
        {
            const stored = window.localStorage.getItem('combo-cosmos.settings.volume');
            const volumes = stored ? JSON.parse(stored) : {};
            volumes[type] = pct;
            window.localStorage.setItem('combo-cosmos.settings.volume', JSON.stringify(volumes));
        }
        catch
        {
            // Gagal simpan localStorage tidak boleh mematikan game.
        }
    }

    /** Membuat section Language dengan tombol EN dan IND. */
    private createLanguageSection(): void
    {
        const startY = this.centerY + 220;

        new TranslatedText(
            this,
            this.centerX,
            startY,
            'settings.section.language',
            undefined,
            { fontFamily: 'Arial', fontSize: 30, color: '#94a3b8' }
        ).setOrigin(0.5);

        const currentLang = LanguageManager.getInstance().getLanguage();

        // Tombol EN.
        const btnEn = this.add.text(
            this.centerX - 80, startY + 40,
            'EN',
            { fontFamily: 'Arial Black', fontSize: 28, color: currentLang === 'en' ? '#22c55e' : '#94a3b8' }
        ).setOrigin(0.5).setInteractive({ useHandCursor: true });
        btnEn.on('pointerdown', () => {
            LanguageManager.getInstance().setLanguage('en');
            this.updateLanguageButtonColors();
        });

        // Tombol IND.
        const btnId = this.add.text(
            this.centerX + 80, startY + 40,
            'IND',
            { fontFamily: 'Arial Black', fontSize: 28, color: currentLang === 'id' ? '#22c55e' : '#94a3b8' }
        ).setOrigin(0.5).setInteractive({ useHandCursor: true });
        btnId.on('pointerdown', () => {
            LanguageManager.getInstance().setLanguage('id');
            this.updateLanguageButtonColors();
        });
    }

    /** Perbarui warna tombol bahasa sesuai bahasa aktif. */
    private updateLanguageButtonColors(): void
    {
        // Dipanggil setelah setLanguage; semua TranslatedText otomatis refresh.
        // Warna tombol diupdate saat scene dibuat ulang atau bisa ditambahkan listener.
    }

    /** Membuat tombol Back di bagian bawah. */
    private createBackButton(): void
    {
        const btn = this.add.text(
            this.centerX, this.centerY + 320,
            'Kembali',
            { fontFamily: 'Arial Black', fontSize: 32, color: '#ffffff', stroke: '#000000', strokeThickness: 4 }
        ).setOrigin(0.5).setInteractive({ useHandCursor: true });

        btn.on('pointerdown', () => {
            // Kembali ke MainMenu. Pause akan ditangani oleh pemanggil.
            this.scene.start('MainMenu');
        });
    }

    /** Melepas InputManager saat scene berhenti. */
    override shutdown(): void
    {
        this.inputManager.destroy();
        super.shutdown();
    }
}