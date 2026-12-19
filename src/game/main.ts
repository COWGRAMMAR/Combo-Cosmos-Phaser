import { Boot } from './scenes/Boot';
import { GameOver } from './scenes/GameOver';
import { Game as MainGame } from './scenes/Game';
import { Hud } from './scenes/Hud';
import { MainMenu } from './scenes/MainMenu';
import { AUTO, Game, Scale } from 'phaser';
import { DEFAULT_INPUT_BINDINGS } from './config/InputBindings';
import { InputAction } from './types/InputAction';
import { Pause } from './scenes/Pause';
import { Preloader } from './scenes/Preloader';
import { Settings } from './scenes/Settings';
import { ScreenConfig } from './config/ScreenConfig';
import { TimeConfig } from './config/TimeConfig';
import { WorldConfig } from './config/WorldConfig';

//  Find out more information about the Game Config at:
//  https://docs.phaser.io/api-documentation/typedef/types-core#gameconfig
const config: Phaser.Types.Core.GameConfig = {
    type: AUTO,
    width: ScreenConfig.width,
    height: ScreenConfig.height,
    parent: 'game-container',
    backgroundColor: WorldConfig.letterbox.color,
    scale: {
        // Canvas mengikuti ukuran window (tidak di-upscale) supaya selalu tajam.
        mode: Scale.RESIZE,
        autoCenter: Scale.NO_CENTER
    },
    fps: {
        target: TimeConfig.targetFps,
        limit: TimeConfig.maxFps,
        min: TimeConfig.minFps
    },
    physics: {
        default: 'arcade',
        arcade: {
            debug: false
        }
    },
    scene: [
        Boot,
        Preloader,
        MainMenu,
        MainGame,
        Hud,
        Pause,
        Settings,
        GameOver
    ]
};

/** Mengirim permintaan jendela ke wrapper desktop bila jembatan WebView2 tersedia. */
const postDesktopMessage = (type: 'fullscreen-toggle' | 'fullscreen-exit'): void =>
{
    const webview = (window as unknown as {
        chrome?: { webview?: { postMessage(message: unknown): void } }
    }).chrome?.webview;

    webview?.postMessage({ type });
};

/** Mendaftarkan kontrol jendela yang ditangani wrapper, bukan scene Phaser. */
const bindDesktopWindowControls = (): void =>
{
    const fullscreenKey = DEFAULT_INPUT_BINDINGS[InputAction.Fullscreen][0];

    window.addEventListener('keydown', (event: KeyboardEvent) => {

        if (event.repeat)
        {
            return;
        }

        if (event.key === fullscreenKey || event.code === fullscreenKey)
        {
            event.preventDefault();
            postDesktopMessage('fullscreen-toggle');
            return;
        }

        if (event.key === 'Escape')
        {
            postDesktopMessage('fullscreen-exit');
        }
    });
};

/** Membuat instance Phaser Game dengan parent container tertentu. */
const StartGame = (parent: string) => {

    bindDesktopWindowControls();

    return new Game({ ...config, parent });

}

export default StartGame;
