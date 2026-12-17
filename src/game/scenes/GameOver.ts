import { Scene } from 'phaser';
import { AssetKeys, AudioKeys } from '../config/AssetKeys';
import { PopupConfig } from '../config/PopupConfig';
import { ScreenConfig } from '../config/ScreenConfig';
import { AssetManager } from '../systems/AssetManager';
import { SoundManager } from '../systems/SoundManager';
import { backupService } from '../services/backup/BackupService';
import { profileService } from '../services/profile/ProfileService';
import { saveApi } from '../services/SaveApi';
import { bindButtonAudio } from '../ui/bindButtonAudio';
import { downloadTextFile } from '../ui/downloadTextFile';
import { TranslatedText } from '../ui/TranslatedText';
import { bindDesignCamera } from '../utils/designCamera';

const SUGGEST_OFFSET_Y = 210;
const SUGGEST_BUTTON_OFFSET_Y = 260;
const BACKUP_FILENAME = 'cosmos-profile-backup.json';

/** Layar game over yang menunggu klik untuk kembali ke menu. */
export class GameOver extends Scene
{
    camera: Phaser.Cameras.Scene2D.Camera;
    background: Phaser.GameObjects.Image;
    gameover_text : Phaser.GameObjects.Text;

    /** Mendaftarkan scene GameOver. */
    constructor ()
    {
        super('GameOver');
    }

    /** Menampilkan skor akhir, rekor, dan menunggu klik untuk kembali ke menu. */
    create (data?: { score?: number })
    {
        const sound = SoundManager.getInstance();
        sound.stopMusic();
        sound.stopAllLoopSfx();
        sound.setPauseDuck(1);
        sound.setNukeDuck(1);
        sound.playSfx(AudioKeys.GameOver);

        this.camera = this.cameras.main
        this.camera.setBackgroundColor(0xff0000);

        const center = ScreenConfig.center;
        const score = data?.score ?? 0;

        // Rekor disimpan sebelum run dibuang supaya highscore menangkap skor run ini.
        saveApi.commitHighScore(score);
        saveApi.discardRun();
        const best = profileService.getProfile()?.highScore ?? 0;

        this.background = this.add.image(center.x, center.y, AssetKeys.Background)
            .setDisplaySize(ScreenConfig.width, ScreenConfig.height);
        this.background.setAlpha(0.5);

        const panelStyle = PopupConfig.styles.gameover;
        this.add.image(
            center.x + panelStyle.imageOffsetX,
            center.y + panelStyle.imageOffsetY,
            AssetManager.resolve(AssetKeys.UiGameOver).texture
        ).setDisplaySize(panelStyle.imageWidth, panelStyle.imageHeight);

        this.gameover_text = new TranslatedText(this, center.x, center.y + panelStyle.titleOffsetY, 'game_over.screen.title', undefined, {
            fontFamily: 'Arial Black', fontSize: 64, color: '#ffffff',
            stroke: '#000000', strokeThickness: 8,
            align: 'center', resolution: 2
        });
        this.gameover_text.setOrigin(0.5);

        new TranslatedText(this, center.x, center.y + panelStyle.bodyOffsetY, 'game_over.screen.score', { score }, {
            fontFamily: 'Arial Black', fontSize: 32, color: '#ffffff',
            stroke: '#000000', strokeThickness: 8,
            align: 'center', resolution: 2
        }).setOrigin(0.5);

        new TranslatedText(this, center.x, center.y + panelStyle.bodyOffsetY + 40, 'game_over.screen.best', { score: best }, {
            fontFamily: 'Arial Black', fontSize: 32, color: '#ffffff',
            stroke: '#000000', strokeThickness: 8,
            align: 'center', resolution: 2
        }).setOrigin(0.5);

        new TranslatedText(this, center.x, center.y + panelStyle.bodyOffsetY + 85, 'game_over.screen.continue_hint', undefined, {
            fontFamily: 'Arial', fontSize: 20, color: '#cbd5e1',
            align: 'center', resolution: 2
        }).setOrigin(0.5);

        // Saran backup: satu baris + tombol, bukan popup pemblokir.
        if (saveApi.shouldSuggestBackup())
        {
            new TranslatedText(this, center.x, center.y + SUGGEST_OFFSET_Y, 'save.backup.suggest', undefined, {
                fontFamily: 'Arial', fontSize: 20, color: '#fca5a5',
                align: 'center', resolution: 2
            }).setOrigin(0.5);

            const btnBackup = new TranslatedText(
                this,
                center.x,
                center.y + SUGGEST_BUTTON_OFFSET_Y,
                'save.button.backup',
                undefined,
                {
                    fontFamily: 'Arial Black', fontSize: 22, color: '#ffffff',
                    stroke: '#000000', strokeThickness: 4, resolution: 2
                }
            ).setOrigin(0.5);
            btnBackup.setInteractive({ useHandCursor: true });
            bindButtonAudio(btnBackup);
            btnBackup.on('pointerdown', (
                _pointer: Phaser.Input.Pointer,
                _localX: number,
                _localY: number,
                event: Phaser.Types.Input.EventData
            ) => {

                // Jangan biarkan klik tombol ikut memicu kembali ke menu.
                event.stopPropagation();

                const text = backupService.exportProfile();

                if (text !== null)
                {
                    downloadTextFile(BACKUP_FILENAME, text);
                }

            });
        }

        bindDesignCamera(this);

        this.input.once('pointerdown', () => {

            // Kembali ke menu setelah pemain menekan layar.
            this.scene.start('MainMenu');

        });
    }
}
