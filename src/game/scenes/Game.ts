import * as Phaser from 'phaser';
import { AssetKeys, AudioKeys } from '../config/AssetKeys';
import { AudioConfig } from '../config/AudioConfig';
import { DepthConfig } from '../config/DepthConfig';
import { EnemyConfig } from '../config/EnemyConfig';
import { EnemyTestConfig } from '../debug/EnemyTestConfig';
import { GameEvents } from '../config/GameEvents';
import { SLOT_INPUT_ACTIONS } from '../config/InputBindings';
import { PlayerConfig } from '../config/PlayerConfig';
import { PowerUpConfig } from '../config/PowerUpConfig';
import { ScreenConfig } from '../config/ScreenConfig';
import { runFixedStepsWithTimeConfig } from '../utils/fixedStep';
import { WorldConfig } from '../config/WorldConfig';
import { PlayerBullet } from '../entities/bullet/PlayerBullet';
import { Shield } from '../entities/effects/Shield';
import { Shockwave } from '../entities/effects/Shockwave';
import type { Enemy } from '../entities/enemy/Enemy';
import { Player } from '../entities/player/Player';
import { PlayerLaser } from '../entities/player/PlayerLaser';
import { PlayerWeapon } from '../entities/player/PlayerWeapon';
import { DebugTools } from '../debug/DebugTools';
import { AssetManager } from '../systems/AssetManager';
import { EffectManager } from '../systems/EffectManager';
import { EnemyBulletManager } from '../systems/EnemyBulletManager';
import { InputManager } from '../systems/InputManager';
import { PauseManager } from '../systems/PauseManager';
import { NukeFeedback } from '../systems/NukeFeedback';
import { PowerUpManager } from '../systems/PowerUpManager';
import { ScoreSystem } from '../systems/ScoreSystem';
import { SettingsManager } from '../systems/SettingsManager';
import { SoundManager } from '../systems/SoundManager';
import { ComboScoreConfig } from '../config/ComboScoreConfig';
import { IHudGameSource } from '../systems/IHudGameSource';
import type { EnemyKilledPayload } from '../types/Combat';
import { PowerUpType } from '../types/PowerUpType';
import type { Tier2EnemyType } from '../types/Tier2EnemyType';
import { EnemyManager } from '../systems/enemy/EnemyManager';
import { GruntTestRunner } from '../systems/enemy/GruntTestRunner';
import { WaveManager } from '../systems/enemy/WaveManager';
import type { GruntPool } from '../systems/enemy/GruntPool';
import { EnemyExplosionPool } from '../systems/effects/EnemyExplosionPool';
import { PlayerPowerUpEffects } from '../systems/effects/PlayerPowerUpEffects';
import { PowerUpSlotManager } from '../systems/power-ups/PowerUpSlotManager';
import { ActiveBuffManager } from '../systems/power-ups/ActiveBuffManager';
import { PowerUpSpawnManager } from '../systems/power-ups/PowerUpSpawnManager';
import { PowerUpBuffType } from '../systems/power-ups/PowerUpBuffType';
import { PowerUpCategory } from '../systems/power-ups/PowerUpCategory';
import { EffectType } from '../types/EffectType';
import { InputAction } from '../types/InputAction';
import { Team } from '../types/Team';
import { DebugOverlay } from '../debug/DebugOverlay';
import { TranslatedText } from '../ui/TranslatedText';
import { computeFit } from '../utils/computeFit';

import { saveApi } from '../services/SaveApi';
import { RUN_VERSION } from '../services/run/RunTypes';
import type { RunSnapshot, RunInventory } from '../services/run/RunTypes';
import type { DebugStats, DebugOverlayState } from '../debug/DebugOverlay';
import { ScoreDebug } from '../debug/ScoreDebug';
import { PowerUpDebugPanel } from '../debug/PowerUpDebugPanel';

/** Data opsional saat scene Game dimulai. */
interface GameSceneData
{
    /** Snapshot run untuk mode Lanjut. */
    continueSnapshot?: RunSnapshot;
}

/**
 * Scene utama permainan.
 * Scene ini hanya merakit pool, manager, dan collision; logika tiap sistem
 * tetap berada di file masing-masing.
 */
export class Game extends Phaser.Scene implements IHudGameSource
{
    private inputManager?: InputManager;
    private player?: Player;
    private weapon?: PlayerWeapon;
    private enemies?: Phaser.GameObjects.Group;
    private enemyManager?: EnemyManager;
    private gruntTestRunner?: GruntTestRunner;
    private waveManager?: WaveManager;
    private waveLabelText?: TranslatedText;
    private waveCountdownText?: Phaser.GameObjects.Text;
    private enemyBullets?: EnemyBulletManager;
    private effects?: EffectManager;
    private powerUps?: PowerUpManager;
    private nukeFeedback?: NukeFeedback;
    private slotManager?: PowerUpSlotManager;
    private activeBuffManager?: ActiveBuffManager;
    private spawnManager?: PowerUpSpawnManager;
    private shockwave?: Shockwave;
    private shield?: Shield;
    private laser?: PlayerLaser;
    private explosions?: EnemyExplosionPool;
    private playerPowerUpEffects?: PlayerPowerUpEffects;
    private overlay?: DebugOverlay;
    private debugTools?: DebugTools;
    private scoreSystem?: ScoreSystem;
    private scoreDebug?: ScoreDebug;
    private powerUpDebug?: PowerUpDebugPanel;
    private pauseManager?: PauseManager;
    private playerBulletMax: number = 0;
    private gameOverPending: boolean = false;
    /** Frame terakhir saat tabrakan badan sudah memberi konsekuensi. */
    private lastEnemyContactFrame: number = -1;
    private _accumulatorMs: number = 0;
    /** Snapshot continue yang menunggu diterapkan saat create. */
    private pendingContinue?: RunSnapshot;

