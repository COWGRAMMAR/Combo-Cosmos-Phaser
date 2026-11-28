import { REBINDABLE_ACTIONS } from './InputBindings';

/** Kunci localStorage dan nilai awal untuk pengaturan pemain. */
export const SettingsConfig = {
    keybindsStorageKey: 'combo-cosmos.settings.keybinds',
    volumeStorageKey: 'combo-cosmos.settings.volume',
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
