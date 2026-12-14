import { PowerUpBuffType } from './PowerUpBuffType';
import type { IPowerUpBuff } from './IPowerUpBuff';
import type { Player } from '../../entities/player/Player';
import { PowerUpConfig } from '../../config/PowerUpConfig';

/**
 * Slot inventory pemain untuk power-up jenis Slotted.
 * Maksimal slotCount slot, setiap slot menyimpan satu jenis + jumlah stack.
 * Isi slot kiri-kanan, pakai via keybind 1/2/3, buang via Ctrl+1/2/3.
 */
export class PowerUpSlotManager
{
    private readonly slotCount = PowerUpConfig.item.slotCount;

    private readonly slots: IPowerUpBuff[][] = [];

    /** Daftar type yang sedang ada di tiap slot (untuk UI). */
    private readonly slotTypes: PowerUpBuffType[] = [];

    /** Jumlah stack tiap slot. */
    private readonly slotCounts: number[] = [];

    /** Max stack per slot per jenis buff (config dari PowerUpConfig). */
    private readonly maxStackPerSlot = PowerUpConfig.item.maxStackPerSlot;

    constructor()
    {
        for (let i = 0; i < this.slotCount; i++)
        {
            this.slots[i] = [];
            this.slotCounts[i] = 0;
        }
    }

    /** Jumlah slot yang tersedia. */
    public getSlotCount(): number
    {
        return this.slotCount;
    }

    /** Tipe buff di slot indeks. */
    public getSlotType(index: number): PowerUpBuffType | null
    {
        if (index < 0 || index >= this.slotCount)
        {
            return null;
        }
        return this.slotCounts[index] > 0 ? this.slotTypes[index] : null;
    }

    /** Jumlah stack di slot indeks. */
    public getSlotCountAt(index: number): number
    {
        if (index < 0 || index >= this.slotCount)
        {
            return 0;
        }
        return this.slotCounts[index];
    }

    /** Label tombol keybind untuk slot indeks (1, 2, 3, dst). */
    public getKeybind(index: number): string
    {
        if (index < 0 || index >= this.slotCount)
        {
            return '';
        }
        return String(index + 1);
    }

    /** Max stack untuk slot indeks berdasarkan jenis buff yang saat ini ada di slot. */
    public getMaxStackAt(index: number): number
    {
        if (index < 0 || index >= this.slotCount)
        {
            return 0;
        }
        if (this.slotCounts[index] === 0)
        {
            return 1;
        }
        const type = this.slotTypes[index];
        return this.maxStackPerSlot[type as keyof typeof this.maxStackPerSlot] ?? 1;
    }

    /**
     * Coba tambahkan buff ke slot.
     * Prioritas: stack di slot jenis sama, lalu slot kosong pertama.
     * Mengembalikan true jika berhasil masuk slot (item dapat dihapus).
     */
    public add(type: PowerUpBuffType, buff: IPowerUpBuff, player: Player): boolean
    {
        if (!buff.isValid(player))
        {
            return false;
        }

        // Stack di slot jenis sama yang sudah ada.
        for (let i = 0; i < this.slotCount; i++)
        {
            if (this.slotCounts[i] > 0 && this.slotTypes[i] === type)
            {
                const maxStack = this.maxStackPerSlot[type as keyof typeof this.maxStackPerSlot] ?? 1;
                if (this.slotCounts[i] < maxStack)
                {
                    // Simpan instance buff baru agar jumlah array selalu sama dengan slotCounts.
                    this.slots[i].push(buff);
                    this.slotCounts[i]++;
                    return true;
                }
                return false; // slot penuh stack
            }
        }

        // Slot kosong pertama.
        for (let i = 0; i < this.slotCount; i++)
        {
            if (this.slotCounts[i] === 0)
            {
                this.slotTypes[i] = type;
                this.slots[i] = [buff];
                this.slotCounts[i] = 1;
                return true;
            }
        }

        return false; // semua slot penuh
    }

    /** Pakai satu stack di slot indeks. Mengembalikan buff jika berhasil, null jika kosong. */
    public use(index: number): IPowerUpBuff | null
    {
        if (index < 0 || index >= this.slotCount)
        {
            return null;
        }
        if (this.slotCounts[index] === 0)
        {
            return null;
        }

        this.slotCounts[index]--;
        // Ambil stack terakhir lewat pop agar indeks tidak pernah keluar dari isi array.
        const buff = this.slots[index].pop() ?? null;
        if (this.slotCounts[index] === 0)
        {
            this.slotTypes[index] = PowerUpBuffType.Nuke;
            this.slots[index] = [];
        }
        return buff;
    }

    /** Buang satu stack dari slot indeks (Ctrl+1/2/3). */
    public discard(index: number): void
    {
        if (index < 0 || index >= this.slotCount)
        {
            return;
        }
        this.slotCounts[index] = 0;
        this.slotTypes[index] = PowerUpBuffType.Nuke;
        this.slots[index] = [];
    }

    /** Slot mana yang menyimpan type tertentu. */
    public findSlot(type: PowerUpBuffType): number
    {
        for (let i = 0; i < this.slotCount; i++)
        {
            if (this.slotCounts[i] > 0 && this.slotTypes[i] === type)
            {
                return i;
            }
        }
        return -1;
    }

    /**
     * Apakah inventory masih mampu menampung satu item jenis tertentu.
     * Dicek saat pickup (bukan saat spawn): true jika slot jenis sama belum penuh stack,
     * atau masih ada slot kosong untuk jenis baru.
     */
    public canAccept(type: PowerUpBuffType): boolean
    {
        const index = this.findSlot(type);

        if (index >= 0)
        {
            return this.getSlotCountAt(index) < this.getMaxStackAt(index);
        }

        return !this.isFull();
    }

    /** Apakah slot penuh (semua ada stack). */
    public isFull(): boolean
    {
        for (let i = 0; i < this.slotCount; i++)
        {
            if (this.slotCounts[i] === 0)
            {
                return false;
            }
        }
        return true;
    }

    /** Reset semua slot ke kondisi awal. */
    public reset(): void
    {
        for (let i = 0; i < this.slotCount; i++)
        {
            this.slotCounts[i] = 0;
            this.slotTypes[i] = PowerUpBuffType.Nuke;
            this.slots[i] = [];
        }
    }

    /**
     * Mengisi slot dari snapshot continue run.
     * Hanya menerima item slotted yang valid; item tidak dikenal dilewati.
     */
    public restore(
        items: ({ id: string; stack: number } | null)[],
        buffRegistry: Map<PowerUpBuffType, IPowerUpBuff>
    ): void
    {
        this.reset();

        const limit = Math.min(this.slotCount, items.length);

        for (let i = 0; i < limit; i++)
        {
            const item = items[i];

            if (!item)
            {
                continue;
            }

            const type = item.id as PowerUpBuffType;
            const buff = buffRegistry.get(type);

            if (!buff)
            {
                continue;
            }

            const maxStack = this.maxStackPerSlot[type as keyof typeof this.maxStackPerSlot] ?? 1;
            const count = Math.max(1, Math.min(Math.floor(item.stack), maxStack));

            this.slotTypes[i] = type;
            this.slotCounts[i] = count;
            this.slots[i] = [];

            for (let j = 0; j < count; j++)
            {
                this.slots[i].push(buff);
            }
        }
    }
}
