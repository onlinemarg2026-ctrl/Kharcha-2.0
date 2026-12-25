import React, { useRef, useState } from 'react';
import {
  Camera,
  Loader2,
  Mic,
  MicOff,
  AlertCircle,
  X,
  Repeat,
  Users,
} from 'lucide-react';
import {
  DEFAULT_EXPENSE_CATEGORIES,
  DEFAULT_INCOME_CATEGORIES,
  PAYMENT_METHODS,
  type CustomCategory,
  type Language,
  type PaymentMethod,
  type RecurringFrequency,
  type Transaction,
  type TransactionType,
} from '../types';
import { findPotentialDuplicate, getTodayISO, makeId } from '../utils/finance';

interface Props {
  open: boolean;
  onClose: () => void;
  onSave: (tx: Transaction, isEdit: boolean) => void;
  initialType?: TransactionType;
  editingTx?: Transaction | null;
  existingTransactions: Transaction[];
  customCategories: CustomCategory[];
  ownerId: string;
  language: Language;
}

export function TransactionModal({
  open,
  onClose,
  onSave,
  initialType = 'expense',
  editingTx,
  existingTransactions,
  customCategories,
  ownerId,
  language,
}: Props) {
  const [type, setType] = useState<TransactionType>(editingTx?.type || initialType);
  const [title, setTitle] = useState(editingTx?.title || '');
  const [amount, setAmount] = useState(editingTx ? String(editingTx.amount) : '');
  const [category, setCategory] = useState(
    editingTx?.category || (initialType === 'income' ? 'Salary' : initialType === 'transfer' ? 'Other' : 'Food'),
  );
  const [date, setDate] = useState(editingTx?.date || getTodayISO());
  const [time, setTime] = useState(
    editingTx?.time || new Date().toTimeString().slice(0, 5),
  );
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(editingTx?.paymentMethod || 'UPI');
  const [notes, setNotes] = useState(editingTx?.notes || '');
  const [upiRef, setUpiRef] = useState(editingTx?.upiRef || '');
  const [tagsInput, setTagsInput] = useState(editingTx?.tags?.join(', ') || '');
  const [isRecurring, setIsRecurring] = useState(Boolean(editingTx?.isRecurring));
  const [recurringFrequency, setRecurringFrequency] = useState<RecurringFrequency>(
    editingTx?.recurringFrequency || 'monthly',
  );
  const [splitCount, setSplitCount] = useState(String(editingTx?.splitCount || 1));
  const [receiptPreview, setReceiptPreview] = useState<string | undefined>(editingTx?.receiptPreview);

  const [error, setError] = useState('');
  const [dupWarning, setDupWarning] = useState<Transaction | null>(null);
  const [aiBusy, setAiBusy] = useState<'receipt' | 'voice' | null>(null);
  const [voiceText, setVoiceText] = useState('');
  const [listening, setListening] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!open) return null;

  const categories =
    type === 'income'
      ? [
          ...DEFAULT_INCOME_CATEGORIES,
          ...customCategories.filter((c) => c.type === 'income').map((c) => c.name),
        ]
      : [
          ...DEFAULT_EXPENSE_CATEGORIES,
          ...customCategories.filter((c) => c.type === 'expense').map((c) => c.name),
        ];

  const handleTypeChange = (next: TransactionType) => {
    setType(next);
    setCategory(next === 'income' ? 'Salary' : next === 'transfer' ? 'Other' : 'Food');
    setDupWarning(null);
  };

  const handleReceiptUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      setError('Receipt image must be smaller than 4 MB.');
      return;
    }
    setError('');
    setAiBusy('receipt');

    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = String(reader.result || '');
      setReceiptPreview(dataUrl);
      try {
        const res = await fetch('/api/ai/receipt', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ imageBase64: dataUrl, mimeType: file.type }),
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || 'Could not scan receipt.');
        if (json.title) setTitle(String(json.title).slice(0, 120));
        if (json.amount > 0) setAmount(String(json.amount));
        if (json.date && /^\d{4}-\d{2}-\d{2}$/.test(json.date)) setDate(json.date);
        if (json.category && DEFAULT_EXPENSE_CATEGORIES.includes(json.category)) {
          setType('expense');
          setCategory(json.category);
        }
        if (json.paymentMethod && PAYMENT_METHODS.includes(json.paymentMethod)) {
          setPaymentMethod(json.paymentMethod);
        }
        if (json.notes) setNotes(String(json.notes).slice(0, 300));
      } catch (err) {
        setError(
          err instanceof Error
            ? `Receipt attached. Auto-extract unavailable: ${err.message}`
            : 'Receipt attached, enter amount manually.',
        );
      } finally {
        setAiBusy(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const parseVoiceSentence = async (sentence: string) => {
    if (!sentence.trim()) return;
    setError('');
    setAiBusy('voice');
    try {
      const res = await fetch('/api/ai/parse-voice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transcript: sentence, today: getTodayISO() }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Could not parse voice entry.');
      if (json.type === 'expense' || json.type === 'income' || json.type === 'transfer') {
        setType(json.type);
      }
      if (json.amount > 0) setAmount(String(json.amount));
      if (json.title) setTitle(String(json.title).slice(0, 120));
      if (json.category) setCategory(String(json.category));
      if (json.paymentMethod && PAYMENT_METHODS.includes(json.paymentMethod)) {
        setPaymentMethod(json.paymentMethod);
      }
      if (json.date && /^\d{4}-\d{2}-\d{2}$/.test(json.date)) setDate(json.date);
      if (json.notes) setNotes(String(json.notes).slice(0, 300));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Smart voice parsing failed.');
    } finally {
      setAiBusy(null);
    }
  };

  const handleStartVoice = () => {
    const win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: (ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: (ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
      };
    };
    const SR = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SR) {
      setError(
        language === 'hi'
          ? 'इस ब्राउज़र में माइक उपलब्ध नहीं है। नीचे वाक्य लिखकर "पार्स करें" दबाएं।'
          : 'Browser microphone is unavailable. Type your expense sentence below and click Parse.',
      );
      return;
    }
    const recognition = new SR();
    recognition.lang = language === 'hi' ? 'hi-IN' : 'en-IN';
    recognition.interimResults = false;
    setListening(true);
    recognition.onresult = (ev) => {
      const spoken = ev.results?.[0]?.[0]?.transcript || '';
      setVoiceText(spoken);
      if (spoken) void parseVoiceSentence(spoken);
    };
    recognition.onerror = () => {
      setListening(false);
      setError('Could not capture voice audio. Try typing the expense below.');
    };
    recognition.onend = () => setListening(false);
    recognition.start();
  };

  const handleSubmit = (e: React.FormEvent, forceAllowDuplicate = false) => {
    e.preventDefault();
    setError('');
    const numAmount = Number(amount);
    if (!Number.isFinite(numAmount) || numAmount <= 0) {
      setError(language === 'hi' ? 'कृपया सही राशि (₹) दर्ज करें।' : 'Please enter a valid positive amount in ₹.');
      return;
    }
    if (!title.trim()) {
      setError(language === 'hi' ? 'कृपया विवरण / शीर्षक दर्ज करें।' : 'Please enter a title or description.');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      setError('Please select a valid date.');
      return;
    }

    const dup = findPotentialDuplicate(
      { type, amount: numAmount, category, date, title: title.trim() },
      existingTransactions,
      editingTx?.id,
    );
    if (dup && !forceAllowDuplicate) {
      setDupWarning(dup);
      return;
    }

    const tags = tagsInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 10);

    const parsedSplit = Math.min(100, Math.max(1, Number(splitCount) || 1));

    const payload: Transaction = {
      id: editingTx?.id || makeId('tx'),
      ownerId,
      type,
      amount: Math.round(numAmount * 100) / 100,
      category,
      date,
      time,
      paymentMethod,
      title: title.trim().slice(0, 120),
      notes: notes.trim().slice(0, 500) || undefined,
      upiRef: upiRef.trim().slice(0, 80) || undefined,
      tags: tags.length > 0 ? tags : undefined,
      isRecurring,
      recurringFrequency: isRecurring ? recurringFrequency : 'none',
      splitCount: parsedSplit > 1 ? parsedSplit : undefined,
      hasReceipt: Boolean(receiptPreview),
      receiptPreview,
    };

    onSave(payload, Boolean(editingTx));
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tx-modal-title"
    >
      <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl">
        <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 bg-white dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800">
          <h2 id="tx-modal-title" className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            {editingTx
              ? language === 'hi'
                ? 'लेन-देन संपादित करें'
                : 'Edit Transaction'
              : language === 'hi'
                ? 'नया लेन-देन जोड़ें'
                : 'Add Transaction'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={(e) => handleSubmit(e, false)} className="p-6 space-y-4">
          {/* Type segmented tabs */}
          <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
            {(['expense', 'income', 'transfer'] as TransactionType[]).map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => handleTypeChange(item)}
                className={`py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                  type === item
                    ? item === 'income'
                      ? 'bg-teal-600 text-white shadow-sm'
                      : item === 'transfer'
                        ? 'bg-[#6D5DFB] text-white shadow-sm'
                        : 'bg-[#172554] text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {item === 'expense'
                  ? language === 'hi'
                    ? 'खर्च'
                    : 'Expense'
                  : item === 'income'
                    ? language === 'hi'
                      ? 'आय'
                      : 'Income'
                    : language === 'hi'
                      ? 'ट्रांसफर'
                      : 'Transfer'}
              </button>
            ))}
          </div>

          {/* Smart Voice & Receipt bar */}
          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/70 p-3 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={voiceText}
                onChange={(e) => setVoiceText(e.target.value)}
                placeholder={
                  language === 'hi'
                    ? 'जैसे: "चाय और समोसा 85 रुपये UPI"'
                    : 'Type or speak: "Paid 450 lunch by UPI"'
                }
                aria-label="Voice or smart text entry"
                className="flex-1 min-w-[180px] px-3 py-1.5 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#6D5DFB]"
              />
              <button
                type="button"
                onClick={() => void parseVoiceSentence(voiceText)}
                disabled={!voiceText.trim() || aiBusy !== null}
                className="px-3 py-1.5 text-xs font-medium rounded-lg bg-[#6D5DFB] text-white hover:bg-[#5c4ee8] disabled:opacity-50 whitespace-nowrap"
              >
                {aiBusy === 'voice' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Parse'}
              </button>
              <button
                type="button"
                onClick={handleStartVoice}
                aria-label={listening ? 'Stop listening' : 'Start voice input'}
                className={`p-1.5 rounded-lg border transition-colors ${
                  listening
                    ? 'bg-rose-600 text-white border-rose-600'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-[#6D5DFB]'
                }`}
              >
                {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={aiBusy !== null}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-[#6D5DFB] whitespace-nowrap"
              >
                {aiBusy === 'receipt' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Camera className="w-3.5 h-3.5" />
                )}
                Scan Bill
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleReceiptUpload}
                className="hidden"
              />
            </div>
            {receiptPreview && (
              <div className="flex items-center justify-between pt-1">
                <div className="flex items-center gap-2">
                  <img
                    src={receiptPreview}
                    alt="Receipt preview"
                    className="w-10 h-10 object-cover rounded-md border border-slate-200 dark:border-slate-700"
                  />
                  <span className="text-xs text-slate-500 dark:text-slate-400">Receipt attached locally</span>
                </div>
                <button
                  type="button"
                  onClick={() => setReceiptPreview(undefined)}
                  className="text-xs text-rose-600 hover:underline"
                >
                  Remove
                </button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="tx-amount" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                {language === 'hi' ? 'राशि (₹)' : 'Amount (₹)'} *
              </label>
              <input
                id="tx-amount"
                type="number"
                step="0.01"
                min="0"
                required
                value={amount}
                onChange={(e) => {
                  setAmount(e.target.value);
                  setDupWarning(null);
                }}
                placeholder="0"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-mono text-base tabular-nums focus:outline-none focus:ring-2 focus:ring-[#6D5DFB]"
              />
            </div>
            <div>
              <label htmlFor="tx-title" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                {language === 'hi' ? 'शीर्षक / विवरण' : 'Title / Merchant'} *
              </label>
              <input
                id="tx-title"
                type="text"
                required
                maxLength={120}
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  setDupWarning(null);
                }}
                placeholder="e.g. DMart Grocery"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#6D5DFB]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="tx-category" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                {language === 'hi' ? 'श्रेणी' : 'Category'}
              </label>
              <select
                id="tx-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#6D5DFB]"
              >
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="tx-method" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                {language === 'hi' ? 'भुगतान का तरीका' : 'Payment Method'}
              </label>
              <select
                id="tx-method"
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#6D5DFB]"
              >
                {PAYMENT_METHODS.map((pm) => (
                  <option key={pm} value={pm}>
                    {pm}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            <div className="col-span-1">
              <label htmlFor="tx-date" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                {language === 'hi' ? 'तारीख' : 'Date'}
              </label>
              <input
                id="tx-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#6D5DFB]"
              />
            </div>
            <div className="col-span-1">
              <label htmlFor="tx-time" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                {language === 'hi' ? 'समय' : 'Time'}
              </label>
              <input
                id="tx-time"
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#6D5DFB]"
              />
            </div>
            <div className="col-span-2 sm:col-span-1">
              <label htmlFor="tx-split" className="flex items-center gap-1 text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                <Users className="w-3.5 h-3.5" />
                Split Ways
              </label>
              <input
                id="tx-split"
                type="number"
                min="1"
                max="50"
                value={splitCount}
                onChange={(e) => setSplitCount(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#6D5DFB]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="tx-upi" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                UPI Ref / Txn ID (Optional)
              </label>
              <input
                id="tx-upi"
                type="text"
                maxLength={80}
                value={upiRef}
                onChange={(e) => setUpiRef(e.target.value)}
                placeholder="e.g. UTR432189001"
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#6D5DFB]"
              />
            </div>
            <div>
              <label htmlFor="tx-tags" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Tags (comma separated)
              </label>
              <input
                id="tx-tags"
                type="text"
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
                placeholder="home, fixed, tax"
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#6D5DFB]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="tx-notes" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              {language === 'hi' ? 'नोट्स' : 'Notes'}
            </label>
            <textarea
              id="tx-notes"
              rows={2}
              maxLength={500}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional description..."
              className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#6D5DFB]"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <label className="inline-flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={isRecurring}
                onChange={(e) => setIsRecurring(e.target.checked)}
                className="rounded border-slate-300 text-[#6D5DFB] focus:ring-[#6D5DFB]"
              />
              <Repeat className="w-4 h-4 text-slate-500" />
              Recurring entry
            </label>
            {isRecurring && (
              <select
                value={recurringFrequency}
                onChange={(e) => setRecurringFrequency(e.target.value as RecurringFrequency)}
                aria-label="Recurring frequency"
                className="px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
              >
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
                <option value="yearly">Yearly</option>
              </select>
            )}
          </div>

          {Number(splitCount) > 1 && Number(amount) > 0 && (
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Each person&apos;s share ({splitCount} ways):{' '}
              <span className="font-mono font-medium text-slate-900 dark:text-white tabular-nums">
                ₹{(Number(amount) / Number(splitCount)).toFixed(2)}
              </span>
            </p>
          )}

          {error && (
            <div className="flex items-start gap-2 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {dupWarning && (
            <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 space-y-2">
              <p className="text-xs font-medium text-amber-900 dark:text-amber-200">
                Possible duplicate found: &ldquo;{dupWarning.title}&rdquo; (₹{dupWarning.amount} on {dupWarning.date}).
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={(e) => handleSubmit(e, true)}
                  className="px-3 py-1.5 rounded-lg bg-amber-600 text-white text-xs font-medium hover:bg-amber-700"
                >
                  Save Anyway
                </button>
                <button
                  type="button"
                  onClick={() => setDupWarning(null)}
                  className="px-3 py-1.5 rounded-lg text-xs text-amber-900 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-900/40"
                >
                  Review Entry
                </button>
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              {language === 'hi' ? 'रद्द करें' : 'Cancel'}
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl text-sm font-medium bg-[#172554] dark:bg-[#6D5DFB] text-white hover:opacity-95 transition-opacity"
            >
              {editingTx
                ? language === 'hi'
                  ? 'अपडेट करें'
                  : 'Update Entry'
                : language === 'hi'
                  ? 'सहेजें'
                  : 'Save Entry'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
