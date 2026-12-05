import { StorageKeys, backupKeyFor } from './StorageKeys';
import type { StorageResult } from './StorageResult';

/**
 * Pembungkus generik localStorage untuk sistem save.
 * Tidak tahu apa pun soal profile, run, versi, atau isi data; tanpa Phaser.
 */
export class StorageLayer
{
    /** Menandai bahwa storage pernah bermasalah selama sesi ini (sticky). */
    private _storageProblem: boolean = false;

    /**
     * Membaca key dan mengurai JSON-nya.
     * Key kosong atau error akses menjadi `empty`; JSON invalid menjadi `corrupt` beserta teks mentahnya.
     */
    public read(key: string): StorageResult
    {
        let raw: string | null;

        try
        {
            raw = window.localStorage.getItem(key);
        }
        catch
        {
            // Storage diblokir atau melempar error: perlakukan seperti key belum ada.
            return { status: 'empty' };
        }

        if (raw === null)
        {
            return { status: 'empty' };
        }

        try
        {
            return { status: 'ok', data: JSON.parse(raw) as unknown };
        }
        catch
        {
            return { status: 'corrupt', raw };
        }
    }

    /**
     * Menulis value ke key sebagai JSON.
     * Gagal serialisasi (misal `undefined`) maupun gagal setItem menyalakan flag masalah.
     */
    public write(key: string, value: unknown): boolean
    {
        let json: string;

        try
        {
            json = JSON.stringify(value);
        }
        catch
        {
            this._storageProblem = true;
            return false;
        }

        // JSON.stringify(undefined) bukan string, sehingga tidak ada yang bisa ditulis.
        if (json === undefined)
        {
            this._storageProblem = true;
            return false;
        }

        try
        {
            window.localStorage.setItem(key, json);
            return true;
        }
        catch
        {
            this._storageProblem = true;
            return false;
        }
    }

    /** Menghapus key. Kegagalan akses menyalakan flag masalah. */
    public remove(key: string): boolean
    {
        try
        {
            window.localStorage.removeItem(key);
            return true;
        }
        catch
        {
            this._storageProblem = true;
            return false;
        }
    }

    /**
     * Menyalin teks mentah ke key cadangan tanpa lewat `write()`.
     * Karena isinya memang bukan JSON, setItem dipanggil langsung.
     */
    public copyRawToBackup(key: string, raw: string): boolean
    {
        try
        {
            window.localStorage.setItem(backupKeyFor(key), raw);
            return true;
        }
        catch
        {
            this._storageProblem = true;
            return false;
        }
    }

    /** Apakah storage pernah gagal ditulis/dihapus atau saat probe; tidak pernah turun lagi. */
    public get storageProblem(): boolean
    {
        return this._storageProblem;
    }

    /**
     * Menguji storage dengan menulis key probe, membaca balik, lalu menghapusnya.
     * Gagal di langkah mana pun menyalakan flag; sukses tidak meninggalkan key sisa.
     */
    public probe(): boolean
    {
        if (!this.write(StorageKeys.PROBE, StorageKeys.PROBE_SENTINEL))
        {
            return false;
        }

        const result = this.read(StorageKeys.PROBE);

        if (result.status !== 'ok' || result.data !== StorageKeys.PROBE_SENTINEL)
        {
            // Read tidak menyalakan flag (empty/corrupt adalah hasil sah), jadi nyalakan di sini.
            this._storageProblem = true;
            return false;
        }

        return this.remove(StorageKeys.PROBE);
    }
}

/** Instan storage bersama untuk seluruh aplikasi; probe dipanggil eksplisit saat boot. */
export const storageLayer = new StorageLayer();
