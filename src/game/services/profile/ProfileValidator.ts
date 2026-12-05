import { LanguageConfig } from '../../config/language/LanguageConfig';
import { DEFAULT_INPUT_BINDINGS, REBINDABLE_ACTIONS } from '../../config/InputBindings';
import { VOLUME_TYPES } from '../../config/SettingsConfig';
import { InputAction } from '../../types/InputAction';
import type { LanguageCode } from '../../types/Language';
import { normalizeKeyName } from '../../utils/normalizeKeyName';
import { DEFAULT_NAME, PROFILE_VERSION, type ProfileValidationResult } from './ProfileTypes';
import { DEFAULT_SETTINGS, type ProfileSettings } from './SettingsDefaults';

/** Nama tombol Phaser kanonik yang dipakai binding default, termasuk digit seperti `ONE`. */
const CANONICAL_KEY_NAMES = new Set<string>();

for (const keys of Object.values(DEFAULT_INPUT_BINDINGS))
{
    for (const key of keys)
    {
        CANONICAL_KEY_NAMES.add(key);
    }
}

/** Action yang dikenal; action di luar daftar ini dibuang dari data. */
const KNOWN_ACTIONS: readonly string[] = Object.keys(DEFAULT_INPUT_BINDINGS);

/** Penanda bersama untuk mencatat apakah ada field yang diperbaiki. */
interface RepairState
{
    repaired: boolean;
}

/** Membungkus data apa pun menjadi catatan, atau objek kosong bukan objek. */
function asRecord(raw: unknown): Record<string, unknown>
{
    if (typeof raw === 'object' && raw !== null && !Array.isArray(raw))
    {
        return raw as Record<string, unknown>;
    }

    return {};
}

/** Pola emoji dan komponennya; nama pemain hanya menerima teks biasa (unicode non-latin tetap boleh). */
const EMOJI_PATTERN = /[\p{Extended_Pictographic}\p{Emoji_Presentation}\uFE0F\u200D\u20E3]/u;

/** Membersihkan nama: trim, tolak kosong, lebih dari 16 karakter, dan emoji. */
export function normalizeName(name: string): string | null
{
    const trimmed = name.trim();

    if (trimmed === '' || trimmed.length > 16 || EMOJI_PATTERN.test(trimmed))
    {
        return null;
    }

    return trimmed;
}

/** Menyaring kode bahasa; field absen memakai basis, nilai tak didukung jatuh ke default. */
function sanitizeLanguage(raw: unknown, fallback: LanguageCode, state: RepairState): LanguageCode
{
    if (raw === undefined)
    {
        return fallback;
    }

    if (typeof raw !== 'string' || !(LanguageConfig.supportedLanguages as readonly string[]).includes(raw))
    {
        console.warn(`[ProfileValidator] language "${String(raw)}" tidak didukung; pakai default.`);
        state.repaired = true;
        return LanguageConfig.defaultLanguage;
    }

    return raw as LanguageCode;
}

/**
 * Menyaring peta keybind: action asing dibuang, tiap action cukup satu tombol sah pertama.
 * Action yang tidak bisa di-rebind dipertahankan dari base.
 */
function sanitizeKeybinds(raw: unknown, base: ProfileSettings['keybinds'], state: RepairState): ProfileSettings['keybinds']
{
    const result: Record<InputAction, readonly string[]> = { ...base };

    if (raw === undefined)
    {
        return result;
    }

    if (typeof raw !== 'object' || raw === null || Array.isArray(raw))
    {
        console.warn('[ProfileValidator] keybinds bukan objek; pakai nilai sebelumnya.');
        state.repaired = true;
        return result;
    }

    const record = raw as Record<string, unknown>;

    for (const action of Object.keys(record))
    {
        if (!KNOWN_ACTIONS.includes(action))
        {
            console.warn(`[ProfileValidator] action keybind asing "${action}" dibuang.`);
            state.repaired = true;
        }
    }

    for (const action of REBINDABLE_ACTIONS)
    {
        const value = record[action];

        if (value === undefined)
        {
            continue;
        }

        if (!Array.isArray(value))
        {
            console.warn(`[ProfileValidator] keybind "${action}" bukan array; pakai nilai sebelumnya.`);
            state.repaired = true;
            continue;
        }

        const keys: string[] = [];
        let dropped = false;

        for (const entry of value)
        {
            if (typeof entry !== 'string')
            {
                dropped = true;
                continue;
            }

            const name = normalizeKeyName(entry) ?? (CANONICAL_KEY_NAMES.has(entry) ? entry : null);

            if (name === null || keys.includes(name))
            {
                dropped = true;
                continue;
            }

            keys.push(name);
        }

        if (keys.length === 0 && value.length > 0)
        {
            console.warn(`[ProfileValidator] semua tombol "${action}" dibuang; pakai nilai sebelumnya.`);
            state.repaired = true;
            continue;
        }

        if (keys.length > 1)
        {
            console.warn(`[ProfileValidator] "${action}" menyimpan lebih dari satu tombol; hanya "${keys[0]}" dipertahankan.`);
            state.repaired = true;
        }
        else if (dropped)
        {
            console.warn(`[ProfileValidator] sebagian tombol "${action}" dibuang.`);
            state.repaired = true;
        }

        if (keys.length > 0)
        {
            result[action] = [keys[0]];
        }
    }

    return result;
}

/**
 * Menegakkan satu tombol per action. Bentrok ditukar: action yang berubah dari basis jadi pemilik baru,
 * action lainnya menerima kunci lama pemilik baru. Kalau dua-duanya berubah, action lebih awal menang.
 */
