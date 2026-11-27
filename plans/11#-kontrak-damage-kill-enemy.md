# Informasi untuk Cow — Integrasi Damage, Kill, dan Nuke Enemy

- **Tanggal:** 2026-11-27
- **Scope:** informasi kontrak enemy dan perubahan minimal yang perlu dilakukan Cow.
- **Di luar scope:** wave system, elite/boss, HUD, dan perubahan besar pada `ScoreSystem`.
- **Referensi:** `plans/combo-score-spec.md` §2, §5.2, dan §6.

## Tujuan

Memberi Cow kontrak yang stabil untuk menghubungkan enemy dengan combo, skor, ram,
dan nuke tanpa membuat `PowerUpManager` mengetahui detail internal entity atau
mengubah arah dependensi arsitektur.

Enemy tetap bertanggung jawab atas HP, kematian, pool, dan event. Cow hanya
mengirim damage dengan sumber yang benar serta meneruskan event kill ke
`ScoreSystem`.

## Kontrak enemy yang akan tersedia

Enemy akan mengimplementasikan API berikut:

```ts
type EnemyTier = 'common' | 'elite' | 'boss';
type DamageSource = 'bullet' | 'laser' | 'ram' | 'nuke';

interface EnemyKilledPayload {
    readonly x: number;
    readonly y: number;
    readonly tier: EnemyTier;
    readonly source: DamageSource;
}
```

Properti dan method yang dapat digunakan Cow melalui referensi enemy:

```ts
readonly tier: EnemyTier;
readonly maxHp: number;
readonly isDead: boolean;
takeDamage(amount: number, source: DamageSource): void;
```

### Jaminan `takeDamage`

- Enemy melakukan clamp HP ke 0 sendiri; Cow tidak perlu melakukan clamp.
- Damage dengan nilai `<= 0`, enemy tidak aktif, enemy sudah mati, atau enemy
  invulnerable akan diabaikan.
- Damage yang membuat HP menjadi 0 memancarkan `enemy-killed` tepat satu kali.
- Payload `enemy-killed` berbentuk `{ x, y, tier, source }`; payload tidak
  membawa objek Phaser/entity.
- Damage berikutnya pada enemy yang sama, termasuk dalam loop nuke, diabaikan.
- `source` yang dicatat adalah sumber serangan yang membunuh enemy.

## Rekomendasi perubahan untuk Cow

### 1. Nuke memakai persentase `maxHp`

Di `src/game/systems/PowerUpManager.ts`, `useBomb()` sebaiknya tidak lagi
mengirim damage flat `9999`. Gunakan rasio berdasarkan tier enemy:

```ts
const ratio = ComboScoreConfig.nukeRatio[enemy.tier];
enemy.takeDamage(enemy.maxHp * ratio, 'nuke');
```

Loop tetap harus:

- melewati enemy yang tidak `active`;
- menggunakan array pool yang sudah tersedia;
- tidak menghapus atau menghancurkan entity secara langsung;
- membiarkan enemy menentukan apakah damage tersebut membunuhnya.

Rekomendasi rasio yang dipakai sesuai spec saat ini:

- `common`: `1.0` — mati penuh oleh nuke;
- `elite`: `0.75` — kehilangan 75% max HP;
- `boss`: `0.25` — kehilangan 25% max HP.

`PlayerConfig.bomb.damage` yang lama (`9999`) tidak lagi menjadi sumber damage
runtime. Hapus hanya jika tidak dipakai oleh debug atau kode lain; jika masih
dibutuhkan, biarkan sebagai nilai legacy tanpa dipakai oleh nuke baru.

### 2. Batch skor untuk satu nuke

Nuke menghasilkan banyak event kill dalam satu aksi. Agar multiplier combo
dihitung pada hasil akhir batch, gunakan event yang sudah disediakan:

```ts
this.scene.events.emit(GameEvents.BOMB_STARTED);

// Loop nuke dan pemanggilan enemy.takeDamage(..., 'nuke')

this.enemyBullets.clearAll();
this.scene.events.emit(GameEvents.BOMB_USED);
```

`BOMB_STARTED` harus dipancarkan sebelum loop damage. `BOMB_USED` harus
dipancarkan setelah seluruh loop selesai. Jangan memanggil `beginBatch()` atau
`endBatch()` langsung dari `PowerUpManager`; event gameplay tetap menjadi batas
antar sistem sesuai arsitektur.

Gunakan `try/finally` bila implementasi nuke memiliki jalur yang dapat keluar
lebih awal, agar status batch tidak tertinggal aktif. Jika method saat ini tidak
memiliki exception/early return di tengah loop, urutan event di atas sudah cukup.

### 3. Wiring event kill ke `ScoreSystem`

Di `src/game/scenes/Game.ts`, handler `enemy-killed` perlu meneruskan payload ke
score system:

