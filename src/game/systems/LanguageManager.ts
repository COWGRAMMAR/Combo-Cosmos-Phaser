import type * as Phaser from 'phaser';
import { GameEvents } from '../config/GameEvents';
import { LanguageConfig } from '../config/language/LanguageConfig';
import enTable from '../config/language/en.json';
import idTable from '../config/language/id.json';
import { profileService } from '../services/profile/ProfileService';
import type { LanguageCode, TranslationParams, TranslationTable } from '../types/Language';

/** Hanya satu instance manager untuk seluruh game; dibuat saat pertama dibutuhkan. */
let cachedManager: LanguageManager | undefined;

/**
 * Sumber tunggal bahasa aktif: menerjemahkan key dan mengumumkan perubahan lewat event global.
 * Manager ini tidak mengakses storage; inisialisasi dan persistensi menjadi urusan pemanggil.
 * Manager ini tidak mengenal scene maupun alat debug; pemanggil yang menyediakan emitter.
 */
export class LanguageManager
{
    private readonly tables: Record<LanguageCode, TranslationTable> = {
        en: enTable,
        id: idTable
    };

    private currentLanguage: LanguageCode;

    private eventEmitter?: Phaser.Events.EventEmitter;

    private constructor()
    {
        // Sebelum pemanggil menginisialisasi, teks selalu memakai bahasa default.
        this.currentLanguage = LanguageConfig.defaultLanguage;
    }

    /** Mengambil instance tunggal, membuatnya kalau belum ada. */
    public static getInstance(): LanguageManager
    {
        if (cachedManager === undefined)
        {
            cachedManager = new LanguageManager();
        }

        return cachedManager;
    }

    /** Menyimpan emitter global supaya perubahan bahasa bisa diumumkan ke semua scene. */
    public attachEvents(emitter: Phaser.Events.EventEmitter): void
    {
        this.eventEmitter = emitter;
    }

    /** Menetapkan bahasa awal dari pemanggil; nilai tak didukung jatuh ke default tanpa emit. */
    public init(language: LanguageCode): void
    {
        this.currentLanguage = LanguageManager.isSupportedLanguage(language)
            ? language
            : LanguageConfig.defaultLanguage;
    }

    /** Menerjemahkan key dengan rantai fallback: bahasa aktif → fallback → key mentah. */
    public t(key: string, params?: TranslationParams): string
    {
        const active = this.tables[this.currentLanguage][key];
        const fallback = this.tables[LanguageConfig.fallbackLanguage][key];
        const template = LanguageManager.pickFirstFilled(active, fallback) ?? key;

        return LanguageManager.fillParams(template, params);
    }

    /** Kode bahasa yang sedang aktif. */
    public getLanguage(): LanguageCode
    {
        return this.currentLanguage;
    }

    /**
     * Mengganti bahasa aktif di memori: validasi → ubah → umumkan.
     * Mengembalikan false kalau kode tidak didukung atau sama dengan bahasa sekarang,
     * sehingga pemanggil bisa membedakan "berubah" dari "tidak ada yang berubah".
     */
    public setLanguage(language: LanguageCode): boolean
    {
        if (!LanguageManager.isSupportedLanguage(language) || language === this.currentLanguage)
        {
            return false;
        }

        this.currentLanguage = language;
        profileService.updateSettings({ language });
        this.eventEmitter?.emit(GameEvents.LANGUAGE_CHANGED, language);

        return true;
    }

    /** Berpindah ke bahasa berikutnya pada daftar dukungan; dipakai tombol debug. */
    public toggleLanguage(): LanguageCode
    {
        const supported = LanguageConfig.supportedLanguages;
        const currentIndex = supported.indexOf(this.currentLanguage);
        const next = supported[(currentIndex + 1) % supported.length];

        this.setLanguage(next);

        return this.currentLanguage;
    }

    /** Memastikan kode dari luar benar-benar bahasa yang didukung. */
    private static isSupportedLanguage(value: string): value is LanguageCode
    {
        return (LanguageConfig.supportedLanguages as readonly string[]).includes(value);
    }

    /** Melewati teks kosong supaya string kosong dianggap "tidak ada terjemahan". */
    private static pickFirstFilled(...candidates: Array<string | undefined>): string | undefined
    {
        for (const candidate of candidates)
        {
            if (candidate !== undefined && candidate !== '')
            {
                return candidate;
            }
        }

        return undefined;
    }

    /**
     * Mengganti placeholder `{nama}` dengan nilai params.
     * Placeholder tanpa nilai dibiarkan apa adanya agar teks tidak pernah bolong.
     */
    private static fillParams(template: string, params?: TranslationParams): string
    {
        if (params === undefined)
        {
            return template;
        }

        return template.replace(/\{(\w+)\}/g, (placeholder: string, name: string) => {
            const value = params[name];

            return value === undefined ? placeholder : String(value);
        });
    }
}
