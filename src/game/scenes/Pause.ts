import { Scene } from 'phaser';
import { GameEvents } from '../config/GameEvents';
import { DEFAULT_INPUT_BINDINGS } from '../config/InputBindings';
import { PauseConfig } from '../config/PauseConfig';
import { ScreenConfig } from '../config/ScreenConfig';
import { InputAction } from '../types/InputAction';
import { TranslatedText } from '../ui/TranslatedText';
import { bindDesignCamera } from '../utils/designCamera';

/** Overlay pause di atas gameplay; isinya masih placeholder. TEMP */
export class Pause extends Scene
{
    /** Mendaftarkan scene Pause. */
    constructor()
    {
        super('Pause');
    }

    /** Menampilkan overlay dan menunggu klik atau ESC untuk resume. */
    create(): void
    {
        const center = ScreenConfig.center;

        this.add.rectangle(
            center.x,
            center.y,
            ScreenConfig.width,
            ScreenConfig.height,
            PauseConfig.overlay.color,
            PauseConfig.overlay.alpha
        );

        new TranslatedText(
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

        new TranslatedText(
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

        // Tombol Settings di bawah hint.
        const btnSettings = new TranslatedText(this, center.x, center.y + PauseConfig.hint.offsetY + 60, 'pause.button.settings', undefined, {
            fontFamily: 'Arial Black', fontSize: 28, color: '#ffffff',
            stroke: '#000000', strokeThickness: 4
        }).setOrigin(0.5);
        btnSettings.setInteractive({ useHandCursor: true });
        btnSettings.on('pointerdown', (
            _pointer: Phaser.Input.Pointer,
            _localX: number,
            _localY: number,
            event: Phaser.Types.Input.EventData
        ) => {

            // Batalkan event scene-level Pause supaya klik ini tidak memicu resume.
            // Memakai container event Phaser, bukan pointer.event (DOM), karena
            // yang dibatalkan harus POINTER_DOWN di InputPlugin scene ini.
            event.stopPropagation();

            // Launch Settings scene (Game & Pause tetap paused), beri tahu caller.
            this.scene.launch('Settings', { caller: 'Pause' });

        });

        bindDesignCamera(this);

        // Klik melanjutkan game hanya kalau Settings tidak sedang terbuka.
        // Pakai on, bukan once, supaya klik yang diblokir tidak menghabiskan listener.
        this.input.on('pointerdown', () => {

            if (this.scene.isActive('Settings'))
            {
                return;
            }

            // Minta PauseManager melanjutkan gameplay dan HUD.
            this.game.events.emit(GameEvents.PAUSE_RESUME);

        });

        const pauseKey = DEFAULT_INPUT_BINDINGS[InputAction.Pause][0];

        // Scene Game berhenti update saat paused, jadi tombol resume ditangani di sini.
        this.input.keyboard?.on(`keydown-${pauseKey}`, (event: KeyboardEvent) => {

            // Abaikan auto-repeat dan jangan resume saat Settings sedang terbuka.
            if (event.repeat || this.scene.isActive('Settings'))
            {
                return;
            }

            this.game.events.emit(GameEvents.PAUSE_RESUME);

        });
    }
}
