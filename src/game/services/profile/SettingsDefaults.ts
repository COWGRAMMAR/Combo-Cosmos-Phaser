import { LanguageConfig } from '../../config/language/LanguageConfig';
import { DEFAULT_INPUT_BINDINGS, type InputBindingMap } from '../../config/InputBindings';
import { DEFAULT_VOLUMES, type VolumeMap } from '../../config/SettingsConfig';
import type { LanguageCode } from '../../types/Language';

/**
 * Nilai awal seluruh pengaturan profil: satu tempat untuk bahasa, keybind, dan volume.
 * Tipe sudah dilebarkan supaya field tidak terkunci pada nilai literal default.
 */
export const DEFAULT_SETTINGS: {
    language: LanguageCode;
    keybinds: InputBindingMap;
    volumes: VolumeMap;
} = {
    language: LanguageConfig.defaultLanguage,
    keybinds: { ...DEFAULT_INPUT_BINDINGS },
    volumes: { ...DEFAULT_VOLUMES }
};

/** Bentuk settings yang ikut tersimpan di dalam profil. */
export type ProfileSettings = typeof DEFAULT_SETTINGS;
