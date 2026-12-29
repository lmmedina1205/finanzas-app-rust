import { describe, expect, test } from 'bun:test';

import { amountInput, money, projectedFinish } from '../finance';

describe('money', () => {
    test('formats cents as Colombian pesos', () => {
        expect(money(150_000_000).replace(/\s/g, ' ')).toContain('1.500.000');
    });
});

describe('amountInput', () => {
    test('shows cents with a decimal comma and thousands dots', () => {
        expect(amountInput(null)).toBe('');
        expect(amountInput(5_000_000)).toBe('50.000');
        expect(amountInput(150_050)).toBe('1.500,50');
    });
});

describe('projectedFinish', () => {
    const now = new Date('2027-01-31T00:00:00Z');
    const goal = { saved_cents: 100_000, target_cents: 400_000, created_at: '2027-01-01T00:00:00Z' };

    test('waits a week before guessing', () => {
        expect(projectedFinish(goal, new Date('2027-01-05T00:00:00Z'))).toBeNull();
        expect(projectedFinish({ ...goal, saved_cents: 0 }, now)).toBeNull();
    });

    test('keeps the pace saved so far', () => {
        expect(projectedFinish(goal, now)).toBe('2027-05-01');
    });
});
