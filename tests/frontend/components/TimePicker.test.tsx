import React, { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import TimePicker from '../../../frontend/src/components/TimePicker';

function ControlledTimePicker({ initial = '01:00' }: { initial?: string }) {
  const [value, setValue] = useState(initial);
  return <TimePicker value={value} onChange={setValue} label="Expiry time" />;
}

describe('TimePicker keyboard navigation', () => {
  it('wraps ArrowUp and ArrowDown within a column', () => {
    render(<ControlledTimePicker initial="01:00" />);

    const trigger = screen.getByRole('button', { name: 'Expiry time' });
    fireEvent.click(trigger);

    const hour01 = screen.getByRole('button', { name: '01' });
    const hour12 = screen.getByRole('button', { name: '12' });

    hour01.focus();
    fireEvent.keyDown(hour01, { key: 'ArrowUp' });
    expect(document.activeElement).toBe(hour12);

    fireEvent.keyDown(hour12, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(hour01);
  });

  it('wraps ArrowLeft and ArrowRight between columns', () => {
    render(<ControlledTimePicker initial="01:00" />);

    const trigger = screen.getByRole('button', { name: 'Expiry time' });
    fireEvent.click(trigger);

    const hour01 = screen.getByRole('button', { name: '01' });
    const am = screen.getByRole('button', { name: 'AM' });

    hour01.focus();
    fireEvent.keyDown(hour01, { key: 'ArrowLeft' });
    expect(document.activeElement).toBe(am);

    fireEvent.keyDown(am, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(hour01);
  });

  it('closes the menu on Escape and returns focus to the trigger', () => {
    render(<ControlledTimePicker initial="01:00" />);

    const trigger = screen.getByRole('button', { name: 'Expiry time' });
    fireEvent.click(trigger);
    expect(screen.getByRole('dialog', { name: 'Expiry time' })).toBeTruthy();

    const hour01 = screen.getByRole('button', { name: '01' });
    hour01.focus();
    fireEvent.keyDown(hour01, { key: 'Escape' });

    expect(screen.queryByRole('dialog', { name: 'Expiry time' })).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });
});