# Kontrak API Enemy untuk Sistem Skor & Power-Up

- **Audiens:** Cow — pemilik power-up, bullet player, dan sistem combo/skor.
- **Status:** aktif; sesuai implementasi di `src/game/types/Combat.ts`,
  `src/game/entities/enemy/Enemy.ts`, dan `src/game/scenes/Game.ts`.
- **Terkait:** `plans/combo-score-spec.md` (spec skor), `plans/11#-kontrak-damage-kill-enemy.md`
  (catatan integrasi), `docs/bullet-system.md` (kontrak bullet).

## Tujuan

Dokumen ini menjadi batas resmi antara sisi enemy dan sistem yang memakainya.
Enemy menguasai HP, kematian, dan pool; Cow menguasai damage yang dikirim,
skor, dan power-up. Keduanya bertemu lewat API publik dan `scene.events`,
bukan lewat referensi langsung ke kelas konkret.

## Tipe bersama

Semua vocabulary combat berada di `src/game/types/Combat.ts` (lapisan paling bawah):

```ts
export type EnemyTier = 'common' | 'elite' | 'boss';
export type DamageSource = 'bullet' | 'laser' | 'ram' | 'nuke';

export interface EnemyKilledPayload
{
    readonly x: number;
    readonly y: number;
    readonly tier: EnemyTier;
    readonly source: DamageSource;
}

export interface IEnemyDamageable
{
    readonly tier: EnemyTier;
    readonly maxHp: number;
    readonly isDead: boolean;
    takeDamage(amount: number, source: DamageSource): void;
}
```

`config/ComboScoreConfig.ts` **me-re-export** `EnemyTier` dan `DamageSource`, jadi
`ScoreSystem`, `ScoreDebug`, dan file Cow lainnya boleh tetap mengimpor dari sana.
Tidak ada definisi duplikat.

## API publik `Enemy`

| Anggota | Tipe | Arti |
|---|---|---|
| `tier` | `readonly EnemyTier` | Tier musuh, konstan seumur objek. Grunt = `'common'`. |
| `maxHp` | `readonly number` | HP maksimum dari config. Dipakai nuke untuk damage persentase. |
| `isDead` | `readonly boolean` | `true` bila HP habis **atau** musuh sudah despawn; damage berikutnya diabaikan. |
| `isAlive` | `readonly boolean` | `true` hanya bila HP masih di atas 0. |
| `active` | `boolean` (Phaser) | `false` saat objek sedang di pool / sudah dilepas. |
| `takeDamage(amount, source)` | `void` | Satu-satunya jalur untuk melukai musuh. |
| `despawn(reason)` | `void` | Menghilangkan musuh tanpa skor: `'contact'` atau `'exited'`. |

`die()` tetap publik tetapi **senyap** — dipakai `GruntPool.reset()` saat reset run.
Jangan menggantinya dengan `destroy()`: pool harus bisa dipakai ulang.

### Jaminan `takeDamage`

1. Hanya musuh dengan `active === true` dan `entityState === Active` yang bisa dilukai.
2. Damage `<= 0`, musuh sudah mati, atau musuh sedang invulnerable diabaikan.
3. Enemy melakukan clamp HP ke 0 sendiri; pemanggil **tidak** perlu clamp.
4. Saat HP habis, `enemy-killed` dipancarkan **tepat sekali dan sinkron**,
   sebelum objek dinonaktifkan — jadi `x/y` masih valid untuk ledakan.
5. `source` yang tercatat di payload adalah sumber pukulan yang membunuh.
6. Musuh yang selamat tidak memancarkan event apa pun.
7. Damage lanjutan di frame yang sama (peluru + laser, atau loop nuke) pada musuh
   yang sudah mati diabaikan, sehingga tidak ada kill ganda.

Contoh pemanggilan yang benar:

```ts
enemy.takeDamage(bullet.damage, 'bullet');
enemy.takeDamage(PlayerConfig.laser.damage, 'laser');
enemy.takeDamage(PlayerConfig.shield.ramDamage, 'ram');
enemy.takeDamage(enemy.maxHp * ComboScoreConfig.nukeRatio[enemy.tier], 'nuke');
```

## Event `scene.events`

Semua event gameplay memakai `scene.events` dari `Game`, bukan `game.events`
(kecuali `LANGUAGE_CHANGED`).

| Event | Payload | Emitter | Konsumen | Skor? |
|---|---|---|---|---|
| `enemy-killed` | `EnemyKilledPayload` | `Enemy.onDeath(source)` | `Game` | **ya** |
| `enemy-destroyed` | `(x, y)` | `Enemy.despawn('contact')` | `Game` (ledakan) | tidak |
| `enemy-exited` | `(x, y)` | `Enemy.despawn('exited')` | belum ada; disiapkan untuk wave | tidak |
| `bomb-started` | — | `PowerUpManager.useBomb()` | `Game` → `beginBatch()` | — |
| `bomb-used` | — | `PowerUpManager.useBomb()` | `Game` → `endBatch()` | — |

Payload `enemy-killed` sengaja **tidak** membawa objek enemy. `ScoreSystem`
tidak perlu tahu tentang Phaser atau entity; kalau kelak butuh identitas, pakai
`enemyId` (bukan referensi objek pooled).

## Yang sudah terpasang di `Game.ts`

