import type * as Phaser from 'phaser';
import { GameEvents } from '../config/GameEvents';
import { DEFAULT_INPUT_BINDINGS, REBINDABLE_ACTIONS } from '../config/InputBindings';
import {
    DEFAULT_VOLUMES,
    SettingsConfig,
    VOLUME_TYPES,
    type VolumeMap,
    type VolumeType
} from '../config/SettingsConfig';
import type { InputAction } from '../types/InputAction';
import type { InputBindingMap } from '../config/InputBindings';
import { normalizeKeyName } from '../utils/normalizeKeyName';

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
 * Sumber tunggal keybind dan volume pemain. Membaca storage sekali saat dibuat,
 * menyimpan tiap perubahan, dan mengumumkannya lewat emitter global.
 */
export class SettingsManager
{
    private readonly bindings = new Map<InputAction, readonly string[]>();
    private readonly volumes: Record<VolumeType, number> = { ...DEFAULT_VOLUMES };
    private emitter?: Phaser.Events.EventEmitter;

    private constructor()
    {
        for (const action of REBINDABLE_ACTIONS)
        {
            this.bindings.set(action, DEFAULT_INPUT_BINDINGS[action]);
        }

        this.applyStoredBindings();
        this.applyStoredVolumes();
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
        const result: Record<InputAction, readonly string[]> = { ...DEFAULT_INPUT_BINDINGS };

        for (const [action, keys] of this.bindings)
        {
            result[action] = [...keys];
        }

        return result;
    }

    /** Mengganti satu binding lalu menyimpan dan mengumumkannya. */
    public setBinding(action: InputAction, keyNames: readonly string[]): void
    {
        if (!(REBINDABLE_ACTIONS as readonly InputAction[]).includes(action))
        {
            return;
        }

        const keys: string[] = [];

        for (const keyName of keyNames)
        {
            const normalized = normalizeKeyName(keyName);

            if (normalized !== null && !keys.includes(normalized))
            {
                keys.push(normalized);
            }
        }

        if (keys.length === 0)
        {
            return;
        }

        this.bindings.set(action, keys);
        this.persistBindings();
        this.emitter?.emit(GameEvents.KEYBINDS_CHANGED, { action, keys: [...keys] } satisfies KeybindsChangedPayload);
    }

    /** Persentase volume satu tipe. */
    public getVolume(type: VolumeType): number
    {
        return this.volumes[type];
    }

    /** Salinan seluruh volume. */
    public getVolumes(): VolumeMap
    {
        return { ...this.volumes };
    }

    /** Mengganti satu volume, menyimpan, lalu mengumumkannya. */
    public setVolume(type: VolumeType, pct: number): void
    {
        if (!Number.isFinite(pct))
        {
            return;
        }

        const clamped = Math.max(0, Math.min(100, Math.round(pct)));
        this.volumes[type] = clamped;
        this.persistVolumes();
        this.emitter?.emit(GameEvents.VOLUME_CHANGED, { type, pct: clamped } satisfies VolumeChangedPayload);
    }

    /** Mengembalikan seluruh pengaturan ke nilai awal dan menghapus kunci storage. */
    public resetAll(): void
    {
        for (const action of REBINDABLE_ACTIONS)
        {
            const keys = DEFAULT_INPUT_BINDINGS[action];
            this.bindings.set(action, keys);
            this.emitter?.emit(GameEvents.KEYBINDS_CHANGED, {
                action,
                keys: [...keys]
            } satisfies KeybindsChangedPayload);
        }

        for (const type of VOLUME_TYPES)
        {
            const pct = DEFAULT_VOLUMES[type];
            this.volumes[type] = pct;
            this.emitter?.emit(GameEvents.VOLUME_CHANGED, { type, pct } satisfies VolumeChangedPayload);
        }

        try
        {
            window.localStorage.removeItem(SettingsConfig.keybindsStorageKey);
            window.localStorage.removeItem(SettingsConfig.volumeStorageKey);
        }
        catch
        {
            // Storage bisa diblokir; nilai default sudah berlaku di memori.
        }
    }

    /** Membaca binding tersimpan dan memakainya hanya jika sah. */
    private applyStoredBindings(): void
    {
        try
        {
            const raw = window.localStorage.getItem(SettingsConfig.keybindsStorageKey);

            if (raw === null)
            {
                return;
            }

            const stored: unknown = JSON.parse(raw);

            if (typeof stored !== 'object' || stored === null || Array.isArray(stored))
            {
                return;
            }

            const record = stored as Record<string, unknown>;

            for (const action of REBINDABLE_ACTIONS)
            {
                const value = record[action];

                if (!Array.isArray(value))
                {
                    continue;
                }

                const keys: string[] = [];

                for (const entry of value)
                {
                    if (typeof entry !== 'string')
                    {
                        continue;
                    }

                    const normalized = normalizeKeyName(entry);

                    if (normalized !== null && !keys.includes(normalized))
                    {
                        keys.push(normalized);
                    }
                }

                if (keys.length > 0)
                {
                    this.bindings.set(action, keys);
                }
            }
        }
        catch
        {
            // Data rusak atau storage diblokir; default sudah terpasang di konstruktor.
        }
    }

    /** Membaca volume tersimpan dan memakainya hanya jika bulat 0 sampai 100. */
    private applyStoredVolumes(): void
    {
        try
        {
            const raw = window.localStorage.getItem(SettingsConfig.volumeStorageKey);

            if (raw === null)
            {
                return;
            }

            const stored: unknown = JSON.parse(raw);

            if (typeof stored !== 'object' || stored === null || Array.isArray(stored))
            {
                return;
            }

            const record = stored as Record<string, unknown>;

            for (const type of VOLUME_TYPES)
            {
                const value = record[type];

                if (typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 100)
                {
                    this.volumes[type] = value;
                }
            }
        }
        catch
        {
            // Data rusak atau storage diblokir; default sudah terpasang di konstruktor.
        }
    }

    /** Menulis binding tersimpan, tanpa menyentuh action yang tidak bisa di-rebind. */
    private persistBindings(): void
    {
        try
        {
            const record: Record<string, readonly string[]> = {};

            for (const action of REBINDABLE_ACTIONS)
            {
                record[action] = this.bindings.get(action) ?? [];
            }

            window.localStorage.setItem(SettingsConfig.keybindsStorageKey, JSON.stringify(record));
        }
        catch
        {
            // Gagal simpan tidak boleh mematikan game.
        }
    }

    /** Menulis seluruh volume ke storage. */
    private persistVolumes(): void
    {
        try
        {
            window.localStorage.setItem(SettingsConfig.volumeStorageKey, JSON.stringify(this.volumes));
        }
        catch
        {
            // Gagal simpan tidak boleh mematikan game.
        }
    }
}
