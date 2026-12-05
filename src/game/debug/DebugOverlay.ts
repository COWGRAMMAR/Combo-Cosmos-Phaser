import { DebugConfig } from './DebugConfig';
import type { DebugMode } from './DebugMode';

/** Angka yang ditampilkan overlay debug; diisi ulang tiap frame oleh scene. */
export interface DebugStats
{
    fps: number;
    frameTimeMs: number;
    playerBulletsActive: number;
    playerBulletsMax: number;
    playerBulletsOverflow: number;
    enemyBulletsActive: number;
    enemyBulletsMax: number;
    enemyBulletsOverflow: number;
    enemyBulletsTotalCreated: number;
    enemyBulletsCreatedThisFrame: number;
    enemyBulletsSpawnMs: number;
    playerHits: number;
    totalKills: number;
    lanes: number;
    lives: number;
    gruntsActive: number;
    gruntsOverflow: number;
    gruntScenario: string;
    invulnerable: boolean;
    shieldActive: boolean;
    fireRateActive: boolean;
    laserActive: boolean;
    dashReady: boolean;
    /** Radius hitbox pemain (piksel). */
    hitRadius: number;
}

/** State panel yang dikirim DebugTools ke overlay agar header dan legend selalu sinkron. */
export interface DebugOverlayState
{
    /** Status master debug. */
    debugActive: boolean;
    /** Sub-mode aktif setelah F1. */
    mode: DebugMode;
    /** Panel yang sedang ditampilkan; mengikuti mode aktif, bukan tombol tersendiri. */
    panelVisible: boolean;
    /** Legend delapan slot sesuai mode aktif. */
    legend: ReadonlyArray<string>;
}

/**
 * Overlay teks untuk memantau performa bullet dan jumlah pool.
 * Dibuat sebagai elemen DOM (position: fixed) supaya tidak ikut ter-zoom
 * atau ter-clip oleh kamera gameplay; posisinya ditempel ke sudut kiri atas
 * play area lewat setPosition().
 * String hanya dirakit saat overlay terlihat agar tidak membebani gameplay.
 */
export class DebugOverlay
{
    private readonly element: HTMLDivElement;
    private visible: boolean = DebugConfig.enabled;

    /** Membuat elemen overlay yang menempel di sudut kiri atas layar. */
    constructor()
    {
        this.element = document.createElement('div');
        this.element.style.cssText =
            'position:fixed;top:12px;left:12px;z-index:9999;' +
            'font-family:monospace;font-size:14px;line-height:1.4;' +
            'color:#ffffff;background:rgba(0,0,0,0.65);padding:6px 8px;' +
            'white-space:pre;pointer-events:none;';
        this.element.style.display = this.visible ? 'block' : 'none';
        document.body.appendChild(this.element);
    }

    /** Menempelkan overlay ke koordinat layar (piksel viewport). */
    public setPosition(x: number, y: number): void
    {
        this.element.style.left = `${x}px`;
        this.element.style.top = `${y}px`;
    }

    /** Status tampil atau tidaknya overlay. */
    get isVisible(): boolean
    {
        return this.visible;
    }

    /** Menampilkan atau menyembunyikan overlay dari state DebugTools. */
    public setVisible(visible: boolean): void
    {
        if (this.visible === visible)
        {
            return;
        }

        this.visible = visible;
        this.element.style.display = this.visible ? 'block' : 'none';
    }

    /** Memperbarui isi overlay; tidak melakukan apa pun saat disembunyikan. */
    public update(stats: DebugStats, state: DebugOverlayState): void
    {
        if (!this.visible)
        {
            return;
        }

        const status = this.buildStatus(stats);
        const keys = DebugConfig.keys;
        const legend = state.legend.length > 0
            ? state.legend.map((label, i) => `${keys.unitTest[i]}: ${label}`).join('  ')
            : '-';

        this.element.textContent =
            `DEBUG ${state.debugActive ? 'ON' : 'OFF'} | MODE: ${DebugConfig.modeLabels[state.mode]} | PANEL: ${DebugConfig.modeLabels[state.mode]}\n` +
            `${keys.masterToggle} master | ${keys.modes.stress} stress | ${keys.modes.powerup} powerup | ${keys.modes.score} score | ${keys.modes.panel} panel\n` +
            `legend: ${legend}\n` +
            `FPS ${stats.fps.toFixed(0)} | frame ${stats.frameTimeMs.toFixed(1)} ms | lanes ${stats.lanes}\n` +
            `peluru pemain: ${stats.playerBulletsActive} aktif / max ${stats.playerBulletsMax} / overflow ${stats.playerBulletsOverflow}\n` +
            `peluru musuh : ${stats.enemyBulletsActive} aktif / max ${stats.enemyBulletsMax} / overflow ${stats.enemyBulletsOverflow}\n` +
            `total dibuat : ${stats.enemyBulletsTotalCreated} / frame ${stats.enemyBulletsCreatedThisFrame} / spawn ${stats.enemyBulletsSpawnMs.toFixed(2)} ms\n` +
            `grunt        : ${stats.gruntsActive} aktif / overflow ${stats.gruntsOverflow} | skenario ${stats.gruntScenario}\n` +
            `musuh mati  : ${stats.totalKills} sejak start run\n` +
            `pemain kena : ${stats.playerHits} | nyawa ${stats.lives} | hitbox ${stats.hitRadius}px | ${status}`;
    }

    /** Menghapus elemen overlay dari DOM. */
    public destroy(): void
    {
        this.element.remove();
    }

    /** Merangkai status efek yang sedang aktif dalam satu baris. */
    private buildStatus(stats: DebugStats): string
    {
        let status = stats.dashReady ? 'dash siap' : 'dash cooldown';

        if (stats.invulnerable)
        {
            status += ' | kebal';
        }

        if (stats.shieldActive)
        {
            status += ' | shield';
        }

        if (stats.fireRateActive)
        {
            status += ' | atk+';
        }

        if (stats.laserActive)
        {
            status += ' | laser';
        }

        return status;
    }
}
