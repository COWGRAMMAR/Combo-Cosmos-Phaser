import { Scene } from 'phaser';
import { AssetKeys } from '../config/AssetKeys';
import { ScreenConfig } from '../config/ScreenConfig';
import { profileService } from '../services/profile/ProfileService';
import { TranslatedText } from '../ui/TranslatedText';
import { bindDesignCamera } from '../utils/designCamera';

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
        this.camera = this.cameras.main
        this.camera.setBackgroundColor(0xff0000);

        const center = ScreenConfig.center;
        const score = data?.score ?? 0;

        // Rekor disimpan sebelum ditampilkan supaya angka "best" sudah termasuk run ini.
        profileService.commitHighScore(score);
        const best = profileService.getProfile()?.highScore ?? 0;

        this.background = this.add.image(center.x, center.y, AssetKeys.Background)
            .setDisplaySize(ScreenConfig.width, ScreenConfig.height);
        this.background.setAlpha(0.5);

        this.gameover_text = new TranslatedText(this, center.x, center.y, 'game_over.screen.title', undefined, {
            fontFamily: 'Arial Black', fontSize: 64, color: '#ffffff',
            stroke: '#000000', strokeThickness: 8,
            align: 'center', resolution: 2
        });
        this.gameover_text.setOrigin(0.5);

        new TranslatedText(this, center.x, center.y + 80, 'game_over.screen.score', { score }, {
            fontFamily: 'Arial Black', fontSize: 32, color: '#ffffff',
            stroke: '#000000', strokeThickness: 8,
            align: 'center', resolution: 2
        }).setOrigin(0.5);

        new TranslatedText(this, center.x, center.y + 140, 'game_over.screen.best', { score: best }, {
            fontFamily: 'Arial Black', fontSize: 32, color: '#ffffff',
            stroke: '#000000', strokeThickness: 8,
            align: 'center', resolution: 2
        }).setOrigin(0.5);

        bindDesignCamera(this);

        this.input.once('pointerdown', () => {

            // Kembali ke menu setelah pemain menekan layar.
            this.scene.start('MainMenu');

        });
    }
}
