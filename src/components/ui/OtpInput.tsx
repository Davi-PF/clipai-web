'use client';

import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  type ChangeEvent,
  type ClipboardEvent,
  type KeyboardEvent,
} from 'react';

export interface OtpInputHandle {
  focusSlot: (index: number) => void;
}

export interface OtpInputProps {
  value: string;
  onChange: (nextValue: string) => void;
  onComplete?: (code: string) => void;
  length?: number;
  hasError?: boolean;
  disabled?: boolean;
  autoFocus?: boolean;
}

const SINGLE_DIGIT_REGEX = /^\d$/;

function parseSlots(value: string, length: number): string[] {
  return Array.from({ length }, (_, index) => {
    const char = value[index] ?? '';
    return SINGLE_DIGIT_REGEX.test(char) ? char : '';
  });
}

function serializeSlots(slots: readonly string[]): string {
  return slots
    .map((digit) => (digit === '' ? ' ' : digit))
    .join('')
    .trimEnd();
}

function isSlotsComplete(slots: readonly string[]): boolean {
  return slots.every((digit) => SINGLE_DIGIT_REGEX.test(digit));
}

function resolveSlotToneClass(hasError: boolean, isFilled: boolean): string {
  if (hasError) {
    return 'border-[#F06A76] ring-1 ring-[#F06A76]/30 focus:border-[#F06A76] focus:ring-1 focus:ring-[#F06A76]/30';
  }
  if (isFilled) {
    return 'border-[#2EB886] ring-1 ring-[#2EB886]/40 focus:border-[#2EB886] focus:ring-1 focus:ring-[#2EB886]/40';
  }
  return 'border-[#4F6478]/60 focus:border-[#2EB886] focus:ring-1 focus:ring-[#2EB886]/40';
}

function applyDigitsToSlots(
  slots: readonly string[],
  index: number,
  digits: string,
  length: number,
): { nextSlots: string[]; focusIndex: number | null } {
  const nextSlots = [...slots];

  if (digits.length === 0) {
    nextSlots[index] = '';
    return { nextSlots, focusIndex: null };
  }

  if (digits.length === 1) {
    nextSlots[index] = digits;
    return {
      nextSlots,
      focusIndex: index < length - 1 ? index + 1 : null,
    };
  }

  if (digits.length === 2 && slots[index] !== '') {
    const nextDigit = digits[0] === slots[index] ? digits[1]! : digits[0]!;
    nextSlots[index] = nextDigit;
    return {
      nextSlots,
      focusIndex: index < length - 1 ? index + 1 : null,
    };
  }

  const startIndex = digits.length >= length ? 0 : index;
  let lastFilled = startIndex;
  for (let offset = 0; offset < digits.length && startIndex + offset < length; offset += 1) {
    nextSlots[startIndex + offset] = digits[offset]!;
    lastFilled = startIndex + offset;
  }

  return {
    nextSlots,
    focusIndex: Math.min(lastFilled, length - 1),
  };
}

