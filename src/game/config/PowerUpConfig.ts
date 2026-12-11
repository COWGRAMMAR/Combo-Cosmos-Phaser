/**
 * Nilai konfigurasi untuk sistem power-up, dibagi per domain sesuai siklus hidup item:
 * render (tampilan) item (aturan inventory & umur) spawn (cara muncul) movement (jalur gerak).
 */
export const PowerUpConfig = {
    /** Domain tampilan item power-up: warna, ukuran, alpha, depth, dan peta ikon. */
    render: {
        /** Warna lingkaran item power-up (hex). */
        itemColor: 0xffd700,
        /** Radius lingkaran item power-up, dalam piksel. */
        itemRadius: 12,
        /** Alpha lingkaran item power-up. */
        itemAlpha: 0.9,
        /** Depth rendering lingkaran item power-up. */
        itemDepth: 50,
        /** Alpha item saat tidak bisa diambil karena inventory tidak menerimanya. */
        blockedAlpha: 0.4,
        /** Warna ikon per jenis buff (hex). */
        iconColor: {
            'atk-speed': 0x7df9ff,
            shield: 0x4da6ff,
            lane: 0xff8c00,
            laser: 0x8a2be2,
            nuke: 0xff0000,
            life: 0x00ff00
        },
        /** Nama properti AssetKeys per jenis buff (digunakan untuk resolve tekstur ikon). */
        iconAssetKey: {
            'atk-speed': 'PowerUpIconAtkSpeed',
            shield: 'PowerUpIconShield',
            lane: 'PowerUpIconLane',
            laser: 'PowerUpIconLaser',
            nuke: 'PowerUpIconNuke',
            life: 'PowerUpIconLife'
        },
        /** Nama properti AssetKeys per efek power-up yang mengikuti player. */
        effectAssetKey: {
            'atk-speed': 'PowerUpEffectAtkSpeed',
            lane: 'PowerUpEffectLane',
            life: 'PowerUpEffectLife',
            shield: 'PowerUpEffectShield'
        },
        /** Key animasi per efek power-up yang mengikuti player. */
        effectAnimKey: {
            'atk-speed': 'powerup-effect-atk-speed',
            lane: 'powerup-effect-lane',
            life: 'powerup-effect-life',
            shield: 'powerup-effect-shield'
        },
        /** Ukuran tampilan ikon item di dunia. */
        worldIconSize: 32,
    },

    /** Domain item power-up sebagai entitas: kapasitas inventory, pickup, umur, dan pool. */
    item: {
        /** Jumlah slot inventory power-up. */
        slotCount: 3,
        /** Max stack per slot per jenis buff (hanya Slotted; Lane & Life dikecualikan karena AutoPickup). */
        maxStackPerSlot: {
            'atk-speed': 3,
            shield: 2,
            laser: 2,
            nuke: 1
        },
        /** Interval spawn item power-up, dalam milidetik. */
        spawnIntervalMs: 12000,
        /** Jitter random ditambahkan ke interval spawn agar tidak teratur. */
        spawnJitterMs: 7000,
        /** Radius deteksi pickup item terhadap pemain, dalam piksel. */
        pickupRadius: 60,
        /** Jarak tambahan di bawah area bermain sebelum item dianggap keluar map, dalam piksel. */
        despawnMargin: 80,
        /** Jumlah item yang di-prewarm di pool; juga menjadi hard cap item aktif. */
        poolSize: 50
    },

    /** Domain proses spawn: zona kemunculan, jarak aman dari pemain, dan bobot jenis. */
    spawn: {
        spawnZone: {
            width: 300,
            height: 300,
            itemsPerZone: 1,
            minDistanceMin: 100,
            minDistanceMax: 700,
            maxPositionAttempts: 20,
            maxRelaxRounds: 6,
            relaxStep: 50,
            itemSpawnMaxAttempts: 12
        },
        /** Jarak minimum dari pusat pemain ke pusat item saat spawn, dalam piksel. */
        minPlayerSpawnDistance: 150,
        /** Bobot spawn per jenis power-up (semakin tinggi semakin sering). */
        bobot: {
            lane: 3,
            'atk-speed': 2,
            shield: 2,
            laser: 1,
            nuke: 1,
            life: 2
        }
    },

    /** Domain jalur gerak item: komposisi kantong pola dan rentang nilai per pola. */
    movement: {
        patternBagCounts: {
            straight: 5,
            sine: 3,
            infinity: 1
        },
        ranges: {
            straight: {
                speed: { min: 100, max: 200 },
                angle: { min: -40, max: 40 }
            },
            sine: {
                speed: { min: 50, max: 120 },
                amp: { min: 40, max: 200 },
                freq: { min: 1.5, max: 5 }
            },
            infinity: {
                speed: { min: 60, max: 110 },
                amp: { min: 80, max: 140 },
                ampY: { min: 40, max: 100 },
                freq: { min: 2, max: 3.5 }
            }
        }
    }
} as const;
