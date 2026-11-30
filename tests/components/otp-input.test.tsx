import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { OtpInput } from '@/components/ui/OtpInput';

function ControlledOtpInput({
  initialValue = '',
  onComplete,
  hasError = false,
  disabled = false,
}: Readonly<{
  initialValue?: string;
  onComplete?: (code: string) => void;
  hasError?: boolean;
  disabled?: boolean;
}>) {
  const [value, setValue] = useState(initialValue);
  return (
    <OtpInput
      value={value}
      onChange={setValue}
      onComplete={onComplete}
      hasError={hasError}
      disabled={disabled}
    />
  );
}

describe('OtpInput', () => {
  it('auto-focuses slot 1 on mount, renders 3+3 grouping and advances focus sequentially until onComplete', async () => {
    const user = userEvent.setup();
    const onComplete = vi.fn();

    render(<ControlledOtpInput onComplete={onComplete} />);

    const group = screen.getByTestId('otp-input-group');
    expect(group).toBeInTheDocument();
    expect(screen.getByTestId('otp-group-separator')).toBeInTheDocument();

    const slots = Array.from({ length: 6 }, (_, index) =>
      screen.getByLabelText(`Dígito ${index + 1} de 6`),
    );

    expect(slots[0]).toHaveFocus();
    expect(slots[0]).toHaveAttribute('autocomplete', 'one-time-code');
    expect(slots[0]).toHaveAttribute('inputmode', 'numeric');
    expect(slots[1]).toHaveAttribute('autocomplete', 'off');

    // Non-numeric input is ignored and keeps focus on slot 0
    await user.keyboard('a');
    expect(slots[0]).toHaveValue('');
    expect(slots[0]).toHaveFocus();

    // Typing 6 digits advances focus slot-by-slot and triggers onComplete once
    await user.keyboard('4');
    expect(slots[0]).toHaveValue('4');
    expect(slots[1]).toHaveFocus();

    await user.keyboard('8291');
    expect(slots[1]).toHaveValue('8');
    expect(slots[2]).toHaveValue('2');
    expect(slots[3]).toHaveValue('9');
    expect(slots[4]).toHaveValue('1');
    expect(slots[5]).toHaveFocus();
    expect(onComplete).not.toHaveBeenCalled();

    await user.keyboard('0');
    expect(slots[5]).toHaveValue('0');
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith('482910');
  });

  it('supports Backspace clearing, ArrowLeft/ArrowRight navigation and paste with formatting characters', async () => {
    const user = userEvent.setup();
    const onComplete = vi.fn();

    render(<ControlledOtpInput onComplete={onComplete} />);

    const slots = Array.from({ length: 6 }, (_, index) =>
      screen.getByLabelText(`Dígito ${index + 1} de 6`),
    );

    // Paste formatted code with spaces/hyphens -> extracts 6 digits and fires onComplete once
    await user.click(slots[0]!);
    await user.paste('344 123');
    expect(slots.map((slot) => (slot as HTMLInputElement).value)).toEqual([
      '3',
      '4',
      '4',
      '1',
      '2',
      '3',
    ]);
    expect(slots[5]).toHaveFocus();
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith('344123');

    // Backspace on filled slot 5 clears slot 5 first and keeps focus there
    await user.keyboard('{Backspace}');
    expect(slots[5]).toHaveValue('');
    expect(slots[5]).toHaveFocus();

    // Backspace on empty slot 5 moves to slot 4 and clears it
    await user.keyboard('{Backspace}');
    expect(slots[4]).toHaveValue('');
    expect(slots[4]).toHaveFocus();

    // ArrowLeft and ArrowRight navigate between slots
    fireEvent.keyDown(slots[4]!, { key: 'ArrowLeft' });
    expect(slots[3]).toHaveFocus();
    fireEvent.keyDown(slots[3]!, { key: 'ArrowRight' });
    expect(slots[4]).toHaveFocus();

    // Paste with hyphen also normalizes cleanly
    await user.paste('987-654');
    expect(slots.map((slot) => (slot as HTMLInputElement).value)).toEqual([
      '9',
      '8',
      '7',
      '6',
      '5',
      '4',
    ]);
    expect(onComplete).toHaveBeenLastCalledWith('987654');
  });

  it('applies error and disabled visual styles accurately', () => {
    const { rerender } = render(<ControlledOtpInput initialValue="123456" hasError />);

    const slot0 = screen.getByTestId('otp-slot-0');
    expect(slot0).toHaveAttribute('aria-invalid', 'true');
    expect(slot0).toHaveClass('border-[#F06A76]', 'ring-1', 'ring-[#F06A76]/30');

    rerender(<ControlledOtpInput initialValue="123456" disabled />);
    expect(screen.getByTestId('otp-input-group')).toHaveClass('opacity-60', 'pointer-events-none');
    expect(screen.getByTestId('otp-slot-0')).toBeDisabled();
  });
});