    // Objek statistik dipakai ulang tiap frame agar tidak ada alokasi di update().
    private readonly stats: DebugStats = {
        fps: 0,
        frameTimeMs: 0,
        playerBulletsActive: 0,
        playerBulletsMax: 0,
        playerBulletsOverflow: 0,
        enemyBulletsActive: 0,
        enemyBulletsMax: 0,
        enemyBulletsOverflow: 0,
        enemyBulletsTotalCreated: 0,
        enemyBulletsCreatedThisFrame: 0,
        enemyBulletsSpawnMs: 0,
        playerHits: 0,
        totalKills: 0,
        lanes: 0,
        lives: 0,
        gruntsActive: 0,
        gruntsOverflow: 0,
        gruntScenario: '',
        invulnerable: false,
        shieldActive: false,
        fireRateActive: false,
        laserActive: false,
        dashReady: true,
        hitRadius: 0
    };

    /**
     * Callback overlap peluru pemain dengan musuh.
     * Urutan argumen bisa berbeda tergantung container yang dipakai Phaser,
     * jadi bullet dideteksi dari tipe objeknya, bukan dari posisi argumen.
     */
    private readonly handlePlayerBulletHitsEnemy: Phaser.Types.Physics.Arcade.ArcadePhysicsCallback = (objectA, objectB) =>
    {
        const bullet = objectA instanceof PlayerBullet
            ? objectA
            : objectB instanceof PlayerBullet
                ? objectB
                : null;

        if (!bullet || !bullet.active)
        {
            return;
        }

        const enemy = (objectA === bullet ? objectB : objectA) as Enemy;

        if (!enemy.active)
        {
            return;
        }

        this.weapon?.releaseBullet(bullet);
        enemy.takeDamage(bullet.damage, 'bullet');
    };

    /**
     * Tabrakan badan: musuh selalu hancur. Player hanya kehilangan nyawa
     * jika tidak sedang kebal, memakai shield, atau dash. Shield pecah lebih dulu.
     */
    private readonly handlePlayerTouchesEnemy: Phaser.Types.Physics.Arcade.ArcadePhysicsCallback = (_playerObject, enemyObject) =>
    {
        const player = this.player;
        const enemy = enemyObject as Enemy;

        if (!player || !player.active || !enemy.active)
        {
            return;
        }

        // Konsekuensi kontak dibatasi satu kali per frame. Guard dipasang lebih
        // awal supaya sisa Grunt yang bertumpuk tidak melukai player setelah
        // shield pecah akibat ram.
        const frame = this.game.loop.frame;

        if (this.lastEnemyContactFrame === frame)
        {
            return;
        }

        this.lastEnemyContactFrame = frame;

        if (this.effects?.isActive(EffectType.Shield))
        {
            enemy.takeDamage(PlayerConfig.shield.ramDamage, 'ram');
            this.effects.stop(EffectType.Shield);
            return;
        }

        enemy.despawn('contact');

        if (player.isDamageImmune() || player.isDashing())
        {
            return;
        }

        this.damagePlayer();
    };

    /** Reaksi saat peluru musuh mengenai pemain. */
    private readonly handlePlayerHit = (): void =>
    {
        this.damagePlayer();
    };

    /** Ledakan + skor untuk musuh yang mati karena damage. */
    private readonly handleEnemyKilled = (payload: EnemyKilledPayload): void =>
    {
        this.explosions?.spawn(payload.x, payload.y);
        this.scoreSystem?.registerKill(payload.tier, payload.source);
        SoundManager.getInstance().playSfx(AudioKeys.EnemyExplode);
    };

    /** Memunculkan ledakan untuk musuh yang hilang karena kontak badan (tanpa skor). */
    private readonly handleEnemyDestroyed = (x: number, y: number): void =>
    {
        this.explosions?.spawn(x, y);
        SoundManager.getInstance().playSfx(AudioKeys.EnemyExplode);
    };

    /** Memutar SFX tembakan pemain. */
    private readonly handlePlayerShot = (): void =>
    {
        SoundManager.getInstance().playSfx(AudioKeys.PlayerShoot);
    };

    /** Memutar SFX dash pemain. */
    private readonly handlePlayerDashed = (): void =>
    {
        SoundManager.getInstance().playSfx(AudioKeys.PlayerDash);
    };

    /** Memutar SFX saat pemain terkena damage non-fatal. */
    private readonly handlePlayerDamaged = (): void =>
    {
        SoundManager.getInstance().playSfx(AudioKeys.PlayerHit);
    };

    /** Memutar SFX kematian pemain serta menghentikan BGM dan loop laser. */
    private readonly handlePlayerDied = (): void =>
    {
        const sound = SoundManager.getInstance();
        sound.stopMusic();
        sound.stopLoopSfx(AudioKeys.DeployLaser);
        sound.playSfx(AudioKeys.PlayerDeath);
    };

    /** Memutar SFX saat musuh menerima damage. */
    private readonly handleEnemyDamaged = (): void =>
    {
        SoundManager.getInstance().playSfx(AudioKeys.EnemyHit);
    };

    /** Memutar SFX tembakan musuh sesuai jenisnya. */
    private readonly handleEnemyFired = (shooter: 'grunt' | Tier2EnemyType): void =>
    {
        const sound = SoundManager.getInstance();

        switch (shooter)
        {
            case 'machineGun':
                sound.playSfx(AudioKeys.Enemy2MachineGunShoot);
                break;
            case 'missileCruiser':
                sound.playSfx(AudioKeys.Enemy2MissileCruiserShoot);
                break;
            case 'sharpshooter':
                sound.playSfx(AudioKeys.Enemy2SharpshooterShoot);
                break;
            default:
                sound.playSfx(AudioKeys.EnemyShoot);
                break;
        }
    };

    /** Menandai awal batch nuke agar semua kill memakai multiplier akhir. */
    private readonly handleNukeBatchStarted = (): void =>
    {
        this.scoreSystem?.beginBatch();
    };

    /** Menutup batch nuke dan mencatat skor seluruh kill-nya. */
    private readonly handleNukeBatchEnded = (): void =>
    {
        this.scoreSystem?.endBatch();
    };

    /** Mendaftarkan scene Game. */
    constructor ()
    {
        super('Game');
    }

