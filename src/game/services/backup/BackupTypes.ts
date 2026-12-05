import type { ProfileSettings } from '../profile/SettingsDefaults';
import type { Profile } from '../profile/ProfileTypes';

/** Penanda format file backup agar file lain tidak diterima. */
export const BACKUP_MARKER = 'cosmos backup';

/** Bentuk file backup profil yang diunduh dan diimpor kembali. */
export interface BackupFile
{
    /** Penanda format; wajib sama dengan BACKUP_MARKER. */
    marker: string;
    /** Versi skema profil yang membuat file ini. */
    version: number;
    /** Nama pemain. */
    name: string;
    /** Skor tertinggi. */
    highScore: number;
    /** Seluruh pengaturan profil. */
    settings: ProfileSettings;
}

/** Hasil pembacaan file backup: profil siap pakai atau alasan penolakan internal. */
export type BackupParseResult = { ok: true; profile: Profile } | { ok: false; reason: string };
