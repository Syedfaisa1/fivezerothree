import React, { useEffect, useRef, useState } from 'react';
import { Check, Delete, Lock } from 'lucide-react';
import {
  CategoryId,
  CategoryMeta,
  CurrencyCode,
  Expense,
  Member,
  MemberId,
  SplitType,
} from '../types';
import { computeExpenseSharesPaise } from '../utils/calculations';
import { formatMoney, getCurrencySymbol, SPLIT_TYPE_LABELS } from '../utils/format';
import { Avatar } from './Avatar';
import { BottomSheet } from './BottomSheet';
import { CategoryIcon } from './CategoryIcon';

interface AddExpenseSheetProps {
  open: boolean;
  onClose: () => void;
  editingExpense: Expense | null;
  members: Member[];
  categories: CategoryMeta[];
  activeMemberId: MemberId;
  defaultDate: string;
  defaultSplit: SplitType;
  currency: CurrencyCode;
  effectiveMeals: Record<MemberId, number>;
  monthClosed: boolean;
  monthLabel: string;
  onSave: (
    expenseData: Omit<Expense, 'id' | 'createdBy' | 'history'>,
    existingId?: string
  ) => void;
}

const SPLIT_OPTIONS: SplitType[] = ['equal', 'selected', 'meals', 'single'];