export const OtpInput = forwardRef<OtpInputHandle, OtpInputProps>(function OtpInput(
  { value, onChange, onComplete, length = 6, hasError = false, disabled = false, autoFocus = true },
  ref,
) {
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const hasAutoFocusedRef = useRef(false);
  const slots = parseSlots(value, length);

  const focusSlot = (index: number) => {
    const clamped = Math.max(0, Math.min(index, length - 1));
    const target = inputRefs.current[clamped];
    if (target && !target.disabled) {
      target.focus();
      target.select();
    }
  };

  useImperativeHandle(ref, () => ({ focusSlot }));

  useEffect(() => {
    if (autoFocus && !disabled && !hasAutoFocusedRef.current) {
      hasAutoFocusedRef.current = true;
      inputRefs.current[0]?.focus();
    }
  }, [autoFocus, disabled]);

  const commitSlots = (nextSlots: string[], nextFocusIndex: number | null) => {
    const nextCode = serializeSlots(nextSlots);
    onChange(nextCode);

    if (nextFocusIndex !== null) {
      focusSlot(nextFocusIndex);
    }

    if (isSlotsComplete(nextSlots)) {
      onComplete?.(nextCode);
    }
  };

  const handleChange = (index: number, event: ChangeEvent<HTMLInputElement>) => {
    const digits = event.target.value.replace(/\D/g, '');
    const { nextSlots, focusIndex } = applyDigitsToSlots(slots, index, digits, length);
    commitSlots(nextSlots, focusIndex);
  };

  const handlePaste = (index: number, event: ClipboardEvent<HTMLInputElement>) => {
    event.preventDefault();
    const pasted = event.clipboardData.getData('text').replace(/\D/g, '').slice(0, length);
    if (!pasted) {
      return;
    }

    const nextSlots = [...slots];
    const startIndex = pasted.length >= length ? 0 : index;
    let lastFilled = startIndex;

    for (let offset = 0; offset < pasted.length && startIndex + offset < length; offset += 1) {
      nextSlots[startIndex + offset] = pasted[offset]!;
      lastFilled = startIndex + offset;
    }

    commitSlots(nextSlots, Math.min(lastFilled, length - 1));
  };

  const handleKeyDown = (index: number, event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      focusSlot(Math.max(0, index - 1));
      return;
    }

    if (event.key === 'ArrowRight') {
      event.preventDefault();
      focusSlot(Math.min(length - 1, index + 1));
      return;
    }

    if (event.key === 'Backspace') {
      event.preventDefault();
      if (slots[index] !== '') {
        const nextSlots = [...slots];
        nextSlots[index] = '';
        commitSlots(nextSlots, null);
        return;
      }
      if (index > 0) {
        const nextSlots = [...slots];
        nextSlots[index - 1] = '';
        commitSlots(nextSlots, index - 1);
      }
      return;
    }

    if (event.key === 'Delete' && slots[index] !== '') {
      event.preventDefault();
      const nextSlots = [...slots];
      nextSlots[index] = '';
      commitSlots(nextSlots, null);
    }
  };

  const splitIndex = Math.ceil(length / 2);
  const firstGroup = Array.from({ length: splitIndex }, (_, i) => i);
  const secondGroup = Array.from({ length: length - splitIndex }, (_, i) => splitIndex + i);

  const renderSlot = (index: number) => {
    const digit = slots[index] ?? '';
    return (
      <input
        key={index}
        ref={(node) => {
          inputRefs.current[index] = node;
        }}
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        autoComplete={index === 0 ? 'one-time-code' : 'off'}
        value={digit}
        disabled={disabled}
        aria-label={`Dígito ${index + 1} de ${length}`}
        aria-invalid={hasError}
        data-testid={`otp-slot-${index}`}
        onChange={(event) => handleChange(index, event)}
        onPaste={(event) => handlePaste(index, event)}
        onKeyDown={(event) => handleKeyDown(index, event)}
        onFocus={(event) => event.currentTarget.select()}
        className={`h-12 w-10 rounded-xl border bg-[#061C2C]/60 text-center font-mono text-xl font-semibold text-[#B7C7D6] caret-[#2EB886] outline-none transition-all duration-150 sm:h-[52px] sm:w-11 ${resolveSlotToneClass(hasError, Boolean(digit))}`.trim()}
      />
    );
  };

  return (
    <div
      role="group"
      aria-label={`Código de verificação de ${length} dígitos`}
      data-testid="otp-input-group"
      className={`flex items-center justify-center gap-2.5 sm:gap-3 ${
        disabled ? 'pointer-events-none opacity-60' : ''
      }`.trim()}
    >
      <div className="flex items-center gap-2">{firstGroup.map(renderSlot)}</div>
      <span
        aria-hidden="true"
        data-testid="otp-group-separator"
        className="h-0.5 w-2.5 shrink-0 rounded-full bg-[#4F6478]/60"
      />
      <div className="flex items-center gap-2">{secondGroup.map(renderSlot)}</div>
    </div>
  );
});
