import type { ProfileSettings } from './SettingsDefaults';

/** Versi skema profil; versi yang tidak dikenal diperlakukan corrupt tanpa migrasi. */
export const PROFILE_VERSION = 1;

/** Nama cadangan saat nama profil kosong, terlalu panjang, atau bukan string. */
export const DEFAULT_NAME = 'Player';

/** Satu profil lokal berisi identitas, highscore, dan seluruh pengaturan. */
export interface Profile {
    /** Versi skema profil saat ini. */
    version: number;
    /** Nama pemain yang sudah dibersihkan. */
    name: string;
    /** Skor tertinggi yang pernah dicapai. */
    highScore: number;
    /** Pengaturan yang menjadi satu-satunya sumber kebenaran. */
    settings: ProfileSettings;
}

/** Hasil pembacaan profil saat boot yang bisa dikonsumsi UI. */
export type ProfileLoadStatus = 'existing' | 'missing' | 'recovered';

/** Hasil validasi: profile bersih beserta penanda perbaikan, atau alasan kegagalan. */
export type ProfileValidationResult =
    | { ok: true; profile: Profile; repaired: boolean }
    | { ok: false; reason: string };
