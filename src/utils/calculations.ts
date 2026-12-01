import {
  CategoryId,
  Expense,
  GuestMeal,
  Member,
  MemberId,
  SettlementTransfer,
} from '../types';

export function computeEffectiveMeals(
  members: Member[],
  mealCounts: Record<MemberId, number> = {},
  guestMeals: GuestMeal[] = []
): Record<MemberId, number> {
  const effective: Record<MemberId, number> = {};
  for (const m of members) {
    effective[m.id] = Math.max(0, mealCounts[m.id] || 0);
  }
  for (const gm of guestMeals) {
    if (effective[gm.hostMemberId] !== undefined) {
      effective[gm.hostMemberId] += Math.max(0, gm.count);
    }
  }
  return effective;
}

/**
 * Splits integer paise proportionally by member weights.
 * Any rounding remainder goes to the member with the highest share
 * so shares always sum exactly to `amountPaise`.
 */
export function distributePaiseByWeights(
  amountPaise: number,
  members: Member[],
  weights: Record<MemberId, number>
): Record<MemberId, number> {
  const shares: Record<MemberId, number> = {};
  for (const m of members) shares[m.id] = 0;

  const totalWeight = members.reduce(
    (sum, m) => sum + Math.max(0, weights[m.id] || 0),
    0
  );
  if (amountPaise <= 0 || totalWeight <= 0 || members.length === 0) return shares;

  const exactList = members.map((m, idx) => {
    const w = Math.max(0, weights[m.id] || 0);
    const exact = (amountPaise * w) / totalWeight;
    const floored = Math.floor(exact);
    return { id: m.id, idx, exact, floored };
  });

  let allocated = 0;
  for (const item of exactList) {
    shares[item.id] = item.floored;
    allocated += item.floored;
  }

  const remainder = Math.round(amountPaise - allocated);
  if (remainder > 0) {
    const highest = [...exactList].sort(
      (a, b) => b.exact - a.exact || a.idx - b.idx
    )[0];
    if (highest) {
      shares[highest.id] += remainder;
    }
  }

  return shares;
}

export function computeExpenseSharesPaise(
  expense: Pick<Expense, 'amountPaise' | 'splitType' | 'includedMembers' | 'singleMember'>,
  members: Member[],
  effectiveMeals: Record<MemberId, number>
): Record<MemberId, number> {
  const weights: Record<MemberId, number> = {};
  for (const m of members) weights[m.id] = 0;

  if (expense.splitType === 'equal') {
    for (const m of members) weights[m.id] = 1;
  } else if (expense.splitType === 'selected') {
    const validIds = new Set(members.map((m) => m.id));
    const list = (expense.includedMembers || []).filter((id) => validIds.has(id));
    const targets = list.length > 0 ? list : members.map((m) => m.id);
    for (const id of targets) weights[id] = 1;
  } else if (expense.splitType === 'meals') {
    const anyPositive = members.some((m) => (effectiveMeals[m.id] || 0) > 0);
    for (const m of members) {
      weights[m.id] = anyPositive ? effectiveMeals[m.id] || 0 : 1;
    }
  } else if (expense.splitType === 'single') {
    const fallback = members[0]?.id;
    const target =
      expense.singleMember && weights[expense.singleMember] !== undefined
        ? expense.singleMember
        : fallback;
    if (target) weights[target] = 1;
  }

  return distributePaiseByWeights(Math.round(expense.amountPaise), members, weights);
}

export interface MemberSummary {
  id: MemberId;
  paidPaise: number;
  sharePaise: number;
  balancePaise: number;
  meals: number;
}

export interface MonthMetrics {
  totalSpendPaise: number;
  perHeadPaise: number;
  categoryTotalsPaise: Record<CategoryId, number>;
  memberSummaries: Record<MemberId, MemberSummary>;
  transfers: SettlementTransfer[];
  totalMeals: number;
  mealsSpendPaise: number;
  mealRatePaise: number;
}

export function computeMonthMetrics(
  expenses: Expense[],
  members: Member[],
  monthKey: string,
  mealCounts: Record<MemberId, number> = {},
  guestMeals: GuestMeal[] = []
): MonthMetrics {
  const activeExpenses = expenses.filter(
    (e) => !e.deletedAt && e.date.startsWith(monthKey)
  );
  const effectiveMeals = computeEffectiveMeals(members, mealCounts, guestMeals);

  const categoryTotalsPaise: Record<CategoryId, number> = {};
  const paidPaise: Record<MemberId, number> = {};
  const sharePaise: Record<MemberId, number> = {};

  for (const m of members) {
    paidPaise[m.id] = 0;
    sharePaise[m.id] = 0;
  }

  let totalSpendPaise = 0;

  for (const exp of activeExpenses) {
    totalSpendPaise += exp.amountPaise;
    categoryTotalsPaise[exp.category] =
      (categoryTotalsPaise[exp.category] || 0) + exp.amountPaise;
    if (paidPaise[exp.paidBy] !== undefined) {
      paidPaise[exp.paidBy] += exp.amountPaise;
    }

    const expShares = computeExpenseSharesPaise(exp, members, effectiveMeals);
    for (const m of members) {
      sharePaise[m.id] += expShares[m.id] || 0;
    }
  }

  const memberSummaries: Record<MemberId, MemberSummary> = {};
  for (const m of members) {
    memberSummaries[m.id] = {
      id: m.id,
      paidPaise: paidPaise[m.id],
      sharePaise: sharePaise[m.id],
      balancePaise: paidPaise[m.id] - sharePaise[m.id],
      meals: effectiveMeals[m.id] || 0,
    };
  }

  const transfers = computeMinimumTransfers(members, memberSummaries);

  const totalMeals = members.reduce((s, m) => s + (effectiveMeals[m.id] || 0), 0);
  const mealsSpendPaise = categoryTotalsPaise.meals || 0;
  const mealRatePaise = totalMeals > 0 ? Math.round(mealsSpendPaise / totalMeals) : 0;

  return {
    totalSpendPaise,
    perHeadPaise: members.length > 0 ? Math.round(totalSpendPaise / members.length) : 0,
    categoryTotalsPaise,
    memberSummaries,
    transfers,
    totalMeals,
    mealsSpendPaise,
    mealRatePaise,
  };
}

export function computeMinimumTransfers(
  members: Member[],
  summaries: Record<MemberId, MemberSummary>
): SettlementTransfer[] {
  const creditors = members
    .map((m) => ({ id: m.id, amt: summaries[m.id]?.balancePaise || 0 }))
    .filter((x) => x.amt > 0)
    .sort((a, b) => b.amt - a.amt);

  const debtors = members
    .map((m) => ({ id: m.id, amt: -(summaries[m.id]?.balancePaise || 0) }))
    .filter((x) => x.amt > 0)
    .sort((a, b) => b.amt - a.amt);

  const transfers: SettlementTransfer[] = [];
  let ci = 0;
  let di = 0;

  while (ci < creditors.length && di < debtors.length) {
    const c = creditors[ci];
    const d = debtors[di];
    const amt = Math.min(c.amt, d.amt);
    if (amt > 0) {
      transfers.push({
        id: `${d.id}->${c.id}`,
        from: d.id,
        to: c.id,
        amountPaise: amt,
      });
    }
    c.amt -= amt;
    d.amt -= amt;
    if (c.amt <= 0) ci++;
    if (d.amt <= 0) di++;
  }

  return transfers;
}
