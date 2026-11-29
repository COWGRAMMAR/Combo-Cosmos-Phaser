import type { DamageSource } from '../types/Combat';

/** Kontrak untuk entitas yang memiliki HP dan bisa menerima damage. */
export interface IDamageable
{
    readonly hp: number;
    readonly isAlive: boolean;

    /** Mengurangi HP sebesar `amount` dari sumber damage `source`. */
    takeDamage(amount: number, source: DamageSource): void;
}
