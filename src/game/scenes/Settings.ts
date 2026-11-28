import * as Phaser from 'phaser';
import { Scene, GameObjects, Input } from 'phaser';
import { InputManager } from '../systems/InputManager';
import { LanguageManager } from '../systems/LanguageManager';
import { InputAction } from '../types/InputAction';
import { TranslatedText } from '../ui/TranslatedText';
import { ScreenConfig } from '../config/ScreenConfig';
import { computeFit } from '../utils/computeFit';

/**
 * Scene pengaturan game dengan tiga kolom: Keybinds, Audio, dan Language.
 * Di-launch dari MainMenu atau Pause. Semua pengaturan tersimpan ke localStorage.
 */
export class Settings extends Scene
{
    private inputManager!: InputManager;
    private rebindKeyHandler: ((event: KeyboardEvent) => void) | null = null;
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

        // Inisialisasi InputManager untuk membaca dan mengubah keybind.
        this.inputManager = new InputManager(this);

        // Setup kamera eksplisit: handle kasus scale.width/height = 0 saat launch dari scene paused.
        this.setupCamera();

        this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.handleShutdown, this);

        this.createBackground();
        this.createTitle();
        this.createKeybindsColumn();
        this.createAudioColumn();
        this.createLanguageColumn();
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

        // Klik tombol kunci untuk memulai listening mode.
        keyButton.on('pointerdown', () => {
            this.startListening(action, keyButton);
        });
    }

    /** Memulai mode listening untuk rebind satu action. */
    private startListening(action: InputAction, button: GameObjects.Text): void
    {
        // Hentikan listening sebelumnya jika pengguna klik tombol lain.
        this.stopListening();

        const bindingSebelumnya = this.inputManager.getBinding(action)[0] ?? '-';

        // Tampilkan petunjuk menunggu input dengan bahasa aktif.
        button.setText(LanguageManager.getInstance().t('settings.keybind.waiting'));
        button.setColor('#22c55e');

        const onKey = (event: KeyboardEvent): void => {
            if (event.repeat) return;

            // ESC membatalkan rebind dan tidak pernah dijadikan binding.
            if (event.key === 'Escape')
            {
                button.setText(bindingSebelumnya);
                button.setColor('#f8fafc');
                this.stopListening();
                return;
            }

            this.finishRebind(action, button, event.key);
            this.stopListening();
        };

        this.rebindKeyHandler = onKey;
        this.input.keyboard?.on('keydown', onKey);
    }

    /** Melepas listener keyboard untuk rebind yang sedang berjalan. */
    private stopListening(): void
    {
        if (this.rebindKeyHandler)
        {
            this.input.keyboard?.off('keydown', this.rebindKeyHandler);
            this.rebindKeyHandler = null;
        }
    }

    /** Selesai rebind: simpan binding baru dan perbarui tampilan. */
    private finishRebind(action: InputAction, button: GameObjects.Text, newKey: string): void
    {
        const keyName = this.normalizeKeyName(newKey);

        if (keyName)
        {
            this.inputManager.rebind(action, [keyName]);
            button.setText(keyName);
            button.setColor('#f8fafc');
        }
    }

    /**
     * Normalisasi KeyboardEvent.key ke nama tombol Phaser KeyboardPlugin.addKey.
     * Mouse dikecualikan (klik dipakai untuk membuka mode listening), dan ESC
     * dikecualikan (dipakai untuk batal dan menu pause).
     */
    private normalizeKeyName(key: string): string | null
    {
        // Petakan nilai event.key khusus ke nama tombol Phaser.
        const specialKeys: Record<string, string> = {
            'ARROWUP': 'UP',
            'ARROWDOWN': 'DOWN',
            'ARROWLEFT': 'LEFT',
            'ARROWRIGHT': 'RIGHT',
            ' ': 'SPACE',
            'CONTROL': 'CTRL'
        };

        const upper = key.toUpperCase();
        const name = specialKeys[upper] ?? upper;

        // ESC tidak boleh diikat ke action apa pun.
        if (name === 'ESC' || name === 'ESCAPE') return null;

        // Tombol tunggal A-Z, 0-9, F1-F12, arah, dll.
        const validKeys = [
            'A','B','C','D','E','F','G','H','I','J','K','L','M',
            'N','O','P','Q','R','S','T','U','V','W','X','Y','Z',
            '0','1','2','3','4','5','6','7','8','9',
            'F1','F2','F3','F4','F5','F6','F7','F8','F9','F10','F11','F12',
            'UP','DOWN','LEFT','RIGHT',
            'SPACE','ENTER','TAB','SHIFT','CTRL','ALT'
        ];

        return validKeys.includes(name) ? name : null;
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
            { fontFamily: 'Arial', fontSize: 30, color: '#94a3b8' }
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
    private createVolumeSlider(labelKey: string, volumeType: 'master' | 'music' | 'sfx', y: number, colX: number): void
    {
        const labelX = colX - 180;
        const sliderWidth = 260;
        const sliderHeight = 8;
        const sliderX = colX - sliderWidth / 2;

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
            colX + 150, y + 40, '100%',
            { fontFamily: 'Arial', fontSize: 20, color: '#94a3b8' }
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
            sliderX, y + 40, sliderWidth, sliderHeight, 0x22c55e, 1
        ).setOrigin(0, 0.5);

        // Knob (default di tepi kanan = 100%).
        const knob = this.add.circle(
            sliderX + sliderWidth, y + 40, 6, 0xffffff, 1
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

            // Update volume Phaser secara real-time.
            const volume = pctInt / 100;
            this.setVolume(volumeType, volume);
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
                // Simpan ke localStorage saat selesai drag.
                const pct = Phaser.Math.Clamp((knob.x - sliderX) / sliderWidth, 0, 1);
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

    /** Membuat kolom Language (kanan) dengan tombol EN dan IND. */
    private createLanguageColumn(): void
    {
        const startY = this.centerY - 180;

        new TranslatedText(
            this,
            this.colRightX,
            startY,
            'settings.section.language',
            undefined,
            { fontFamily: 'Arial', fontSize: 30, color: '#94a3b8' }
        ).setOrigin(0.5);

        // Tombol EN.
        const btnEn = this.add.text(
            this.colRightX, startY + 60,
            'EN',
            { fontFamily: 'Arial Black', fontSize: 36, color: '#ffffff', stroke: '#000000', strokeThickness: 4 }
        ).setOrigin(0.5);
        btnEn.setInteractive({ useHandCursor: true });
        btnEn.on('pointerdown', () => {
            LanguageManager.getInstance().setLanguage('en');
        });

        // Tombol IND.
        const btnId = this.add.text(
            this.colRightX, startY + 120,
            'IND',
            { fontFamily: 'Arial Black', fontSize: 36, color: '#ffffff', stroke: '#000000', strokeThickness: 4 }
        ).setOrigin(0.5);
        btnId.setInteractive({ useHandCursor: true });
        btnId.on('pointerdown', () => {
            LanguageManager.getInstance().setLanguage('id');
        });
    }

    /** Membuat tombol Back di bagian bawah tengah. */
    private createBackButton(): void
    {
        const btn = this.add.text(
            this.centerX, this.centerY + 320,
            'Kembali',
            { fontFamily: 'Arial Black', fontSize: 32, color: '#ffffff', stroke: '#000000', strokeThickness: 4 }
        ).setOrigin(0.5);
        btn.setInteractive({ useHandCursor: true });

        btn.on('pointerdown', () => {
            // Kembali ke caller (MainMenu atau Pause).
            if (this.callerScene === 'Pause')
            {
                this.scene.stop(); // tutup Settings, Pause tetap jalan
            }
            else
            {
                this.scene.start('MainMenu'); // dari MainMenu, ganti scene
            }
        });
    }

    /** Melepas InputManager dan listener rebind saat scene berhenti. */
    private handleShutdown(): void
    {
        this.stopListening();
        this.inputManager.destroy();
    }
}