```ts
private readonly handleEnemyKilled = (payload: EnemyKilledPayload): void =>
{
    this.explosions?.spawn(payload.x, payload.y);
    this.scoreSystem?.registerKill(payload.tier, payload.source);
};

private readonly handleBombStarted = (): void =>
{
    this.scoreSystem?.beginBatch();
};

private readonly handleBombUsed = (): void =>
{
    this.scoreSystem?.endBatch();
};
```

Konsekuensinya:

- Cow **tidak perlu** memanggil `registerKill` dari `PowerUpManager` atau dari
  loop nuke. Cukup kirim damage; `Game` yang mencatat skor.
- `ScoreSystem.registerKill(tier, source)` otomatis menambah combo +1, memperbarui
  multiplier, dan menambah bonus flat `laser`/`ram` sesuai spec.
- Saat batch aktif, `registerKill` hanya menampung tier; `endBatch()` yang
  menghitung combo tambahan (cap 50) dan skor dengan multiplier akhir.
- `beginBatch()` dipanggil sebelum loop nuke, `endBatch()` sesudahnya. Kalau
  ada jalur early return, bungkus loop dengan `try/finally` agar batch tidak
  tertinggal aktif.
- `ScoreSystem.totalKills` adalah jumlah musuh yang dibunuh sejak `reset()` (run
  saat ini), termasuk kill nuke yang ditampung batch. Nilainya ditampilkan di
  overlay debug F1. Hotkey simulasi `ScoreDebug` juga menaikkan angka ini karena
  memanggil `registerKill`.

### Ram / shield

- `PlayerConfig.shield.ramDamage = 40`; HP Grunt common = 30, jadi common mati
  dan memberi skor dengan `source: 'ram'`.
- Elite/boss direncanakan HP > 40, sehingga selamat: tidak ada kill, combo, atau
  bonus ram; shield tetap pecah.
- `EffectManager.stop()` langsung mematikan shield, dan `Game` memakai guard satu
  kontak per frame — jadi satu shield hanya meram satu musuh.

## Yang masih jadi pekerjaan Cow

`PowerUpManager.useBomb()` saat ini masih memakai damage flat
`PlayerConfig.bomb.damage` (`9999`). Sesuai spec §6, itu harus diganti:

```ts
this.scene.events.emit(GameEvents.BOMB_STARTED);

for (let i = 0; i < this.enemies.length; i++)
{
    const enemy = this.enemies[i];
    if (!enemy.active)
    {
        continue;
    }

    const ratio = ComboScoreConfig.nukeRatio[enemy.tier];
    enemy.takeDamage(enemy.maxHp * ratio, 'nuke');
}

this.enemyBullets.clearAll();
this.scene.events.emit(GameEvents.BOMB_USED);
```

Rasio di `ComboScoreConfig.nukeRatio`:

| Tier | Rasio | Hasil dari HP penuh |
|---|---|---|
| `common` | `1.0` | mati |
| `elite` | `0.75` | selamat dengan 25% HP |
| `boss` | `0.25` | selamat dengan 75% HP |

`PlayerConfig.bomb.damage` menjadi legacy; hapus hanya bila tidak ada pemakai
lain, atau biarkan tanpa dipakai oleh nuke runtime.

## Aturan arsitektur yang tidak boleh dilanggar

- Arah dependensi: `scenes → systems → entities → types/utils/config`.
  Tidak boleh mengimpor `Game` dari system, atau `system` dari entity.
- `config/*` hanya data murni (`as const`), tanpa logika dan tanpa objek Phaser.
- Tipe `EnemyTier`/`DamageSource` hanya didefinisikan di `types/Combat.ts`.
- Payload event tidak membawa entity atau objek Phaser.
- Pool tidak pernah di-`destroy()`; lepas dengan `setActive(false)` +
  `setVisible(false)` + `body.enable = false`.
- Loop panas tidak boleh mengalokasikan objek/array/closure; pakai array cache
  dan `for` biasa.

## Daftar periksa verifikasi

- [ ] Peluru, laser, ram, dan nuke memanggil `takeDamage` dengan `source` yang benar.
- [ ] Tembak Grunt → satu ledakan, satu `enemy-killed`, combo naik satu kali.
- [ ] Tabrak Grunt tanpa shield → ledakan, combo/skor tidak bertambah.
- [ ] Shield menabrak Grunt → `source: 'ram'`, shield pecah, player tidak kehilangan nyawa.
- [ ] Nuke pada 60 Grunt → damage dari `maxHp × 1.0`, semua mati, combo +50,
      skor seluruh kill memakai multiplier akhir.
- [ ] Nuke pada elite penuh → selamat dengan 25% HP, tidak ada kill.
- [ ] Nuke saat layar kosong → tetap terpakai, batch tetap ditutup.
- [ ] Reset run / shutdown → tidak ada listener batch atau event tertunda.
- [ ] `bun x tsc --noEmit` dan `bun run build` hijau.

## Referensi

- `src/game/types/Combat.ts` — definisi tipe kontrak.
- `src/game/entities/enemy/Enemy.ts` — implementasi API dan emitter.
- `src/game/scenes/Game.ts` — konsumen event dan wiring skor.
- `src/game/systems/ScoreSystem.ts` — `registerKill`, `beginBatch`, `endBatch`.
- `plans/combo-score-spec.md` — §2 kontrak damage, §5.2 ram, §6 nuke.
- `plans/11#-kontrak-damage-kill-enemy.md` — ringkasan integrasi untuk Cow.
