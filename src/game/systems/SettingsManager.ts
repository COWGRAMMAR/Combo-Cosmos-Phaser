import type * as Phaser from 'phaser';
import { GameEvents } from '../config/GameEvents';
import { DEFAULT_INPUT_BINDINGS, REBINDABLE_ACTIONS, type InputBindingMap } from '../config/InputBindings';
import { DEFAULT_VOLUMES, VOLUME_TYPES, type VolumeMap, type VolumeType } from '../config/SettingsConfig';
import { profileService } from '../services/profile/ProfileService';
import { InputAction } from '../types/InputAction';

/** Pembawa event saat binding action berubah. */
export interface KeybindsChangedPayload
{
    action: InputAction;
    keys: readonly string[];
}

/** Pembawa event saat volume berubah. */
export interface VolumeChangedPayload
{
    type: VolumeType;
    pct: number;
}

let cachedManager: SettingsManager | undefined;

/**
 * Adapter tanpa state untuk keybind dan volume: membaca dan menulis lewat profile service,
 * lalu mengumumkan perubahan ke emitter global. API-nya dipertahankan agar pemanggil lama tidak berubah.
 */
export class SettingsManager
{
    private emitter?: Phaser.Events.EventEmitter;

    private constructor()
    {
    }

    /** Mengambil instance tunggal, membuatnya kalau belum ada. */
    public static getInstance(): SettingsManager
    {
        if (cachedManager === undefined)
        {
            cachedManager = new SettingsManager();
        }

        return cachedManager;
    }

    /** Menyimpan emitter global supaya perubahan menjangkau scene mana pun. */
    public attachEvents(emitter: Phaser.Events.EventEmitter): void
    {
        this.emitter = emitter;
    }

    /** Salinan seluruh binding, termasuk action yang tidak bisa di-rebind. */
    public getBindings(): InputBindingMap
    {
        return { ...DEFAULT_INPUT_BINDINGS, ...profileService.getSettings().keybinds };
    }

    /** Persentase volume satu tipe dari settings profil. */
    public getVolume(type: VolumeType): number
    {
        return profileService.getSettings().volumes[type];
    }

    /** Salinan seluruh volume dari settings profil. */
    public getVolumes(): VolumeMap
    {
        return { ...profileService.getSettings().volumes };
    }

    /** Menulis satu binding lalu mengumumkan semua action yang berubah, termasuk partner swap. */
    public setBinding(action: InputAction, keyNames: readonly string[]): void
    {
        if (!(REBINDABLE_ACTIONS as readonly InputAction[]).includes(action) || keyNames.length === 0)
        {
            return;
        }

        const before = this.getBindings();

        profileService.updateSettings({
            keybinds: { ...before, [action]: keyNames }
        });

        const after = this.getBindings();

        for (const changed of Object.values(InputAction))
        {
            const oldKeys = before[changed];
            const newKeys = after[changed];

            if (oldKeys.length !== newKeys.length || oldKeys.some((key, index) => key !== newKeys[index]))
            {
                this.emitter?.emit(GameEvents.KEYBINDS_CHANGED, {
                    action: changed,
                    keys: [...newKeys]
                } satisfies KeybindsChangedPayload);
            }
        }
    }

    /** Menulis satu volume lewat profile service lalu mengumumkan nilainya. */
    public setVolume(type: VolumeType, pct: number): void
    {
        if (!Number.isFinite(pct))
        {
            return;
        }

        const clamped = Math.max(0, Math.min(100, Math.round(pct)));

        profileService.updateSettings({
            volumes: { ...this.getVolumes(), [type]: clamped }
        });

        this.emitter?.emit(GameEvents.VOLUME_CHANGED, { type, pct: clamped } satisfies VolumeChangedPayload);
    }

    /** Mengembalikan settings ke default lewat profile service dan mengumumkan tiap perubahan. */
    public resetAll(): void
    {
        profileService.resetSettings();

        for (const action of REBINDABLE_ACTIONS)
        {
            const keys = DEFAULT_INPUT_BINDINGS[action];

            this.emitter?.emit(GameEvents.KEYBINDS_CHANGED, {
                action,
                keys: [...keys]
            } satisfies KeybindsChangedPayload);
        }

        for (const type of VOLUME_TYPES)
        {
            const pct = DEFAULT_VOLUMES[type];

            this.emitter?.emit(GameEvents.VOLUME_CHANGED, { type, pct } satisfies VolumeChangedPayload);
        }
    }
}
