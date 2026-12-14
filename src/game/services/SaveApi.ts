import { profileService } from './profile/ProfileService';
import type { ProfileLoadStatus } from './profile/ProfileTypes';
import { runService } from './run/RunService';
import type { RunSnapshot } from './run/RunTypes';
import { storageLayer } from './storage/StorageLayer';

/** Ringkasan kondisi save saat boot yang bisa dikonsumsi UI. */
export interface BootState
{
    /** Apakah profil sudah ada di memori. */
    hasProfile: boolean;
    /** Status pembacaan profil saat boot. */
    status: ProfileLoadStatus;
    /** Apakah profil dipulihkan dari data rusak (sekali pakai). */
    recovered: boolean;
    /** Apakah storage pernah bermasalah selama sesi ini. */
    storageProblem: boolean;
}

/**
 * Facade tipis untuk seluruh kebutuhan save dari UI. Semua method hanya
 * meneruskan ke profile/run service atau storage layer; state sesi di sini
 * hanya flag saran backup dan warning storage.
 */
class SaveApi
{
    private lastCommitWasRecord = false;

    private backupSuggested = false;

    private storageWarningConsumed = false;

    /** Mengambil kondisi save sekali saat boot; flag recovered langsung dihabiskan. */
    public getBootState(): BootState
    {
        return {
            hasProfile: profileService.getProfile() !== null,
            status: profileService.getLoadStatus(),
            recovered: profileService.consumeRecoveredFlag(),
            storageProblem: storageLayer.storageProblem
        };
    }

    /** Membuat profil baru dari nama yang diketik pemain. */
    public createProfile(name: string): boolean
    {
        return profileService.createProfile(name);
    }

    /** Menjawab apakah ada run tersimpan yang bisa dilanjutkan. */
    public hasValidRun(): boolean
    {
        return runService.hasValidRun();
    }

    /** Memulai run baru dengan membuang snapshot lama. */
    public startNewRun(): void
    {
        runService.discardRun();
    }

    /** Mengambil snapshot run lalu menghabiskan key-nya. */
    public continueRun(): RunSnapshot | null
    {
        return runService.consumeRun();
    }

    /** Menyimpan snapshot run (checkpoint wave clear). */
    public saveRun(snapshot: RunSnapshot): boolean
    {
        return runService.saveRun(snapshot);
    }

    /** Membuang run tersimpan tanpa membacanya. */
    public discardRun(): void
    {
        runService.discardRun();
    }

    /** Menyimpan highscore baru dan mencatat apakah itu memecahkan rekor. */
    public commitHighScore(score: number): boolean
    {
        this.lastCommitWasRecord = profileService.commitHighScore(score);

        return this.lastCommitWasRecord;
    }

    /** Saran backup hanya muncul saat rekor baru, storage bermasalah, dan sekali per sesi. */
    public shouldSuggestBackup(): boolean
    {
        if (!this.lastCommitWasRecord || !storageLayer.storageProblem || this.backupSuggested)
        {
            return false;
        }

        this.backupSuggested = true;
        return true;
    }

    /** Mewakili warning storage yang tampil satu kali per sesi. */
    public consumeStorageWarning(): boolean
    {
        if (!storageLayer.storageProblem || this.storageWarningConsumed)
        {
            return false;
        }

        this.storageWarningConsumed = true;
        return true;
    }

    /** Apakah storage pernah gagal selama sesi ini. */
    public get storageProblem(): boolean
    {
        return storageLayer.storageProblem;
    }
}

/** Instan bersama untuk seluruh aplikasi. */
export const saveApi = new SaveApi();
