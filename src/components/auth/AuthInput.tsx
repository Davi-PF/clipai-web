'use client';

import { forwardRef, useId, useState, type InputHTMLAttributes, type ReactNode } from 'react';
import { AlertCircle, Eye, EyeOff } from 'lucide-react';

export interface AuthInputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  error?: string | null;
  leftIcon?: ReactNode;
  enablePasswordToggle?: boolean;
}

export const AuthInput = forwardRef<HTMLInputElement, AuthInputProps>(function AuthInput(
  {
    id,
    label,
    hint,
    error,
    leftIcon,
    type = 'text',
    enablePasswordToggle = true,
    className = '',
    disabled,
    ...rest
  },
  ref,
) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const errorId = `${inputId}-error`;
  const hintId = `${inputId}-hint`;

  const [isPasswordVisible, setIsPasswordVisible] = useState(false);

  const isPasswordField = type === 'password';
  const shouldRenderToggle = isPasswordField && enablePasswordToggle;
  const resolvedType = isPasswordField && isPasswordVisible ? 'text' : type;

  const hasError = Boolean(error);
  const frameClasses = hasError
    ? 'border-[#D93848] focus-within:border-[#F06A76] focus-within:ring-2 focus-within:ring-[#F06A76]/40'
    : 'border-[#4F6478]/70 focus-within:border-[#2EB886] focus-within:ring-2 focus-within:ring-[#2EB886]/50';

  const describedBy = [hasError ? errorId : null, hint && !hasError ? hintId : null]
    .filter(Boolean)
    .join(' ');

  return (
    <div className="w-full space-y-1 sm:space-y-1.5">
      {label && (
        <label
          htmlFor={inputId}
          className="block font-mono text-mono-meta font-medium text-[#91A1B2]"
        >
          {label}
        </label>
      )}

      <div
        className={`flex h-10 overflow-hidden rounded-xl border transition-all duration-150 sm:h-11 ${frameClasses} ${
          disabled ? 'cursor-not-allowed opacity-60' : ''
        }`}
      >
        {leftIcon && (
          <span
            aria-hidden="true"
            className="flex w-10 shrink-0 items-center justify-center border-r border-[#4F6478]/45 bg-[#061C2C]/85 text-[#91A1B2] sm:w-11"
          >
            {leftIcon}
          </span>
        )}

        <div className="flex flex-1 items-center bg-[#334B60]/70 pr-2.5">
          <input
            ref={ref}
            id={inputId}
            type={resolvedType}
            disabled={disabled}
            aria-invalid={hasError}
            aria-describedby={describedBy || undefined}
            className={`h-full w-full bg-transparent px-3.5 font-mono text-mono-body text-[#B7C7D6] placeholder:text-[#6C7F91] focus:outline-none disabled:cursor-not-allowed ${className}`.trim()}
            {...rest}
          />

          {shouldRenderToggle && (
            <button
              type="button"
              onClick={() => setIsPasswordVisible((prev) => !prev)}
              disabled={disabled}
              aria-label={isPasswordVisible ? 'Ocultar senha' : 'Mostrar senha'}
              className="inline-flex shrink-0 items-center justify-center rounded-control p-1 text-[#91A1B2] transition-colors hover:text-[#B7C7D6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2EB886]"
            >
              {isPasswordVisible ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          )}
        </div>
      </div>

      {hasError && (
        <p
          id={errorId}
          role="alert"
          className="flex items-start gap-1.5 font-mono text-mono-meta text-[#F06A76]"
        >
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      )}

      {!hasError && hint && (
        <p
          id={hintId}
          className="font-mono text-[11px] leading-tight text-[#6C7F91] sm:text-mono-meta"
        >
          {hint}
        </p>
      )}
    </div>
  );
});
