import { storageLayer } from '../storage/StorageLayer';
import { StorageKeys } from '../storage/StorageKeys';
import { validateRunSnapshot } from './RunSnapshotValidator';
import type { RunLoadResult, RunSnapshot } from './RunTypes';

/**
 * Menyimpan dan membaca satu snapshot run di `cosmos:run`.
 * Service murni tanpa Phaser; pengambilan data gameplay ada di tahap berikutnya.
 */
export class RunService
{
    /** Menulis snapshot setelah divalidasi; yang invalid ditolak tanpa merusak run lama. */
    public saveRun(snapshot: RunSnapshot): boolean
    {
        const validation = validateRunSnapshot(snapshot);

        if (!validation.ok)
        {
            console.warn(`[RunService] saveRun ditolak: ${validation.reason}`);
            return false;
        }

        return storageLayer.write(StorageKeys.RUN, validation.snapshot);
    }

    /** Membaca status run; data rusak atau tidak sah dibuang beserta key-nya. */
    public loadRun(): RunLoadResult
    {
        const result = storageLayer.read(StorageKeys.RUN);

        if (result.status === 'empty')
        {
            return { status: 'empty' };
        }

        if (result.status === 'corrupt')
        {
            this.discardInvalid('JSON run rusak.');
            return { status: 'invalid', reason: 'JSON run rusak.' };
        }

        const validation = validateRunSnapshot(result.data);

        if (!validation.ok)
        {
            this.discardInvalid(validation.reason);
            return { status: 'invalid', reason: validation.reason };
        }

        return { status: 'valid', snapshot: validation.snapshot };
    }

    /** Menjawab apakah ada run yang bisa dilanjutkan, memakai jalur validasi yang sama dengan `loadRun`. */
    public hasValidRun(): boolean
    {
        return this.loadRun().status === 'valid';
    }

    /** Mengambil snapshot valid lalu langsung menghabiskan run; mengembalikan null bila tidak ada. */
    public consumeRun(): RunSnapshot | null
    {
        const result = this.loadRun();

        if (result.status !== 'valid')
        {
            return null;
        }

        storageLayer.remove(StorageKeys.RUN);
        return result.snapshot;
    }

    /** Membuang run tanpa membaca isinya, dipakai saat mulai run baru atau kalah. */
    public discardRun(): void
    {
        storageLayer.remove(StorageKeys.RUN);
    }

    /** Menghapus key run dan mencatat alasan pembuangan. */
    private discardInvalid(reason: string): void
    {
        storageLayer.remove(StorageKeys.RUN);
        console.warn(`[RunService] run dibuang: ${reason}`);
    }
}

/** Instan bersama untuk seluruh aplikasi. */
export const runService = new RunService();
