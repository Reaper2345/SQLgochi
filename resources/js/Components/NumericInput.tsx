import type { InputHTMLAttributes } from 'react';

type NumericInputProps = Omit<
    InputHTMLAttributes<HTMLInputElement>,
    'type' | 'value' | 'defaultValue' | 'onChange'
> & {
    value: string;
    onValueChange: (value: string) => void;
    allowNegative?: boolean;
    allowDecimal?: boolean;
};

/**
 * Keeps numeric form fields numeric on every input path: typing, paste and
 * autofill. `type="number"` still accepts `e`, `E`, `+` and `-`, so this uses a
 * text input with sanitisation plus a key guard.
 */
export function sanitizeNumericInput(
    raw: string,
    { allowNegative = false, allowDecimal = false }: { allowNegative?: boolean; allowDecimal?: boolean } = {},
): string {
    let value = raw.replace(allowDecimal ? /[^\d.-]/g : /[^\d-]/g, '');

    if (!allowDecimal) {
        value = value.replace(/\./g, '');
    }

    const negative = allowNegative && value.startsWith('-');
    const unsigned = value.replace(/-/g, '');

    if (allowDecimal) {
        const [whole, ...fraction] = unsigned.split('.');
        value = fraction.length > 0 ? `${whole}.${fraction.join('').slice(0, 2)}` : whole;
    } else {
        value = unsigned;
    }

    return negative && value !== '' ? `-${value}` : value;
}

export default function NumericInput({
    value,
    onValueChange,
    allowNegative = false,
    allowDecimal = false,
    onKeyDown,
    ...props
}: NumericInputProps) {
    return (
        <input
            {...props}
            type="text"
            inputMode={allowDecimal ? 'decimal' : 'numeric'}
            pattern={allowNegative ? (allowDecimal ? '-?[0-9]+([.][0-9]{1,2})?' : '-?[0-9]+') : allowDecimal ? '[0-9]+([.][0-9]{1,2})?' : '[0-9]+'}
            value={value}
            onChange={(event) => onValueChange(sanitizeNumericInput(event.target.value, { allowNegative, allowDecimal }))}
            onKeyDown={(event) => {
                const key = event.key;

                if (key.length === 1 && !/[0-9]/.test(key)) {
                    const allowed =
                        (key === '-' && allowNegative && !value.includes('-')) ||
                        (key === '.' && allowDecimal && !value.includes('.'));

                    if (!allowed) {
                        event.preventDefault();
                        return;
                    }
                }

                onKeyDown?.(event);
            }}
        />
    );
}
