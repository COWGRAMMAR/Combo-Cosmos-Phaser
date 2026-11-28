import { SPECIAL_KEY_MAP, VALID_KEY_NAMES } from '../config/InputBindings';

/**
 * Menerjemahkan KeyboardEvent.key ke nama tombol Phaser KeyboardPlugin.addKey.
 * ESC dan mouse ditolak karena dipakai untuk batal, pause, dan klik UI.
 */
export function normalizeKeyName(key: string): string | null
{
    const upper = key.toUpperCase();
    const mapped: string | undefined = SPECIAL_KEY_MAP[upper as keyof typeof SPECIAL_KEY_MAP];
    const name: string = mapped ?? upper;

    if (name === 'ESC' || name === 'ESCAPE')
    {
        return null;
    }

    return (VALID_KEY_NAMES as readonly string[]).includes(name) ? name : null;
}
