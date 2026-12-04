import * as Phaser from 'phaser';
import { PopupConfig } from '../config/PopupConfig';
import { ScreenConfig } from '../config/ScreenConfig';
import type { TranslationParams } from '../types/Language';
import { TranslatedText } from './TranslatedText';

/** Satu tombol popup: label terjemahan + aksi dengan nilai input saat ini. */
export interface PlaceholderPopupAction
{
    /** Key bahasa untuk label tombol. */
    labelKey: string;
    /** Dipanggil saat tombol ditekan, membawa nilai input terkini. */
    onClick: (value: string) => void;
}

/** Opsi popup: judul, batas input opsional, dan daftar aksi. */
export interface PlaceholderPopupOptions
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
    actions: readonly PlaceholderPopupAction[];
}

/**
 * Popup uji sederhana: satu panel, judul, input opsional, dan tombol aksi.
 * Murni UI; semua aksi diserahkan ke callback pemanggil.
 * TEMP: popup uji, ganti dengan UI menu final.
 */
export class PlaceholderPopup extends Phaser.GameObjects.Container
{
    private readonly actions: readonly PlaceholderPopupAction[];

    private readonly maxLength: number | undefined;

    private readonly sceneEvents: Phaser.Events.EventEmitter;

    private keyboard: Phaser.Input.Keyboard.KeyboardPlugin | undefined;

    private valueText: Phaser.GameObjects.Text | undefined;

    private value = '';

    /** Menyusun panel, judul, input, dan tombol lalu memasang listener keyboard. */
    constructor(scene: Phaser.Scene, options: PlaceholderPopupOptions)
    {
        super(scene, ScreenConfig.center.x, ScreenConfig.center.y);

        this.actions = options.actions;
        this.maxLength = options.inputMaxLength;
        this.sceneEvents = scene.events;

        const panel = new Phaser.GameObjects.Rectangle(
            scene,
            0,
            0,
            PopupConfig.panel.width,
            PopupConfig.panel.height,
            PopupConfig.panel.color,
            PopupConfig.panel.alpha
        ).setStrokeStyle(PopupConfig.panel.borderThickness, PopupConfig.panel.borderColor);
        this.add(panel);

        const title = new TranslatedText(scene, 0, PopupConfig.title.offsetY, options.titleKey, options.titleParams, {
            fontFamily: PopupConfig.title.fontFamily,
            fontSize: PopupConfig.title.fontSize,
            color: PopupConfig.title.color,
            align: 'center',
            resolution: 2
        }).setOrigin(0.5);
        this.add(title);

        if (options.bodyKey !== undefined)
        {
            const body = new TranslatedText(scene, 0, PopupConfig.body.offsetY, options.bodyKey, options.bodyParams, {
                fontFamily: PopupConfig.body.fontFamily,
                fontSize: PopupConfig.body.fontSize,
                color: PopupConfig.body.color,
                align: 'center',
                resolution: 2
            }).setOrigin(0.5);
            this.add(body);
        }

        if (this.maxLength !== undefined)
        {
            this.buildInput(scene);
        }

        this.buildButtons(scene);

        scene.add.existing(this);
        this.setDepth(PopupConfig.depth);

        if (this.maxLength !== undefined)
        {
            this.keyboard = scene.input.keyboard ?? undefined;
            this.keyboard?.on('keydown', this.handleKeyDown);
        }

        this.sceneEvents.once(Phaser.Scenes.Events.SHUTDOWN, this.handleShutdown, this);
    }

    /** Menutup popup secara manual dari pemanggil. */
    public close(): void
    {
        this.destroy();
    }

    /** Membangun baris nilai input dan hint tombol. */
    private buildInput(scene: Phaser.Scene): void
    {
        this.valueText = new Phaser.GameObjects.Text(scene, 0, PopupConfig.input.offsetY, '_', {
            fontFamily: PopupConfig.input.fontFamily,
            fontSize: PopupConfig.input.fontSize,
            color: PopupConfig.input.color,
            resolution: 2
        }).setOrigin(0.5);
        this.add(this.valueText);

        const hint = new TranslatedText(
            scene,
            0,
            PopupConfig.input.offsetY + PopupConfig.input.hintOffsetY,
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
        const buttons = this.actions.map((action) => new TranslatedText(
            scene,
            0,
            PopupConfig.button.offsetY,
            action.labelKey,
            undefined,
            {
                fontFamily: PopupConfig.button.fontFamily,
                fontSize: PopupConfig.button.fontSize,
                color: PopupConfig.button.color,
                resolution: 2
            }
        ).setOrigin(0.5));

        const totalWidth = buttons.reduce((sum, button) => sum + button.width, 0)
            + PopupConfig.button.gap * Math.max(buttons.length - 1, 0);
        let cursor = -totalWidth / 2;

        buttons.forEach((button, index) => {
            button.setX(cursor + button.width / 2);
            cursor += button.width + PopupConfig.button.gap;

            button.setInteractive({ useHandCursor: true });
            button.on('pointerdown', () => this.actions[index].onClick(this.value));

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

    /** Melepas listener keyboard dan shutdown; aman dipanggil berulang. */
    private detachKeyboard(): void
    {
        this.keyboard?.off('keydown', this.handleKeyDown);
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
