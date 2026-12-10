'use client';

import {
  forwardRef,
  useImperativeHandle,
  useRef,
  type ChangeEvent,
  type ClipboardEvent,
  type KeyboardEvent,
} from 'react';

export const OTP_DIGIT_COUNT = 6;

export function createEmptyOtpDigits(): string[] {
  return Array.from({ length: OTP_DIGIT_COUNT }, () => '');
}

export function isOtpDigitsComplete(digits: readonly string[]): boolean {
  return digits.length === OTP_DIGIT_COUNT && digits.every((digit) => /^\d$/.test(digit));
}

function extractNumericDigits(raw: string): string {
  return raw.replace(/\D/g, '');
}

function distributeDigits(
  current: readonly string[],
  startIndex: number,
  rawDigits: string,
): { nextDigits: string[]; nextFocusIndex: number } {
  const nextDigits = [...current];
  const digits = rawDigits.slice(0, OTP_DIGIT_COUNT);
  const origin = digits.length >= OTP_DIGIT_COUNT ? 0 : startIndex;
  let lastFilled = origin;

  for (let offset = 0; offset < digits.length && origin + offset < OTP_DIGIT_COUNT; offset += 1) {
    nextDigits[origin + offset] = digits[offset] ?? '';
    lastFilled = origin + offset;
  }

  return {
    nextDigits,
    nextFocusIndex: Math.min(lastFilled, OTP_DIGIT_COUNT - 1),
  };
}

function resolveDigitBorderClass(hasError: boolean): string {
  if (hasError) {
    return 'border-danger focus:border-danger focus:ring-2 focus:ring-danger/25';
  }
  return 'border-border-muted focus:border-[#2EB886] focus:ring-2 focus:ring-[#2EB886]/25';
}

export interface OtpDigitInputsHandle {
  focusIndex: (index: number) => void;
}

export interface OtpDigitInputsProps {
  digits: readonly string[];
  hasError: boolean;
  disabled: boolean;
  labelId: string;
  onDigitsChange: (nextDigits: string[]) => void;
  onComplete: (code: string) => void;
}

export const OtpDigitInputs = forwardRef<OtpDigitInputsHandle, Readonly<OtpDigitInputsProps>>(
  function OtpDigitInputs(
    { digits, hasError, disabled, labelId, onDigitsChange, onComplete },
    ref,
  ) {
    const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

    const focusIndex = (index: number) => {
      const clamped = Math.max(0, Math.min(index, OTP_DIGIT_COUNT - 1));
      const target = inputRefs.current[clamped];
      if (target && !target.disabled) {
        target.focus();
        target.select();
      }
    };

    useImperativeHandle(ref, () => ({ focusIndex }));

    const commit = (nextDigits: string[], nextFocusIndex: number | null) => {
      onDigitsChange(nextDigits);

      if (nextFocusIndex !== null) {
        focusIndex(nextFocusIndex);
      }

      if (isOtpDigitsComplete(nextDigits)) {
        onComplete(nextDigits.join(''));
      }
    };

    const handleChange = (index: number, event: ChangeEvent<HTMLInputElement>) => {
      const numeric = extractNumericDigits(event.target.value);

      if (numeric.length === 0) {
        const nextDigits = [...digits];
        nextDigits[index] = '';
        commit(nextDigits, null);
        return;
      }

      if (numeric.length === 1) {
        const nextDigits = [...digits];
        nextDigits[index] = numeric;
        commit(nextDigits, index < OTP_DIGIT_COUNT - 1 ? index + 1 : null);
        return;
      }

      if (numeric.length === 2 && digits[index] !== '') {
        const replacement = numeric[0] === digits[index] ? numeric[1] : numeric[0];
        const nextDigits = [...digits];
        nextDigits[index] = replacement ?? '';
        commit(nextDigits, index < OTP_DIGIT_COUNT - 1 ? index + 1 : null);
        return;
      }

      const { nextDigits, nextFocusIndex } = distributeDigits(digits, index, numeric);
      commit(nextDigits, nextFocusIndex);
    };

    const handlePaste = (index: number, event: ClipboardEvent<HTMLInputElement>) => {
      event.preventDefault();
      const pastedDigits = extractNumericDigits(event.clipboardData.getData('text'));
      if (!pastedDigits) {
        return;
      }

      const { nextDigits, nextFocusIndex } = distributeDigits(digits, index, pastedDigits);
      commit(nextDigits, nextFocusIndex);
    };

    const handleKeyDown = (index: number, event: KeyboardEvent<HTMLInputElement>) => {
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        focusIndex(index - 1);
        return;
      }

      if (event.key === 'ArrowRight') {
        event.preventDefault();
        focusIndex(index + 1);
        return;
      }

      if (event.key !== 'Backspace') {
        return;
      }

      event.preventDefault();
      if (digits[index] !== '') {
        const nextDigits = [...digits];
        nextDigits[index] = '';
        commit(nextDigits, null);
        return;
      }

      if (index > 0) {
        const nextDigits = [...digits];
        nextDigits[index - 1] = '';
        commit(nextDigits, index - 1);
      }
    };

    const borderClass = resolveDigitBorderClass(hasError);

    return (
      <div
        role="group"
        aria-labelledby={labelId}
        data-testid="admin-step-up-otp-group"
        className="flex items-center justify-between gap-2 sm:gap-2.5"
      >
        {digits.map((digit, index) => (
          <input
            key={index}
            ref={(node) => {
              inputRefs.current[index] = node;
            }}
            id={index === 0 ? 'admin-step-up-code-input' : undefined}
            data-testid={`admin-step-up-digit-${index}`}
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            maxLength={1}
            autoComplete={index === 0 ? 'one-time-code' : 'off'}
            value={digit}
            disabled={disabled}
            aria-label={`Dígito ${index + 1} de ${OTP_DIGIT_COUNT}`}
            aria-invalid={hasError}
            onChange={(event) => handleChange(index, event)}
            onPaste={(event) => handlePaste(index, event)}
            onKeyDown={(event) => handleKeyDown(index, event)}
            onFocus={(event) => event.currentTarget.select()}
            className={`h-12 w-10 rounded-control border bg-bg-deep text-center font-mono text-xl font-semibold text-text-primary outline-none transition-colors disabled:opacity-50 sm:h-14 sm:w-12 sm:text-2xl ${borderClass}`}
          />
        ))}
      </div>
    );
  },
);
