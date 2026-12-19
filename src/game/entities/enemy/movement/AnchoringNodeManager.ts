import {
    Tier2MovementConfig,
    type NodeSelectionStrategy
} from '../../../config/Tier2MovementConfig';

/** Status satu node anchoring pada satu waktu. */
export type AnchoringNodeState = 'free' | 'booked' | 'occupied';

/** Data runtime satu node; objek dibuat sekali saat manager dikonstruksi. */
interface AnchoringNodeSlot
{
    state: AnchoringNodeState;
    owner: object | null;
    bookedMs: number;
}

/**
 * Mengatur enam node hinggap enemy Tier 2: siapa yang memesan, siapa yang
 * sudah tiba, dan kapan pesanan kedaluwarsa.
 *
 * Semua waktu memakai akumulasi `deltaMs` dari game, bukan jam dinding,
 * supaya timeout ikut berhenti saat scene di-pause.
 */
export class AnchoringNodeManager
{
    private readonly slots: AnchoringNodeSlot[] = [];
    private readonly nodeCount: number;
    private selection: NodeSelectionStrategy;

    constructor(selection: NodeSelectionStrategy = Tier2MovementConfig.selection)
    {
        this.selection = selection;
        this.nodeCount = Math.min(
            Tier2MovementConfig.activeNodeCount,
            Tier2MovementConfig.nodes.length
        );

        for (let i = 0; i < this.nodeCount; i++)
        {
            this.slots.push({
                state: 'free',
                owner: null,
                bookedMs: 0
            });
        }
    }

    /**
     * Memesan satu node kosong untuk `owner`.
     * Mengembalikan index node, atau -1 jika semua node sedang dipakai.
     */
    public requestNode(owner: object, spawnX: number, spawnY: number): number
    {
        const index = this.findFreeNode(spawnX, spawnY);

        if (index < 0)
        {
            return -1;
        }

        const slot = this.slots[index];

        slot.state = 'booked';
        slot.owner = owner;
        slot.bookedMs = 0;

        return index;
    }

    /** Menandai node `index` sudah benar-benar ditempati `owner`. */
    public arrive(owner: object, index: number): void
    {
        const slot = this.getSlot(index);

        if (!slot || slot.state !== 'booked' || slot.owner !== owner)
        {
            return;
        }

        slot.state = 'occupied';
        slot.bookedMs = 0;
    }

    /** Melepas semua node milik `owner`; aman dipanggil berkali-kali. */
    public release(owner: object): void
    {
        for (let i = 0; i < this.nodeCount; i++)
        {
            const slot = this.slots[i];

            if (slot.owner !== owner)
            {
                continue;
            }

            slot.state = 'free';
            slot.owner = null;
            slot.bookedMs = 0;
        }
    }

    /** True jika node `index` masih dipesan oleh `owner` dan belum kedaluwarsa. */
    public isBookedBy(owner: object, index: number): boolean
    {
        const slot = this.getSlot(index);

        return slot !== null && slot.state === 'booked' && slot.owner === owner;
    }

    /** Menambah waktu tunggu pesanan dan melepas node yang melewati batas. */
    public update(deltaMs: number): void
    {
        for (let i = 0; i < this.nodeCount; i++)
        {
            const slot = this.slots[i];

            if (slot.state !== 'booked')
            {
                continue;
            }

            slot.bookedMs += deltaMs;

            if (slot.bookedMs < Tier2MovementConfig.bookingTimeoutMs)
            {
                continue;
            }

            slot.state = 'free';
            slot.owner = null;
            slot.bookedMs = 0;
        }
    }

    /** Mengosongkan semua node; dipakai saat reset run atau shutdown. */
    public reset(): void
    {
        for (let i = 0; i < this.nodeCount; i++)
        {
            const slot = this.slots[i];

            slot.state = 'free';
            slot.owner = null;
            slot.bookedMs = 0;
        }
    }

    /** Mengganti strategi pemilihan node; dipakai saat konfigurasi sebelum run. */
    public setSelection(selection: NodeSelectionStrategy): void
    {
        this.selection = selection;
    }

    /**
     * Posisi node dari config. Objeknya dikembalikan langsung (bukan salinan)
     * agar tidak ada alokasi di hot loop; jangan mengubah isinya.
     */
    public getNode(index: number): { readonly x: number; readonly y: number }
    {
        return Tier2MovementConfig.nodes[index];
    }

    /** Status node saat ini; index di luar jangkauan dianggap `free`. */
    public getState(index: number): AnchoringNodeState
    {
        const slot = this.getSlot(index);

        return slot === null ? 'free' : slot.state;
    }

    /** Jumlah node yang aktif dan ikut dikelola manager ini. */
    public getActiveCount(): number
    {
        return this.nodeCount;
    }

    /** Memilih node kosong sesuai strategi config tanpa alokasi. */
    private findFreeNode(spawnX: number, spawnY: number): number
    {
        if (this.selection === 'left-to-right')
        {
            return this.findFirstFree();
        }

        if (this.selection === 'random')
        {
            return this.findRandomFree();
        }

        return this.findNearestFree(spawnX, spawnY);
    }

    private findFirstFree(): number
    {
        for (let i = 0; i < this.nodeCount; i++)
        {
            if (this.slots[i].state === 'free')
            {
                return i;
            }
        }

        return -1;
    }

    private findRandomFree(): number
    {
        let freeCount = 0;

        for (let i = 0; i < this.nodeCount; i++)
        {
            if (this.slots[i].state === 'free')
            {
                freeCount++;
            }
        }

        if (freeCount === 0)
        {
            return -1;
        }

        let target = Math.floor(Math.random() * freeCount);

        for (let i = 0; i < this.nodeCount; i++)
        {
            if (this.slots[i].state !== 'free')
            {
                continue;
            }

            if (target === 0)
            {
                return i;
            }

            target--;
        }

        return -1;
    }

    /** Jarak kuadrat supaya tidak perlu `Math.sqrt`; seri dimenangkan index kecil. */
    private findNearestFree(spawnX: number, spawnY: number): number
    {
        let bestIndex = -1;
        let bestDistance = Number.POSITIVE_INFINITY;

        for (let i = 0; i < this.nodeCount; i++)
        {
            if (this.slots[i].state !== 'free')
            {
                continue;
            }

            const node = Tier2MovementConfig.nodes[i];
            const dx = node.x - spawnX;
            const dy = node.y - spawnY;
            const distance = dx * dx + dy * dy;

            if (distance >= bestDistance)
            {
                continue;
            }

            bestDistance = distance;
            bestIndex = i;
        }

        return bestIndex;
    }

    private getSlot(index: number): AnchoringNodeSlot | null
    {
        if (index < 0 || index >= this.nodeCount)
        {
            return null;
        }

        return this.slots[index];
    }
}
