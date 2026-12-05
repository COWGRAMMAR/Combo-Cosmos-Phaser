import { REBINDABLE_ACTIONS } from './InputBindings';

/** Nilai awal dan daftar action yang bisa di-rebind; penyimpanan ada di profile service. */
export const SettingsConfig = {
    defaultVolume: 100,
    rebindableActions: REBINDABLE_ACTIONS
} as const;

export type VolumeType = 'master' | 'music' | 'sfx';

export const VOLUME_TYPES = ['master', 'music', 'sfx'] as const satisfies readonly VolumeType[];

export type VolumeMap = Readonly<Record<VolumeType, number>>;

export const DEFAULT_VOLUMES: VolumeMap = {
    master: SettingsConfig.defaultVolume,
    music: SettingsConfig.defaultVolume,
    sfx: SettingsConfig.defaultVolume
};