export const AddExpenseSheet: React.FC<AddExpenseSheetProps> = ({
  open,
  onClose,
  editingExpense,
  members,
  categories,
  activeMemberId,
  defaultDate,
  defaultSplit,
  currency,
  effectiveMeals,
  monthClosed,
  monthLabel,
  onSave,
}) => {
  const enabledCats = categories.filter((c) => c.enabled);
  const firstCat = enabledCats[0] || categories[0];

  const [amountStr, setAmountStr] = useState('0');
  const [category, setCategory] = useState<CategoryId>(firstCat?.id || 'rent');
  const [date, setDate] = useState(defaultDate);
  const [paidBy, setPaidBy] = useState<MemberId>(activeMemberId || members[0]?.id || '');
  const [splitType, setSplitType] = useState<SplitType>(defaultSplit);
  const [includedMembers, setIncludedMembers] = useState<MemberId[]>(
    members.map((m) => m.id)
  );
  const [singleMember, setSingleMember] = useState<MemberId>(
    activeMemberId || members[0]?.id || ''
  );
  const [note, setNote] = useState('');
  const [noteFocused, setNoteFocused] = useState(false);
  const noteInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const allIds = members.map((m) => m.id);
    if (editingExpense) {
      setAmountStr(String(Math.round(editingExpense.amountPaise / 100)));
      setCategory(editingExpense.category);
      setDate(editingExpense.date);
      setPaidBy(editingExpense.paidBy);
      setSplitType(editingExpense.splitType);
      setIncludedMembers(
        editingExpense.includedMembers && editingExpense.includedMembers.length > 0
          ? editingExpense.includedMembers
          : allIds
      );
      setSingleMember(editingExpense.singleMember || editingExpense.paidBy);
      setNote(editingExpense.note || '');
    } else {
      setAmountStr('0');
      setCategory(firstCat?.id || 'rent');
      setDate(defaultDate);
      setPaidBy(activeMemberId || members[0]?.id || '');
      setSplitType(defaultSplit);
      setIncludedMembers(allIds);
      setSingleMember(activeMemberId || members[0]?.id || '');
      setNote('');
    }
  }, [open, editingExpense, activeMemberId, defaultDate, defaultSplit, members, firstCat]);

  const numericRupees = Math.max(0, Number(amountStr) || 0);
  const amountPaise = Math.round(numericRupees * 100);
  const liveSharesPaise = computeExpenseSharesPaise(
    { amountPaise, splitType, includedMembers, singleMember },
    members,
    effectiveMeals
  );

  const handleKeyPress = (key: string) => {
    if (key === 'back') {
      setAmountStr((prev) => (prev.length <= 1 ? '0' : prev.slice(0, -1)));
      return;
    }
    if (key === '00') {
      setAmountStr((prev) => (prev === '0' ? '0' : (prev + '00').slice(0, 7)));
      return;
    }
    setAmountStr((prev) => {
      if (prev === '0') return key;
      if (prev.length >= 7) return prev;
      return prev + key;
    });
  };

  const toggleMember = (id: MemberId) => {
    setIncludedMembers((prev) => {
      if (prev.includes(id)) {
        return prev.length > 1 ? prev.filter((x) => x !== id) : prev;
      }
      return [...prev, id];
    });
  };

  const handleSave = () => {
    if (amountPaise <= 0 || monthClosed || members.length === 0) return;
    const catMeta = categories.find((c) => c.id === category);
    const title = catMeta?.label || 'Expense';
    onSave(
      {
        title,
        amountPaise,
        category,
        date,
        paidBy,
        splitType,
        includedMembers: splitType === 'selected' ? includedMembers : undefined,
        singleMember: splitType === 'single' ? singleMember : undefined,
        note: note.trim() || undefined,
      },
      editingExpense?.id
    );
    onClose();
  };

  const symbol = getCurrencySymbol(currency);

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={editingExpense ? 'Edit expense' : 'Add expense'}
      subtitle="Pick who shares it"
    >
      {monthClosed ? (
        <div
          className="card"
          style={{ textAlign: 'center', padding: '20px 16px', background: 'var(--pending-bg)' }}
        >
          <Lock size={22} style={{ margin: '0 auto 6px' }} />
          <div style={{ fontWeight: 700 }}>{monthLabel} is closed</div>
          <div className="t-caption">Admin can reopen the month in Settlement to add or edit.</div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
          {/* Categories */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 5 }}>
            {enabledCats.map((cat) => {
              const active = category === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setCategory(cat.id);
                    if (!editingExpense) setSplitType(cat.defaultSplit);
                  }}
                  aria-pressed={active}
                  style={{
                    minHeight: 34,
                    padding: '4px 4px',
                    borderRadius: 10,
                    border: active ? `2px solid ${cat.color}` : '1px solid var(--border)',
                    background: active ? cat.bgLight : 'var(--surface)',
                    color: active ? cat.color : 'var(--text-primary)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 4,
                    fontSize: 11,
                    fontWeight: 600,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                  }}
                >
                  <CategoryIcon category={cat.id} size={13} />
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {cat.label === 'Drinking water'
                      ? 'D. water'
                      : cat.label === 'Maintenance'
                      ? 'Maint.'
                      : cat.label === 'Vegetables'
                      ? 'Veggies'
                      : cat.label}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Paid By + Date */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="t-caption" style={{ fontWeight: 600 }}>
                Paid by
              </span>
              <input
                type="date"
                aria-label="Expense date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                style={{
                  fontSize: 12,
                  fontWeight: 600,
                  padding: '2px 8px',
                  borderRadius: 999,
                  border: '1px solid var(--border)',
                  background: 'var(--surface-subtle)',
                }}
              />
            </div>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: `repeat(${Math.min(5, Math.max(2, members.length))}, 1fr)`,
                gap: 5,
              }}
            >
              {members.map((m) => {
                const active = paidBy === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setPaidBy(m.id)}
                    aria-pressed={active}
                    style={{
                      minHeight: 38,
                      padding: '3px 2px',
                      borderRadius: 10,
                      border: active ? `2px solid ${m.color}` : '1px solid var(--border)',
                      background: active ? 'var(--primary-soft)' : 'var(--surface)',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 1,
                      fontSize: 10.5,
                      fontWeight: 600,
                    }}
                  >
                    <Avatar member={m} size={18} />
                    <span style={{ maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {m.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Split Type + Included Members */}
          <div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
              {SPLIT_OPTIONS.map((st) => {
                const active = splitType === st;
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setSplitType(st)}
                    aria-pressed={active}
                    style={{
                      minHeight: 30,
                      padding: '3px 10px',
                      borderRadius: 999,
                      fontSize: 11.5,
                      fontWeight: 600,
                      background: active ? 'var(--primary)' : 'var(--surface-subtle)',
                      color: active ? '#FFFFFF' : 'var(--text-primary)',
                      border: active ? '1px solid var(--primary)' : '1px solid var(--border)',
                    }}
                  >
                    {SPLIT_TYPE_LABELS[st]}
                  </button>
                );
              })}
            </div>

            {splitType === 'selected' && (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: `repeat(${Math.min(5, Math.max(2, members.length))}, 1fr)`,
                  gap: 4,
                  marginTop: 6,
                }}
              >
                {members.map((m) => {
                  const inc = includedMembers.includes(m.id);
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => toggleMember(m.id)}
                      aria-pressed={inc}
                      style={{
                        minHeight: 32,
                        borderRadius: 8,
                        fontSize: 11,
                        fontWeight: 600,
                        background: inc ? 'var(--primary-soft)' : 'var(--surface-subtle)',
                        border: inc ? '1.5px solid var(--primary)' : '1px solid var(--border)',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 2,
                      }}
                    >
                      {inc && <Check size={11} />}
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{m.name}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {splitType === 'single' && (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: `repeat(${Math.min(5, Math.max(2, members.length))}, 1fr)`,
                  gap: 4,
                  marginTop: 6,
                }}
              >
                {members.map((m) => {
                  const inc = singleMember === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setSingleMember(m.id)}
                      aria-pressed={inc}
                      style={{
                        minHeight: 32,
                        borderRadius: 8,
                        fontSize: 11,
                        fontWeight: 600,
                        background: inc ? 'var(--primary-soft)' : 'var(--surface-subtle)',
                        border: inc ? '1.5px solid var(--primary)' : '1px solid var(--border)',
                      }}
                    >
                      {m.name}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Live Share Preview */}
          <div
            style={{
              padding: '6px 8px',
              borderRadius: 10,
              background: 'var(--surface-subtle)',
              border: '1px solid var(--border)',
            }}
            aria-label="Live share preview"
          >
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: `repeat(${Math.min(5, Math.max(2, members.length))}, 1fr)`,
                gap: 4,
              }}
            >
              {members.map((m) => (
                <div key={m.id} style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: 10.5, color: 'var(--text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {m.name}
                  </div>
                  <div className="tabular" style={{ fontSize: 12, fontWeight: 700 }}>
                    {formatMoney(liveSharesPaise[m.id] || 0, currency)}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Minimal Note Field */}
          <input
            ref={noteInputRef}
            type="text"
            enterKeyHint="done"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            onFocus={() => setNoteFocused(true)}
            onBlur={() => setNoteFocused(false)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') noteInputRef.current?.blur();
            }}
            placeholder="Optional note (e.g. Milk & bread)"
            aria-label="Expense note"
            style={{
              width: '100%',
              minHeight: 38,
              padding: '0 12px',
              borderRadius: 10,
              border: '1px solid var(--border)',
              background: 'var(--surface)',
              fontSize: 13.5,
            }}
          />

          {/* Big Amount Display (directly above keypad / typeable on desktop) */}
          <label
            onClick={() => {
              noteInputRef.current?.blur();
              setNoteFocused(false);
            }}
            style={{
              padding: '10px 16px',
              borderRadius: 18,
              background: '#FFD447',
              color: '#141416',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
              cursor: 'text',
            }}
          >
            <span style={{ fontSize: 12.5, fontWeight: 800, flexShrink: 0 }}>
              AMOUNT
            </span>
            <div
              className="t-amount-lg tabular"
              style={{
                color: '#141416',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'flex-end',
                flex: 1,
                minWidth: 0,
              }}
            >
              <span>{symbol}</span>
              <input
                type="text"
                inputMode="none"
                aria-label="Expense amount"
                value={amountStr === '0' ? '' : amountStr}
                placeholder="0"
                onFocus={() => {
                  noteInputRef.current?.blur();
                  setNoteFocused(false);
                }}
                onChange={(e) => {
                  const digits = e.target.value.replace(/[^0-9]/g, '').slice(0, 7);
                  setAmountStr(digits.replace(/^0+(?=\d)/, '') || '0');
                }}
                style={{
                  width: `${Math.max(1, (amountStr === '0' ? '0' : amountStr).length)}ch`,
                  maxWidth: '100%',
                  minWidth: 22,
                  border: 'none',
                  outline: 'none',
                  background: 'transparent',
                  color: '#141416',
                  font: 'inherit',
                  textAlign: 'right',
                  padding: 0,
                }}
              />
            </div>
          </label>

          {/* Big Amount Keypad (shown on mobile when typing amount, hidden when typing note or on desktop) */}
          {!noteFocused && (
            <div className="keypad-grid" role="group" aria-label="Amount keypad">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9', '00', '0'].map((k) => (
                <button
                  key={k}
                  type="button"
                  className="keypad-key"
                  style={{ minHeight: 40, fontSize: 18 }}
                  onClick={() => handleKeyPress(k)}
                >
                  {k}
                </button>
              ))}
              <button
                type="button"
                className="keypad-key"
                style={{ minHeight: 40 }}
                aria-label="Backspace"
                onClick={() => handleKeyPress('back')}
              >
                <Delete size={18} />
              </button>
            </div>
          )}

          {/* Save CTA */}
          <button
            type="button"
            className="btn-pill btn-primary"
            disabled={amountPaise <= 0}
            onClick={handleSave}
            style={{
              width: '100%',
              opacity: amountPaise <= 0 ? 0.5 : 1,
            }}
          >
            {editingExpense ? 'Update Expense' : 'Save Expense'} •{' '}
            {formatMoney(amountPaise, currency)}
          </button>
        </div>
      )}
    </BottomSheet>
  );
};
