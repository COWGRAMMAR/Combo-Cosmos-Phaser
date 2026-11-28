import { InputAction } from '../types/InputAction';

/** Peta data binding: satu action boleh memiliki beberapa tombol fisik. */
export type InputBindingMap = Readonly<Record<InputAction, readonly string[]>>;

/**
 * Binding default. Nama tombol mengikuti string yang dikenali
 * Phaser KeyboardPlugin.addKey (mis. 'UP', 'W', 'SPACE').
 */
export const DEFAULT_INPUT_BINDINGS = {
    [InputAction.MoveUp]: ['UP', 'W'],
    [InputAction.MoveDown]: ['DOWN', 'S'],
    [InputAction.MoveLeft]: ['LEFT', 'A'],
    [InputAction.MoveRight]: ['RIGHT', 'D'],
    [InputAction.Fire]: ['SPACE'],
    [InputAction.Dash]: ['SHIFT'],
    [InputAction.Slot1]: ['ONE'],
    [InputAction.Slot2]: ['TWO'],
    [InputAction.Slot3]: ['THREE'],
    [InputAction.DiscardModifier]: ['E'],
    [InputAction.Pause]: ['ESC']
} as const satisfies InputBindingMap;

/** Tombol yang bisa dipakai rebind, sudah sesuai nama Phaser KeyboardPlugin.addKey. */
export const VALID_KEY_NAMES = [
    'A','B','C','D','E','F','G','H','I','J','K','L','M',
    'N','O','P','Q','R','S','T','U','V','W','X','Y','Z',
    '0','1','2','3','4','5','6','7','8','9',
    'F1','F2','F3','F4','F5','F6','F7','F8','F9','F10','F11','F12',
    'UP','DOWN','LEFT','RIGHT',
    'SPACE','ENTER','TAB','SHIFT','CTRL','ALT'
] as const;

/** Nilai KeyboardEvent.key yang perlu diterjemahkan ke nama tombol Phaser. */
export const SPECIAL_KEY_MAP = {
    'ARROWUP': 'UP',
    'ARROWDOWN': 'DOWN',
    'ARROWLEFT': 'LEFT',
    'ARROWRIGHT': 'RIGHT',
    ' ': 'SPACE',
    'CONTROL': 'CTRL',
    // Digit harus dipetakan ke nama KeyCodes Phaser, bukan karakter '1'.
    '0': 'ZERO',
    '1': 'ONE',
    '2': 'TWO',
    '3': 'THREE',
    '4': 'FOUR',
    '5': 'FIVE',
    '6': 'SIX',
    '7': 'SEVEN',
    '8': 'EIGHT',
    '9': 'NINE'
} as const;

/** Action yang boleh di-rebind di Settings. Pause dan DiscardModifier dikecualikan. */
export const REBINDABLE_ACTIONS = [
    InputAction.MoveUp,
    InputAction.MoveDown,
    InputAction.MoveLeft,
    InputAction.MoveRight,
    InputAction.Fire,
    InputAction.Dash,
    InputAction.Slot1,
    InputAction.Slot2,
    InputAction.Slot3
] as const;

/** Urutan action slot sesuai index slot power-up (0 → Slot1). */
export const SLOT_INPUT_ACTIONS = [
    InputAction.Slot1,
    InputAction.Slot2,
    InputAction.Slot3
] as const;
