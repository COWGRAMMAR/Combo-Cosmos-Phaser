import * as Phaser from 'phaser';
import { PopupConfig, type PopupStyle, type PopupStyleName } from '../config/PopupConfig';
import { ScreenConfig } from '../config/ScreenConfig';
import { AssetManager } from '../systems/AssetManager';
import type { TranslationParams } from '../types/Language';
import { bindButtonAudio } from './bindButtonAudio';
import { TranslatedText } from './TranslatedText';

/** Satu tombol popup: label terjemahan + aksi dengan nilai input saat ini. */
export interface PopupAction
{
    /** Key bahasa untuk label tombol. */
    labelKey: string;
    /** Dipanggil saat tombol ditekan, membawa nilai input terkini. */
    onClick: (value: string) => void;
    /** Gaya tombol; `danger` untuk aksi destruktif seperti keluar. */
    variant?: 'default' | 'danger';
}

/** Opsi popup: judul, body opsional, input opsional, daftar aksi, dan ESC opsional. */
export interface PopupOptions
{
    /** Key bahasa untuk judul popup. */
    titleKey: string;
    /** Params untuk judul, mis. nama dan skor. */
    titleParams?: TranslationParams;
    /** Key bahasa untuk baris keterangan tambahan di bawah judul. */
    bodyKey?: string;
    /** Params untuk baris keterangan tambahan. */
    bodyParams?: TranslationParams;
    /** Bila diisi, popup menampilkan input nama dengan batas karakter ini. */
    inputMaxLength?: number;
    /** Tombol aksi, urut kiri ke kanan. */
    actions: readonly PopupAction[];
    /** Bila diisi, ESC memicu callback ini (mis. batal). */
    onEscape?: () => void;
    style?: PopupStyleName;
}

/**
 * Komponen popup resmi: panel + scrim, judul, body opsional, input opsional,
 * tombol aksi bervariant, dan pesan error opsional.
 * Murni UI; semua aksi diserahkan ke callback pemanggil.
 */
export class Popup extends Phaser.GameObjects.Container
{
    private readonly style: PopupStyle;

    private readonly actions: readonly PopupAction[];

    private readonly maxLength: number | undefined;

    private readonly sceneEvents: Phaser.Events.EventEmitter;

    private keyboard: Phaser.Input.Keyboard.KeyboardPlugin | undefined;

    private valueText: Phaser.GameObjects.Text | undefined;

    private message: TranslatedText | undefined;

    private escHandler: ((event: KeyboardEvent) => void) | undefined;

    private value = '';

    /** Menyusun scrim, panel, judul, body, input, pesan, dan tombol lalu memasang listener. */
    constructor(scene: Phaser.Scene, options: PopupOptions)
    {
        super(scene, ScreenConfig.center.x, ScreenConfig.center.y);

        this.style = PopupConfig.styles[options.style ?? 'default'];
        this.actions = options.actions;
        this.maxLength = options.inputMaxLength;
        this.sceneEvents = scene.events;

        // Scrim full-screen menyerap klik di luar panel.
        const scrim = new Phaser.GameObjects.Rectangle(
            scene,
            0,
            0,
            ScreenConfig.width,
            ScreenConfig.height,
            PopupConfig.scrim.color,
            PopupConfig.scrim.alpha
        ).setOrigin(0.5).setInteractive();
        this.add(scrim);

        const assetKey = this.style.assetKey;
        const panel = assetKey === undefined
            ? new Phaser.GameObjects.Rectangle(
                scene,
                0,
                0,
                PopupConfig.panel.width,
                PopupConfig.panel.height,
                PopupConfig.panel.color,
                PopupConfig.panel.alpha
            ).setStrokeStyle(PopupConfig.panel.borderThickness, PopupConfig.panel.borderColor)
            : scene.add.image(
                this.style.imageOffsetX,
                this.style.imageOffsetY,
                AssetManager.resolve(assetKey).texture
            ).setDisplaySize(this.style.imageWidth, this.style.imageHeight);
        this.add(panel);

        const title = new TranslatedText(scene, 0, this.style.titleOffsetY, options.titleKey, options.titleParams, {
            fontFamily: PopupConfig.title.fontFamily,
            fontSize: PopupConfig.title.fontSize,
            color: PopupConfig.title.color,
            align: 'center',
            resolution: 2
        }).setOrigin(0.5);
        this.add(title);

        if (options.bodyKey !== undefined)
        {
            const body = new TranslatedText(scene, 0, this.style.bodyOffsetY, options.bodyKey, options.bodyParams, {
                fontFamily: PopupConfig.body.fontFamily,
                fontSize: PopupConfig.body.fontSize,
                color: PopupConfig.body.color,
                align: 'center',
                wordWrap: { width: this.style.panelWidth - 60 },
                resolution: 2
            }).setOrigin(0.5);
            this.add(body);
        }

        if (this.maxLength !== undefined)
        {
            this.buildInput(scene);
        }

        this.message = new TranslatedText(scene, 0, this.style.messageOffsetY, 'save.popup.name.invalid', undefined, {
            fontFamily: PopupConfig.message.fontFamily,
            fontSize: PopupConfig.message.fontSize,
            color: PopupConfig.message.color,
            align: 'center',
            resolution: 2
        }).setOrigin(0.5).setVisible(false);
        this.add(this.message);

        this.buildButtons(scene);

        scene.add.existing(this);
        this.setDepth(PopupConfig.depth);

        if (this.maxLength !== undefined)
        {
            this.keyboard = scene.input.keyboard ?? undefined;
            this.keyboard?.on('keydown', this.handleKeyDown);
        }

        if (options.onEscape !== undefined)
        {
            this.keyboard = scene.input.keyboard ?? undefined;
            this.escHandler = (event: KeyboardEvent): void => {
                if (event.repeat)
                {
                    return;
                }
                options.onEscape?.();
            };
            this.keyboard?.on('keydown-ESC', this.escHandler);
        }

        this.sceneEvents.once(Phaser.Scenes.Events.SHUTDOWN, this.handleShutdown, this);
    }