```ts
private readonly handleEnemyKilled = (payload: EnemyKilledPayload): void =>
{
    this.explosions?.spawn(payload.x, payload.y);
    this.scoreSystem?.registerKill(payload.tier, payload.source);
};
```

`registerKill` dipanggil tepat satu kali untuk setiap payload `enemy-killed`.
Jangan menghitung skor dari `PowerUpManager`, dari loop nuke, atau dari objek
enemy secara langsung.

Tambahkan listener batch di `Game.ts`:

```ts
private readonly handleBombStarted = (): void =>
{
    this.scoreSystem?.beginBatch();
};

private readonly handleBombUsed = (): void =>
{
    this.scoreSystem?.endBatch();
};
```

Daftarkan dan lepaskan listener bersama listener event gameplay lain pada
`create()` dan `handleShutdown()`. Karena event menggunakan `scene.events`,
`PowerUpManager` tidak perlu menerima dependency `ScoreSystem`.

### 4. Jangan memberi skor untuk kontak badan atau enemy yang keluar

Event berikut bukan kill yang menghasilkan combo/skor:

- `enemy-destroyed` — enemy hilang karena kontak badan player;
- `enemy-exited` — enemy keluar canvas.

Jangan memanggil `registerKill` untuk kedua event tersebut. Handler ledakan
kontak, bila tetap diperlukan untuk efek visual, hanya memanggil:

```ts
this.explosions?.spawn(x, y);
```

Ram berbeda dari kontak badan biasa: ketika shield aktif, Game mengirim:

```ts
enemy.takeDamage(PlayerConfig.shield.ramDamage, 'ram');
```

Rekomendasi nilai `PlayerConfig.shield.ramDamage` adalah `40`. Dengan HP Grunt
common `30`, ram membunuh common dan menghasilkan skor dengan source `ram`.
Elite/boss yang memiliki HP di atas 40 dapat bertahan. Setelah satu ram,
shield segera dihentikan sehingga satu shield tidak meram banyak enemy.

## Batas perubahan Cow

Perubahan yang direkomendasikan untuk sisi Cow hanya:

1. `src/game/systems/PowerUpManager.ts` — nuke berbasis `maxHp × nukeRatio`,
   source `nuke`, dan event batch.
2. `src/game/scenes/Game.ts` — meneruskan `enemy-killed` ke
   `registerKill`, menangani batas batch, serta mengirim source `ram` pada
   kontak shield.
3. `src/game/config/PlayerConfig.ts` — menambahkan atau memakai
   `shield.ramDamage: 40`.

Tidak perlu:

- mengubah `ScoreSystem` selain memakai API yang sudah ada;
- mengimpor `Enemy` konkret ke `ScoreSystem`;
- menyimpan objek enemy di payload kill;
- menambahkan event listener dari `PowerUpManager` ke `ScoreSystem`;
- membuat `WaveManager` atau state wave;
- mengubah pool dengan `destroy()`;
- menambah tipe tier/source di layer system.

Tipe `EnemyTier` dan `DamageSource` berada di `src/game/types/Combat.ts`.
`ComboScoreConfig.ts` akan me-re-export tipe tersebut agar import lama Cow tetap
bisa digunakan tanpa mengubah struktur layer.

## Urutan implementasi yang direkomendasikan

1. Pastikan handler `enemy-killed` di `Game.ts` memanggil
   `registerKill(payload.tier, payload.source)`.
2. Tambahkan handler `BOMB_STARTED`/`BOMB_USED` di `Game.ts`.
3. Ubah `useBomb()` agar menggunakan `enemy.maxHp`, `enemy.tier`, dan source
   `'nuke'`.
4. Pastikan shield ram mengirim damage `40` dengan source `'ram'`.
5. Jalankan typecheck dan build.

## Verifikasi yang perlu dilakukan Cow

- Peluru membunuh enemy → `registerKill(..., 'bullet')` satu kali.
- Laser membunuh enemy → `registerKill(..., 'laser')` satu kali.
- Shield menabrak Grunt common → source `ram`, shield pecah, player tidak
  terkena damage.
- Kontak tanpa shield → enemy hilang tetapi combo/skor tidak bertambah dari
  event kontak.
- Nuke → damage dihitung dari `maxHp × ratio`, semua event kill menerima
  source `nuke`, dan batch berakhir setelah semua damage selesai.
- Nuke pada enemy yang sudah mati atau tidak aktif tidak menghasilkan kill
  tambahan.
- Reset run dan shutdown tidak meninggalkan listener batch atau event tertunda.

Perintah verifikasi:

```bash
bun x tsc --noEmit
bun run build
```

Wave, elite/boss konkret, dan consumer `enemy-exited` akan dibuat pada fase
terpisah setelah kontrak enemy ini stabil.
