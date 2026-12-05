import { profileService } from '../profile/ProfileService';
import { PROFILE_VERSION, type Profile } from '../profile/ProfileTypes';
import { validateProfile } from '../profile/ProfileValidator';
import { runService } from '../run/RunService';
import { BACKUP_MARKER, type BackupFile, type BackupParseResult } from './BackupTypes';

/**
 * Export dan import profil di atas profile service.
 * Sumber export adalah profil di memori, bukan string mentah localStorage.
 */
export class BackupService
{
    /** Membentuk file backup dari profil aktif; null bila belum ada profil. */
    public exportProfile(): string | null
    {
        const profile = profileService.getProfile();

        if (profile === null)
        {
            return null;
        }

        const file: BackupFile = {
            marker: BACKUP_MARKER,
            version: PROFILE_VERSION,
            name: profile.name,
            highScore: profile.highScore,
            settings: profile.settings
        };

        return JSON.stringify(file);
    }

    /** Mengurai teks file backup; satu field yang butuh perbaikan menolak seluruh file. */
    public parseBackupFile(raw: string): BackupParseResult
    {
        let parsed: unknown;

        try
        {
            parsed = JSON.parse(raw) as unknown;
        }
        catch
        {
            return { ok: false, reason: 'JSON backup tidak valid.' };
        }

        if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed))
        {
            return { ok: false, reason: 'Isi backup bukan objek.' };
        }

        const record = parsed as Record<string, unknown>;

        if (record.marker !== BACKUP_MARKER)
        {
            return { ok: false, reason: 'Penanda backup tidak dikenal.' };
        }

        if (record.version !== PROFILE_VERSION)
        {
            return { ok: false, reason: 'Versi backup tidak dikenal.' };
        }

        const validation = validateProfile(parsed);

        if (!validation.ok)
        {
            return { ok: false, reason: validation.reason };
        }

        if (validation.repaired)
        {
            return { ok: false, reason: 'Sebagian field backup tidak valid.' };
        }

        return { ok: true, profile: validation.profile };
    }

    /** Menimpa profil aktif dengan hasil import; gagal write tidak menghapus run. */
    public importProfile(profile: Profile): boolean
    {
        if (!profileService.replaceProfile(profile))
        {
            return false;
        }

        runService.discardRun();
        return true;
    }
}

/** Instan bersama untuk seluruh aplikasi. */
export const backupService = new BackupService();
