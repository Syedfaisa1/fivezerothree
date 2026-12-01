import { describe, expect, it } from 'vitest';
import { Expense, Member } from '../types';
import {
  computeEffectiveMeals,
  computeExpenseSharesPaise,
  computeMonthMetrics,
  distributePaiseByWeights,
} from './calculations';

const TEST_MEMBERS: Member[] = [
  { id: 'arjun', name: 'Arjun', initial: 'A', color: '#0F766E', badgeTextColor: '#FFF', upiId: '', role: 'admin' },
  { id: 'bhavya', name: 'Bhavya', initial: 'B', color: '#4F46E5', badgeTextColor: '#FFF', upiId: '', role: 'member' },
  { id: 'charan', name: 'Charan', initial: 'C', color: '#B45309', badgeTextColor: '#FFF', upiId: '', role: 'member' },
  { id: 'divya', name: 'Divya', initial: 'D', color: '#BE185D', badgeTextColor: '#FFF', upiId: '', role: 'member' },
  { id: 'esha', name: 'Esha', initial: 'E', color: '#0369A1', badgeTextColor: '#FFF', upiId: '', role: 'member' },
];

const TEST_EXPENSES: Expense[] = [
  { id: '1', title: 'Rent', amountPaise: 2000000, category: 'rent', date: '2026-11-01', paidBy: 'arjun', splitType: 'equal', createdBy: 'arjun' },
  { id: '2', title: 'Wi-Fi', amountPaise: 100000, category: 'wifi', date: '2026-11-03', paidBy: 'bhavya', splitType: 'equal', createdBy: 'bhavya' },
  { id: '3', title: 'Maintenance', amountPaise: 150000, category: 'maintenance', date: '2026-11-05', paidBy: 'arjun', splitType: 'equal', createdBy: 'arjun' },
  { id: '4', title: 'Electricity', amountPaise: 280000, category: 'electricity', date: '2026-11-10', paidBy: 'charan', splitType: 'equal', createdBy: 'charan' },
  { id: '5', title: 'Drinking water', amountPaise: 70000, category: 'drinking_water', date: '2026-11-14', paidBy: 'esha', splitType: 'equal', createdBy: 'esha' },
  { id: '6', title: 'Vegetables', amountPaise: 350000, category: 'vegetables', date: '2026-11-22', paidBy: 'divya', splitType: 'equal', createdBy: 'divya' },
  { id: '7', title: 'Meals', amountPaise: 900000, category: 'meals', date: '2026-11-28', paidBy: 'bhavya', splitType: 'meals', createdBy: 'bhavya' },
];

const TEST_MEALS = { arjun: 42, bhavya: 30, charan: 46, divya: 20, esha: 42 };

describe('RoomSplit dynamic calculation engine (integer paise)', () => {
  it('assigns rounding remainder to the member with the highest share', () => {
    const equal3 = distributePaiseByWeights(100, TEST_MEMBERS, {
      arjun: 1,
      bhavya: 1,
      charan: 1,
      divya: 0,
      esha: 0,
    });
    expect(equal3).toEqual({ arjun: 34, bhavya: 33, charan: 33, divya: 0, esha: 0 });

    const weighted = distributePaiseByWeights(101, TEST_MEMBERS, {
      arjun: 20,
      bhavya: 50,
      charan: 30,
      divya: 0,
      esha: 0,
    });
    expect(weighted).toEqual({ arjun: 20, bhavya: 51, charan: 30, divya: 0, esha: 0 });
  });

  it('splits selected-members expenses only among chosen flatmates', () => {
    const shares = computeExpenseSharesPaise(
      {
        amountPaise: 300000,
        splitType: 'selected',
        includedMembers: ['arjun', 'charan', 'esha'],
      },
      TEST_MEMBERS,
      TEST_MEALS
    );
    expect(shares).toEqual({
      arjun: 100000,
      bhavya: 0,
      charan: 100000,
      divya: 0,
      esha: 100000,
    });
  });

  it('supports any dynamic number of roommates (e.g. 3 roommates)', () => {
    const three = TEST_MEMBERS.slice(0, 3);
    const metrics = computeMonthMetrics(
      [{ id: 'r1', title: 'Rent', amountPaise: 1500000, category: 'rent', date: '2026-12-01', paidBy: 'arjun', splitType: 'equal', createdBy: 'arjun' }],
      three,
      '2026-12'
    );
    expect(metrics.perHeadPaise).toBe(500000);
    expect(metrics.memberSummaries.arjun.balancePaise).toBe(1000000);
    expect(metrics.transfers).toEqual([
      { id: 'bhavya->arjun', from: 'bhavya', to: 'arjun', amountPaise: 500000 },
      { id: 'charan->arjun', from: 'charan', to: 'arjun', amountPaise: 500000 },
    ]);
  });

  it('attributes guest meals to the host member', () => {
    const effective = computeEffectiveMeals(
      TEST_MEMBERS,
      { arjun: 10, bhavya: 10, charan: 10, divya: 10, esha: 10 },
      [{ id: 'g1', hostMemberId: 'arjun', count: 5, note: 'Friend visited' }]
    );
    expect(effective.arjun).toBe(15);
    expect(effective.bhavya).toBe(10);
  });

  it('computes exact balances and minimum transfers per month', () => {
    const metrics = computeMonthMetrics(TEST_EXPENSES, TEST_MEMBERS, '2026-11', TEST_MEALS, []);
    expect(metrics.totalSpendPaise).toBe(3850000);
    expect(metrics.perHeadPaise).toBe(770000);
    expect(metrics.mealRatePaise).toBe(5000);

    expect(metrics.memberSummaries.arjun.balancePaise).toBe(1350000);
    expect(metrics.memberSummaries.bhavya.balancePaise).toBe(260000);
    expect(metrics.memberSummaries.charan.balancePaise).toBe(-540000);
    expect(metrics.memberSummaries.divya.balancePaise).toBe(-340000);
    expect(metrics.memberSummaries.esha.balancePaise).toBe(-730000);

    expect(metrics.transfers).toEqual([
      { id: 'esha->arjun', from: 'esha', to: 'arjun', amountPaise: 730000 },
      { id: 'charan->arjun', from: 'charan', to: 'arjun', amountPaise: 540000 },
      { id: 'divya->arjun', from: 'divya', to: 'arjun', amountPaise: 80000 },
      { id: 'divya->bhavya', from: 'divya', to: 'bhavya', amountPaise: 260000 },
    ]);
  });
});
