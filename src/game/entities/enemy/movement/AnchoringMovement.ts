import { Tier2MovementConfig } from '../../../config/Tier2MovementConfig';
import type { AnchoringNodeManager } from './AnchoringNodeManager';

/** Fase gerak satu unit Tier 2. */
export type AnchoringMovementState = 'entry' | 'anchored' | 'overflow';

/** Target yang bisa digerakkan oleh AnchoringMovement. */
export interface IAnchoringMovementTarget
{
    readonly x: number;
    readonly y: number;
    setVelocity(x: number, y: number): unknown;
    snapTo(x: number, y: number): void;
}

/** Setting runtime gerak Tier 2 yang dipakai AnchoringMovement. */
export interface AnchoringMovementRuntimeSettings
{
    entrySpeed: number;
    overflowSpeed: number;
}

const DEG_TO_RAD = Math.PI / 180;
const MS_TO_SECONDS = 0.001;

/**
 * Menggerakkan satu unit Tier 2 menuju node yang sudah dipesannya.
 *
 * Urutan state: `entry` (terbang ke node) → `anchored` (diam di node).
 * Unit tanpa node atau yang kehilangan pesanan masuk `overflow` dan terus
 * bergerak ke bawah sampai keluar layar.
 */
export class AnchoringMovement
{
    private readonly nodes: AnchoringNodeManager;
    private readonly settings: AnchoringMovementRuntimeSettings;

    private readonly overflowDirX: number;
    private readonly overflowDirY: number;

    private owner: object | null = null;
    private _state: AnchoringMovementState = 'overflow';
    private _nodeIndex: number = -1;
    private targetX: number = 0;
    private targetY: number = 0;

    /** Menyimpan referensi settings runtime agar kecepatan bisa dikonfigurasi. */
    constructor(nodes: AnchoringNodeManager, settings?: AnchoringMovementRuntimeSettings)
    {
        this.nodes = nodes;
        this.settings = settings ?? {
            entrySpeed: Tier2MovementConfig.entrySpeed,
            overflowSpeed: Tier2MovementConfig.overflowSpeed
        };

        const angleRad = Tier2MovementConfig.overflowAngleDeg * DEG_TO_RAD;
        this.overflowDirX = Math.sin(angleRad);
        this.overflowDirY = Math.cos(angleRad);
    }

    /** Fase gerak saat ini. */
    get state(): AnchoringMovementState
    {
        return this._state;
    }

    /** Index node yang dipesan, atau -1 kalau tidak dapat node. */
    get nodeIndex(): number
    {
        return this._nodeIndex;
    }

    /**
     * Memulai gerak baru untuk `owner`.
     * `nodeIndex >= 0` berarti terbang ke node; selain itu langsung overflow.
     */
    public begin(owner: object, nodeIndex: number, _spawnX: number, _spawnY: number): void
    {
        this.release();

        this.owner = owner;
        this._nodeIndex = nodeIndex;

        if (nodeIndex < 0)
        {
            this._state = 'overflow';
            return;
        }

        const node = this.nodes.getNode(nodeIndex);

        this.targetX = node.x;
        this.targetY = node.y;
        this._state = 'entry';
    }

    /** Memperbarui velocity dan menangani tiba di node atau kehilangan pesanan. */
    public update(target: IAnchoringMovementTarget, deltaMs: number): void
    {
        if (this._state === 'anchored')
        {
            target.setVelocity(0, 0);
            return;
        }

        if (this._state === 'entry')
        {
            this.updateEntry(target, deltaMs);
            return;
        }

        this.applyOverflow(target);
    }

    /** Melepas node milik owner dan mengosongkan state; aman dipanggil berulang. */
    public release(): void
    {
        if (this.owner)
        {
            this.nodes.release(this.owner);
        }

        this.owner = null;
        this._state = 'overflow';
        this._nodeIndex = -1;
    }

    /** True saat unit sudah melewati batas bawah dan harus didespawn. */
    public shouldDespawn(target: IAnchoringMovementTarget): boolean
    {
        return target.y > Tier2MovementConfig.despawnY;
    }

    /** Bergerak lurus ke node; pindah ke overflow kalau pesanan dilepas. */
    private updateEntry(target: IAnchoringMovementTarget, deltaMs: number): void
    {
        const owner = this.owner;

        if (!owner || !this.nodes.isBookedBy(owner, this._nodeIndex))
        {
            this._state = 'overflow';
            this.applyOverflow(target);
            return;
        }

        const deltaX = this.targetX - target.x;
        const deltaY = this.targetY - target.y;
        const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);
        const entrySpeed = this.settings.entrySpeed;
        const step = entrySpeed * deltaMs * MS_TO_SECONDS;

        // Satu langkah cukup untuk sampai: snap agar unit tidak melewati node.
        if (distance <= step)
        {
            target.snapTo(this.targetX, this.targetY);
            target.setVelocity(0, 0);
            this.nodes.arrive(owner, this._nodeIndex);
            this._state = 'anchored';
            return;
        }

        const scale = entrySpeed / distance;

        target.setVelocity(deltaX * scale, deltaY * scale);
    }

    /** Velocity overflow tetap; arah 0 derajat berarti lurus ke bawah. */
    private applyOverflow(target: IAnchoringMovementTarget): void
    {
        const speed = this.settings.overflowSpeed;
        target.setVelocity(this.overflowDirX * speed, this.overflowDirY * speed);
    }
}
