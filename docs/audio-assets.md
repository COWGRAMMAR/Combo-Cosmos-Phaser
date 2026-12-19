# Audio Assets

Lokasi: public/audio/ (format .mp3).

> Catatan: seluruh aset audio di `public/audio/` sudah di-wire ke `AssetKeys.AudioKeys`, `AssetManifest.audio`, `AssetManager.preloadMain`, dan `SoundManager` (termasuk pemisahan volume Master/Music/SFX, throttling SFX, loop laser, ducking pause/nuke, serta UI hover/klik).

## Player
| File | Pemakaian |
|---|---|
| player-shoot.mp3 | Player menembak |
| player-hit.mp3 | Player kena damage |
| player-death.mp3 | HP player habis, player hilang dari area permainan |
| player-dash.mp3 | Player dash |

## Enemy (Universal)
| File | Pemakaian |
|---|---|
| enemy-hit.mp3 | Enemy apa pun kena damage |
| enemy-explode.mp3 | Enemy meledak |

## Enemy Tier 1
| File | Pemakaian |
|---|---|
| enemy-shoot.mp3 | Enemy tier 1 menembak |

## Enemy Tier 2
| File | Pemakaian |
|---|---|
| enemy2-machinegun-shoot.mp3 | Machine gun menembak |
| enemy2-missilecruiser-shoot.mp3 | Missile cruiser menembak |
| enemy2-sharpshooter-shoot.mp3 | Sharpshooter menembak |

## Power-up
| File | Pemakaian | Catatan |
|---|---|---|
| powerup-pickup.mp3 | Saat power-up diambil player | SFX pickup (slotted) |
| deploy-atkspeed.mp3 | Setelah power-up ATK Speed dipakai | |
| deploy-heal.mp3 | Setelah heal diambil player | |
| deploy-lane.mp3 | Setelah add lane diambil player | |
| deploy-laser.mp3 | Selama laser aktif | Loop; durasi laser 7000 ms (PlayerConfig.laser.durationMs) |
| deploy-nuke.mp3 | Setelah power-up nuke dipakai | |
| deploy-shield.mp3 | Setelah power-up shield dipakai | |

## UI
| File | Pemakaian |
|---|---|
| button-hover.mp3 | Hover tombol |
| button-click.mp3 | Klik tombol |

## Misc / BGM
| File | Pemakaian | Catatan |
|---|---|---|
| game-over.mp3 | Saat layar game over muncul | |
| in-game-theme.mp3 | Selama permainan | Loop |
| main-menu-theme.mp3 | Selama panel di main menu | Loop |