function enforceUniqueKeys(
    keybinds: ProfileSettings['keybinds'],
    basis: ProfileSettings['keybinds'],
    state: RepairState
): ProfileSettings['keybinds']
{
    const result: Record<InputAction, readonly string[]> = { ...keybinds };
    const owner = new Map<string, InputAction>();

    for (const action of Object.values(InputAction))
    {
        const key = result[action][0];
        const holder = owner.get(key);

        if (holder === undefined)
        {
            owner.set(key, action);
            continue;
        }

        const holderChanged = holder !== undefined && holder !== action && basis[holder][0] !== key;
        const actionChanged = basis[action][0] !== key;

        // Pemilik baru = action yang kuncinya berubah dari basis; kalau dua-duanya berubah, yang lebih awal menang.
        const winner = actionChanged && !holderChanged ? action : holder;
        const loser = winner === holder ? action : holder;
        const bothChanged = holderChanged && actionChanged;
        let replacement = bothChanged ? DEFAULT_INPUT_BINDINGS[loser][0] : basis[winner][0];

        // Kunci lama pemilik baru ternyata dipakai action ketiga → jatuh ke default action yang kalah.
        if ((owner.has(replacement) && owner.get(replacement) !== loser) || replacement === key)
        {
            replacement = DEFAULT_INPUT_BINDINGS[loser][0];
        }

        if (owner.has(replacement) && owner.get(replacement) !== loser)
        {
            replacement = [...CANONICAL_KEY_NAMES].find((name) => !owner.has(name)) ?? '';
        }

        result[loser] = [replacement];

        if (loser === holder)
        {
            owner.delete(key);
            owner.set(key, winner);
        }

        if (replacement !== '')
        {
            owner.set(replacement, loser);
        }

        console.warn(`[ProfileValidator] tombol "${key}" dipakai "${holder}" dan "${action}"; "${loser}" dipindah ke "${replacement}".`);
        state.repaired = true;
    }

    return result;
}

/** Menyaring peta volume: hanya bilangan bulat 0 sampai 100 yang dipakai. */
function sanitizeVolumes(raw: unknown, base: ProfileSettings['volumes'], state: RepairState): ProfileSettings['volumes']
{
    const result: { master: number; music: number; sfx: number } = { ...base };

    if (raw === undefined)
    {
        return result;
    }

    if (typeof raw !== 'object' || raw === null || Array.isArray(raw))
    {
        console.warn('[ProfileValidator] volumes bukan objek; pakai nilai sebelumnya.');
        state.repaired = true;
        return result;
    }

    const record = raw as Record<string, unknown>;

    for (const type of VOLUME_TYPES)
    {
        const value = record[type];

        if (value === undefined)
        {
            continue;
        }

        if (typeof value !== 'number' || !Number.isInteger(value) || value < 0 || value > 100)
        {
            console.warn(`[ProfileValidator] volume "${type}" tidak valid; pakai nilai sebelumnya.`);
            state.repaired = true;
            continue;
        }

        result[type] = value;
    }

    return result;
}

/** Menyaring seluruh settings terhadap basis tertentu; satu aturan dipakai profile dan patch. */
function sanitizeSettings(raw: unknown, base: ProfileSettings): { settings: ProfileSettings; repaired: boolean }
{
    const state: RepairState = { repaired: false };

    if (raw !== undefined && (typeof raw !== 'object' || raw === null || Array.isArray(raw)))
    {
        console.warn('[ProfileValidator] settings bukan objek; pakai nilai sebelumnya.');
        state.repaired = true;
    }

    const source = asRecord(raw);

    return {
        settings: {
            language: sanitizeLanguage(source.language, base.language, state),
            keybinds: enforceUniqueKeys(
                sanitizeKeybinds(source.keybinds, base.keybinds, state),
                base.keybinds,
                state
            ),
            volumes: sanitizeVolumes(source.volumes, base.volumes, state)
        },
        repaired: state.repaired
    };
}

/** Memvalidasi settings lengkap dari profile dengan default sebagai basis. */
export function validateSettings(raw: unknown): { settings: ProfileSettings; repaired: boolean }
{
    return sanitizeSettings(raw, DEFAULT_SETTINGS);
}

/** Menyaring patch settings terhadap nilai saat ini tanpa mengubah field yang tidak dikirim. */
export function sanitizeSettingsPatch(patch: Partial<ProfileSettings>, base: ProfileSettings): ProfileSettings
{
    return sanitizeSettings(patch, base).settings;
}

/** Memvalidasi dan memperbaiki profile mentah; field asing dibuang. */
export function validateProfile(raw: unknown): ProfileValidationResult
{
    if (typeof raw !== 'object' || raw === null || Array.isArray(raw))
    {
        return { ok: false, reason: 'Profil bukan objek.' };
    }

    const record = raw as Record<string, unknown>;

    if (record.version !== PROFILE_VERSION)
    {
        return { ok: false, reason: `Versi profil tidak dikenal: ${String(record.version)}.` };
    }

    let repaired = false;

    const name = normalizeName(typeof record.name === 'string' ? record.name : '');

    if (name === null)
    {
        console.warn('[ProfileValidator] name tidak valid; pakai default.');
        repaired = true;
    }

    const score = record.highScore;
    let highScore = 0;

    if (typeof score !== 'number' || !Number.isFinite(score) || score < 0)
    {
        console.warn('[ProfileValidator] highScore tidak valid; pakai 0.');
        repaired = true;
    }
    else
    {
        highScore = score;
    }

    const settingsResult = validateSettings(record.settings);

    if (settingsResult.repaired)
    {
        repaired = true;
    }

    return {
        ok: true,
        profile: {
            version: PROFILE_VERSION,
            name: name ?? DEFAULT_NAME,
            highScore,
            settings: settingsResult.settings
        },
        repaired
    };
}
