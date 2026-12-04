import { storageLayer } from '../storage/StorageLayer';
import { StorageKeys } from '../storage/StorageKeys';
import type { InputAction } from '../../types/InputAction';
import { DEFAULT_SETTINGS, type ProfileSettings } from './SettingsDefaults';
import { normalizeName, sanitizeSettingsPatch, validateProfile } from './ProfileValidator';
import { PROFILE_VERSION, type Profile, type ProfileLoadStatus } from './ProfileTypes';

/** Menyalin settings beserta array tombol supaya pemanggil tidak memegang referensi internal. */
function cloneSettings(settings: ProfileSettings): ProfileSettings
{
    const keybinds: Record<InputAction, readonly string[]> = { ...settings.keybinds };

    for (const action of Object.keys(keybinds) as InputAction[])
    {
        keybinds[action] = [...keybinds[action]];
    }

    return {
        language: settings.language,
        keybinds,
        volumes: { ...settings.volumes }
    };
}

/**
 * Pemegang satu profil valid di memori. Storage hanya efek samping; service ini
 * tidak mengenal scene, UI, atau LanguageManager.
 */
export class ProfileService
{
    private static cached: ProfileService | undefined;

    private currentProfile: Profile | null = null;
    private pendingSettings: ProfileSettings = cloneSettings(DEFAULT_SETTINGS);
    private loaded = false;
    private loadStatus: ProfileLoadStatus = 'missing';
    private recoveredFlag = false;

    private constructor()
    {
    }

    /** Mengambil instance tunggal, membuatnya kalau belum ada. */
    public static getInstance(): ProfileService
    {
        if (ProfileService.cached === undefined)
        {
            ProfileService.cached = new ProfileService();
        }

        return ProfileService.cached;
    }

    /** Membaca profil sekali saat boot dan mengembalikan statusnya; panggilan ulang memakai cache. */
    public load(): ProfileLoadStatus
    {
        if (this.loaded)
        {
            return this.loadStatus;
        }

        this.loaded = true;

        const result = storageLayer.read(StorageKeys.PROFILE);

        if (result.status === 'empty')
        {
            storageLayer.remove(StorageKeys.RUN);
            this.loadStatus = 'missing';
            return this.loadStatus;
        }

        if (result.status === 'corrupt')
        {
            storageLayer.copyRawToBackup(StorageKeys.PROFILE, result.raw);
            storageLayer.remove(StorageKeys.RUN);
            this.recoveredFlag = true;
            this.loadStatus = 'recovered';
            return this.loadStatus;
        }

        const validation = validateProfile(result.data);

        if (!validation.ok)
        {
            storageLayer.write(StorageKeys.PROFILE + StorageKeys.CORRUPT_SUFFIX, JSON.stringify(result.data));
            storageLayer.remove(StorageKeys.RUN);
            this.recoveredFlag = true;
            this.loadStatus = 'recovered';
            return this.loadStatus;
        }

        this.currentProfile = validation.profile;

        if (validation.repaired)
        {
            storageLayer.write(StorageKeys.PROFILE, validation.profile);
        }

        this.loadStatus = 'existing';
        return this.loadStatus;
    }

    /** Mengambil penanda "profile dipulihkan" tepat sekali, lalu menghapusnya. */
    public consumeRecoveredFlag(): boolean
    {
        const flag = this.recoveredFlag;
        this.recoveredFlag = false;
        return flag;
    }

    /** Status pembacaan profil saat boot; dipakai UI untuk memilih popup nama atau menu. */
    public getLoadStatus(): ProfileLoadStatus
    {
        return this.loadStatus;
    }

    /** Mengganti profil aktif dari backup; memulihkan profil lama bila tulis disk gagal. */
    public replaceProfile(profile: Profile): boolean
    {
        const previous = this.currentProfile;
        const next: Profile = {
            ...profile,
            settings: cloneSettings(profile.settings)
        };

        this.currentProfile = next;

        if (storageLayer.write(StorageKeys.PROFILE, this.currentProfile))
        {
            return true;
        }

        this.currentProfile = previous;
        return false;
    }

    /** Salinan profil aktif, atau null bila belum ada profil. */
    public getProfile(): Profile | null
    {
        if (this.currentProfile === null)
        {
            return null;
        }

        return {
            ...this.currentProfile,
            settings: cloneSettings(this.currentProfile.settings)
        };
    }

    /** Salinan settings profil aktif, atau settings tertunda sebelum profil dibuat. */
    public getSettings(): ProfileSettings
    {
        return cloneSettings(this.currentProfile?.settings ?? this.pendingSettings);
    }

    /**
     * Memperbarui sebagian settings memori dulu, lalu menulis profil bila sudah ada.
     * Tidak meng-emit event dan tidak memanggil LanguageManager.
     */
    public updateSettings(patch: Partial<ProfileSettings>): boolean
    {
        const merged = sanitizeSettingsPatch(patch, this.getSettings());

        if (this.currentProfile !== null)
        {
            this.currentProfile.settings = merged;
            storageLayer.write(StorageKeys.PROFILE, this.currentProfile);
            return true;
        }

        this.pendingSettings = merged;
        return true;
    }

    /** Mengembalikan seluruh settings ke default tanpa menyentuh nama dan highscore. */
    public resetSettings(): void
    {
        this.updateSettings(DEFAULT_SETTINGS);
    }

    /** Membuat profil baru dari settings tertunda; nama invalid ditolak. */
    public createProfile(name: string): boolean
    {
        const normalized = normalizeName(name);

        if (normalized === null)
        {
            return false;
        }

        const profile: Profile = {
            version: PROFILE_VERSION,
            name: normalized,
            highScore: 0,
            settings: cloneSettings(this.pendingSettings)
        };

        this.currentProfile = profile;
        storageLayer.write(StorageKeys.PROFILE, profile);
        return true;
    }

    /** Menulis highscore hanya bila skor valid dan lebih besar dari rekor saat ini. */
    public commitHighScore(score: number): boolean
    {
        if (this.currentProfile === null || !Number.isFinite(score) || score <= this.currentProfile.highScore)
        {
            return false;
        }

        this.currentProfile.highScore = score;
        storageLayer.write(StorageKeys.PROFILE, this.currentProfile);
        return true;
    }

    /** Menghapus profil dan run, lalu mengembalikan settings tertunda ke default. */
    public deleteProfile(): void
    {
        storageLayer.remove(StorageKeys.PROFILE);
        storageLayer.remove(StorageKeys.RUN);
        this.currentProfile = null;
        this.pendingSettings = cloneSettings(DEFAULT_SETTINGS);
    }
}

/** Instan bersama untuk seluruh aplikasi. */
export const profileService = ProfileService.getInstance();