    /** Menerima data continue run (jika ada). */
    init(data?: GameSceneData): void
    {
        this.pendingContinue = data?.continueSnapshot;

        // Hapus dari object data agar tidak dipakai ulang oleh start scene berikutnya.
        if (data && 'continueSnapshot' in data)
        {
            delete data.continueSnapshot;
        }
    }

    /** Merakit pemain, pool peluru, pool Grunt, efek, power-up, dan alat debug. */
    create (): void
    {
        const playArea = ScreenConfig.playArea;
        const spawn = ScreenConfig.spawn;
        const camera = this.cameras.main;

        camera.setBounds(0, 0, playArea.width, playArea.height);
        camera.setBackgroundColor(WorldConfig.background.color);
        this.physics.world.setBounds(0, 0, playArea.width, playArea.height);

        this.applyCameraLayout();
        this.scale.on('resize', this.applyCameraLayout, this);

        this.add.image(
            playArea.width / 2,
            playArea.height / 2,
            AssetManager.resolve(AssetKeys.IngameBackground).texture
        ).setDepth(DepthConfig.background);

        // TEMP: garis bantu batas play area; hapus setelah verifikasi fase ini.
        this.add.rectangle(0, 0, playArea.width, playArea.height)
            .setOrigin(0)
            .setStrokeStyle(
                WorldConfig.playAreaFrame.thickness,
                WorldConfig.playAreaFrame.color,
                WorldConfig.playAreaFrame.alpha
            )
            .setDepth(DepthConfig.background);

        this.inputManager?.destroy();
        this.inputManager = new InputManager(this, SettingsManager.getInstance().getBindings());

        this.weapon = new PlayerWeapon(this, AssetManager.resolve(AssetKeys.PlayerBullet));

        this.player = new Player(this, spawn.playerX, spawn.playerY, AssetManager.resolve(AssetKeys.Player), {
            team: Team.Player,
            moveSpeed: PlayerConfig.moveSpeed,
            bodyRadius: PlayerConfig.bodyRadius
        }, this.inputManager, this.weapon);

        this.enemyBullets = new EnemyBulletManager(this, this.player, () =>
        {
            this.events.emit(GameEvents.PLAYER_HIT);
        }, () =>
        {
            this.events.emit(GameEvents.GRAZE);
        });

        // Pool harus dibuat sebelum PlayerLaser karena laser meng-cache daftar musuh.
        this.enemies = this.add.group();
        this.enemyManager = new EnemyManager(
            this,
            this.enemyBullets,
            this.player,
            this.enemies,
            AssetManager.resolve(AssetKeys.Enemy)
        );

        // WaveManager dibuat setelah scoreSystem; callback dipasang via closure aman.

        const pooledGrunts = this.enemyManager.gruntGroup.getChildren();

        for (let i = 0; i < pooledGrunts.length; i++)
        {
            this.enemies.add(pooledGrunts[i], false);
        }

        this.explosions = new EnemyExplosionPool(
            this,
            AssetManager.resolve(AssetKeys.EnemyExplosion)
        );

        this.laser = new PlayerLaser(this, this.player, this.enemies);

        this.effects = new EffectManager({
            onStart: (type: EffectType) => this.handleEffectStart(type),
            onEnd: (type: EffectType) => this.handleEffectEnd(type)
        });

        this.slotManager = new PowerUpSlotManager();
        this.activeBuffManager = new ActiveBuffManager(this.effects);

        this.powerUps = new PowerUpManager(
            this,
            this.player,
            this.weapon,
            this.effects,
            this.enemyBullets,
            this.enemies,
            this.slotManager,
            this.activeBuffManager
        );

        this.nukeFeedback = new NukeFeedback(this);

        this.spawnManager = new PowerUpSpawnManager(
            this,
            this.player,
            this.powerUps.getBuffRegistry(),
            this.slotManager
        );

        this.shockwave = new Shockwave(this, this.enemyBullets);
        this.shield = new Shield(this);
        this.playerPowerUpEffects = new PlayerPowerUpEffects(this);

        this.physics.add.overlap(
            this.weapon.bulletGroup,
            this.enemies,
            this.handlePlayerBulletHitsEnemy,
            undefined,
            this
        );

        this.physics.add.overlap(
            this.player,
            this.enemies,
            this.handlePlayerTouchesEnemy,
            undefined,
            this
        );

        this.events.off(GameEvents.PLAYER_HIT, this.handlePlayerHit);
        this.events.on(GameEvents.PLAYER_HIT, this.handlePlayerHit);

        this.events.off(GameEvents.ENEMY_KILLED, this.handleEnemyKilled);
        this.events.on(GameEvents.ENEMY_KILLED, this.handleEnemyKilled);

        this.events.off(GameEvents.ENEMY_DESTROYED, this.handleEnemyDestroyed);
        this.events.on(GameEvents.ENEMY_DESTROYED, this.handleEnemyDestroyed);

        this.events.off(GameEvents.PLAYER_SHOT, this.handlePlayerShot);
        this.events.on(GameEvents.PLAYER_SHOT, this.handlePlayerShot);

        this.events.off(GameEvents.PLAYER_DASHED, this.handlePlayerDashed);
        this.events.on(GameEvents.PLAYER_DASHED, this.handlePlayerDashed);

        this.events.off(GameEvents.PLAYER_DAMAGED, this.handlePlayerDamaged);
        this.events.on(GameEvents.PLAYER_DAMAGED, this.handlePlayerDamaged);

        this.events.off(GameEvents.PLAYER_DIED, this.handlePlayerDied);
        this.events.on(GameEvents.PLAYER_DIED, this.handlePlayerDied);

        this.events.off(GameEvents.ENEMY_DAMAGED, this.handleEnemyDamaged);
        this.events.on(GameEvents.ENEMY_DAMAGED, this.handleEnemyDamaged);

        this.events.off(GameEvents.ENEMY_FIRED, this.handleEnemyFired);
        this.events.on(GameEvents.ENEMY_FIRED, this.handleEnemyFired);

        this.events.off(GameEvents.NUKE_BATCH_STARTED, this.handleNukeBatchStarted);
        this.events.on(GameEvents.NUKE_BATCH_STARTED, this.handleNukeBatchStarted);

        this.events.off(GameEvents.NUKE_BATCH_ENDED, this.handleNukeBatchEnded);
        this.events.on(GameEvents.NUKE_BATCH_ENDED, this.handleNukeBatchEnded);

        // Sistem skor harus ada sebelum ScoreDebug dibuat (debug membaca state di konstruktor).
        const scoreSystem = new ScoreSystem();
        this.scoreSystem = scoreSystem;

        this.waveManager = new WaveManager(this.enemyManager!, {
            onWaveStart: () => this.scoreSystem?.onWaveStart(),
            events: this.events
        });
        this.events.off(GameEvents.WAVE_CLEARED, this.handleWaveCleared, this);
        this.events.on(GameEvents.WAVE_CLEARED, this.handleWaveCleared, this);

        this.overlay = new DebugOverlay();
        this.applyCameraLayout();

        this.debugTools = new DebugTools(this, {
            stress: (count: number) => this.spawnStressBullets(count),
            cycleLanes: () => this.weapon?.cycleLanes(),
            killPlayer: () => this.killPlayerForDebug(),
            startEnemyTest: () =>
            {
                if (!EnemyTestConfig.enabled)
                {
                    return;
                }

                this.enemyBullets?.clearAll();
                this.waveManager?.stop();
                this.enemyManager?.resetTier2();
                this.gruntTestRunner?.restart();
            },
            spawnTier2: (kind) =>
            {
                if (kind === 'machineGun') this.enemyManager?.spawnMachineGun();
                else if (kind === 'sharpshooter') this.enemyManager?.spawnSharpshooter();
                else this.enemyManager?.spawnMissileCruiser();
            },
            powerUp: (kind: PowerUpType) =>
            {
                this.powerUps?.apply(kind);
                this.powerUpDebug?.setLastApplied(kind);
                if (kind === PowerUpType.Lane) SoundManager.getInstance().playSfx(AudioKeys.DeployLane);
                else if (kind === PowerUpType.Life) SoundManager.getInstance().playSfx(AudioKeys.DeployHeal);
            },
            scoreAction: (index: number) => this.scoreDebug?.runAction(index)
        });

        // Skenario enemy tidak dijalankan otomatis; tombol R di mode stress yang memulainya.
        this.gruntTestRunner = new GruntTestRunner(this.enemyManager!);

        // Event power-up: item disentuh pemain dan power-up dipakai dari slot.
        this.events.on(GameEvents.POWER_UP_COLLECTED, this.handlePowerUpCollected, this);
        this.events.on(GameEvents.POWER_UP_USED, this.handlePowerUpUsed, this);

        // Hook: player kena hit (bukan shield pecah) -> combo reset
        this.events.on(GameEvents.PLAYER_HIT, this.handlePlayerHitScore, this);

        // Hook: graze peluru musuh -> skor graze
        this.events.off(GameEvents.GRAZE, this.handleGraze, this);
        this.events.on(GameEvents.GRAZE, this.handleGraze, this);

        // Hook: pickup item valid -> skor flat
        this.events.on(GameEvents.POWER_UP_COLLECTED, this.handleScoreItemPickup, this);

        // Hook: aktivasi buff -> skor flat
        this.events.on(GameEvents.POWER_UP_USED, this.handleScoreBuffActivate, this);

        // Permintaan keluar ke Main Menu (dari Pause/GameOver) -> Game handle transisi sendiri.
        // Pakai global game.events (sama seperti PauseManager) karena Pause emit ke global.
        this.game.events.on(GameEvents.EXIT_TO_MAIN_MENU, this.handleExitToMainMenu, this);

        // Panel debug dibuat terakhir, setelah ScoreSystem & hook event terpasang.
        this.scoreDebug = new ScoreDebug(this, scoreSystem);
        this.powerUpDebug = new PowerUpDebugPanel(this);

        this.pauseManager = new PauseManager(this);
        this.scene.launch('Hud');

        this.stats.gruntScenario = EnemyTestConfig.enabled ? EnemyTestConfig.scenario : 'off';
        this.spawnManager?.start();
        this.playerBulletMax = 0;
        this.gameOverPending = false;
        this.lastEnemyContactFrame = -1;

        this.waveLabelText = new TranslatedText(this, ScreenConfig.playArea.width / 2, 28, 'game.wave.label', { wave: 1 }, {
            fontFamily: 'monospace',
            fontSize: '28px',
            color: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5, 0).setDepth(DepthConfig.worldUi).setVisible(false);

        this.waveCountdownText = this.add.text(ScreenConfig.playArea.width / 2, 62, '', {
            fontFamily: 'monospace',
            fontSize: '40px',
            color: '#ffffff',
            stroke: '#000000',
            strokeThickness: 5
        }).setOrigin(0.5, 0).setDepth(DepthConfig.worldUi).setVisible(false);

        const continueSnapshot = this.pendingContinue;
        this.pendingContinue = undefined;

        if (continueSnapshot)
        {
            this.applyContinueSnapshot(continueSnapshot);
        }
        else
        {
            this.waveManager?.start();
        }
        this.syncWaveOverlay();

        const sound = SoundManager.getInstance();
        sound.setPauseDuck(1);
        sound.setNukeDuck(1);
        sound.playMusic(AudioKeys.InGameTheme);

        this.events.once('shutdown', this.handleShutdown, this);

        // Reset accumulator saat scene pause/resume agar sisa delta tidak menjadi burst.
        this.events.on(Phaser.Core.Events.PAUSE, this.handleScenePause, this);
        this.events.on(Phaser.Core.Events.RESUME, this.handleSceneResume, this);
    }

    /** Menyesuaikan viewport dan zoom kamera agar play area tetap utuh dan tajam. */
    private applyCameraLayout (): void
    {
        const playArea = ScreenConfig.playArea;
        const fit = computeFit(this.scale.width, this.scale.height);
        const camera = this.cameras.main;

        camera.setViewport(
            fit.offsetX + playArea.x * fit.scale,
            fit.offsetY + playArea.y * fit.scale,
            playArea.width * fit.scale,
            playArea.height * fit.scale
        );
        camera.setZoom(fit.scale);
        camera.centerOn(playArea.width / 2, playArea.height / 2);

        // Overlay DOM ditempel ke sudut kiri atas viewport kamera (area hijau).
        const canvasRect = this.scale.canvas.getBoundingClientRect();
        this.overlay?.setPosition(canvasRect.left + camera.x + 8, canvasRect.top + camera.y + 8);
    }

    /** Menjalankan seluruh sistem per frame. */
    update (_time: number, delta: number): void
    {
        this._accumulatorMs = runFixedStepsWithTimeConfig(
            this._accumulatorMs,
            delta,
            (fixedStepMs) => {
                this.enemyBullets?.update(fixedStepMs);
                this.effects?.update(fixedStepMs);
                this.activeBuffManager?.update(fixedStepMs);
                this.shockwave?.update(fixedStepMs);
                this.laser?.update(fixedStepMs);
                this.explosions?.update(fixedStepMs);
                this.nukeFeedback?.update(fixedStepMs);
                this.spawnManager?.updateItems(fixedStepMs);
                // Jadwal spawn ikut jam simulasi agar seluruh timing gameplay konsisten
                // (dipanggil setelah updateItems supaya item baru maju mulai step berikutnya).
                this.spawnManager?.update(fixedStepMs);

                // Sistem skor: timer combo pakai fixed-step delta
                this.scoreSystem?.update(fixedStepMs);
            }
        );

        // Spawn formasi Grunt memakai delta frame, bukan fixed-step, agar jeda
        // pola tetap mengikuti waktu nyata.
        if (!this.gameOverPending)
        {
            this.gruntTestRunner?.update(delta);
            this.enemyManager?.update(delta);
            this.waveManager?.update(delta);
        }
        this.syncWaveOverlay();

        if (this.inputManager?.isJustDown(InputAction.Pause))
        {
            this.pauseManager?.pause();
        }

        this.updateSlotKeybinds();

        this.shield?.update(this.player?.x ?? 0, this.player?.y ?? 0);
        this.laser?.setPosition(this.player?.x ?? 0, this.player?.y ?? 0);
        this.playerPowerUpEffects?.updatePosition(this.player?.x ?? 0, this.player?.y ?? 0);

        // Tembakan biasa diizinkan hanya jika tidak ada buff aktif yang memblokir (misalnya Laser).
        this.weapon?.setFiringEnabled(this.activeBuffManager?.canFireNormal() ?? true);

        this.updateStats(delta);

        this.debugTools?.update();
        this.debugTools?.setHitboxPosition(this.player?.x ?? 0, this.player?.y ?? 0);

        const debugActive = this.debugTools?.isActive ?? false;
        const debugMode = this.debugTools?.mode ?? 'none';
        const panelVisible = debugMode !== 'none';
        const panelState: DebugOverlayState = {
            debugActive,
            mode: debugMode,
            panelVisible,
            legend: this.debugTools?.legend ?? []
        };

        this.overlay?.setVisible(panelVisible && debugActive);
        this.overlay?.update(this.stats, panelState);
        this.scoreDebug?.setState(debugActive, debugMode === 'score');
        this.powerUpDebug?.setState(debugActive, debugMode === 'powerup');

        // Prediksi jalur + zona spawn hanya digambar saat mode power-up aktif.
        this.debugTools?.renderPowerUpPaths(
            this.spawnManager?.getActiveItems() ?? [],
            true,
            this.spawnManager?.getSpawnZone() ?? null,
            {
                x: this.player?.x ?? ScreenConfig.playArea.centerX,
                y: this.player?.y ?? ScreenConfig.playArea.centerY
            }
        );

        // Garis aim semua Tier 2 aktif mengikuti status debug F1.
        this.debugTools?.renderEnemyAim(
            this.enemyManager?.getTier2ActiveUnits(),
            this.player?.x ?? ScreenConfig.playArea.centerX,
            this.player?.y ?? ScreenConfig.playArea.centerY,
            debugActive
        );

        // Status node anchoring: kosong, dipesan, atau terisi.
        this.debugTools?.renderAnchoringNodes(
            this.enemyManager?.getTier2NodeManager(),
            debugActive
        );
    }

    /** Getter read-only slot manager untuk konsumsi UI/HUD (UI hanya baca, tidak mengubah gameplay). */
    public getSlotManager(): PowerUpSlotManager | undefined
    {
        return this.slotManager;
    }

    /** Getter read-only active buff manager untuk konsumsi UI/HUD (UI hanya baca, tidak mengubah gameplay). */
    public getActiveBuffManager(): ActiveBuffManager | undefined
    {
        return this.activeBuffManager;
    }

    /** Getter read-only player untuk konsumsi UI/HUD (UI hanya baca, tidak mengubah gameplay). */
    public getPlayer(): Player | undefined
    {
        return this.player;
    }

    /** Getter read-only score system untuk konsumsi UI/HUD (UI hanya baca, tidak mengubah gameplay). */
    public getScoreSystem(): ScoreSystem | undefined
    {
        return this.scoreSystem;
    }

    /** Getter read-only Grunt pool untuk konsumsi UI/HUD (UI hanya baca, tidak mengubah gameplay). */
    public getGruntPool(): GruntPool | undefined
    {
        return this.enemyManager?.getGruntPool();
    }

    /** Getter read-only EnemyManager untuk sistem lain yang butuh API spawn/count. */
    public getEnemyManager(): EnemyManager | undefined
    {
        return this.enemyManager;
    }

    /** Getter WaveManager untuk sistem/UI yang butuh status wave. */
    public getWaveManager(): WaveManager | undefined
    {
        return this.waveManager;
    }

    /** Sinkronkan overlay info wave dengan state WaveManager. */
    private syncWaveOverlay(): void
    {
        const manager = this.waveManager;
        const label = this.waveLabelText;
        const countdown = this.waveCountdownText;

        if (!manager || !label || !countdown)
        {
            return;
        }

        const state = manager.getState();
        const wave = manager.getWave();

        if (state === 'intermission')
        {
            label.setKey('game.wave.label', { wave });
            label.setVisible(true);
            countdown.setText(String(manager.getCountdownSec()));
            countdown.setVisible(true);
            return;
        }

        if (state === 'wave_clear')
        {
            label.setKey('game.wave.clear');
            label.setVisible(true);
            countdown.setVisible(false);
            return;
        }

        // active
        label.setKey('game.wave.label', { wave });
        label.setVisible(true);
        countdown.setVisible(false);
    }

    /** Apakah tombol Buang (Discard) sedang ditahan; dibaca HUD untuk indikator visual. */
    public isDiscardHeld(): boolean
    {
        return this.inputManager?.isDown(InputAction.Discard) ?? false;
    }

    /** Cek keybind slot: 1/2/3 pakai, tahan Q lalu tekan 1/2/3 untuk membuang. */
    private updateSlotKeybinds (): void
    {
        if (!this.slotManager || !this.activeBuffManager || !this.player || !this.weapon || !this.powerUps)
        {
            return;
        }

        const input = this.inputManager;

        if (!input)
        {
            return;
        }

        const discardHeld = input.isDown(InputAction.Discard);
        const slotCount = Math.min(SLOT_INPUT_ACTIONS.length, PowerUpConfig.item.slotCount);

        for (let i = 0; i < slotCount; i++)
        {
            if (!input.isJustDown(SLOT_INPUT_ACTIONS[i]))
            {
                continue;
            }

            if (discardHeld)
            {
                // Buang hanya jika slot tidak kosong; beri skor flat per aksi buang.
                if (this.slotManager.getSlotCountAt(i) > 0)
                {
                    this.slotManager.discard(i);
                    this.scoreSystem?.addFlat(ComboScoreConfig.score.discardScore);
                }
                continue;
            }

            // Guard sebelum use(): nuke yang sedang berjalan tidak boleh
            // mengonsumsi slot kedua dan memicu kill tambahan.
            if (this.slotManager.getSlotType(i) === PowerUpBuffType.Nuke && !this.powerUps.canUseNuke())
            {
                continue;
            }

            const buff = this.slotManager.use(i);

            if (buff)
            {
                this.activeBuffManager.activate(buff, this.player, this.weapon, this);
                this.events.emit(GameEvents.POWER_UP_USED, i);
            }
        }
    }

    /** Set ulang accumulator saat scene dijeda, mencegah burst saat kembali aktif. */
    private handleScenePause (): void
    {
        this._accumulatorMs = 0;
        this.player?.resetAccumulator();
        this.activeBuffManager?.pauseAll();
        this.spawnManager?.stop();
        this.waveManager?.pause();
        this.nukeFeedback?.onPause();

        const sound = SoundManager.getInstance();
        sound.pauseLoopSfx(AudioKeys.DeployLaser);
        sound.setPauseDuck(AudioConfig.pauseDuckRatio);
    }

    /** Set ulang accumulator saat scene dilanjutkan, mencegah burst dari delta waktu jeda. */
    private handleSceneResume (): void
    {
        this._accumulatorMs = 0;
        this.player?.resetAccumulator();
        this.activeBuffManager?.resumeAll();
        this.spawnManager?.start();
        this.waveManager?.resume();
        this.nukeFeedback?.onResume();

        const sound = SoundManager.getInstance();
        sound.resumeLoopSfx(AudioKeys.DeployLaser);
        sound.setPauseDuck(1);

        // ESC bisa masih tertahan saat resume; reset agar tidak langsung memicu pause lagi.
        this.inputManager?.clearJustDown(InputAction.Pause);
    }


    /** Mengurangi satu nyawa, lalu memicu game over atau efek damage. */
    private damagePlayer (): void
    {
        const player = this.player;

        if (!player || this.gameOverPending)
        {
            return;
        }

        const died = player.applyHit();

        if (died)
        {
            this.gameOverPending = true;
            this.waveManager?.stop();
            this.spawnManager?.stop();

            this.events.emit(GameEvents.PLAYER_DIED);
            this.events.emit(GameEvents.GAME_OVER);

            this.time.delayedCall(WorldConfig.gameOverDelayMs, () =>
            {
                this.scene.start('GameOver', { score: this.scoreSystem?.score ?? 0 });
            });

            return;
        }

        this.events.emit(GameEvents.PLAYER_DAMAGED, player.lives);
        this.shockwave?.start(player.x, player.y);
    }

    /** Memaksa nyawa pemain habis lewat jalur damage yang sama, lalu memicu game over. */
    private killPlayerForDebug (): void
    {
        const player = this.player;

        if (!player || this.gameOverPending)
        {
            return;
        }

        // damagePlayer sudah mengurus urutan kalah; ulangi sampai nyawa habis.
        while (player.lives > 0 && !this.gameOverPending)
        {
            this.damagePlayer();
        }
    }

    /** Item power-up disentuh pemain: delegate ke PowerUpManager untuk diterapkan atau masuk slot. */
    private handlePowerUpCollected (type: PowerUpBuffType, category: PowerUpCategory): void
    {
        this.powerUps?.applyBuffType(type);
        const px = this.player?.x ?? 0;
        const py = this.player?.y ?? 0;
        const sound = SoundManager.getInstance();

        if (type === PowerUpBuffType.Lane)
        {
            this.playerPowerUpEffects?.show('lane', px, py, PlayerConfig.visual.pickupEffectDurationMs);
            sound.playSfx(AudioKeys.DeployLane);
        }
        else if (type === PowerUpBuffType.Life)
        {
            this.playerPowerUpEffects?.show('life', px, py, PlayerConfig.visual.pickupEffectDurationMs);
            sound.playSfx(AudioKeys.DeployHeal);
        }
        else if (category === PowerUpCategory.Slotted)
        {
            sound.playSfx(AudioKeys.PowerUpPickup);
        }
    }

    /** Power-up dari slot diaktifkan pemain: aktifkan buff lewat ActiveBuffManager. */
    private handlePowerUpUsed (_slotIndex: number): void
    {
        // Buff sudah diaktifkan di updateSlotKeybinds lewat activeBuffManager.activate();
        // Event ini dipancarkan untuk konsumsi UI/HUD.
    }

    /** Handler skor: player kena hit (dipicu oleh EnemyBulletManager, bukan shield pecah). */
    private handlePlayerHitScore = (): void =>
    {
        this.scoreSystem?.onPlayerHit();
    };

    /** Handler skor: peluru musuh lewat dekat pemain (graze). */
    private handleGraze = (): void =>
    {
        this.scoreSystem?.addGraze();
    };

    /** Handler skor: pickup item valid. */
    private handleScoreItemPickup = (): void =>
    {
        this.scoreSystem?.addFlat(ComboScoreConfig.score.itemPickupScore);
    };

    /** Handler skor: aktivasi buff dari slot. */
    private handleScoreBuffActivate = (): void =>
    {
        this.scoreSystem?.addFlat(ComboScoreConfig.score.buffActivateScore);
    };

    /** Handler: keluar ke Main Menu (dari Pause/GameOver). Game scene handle transisi sendiri. */
    private handleExitToMainMenu = (): void =>
    {
        this.scene.start('MainMenu');
    };

    /** Menyimpan checkpoint run saat wave clear (wave berikutnya). */
    private handleWaveCleared = (payload: { clearedWave: number; nextWave: number }): void =>
    {
        if (!this.player || this.gameOverPending)
        {
            return;
        }

        const snapshot: RunSnapshot = {
            version: RUN_VERSION,
            wave: payload.nextWave,
            score: this.scoreSystem?.score ?? 0,
            lives: this.player.lives,
            lanes: this.weapon?.laneCount ?? PlayerConfig.weapon.lanes,
            inventory: this.buildRunInventory()
        };

        saveApi.saveRun(snapshot);
    };

    /** Menerapkan snapshot continue ke state run aktif. */
    private applyContinueSnapshot(snapshot: RunSnapshot): void
    {
        this.scoreSystem?.restoreScore(snapshot.score);
        this.player?.restoreLives(snapshot.lives);
        this.weapon?.setLanes(snapshot.lanes);
        this.slotManager?.restore(snapshot.inventory, this.powerUps?.getBuffRegistry() ?? new Map());

        // Mulai langsung di wave tersimpan (wave berikutnya dari checkpoint).
        this.waveManager?.startAt(snapshot.wave);
    }

    /** Memetakan isi slot inventory ke format snapshot run. */
    private buildRunInventory(): RunInventory
    {
        const slotManager = this.slotManager;

        if (!slotManager)
        {
            return [null, null, null];
        }

        const inventory: RunInventory = [];

        for (let i = 0; i < slotManager.getSlotCount(); i++)
        {
            const type = slotManager.getSlotType(i);
            const count = slotManager.getSlotCountAt(i);

            if (!type || count <= 0)
            {
                inventory.push(null);
                continue;
            }

            if (
                type === PowerUpBuffType.AtkSpeed
                || type === PowerUpBuffType.Shield
                || type === PowerUpBuffType.Laser
                || type === PowerUpBuffType.Nuke
            )
            {
                inventory.push({ id: type, stack: count });
                continue;
            }

            inventory.push(null);
        }

        return inventory;
    }

    /** Menerapkan efek samping saat sebuah efek durasi mulai. */
    private handleEffectStart (type: EffectType): void
    {
        const sound = SoundManager.getInstance();

        switch (type)
        {
            case EffectType.FireRate:
                this.weapon?.setCooldownMultiplier(PlayerConfig.atkSpeed.cooldownMultiplier);
                this.playerPowerUpEffects?.showPersistent('atk-speed', this.player?.x ?? 0, this.player?.y ?? 0);
                sound.playSfx(AudioKeys.DeployAtkSpeed);
                break;
            case EffectType.Shield:
                this.player?.setShield(true);
                this.shield?.start(this.player?.x ?? 0, this.player?.y ?? 0);
                this.playerPowerUpEffects?.showPersistent('shield', this.player?.x ?? 0, this.player?.y ?? 0);
                sound.playSfx(AudioKeys.DeployShield);
                break;
            case EffectType.Laser:
                // Blokir tembakan biasa diatur oleh ActiveBuffManager.canFireNormal() di update(),
                // bukan di sini. Laser visual tetap diaktifkan/dimatikan lewat efek durasi.
                this.laser?.activate();
                sound.startLoopSfx(AudioKeys.DeployLaser);
                break;
        }
    }

    /** Membersihkan efek samping saat sebuah efek durasi berakhir. */
    private handleEffectEnd (type: EffectType): void
    {
        switch (type)
        {
            case EffectType.FireRate:
                this.weapon?.setCooldownMultiplier(1);
                this.playerPowerUpEffects?.hide('atk-speed');
                break;
            case EffectType.Shield:
                this.player?.setShield(false);
                this.shield?.stop();
                this.playerPowerUpEffects?.hide('shield');
                break;
            case EffectType.Laser:
                this.laser?.deactivate();
                SoundManager.getInstance().stopLoopSfx(AudioKeys.DeployLaser);
                // Blokir tembakan biasa dilepaskan oleh ActiveBuffManager di update().
                break;
        }
    }

    /** Mengumpulkan angka debug tanpa membuat objek baru. */
    private updateStats (delta: number): void
    {
        const weapon = this.weapon;
        const enemyBullets = this.enemyBullets;
        const player = this.player;

        if (!weapon || !enemyBullets || !player)
        {
            return;
        }

        const playerBulletsActive = weapon.bulletGroup.countActive(true);

        if (playerBulletsActive > this.playerBulletMax)
        {
            this.playerBulletMax = playerBulletsActive;
        }

        const stats = this.stats;

        stats.fps = this.game.loop.actualFps;
        stats.frameTimeMs = delta;
        stats.playerBulletsActive = playerBulletsActive;
        stats.playerBulletsMax = this.playerBulletMax;
        stats.playerBulletsOverflow = weapon.overflowCount;
        stats.enemyBulletsActive = enemyBullets.activeCount;
        stats.enemyBulletsMax = enemyBullets.maxActive;
        stats.enemyBulletsOverflow = enemyBullets.overflowCount;
        stats.enemyBulletsTotalCreated = enemyBullets.totalCreated;
        stats.enemyBulletsCreatedThisFrame = enemyBullets.createdThisFrame;
        stats.enemyBulletsSpawnMs = enemyBullets.spawnMsThisFrame;
        stats.playerHits = enemyBullets.playerHitCount;
        stats.totalKills = this.scoreSystem?.totalKills ?? 0;
        stats.lanes = weapon.laneCount;
        stats.lives = player.lives;
        stats.gruntsActive = this.enemyManager?.gruntActiveCount ?? 0;
        stats.gruntsOverflow = this.enemyManager?.gruntOverflowCount ?? 0;
        stats.invulnerable = player.isInvulnerable();
        stats.shieldActive = player.isShieldActive;
        stats.fireRateActive = this.effects?.isActive(EffectType.FireRate) ?? false;
        stats.laserActive = this.effects?.isActive(EffectType.Laser) ?? false;
        stats.dashReady = player.isDashReady();
        stats.hitRadius = PlayerConfig.hitRadius;
    }

    /** Menembakkan sejumlah peluru musuh dari atas layar untuk stress test. */
    private spawnStressBullets (count: number): void
    {
        const margin = EnemyConfig.bullet.offScreenMargin;
        const speed = EnemyConfig.bullet.speed;
        const maxX = ScreenConfig.playArea.width - margin;

        for (let i = 0; i < count; i++)
        {
            const x = Phaser.Math.Between(margin, maxX);

            this.enemyBullets?.spawn(x, -margin, 0, speed);
        }
    }

    /** Melepas input, debug, efek, dan listener saat scene berhenti. */
    private handleShutdown (): void
    {
        this.pauseManager?.destroy();
        this.pauseManager = undefined;

        // Stop Hud baik active maupun paused (PauseManager.destroy resume paused Hud).
        const hudScene = this.scene.get('Hud');
        if (hudScene && (hudScene.scene.isActive() || hudScene.scene.isPaused()))
        {
            this.scene.stop('Hud');
        }

        if (this.scene.isActive('Pause'))
        {
            this.scene.stop('Pause');
        }

        this.inputManager?.destroy();
        this.inputManager = undefined;

        this.debugTools?.destroy();
        this.debugTools = undefined;

        this.overlay?.destroy();
        this.overlay = undefined;

        this.shockwave?.destroy();
        this.shockwave = undefined;

        this.shield?.destroy();
        this.shield = undefined;

        this.laser?.destroy();
        this.laser = undefined;

        this.explosions?.destroy();
        this.explosions = undefined;

        this.playerPowerUpEffects?.destroy();
        this.playerPowerUpEffects = undefined;

        this.powerUps?.cancelNuke();
        this.nukeFeedback?.destroy();
        this.nukeFeedback = undefined;

        this.gruntTestRunner = undefined;
        this.waveManager?.stop();
        this.waveManager = undefined;
        this.waveLabelText?.destroy();
        this.waveLabelText = undefined;
        this.waveCountdownText?.destroy();
        this.waveCountdownText = undefined;
        this.enemyManager?.destroy();
        this.enemyManager = undefined;
        this.enemies = undefined;

        this.spawnManager?.clearAll();
        this.spawnManager?.stop();
        this.activeBuffManager?.reset();
        this.slotManager?.reset();
        this.scale.off('resize', this.applyCameraLayout, this);

        this.events.off(GameEvents.PLAYER_HIT, this.handlePlayerHit);
        this.events.off(GameEvents.ENEMY_KILLED, this.handleEnemyKilled);
        this.events.off(GameEvents.ENEMY_DESTROYED, this.handleEnemyDestroyed);
        this.events.off(GameEvents.PLAYER_SHOT, this.handlePlayerShot);
        this.events.off(GameEvents.PLAYER_DASHED, this.handlePlayerDashed);
        this.events.off(GameEvents.PLAYER_DAMAGED, this.handlePlayerDamaged);
        this.events.off(GameEvents.PLAYER_DIED, this.handlePlayerDied);
        this.events.off(GameEvents.ENEMY_DAMAGED, this.handleEnemyDamaged);
        this.events.off(GameEvents.ENEMY_FIRED, this.handleEnemyFired);

        const sound = SoundManager.getInstance();
        sound.stopAllLoopSfx();
        sound.setPauseDuck(1);
        sound.setNukeDuck(1);
        sound.stopMusic();
        this.events.off(GameEvents.NUKE_BATCH_STARTED, this.handleNukeBatchStarted);
        this.events.off(GameEvents.NUKE_BATCH_ENDED, this.handleNukeBatchEnded);
        this.events.off(GameEvents.POWER_UP_COLLECTED, this.handlePowerUpCollected, this);
        this.events.off(GameEvents.POWER_UP_USED, this.handlePowerUpUsed, this);
        this.events.off(GameEvents.PLAYER_HIT, this.handlePlayerHitScore, this);
        this.events.off(GameEvents.GRAZE, this.handleGraze, this);
        this.events.off(GameEvents.POWER_UP_COLLECTED, this.handleScoreItemPickup, this);
        this.events.off(GameEvents.POWER_UP_USED, this.handleScoreBuffActivate, this);
        this.events.off(GameEvents.WAVE_CLEARED, this.handleWaveCleared, this);
        this.game.events.off(GameEvents.EXIT_TO_MAIN_MENU, this.handleExitToMainMenu, this);
        this.events.off(Phaser.Core.Events.PAUSE, this.handleScenePause, this);
        this.events.off(Phaser.Core.Events.RESUME, this.handleSceneResume, this);

        this.scoreDebug?.destroy();
        this.scoreDebug = undefined;

        this.pendingContinue = undefined;
        this.powerUpDebug?.destroy();
        this.powerUpDebug = undefined;
        this.scoreSystem = undefined;
    }
}