    /** Menutup popup secara manual dari pemanggil. */
    public close(): void
    {
        this.destroy();
    }

    /** Menampilkan pesan error di bawah panel dengan key terjemahan tertentu. */
    public showMessage(key: string): void
    {
        this.message?.setKey(key).setVisible(true);
    }

    /** Membangun baris nilai input dan hint tombol. */
    private buildInput(scene: Phaser.Scene): void
    {
        this.valueText = new Phaser.GameObjects.Text(scene, 0, this.style.inputOffsetY, '_', {
            fontFamily: PopupConfig.input.fontFamily,
            fontSize: PopupConfig.input.fontSize,
            color: PopupConfig.input.color,
            resolution: 2
        }).setOrigin(0.5);
        this.add(this.valueText);

        const hint = new TranslatedText(
            scene,
            0,
            this.style.inputOffsetY + PopupConfig.input.hintOffsetY,
            'save.popup.name.hint',
            undefined,
            {
                fontFamily: PopupConfig.input.hintFontFamily,
                fontSize: PopupConfig.input.hintFontSize,
                color: PopupConfig.input.hintColor,
                resolution: 2
            }
        ).setOrigin(0.5);
        this.add(hint);
    }

    /** Membuat tombol berurutan horizontal dan memusatkannya. */
    private buildButtons(scene: Phaser.Scene): void
    {
        const buttons = this.actions.map((action) => {
            const initialColor = action.variant === 'danger'
                ? PopupConfig.button.dangerColor
                : PopupConfig.button.color;

            return new TranslatedText(
                scene,
                0,
                this.style.buttonOffsetY,
                action.labelKey,
                undefined,
                {
                    fontFamily: PopupConfig.button.fontFamily,
                    fontSize: PopupConfig.button.fontSize,
                    color: initialColor,
                    resolution: 2
                }
            ).setOrigin(0.5);
        });

        const totalWidth = buttons.reduce((sum, button) => sum + button.width, 0)
            + PopupConfig.button.gap * Math.max(buttons.length - 1, 0);
        let cursor = -totalWidth / 2;

        buttons.forEach((button, index) => {
            button.setX(cursor + button.width / 2);
            cursor += button.width + PopupConfig.button.gap;

            const action = this.actions[index];
            const initialColor = action.variant === 'danger'
                ? PopupConfig.button.dangerColor
                : PopupConfig.button.color;
            const hoverColor = action.variant === 'danger'
                ? PopupConfig.button.dangerHoverColor
                : PopupConfig.button.hoverColor;

            button.setInteractive({ useHandCursor: true });
            bindButtonAudio(button);
            button.on('pointerover', () => button.setColor(hoverColor));
            button.on('pointerout', () => button.setColor(initialColor));
            button.on('pointerdown', (
                _pointer: Phaser.Input.Pointer,
                _localX: number,
                _localY: number,
                event: Phaser.Types.Input.EventData
            ) => {
                event.stopPropagation();
                action.onClick(this.value);
            });

            this.add(button);
        });
    }

    /** Menangani karakter printable, Backspace, dan Enter saat input aktif. */
    private readonly handleKeyDown = (event: KeyboardEvent): void =>
    {
        if (event.key === 'Backspace')
        {
            this.value = this.value.slice(0, -1);
            this.renderValue();
            return;
        }

        if (event.key === 'Enter')
        {
            this.actions[0]?.onClick(this.value);
            return;
        }

        if (event.key.length === 1 && !event.ctrlKey && !event.altKey && !event.metaKey)
        {
            if (this.value.length < (this.maxLength ?? 0))
            {
                this.value += event.key;
                this.renderValue();
            }
        }
    };

    /** Menulis nilai input ke layar, garis bawah saat kosong. */
    private renderValue(): void
    {
        this.valueText?.setText(this.value === '' ? '_' : this.value);
    }

    /** Melepas listener saat scene ditutup. */
    private handleShutdown(): void
    {
        this.detachKeyboard();
    }

    /** Melepas listener keyboard (input & ESC) dan shutdown; aman dipanggil berulang. */
    private detachKeyboard(): void
    {
        this.keyboard?.off('keydown', this.handleKeyDown);

        if (this.escHandler !== undefined)
        {
            this.keyboard?.off('keydown-ESC', this.escHandler);
            this.escHandler = undefined;
        }

        this.keyboard = undefined;
        this.sceneEvents.off(Phaser.Scenes.Events.SHUTDOWN, this.handleShutdown, this);
    }

    /** Membersihkan listener sebelum container dihancurkan. */
    public destroy(fromScene?: boolean): void
    {
        this.detachKeyboard();

        super.destroy(fromScene);
    }
}
