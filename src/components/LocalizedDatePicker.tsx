import React, { useMemo, useState } from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight } from 'lucide-react';
import { useFlowTask } from '../context/FlowTaskContext';
import {
  formatDateLocale,
  formatNumber,
  getMonthGrid,
  getTodayIso,
  GREGORIAN_MONTHS_EN,
  isoToJalali,
  JALALI_MONTHS_FA,
  parseIsoDate,
  WEEKDAYS_SHORT_EN,
  WEEKDAYS_SHORT_FA,
} from '../utils/jalali';

interface LocalizedDatePickerProps {
  value: string; // YYYY-MM-DD
  onChange: (isoDate: string) => void;
  label?: string;
}

export const LocalizedDatePicker: React.FC<LocalizedDatePickerProps> = ({
  value,
  onChange,
  label,
}) => {
  const { preferences, t } = useFlowTask();
  const lang = preferences.language;
  const isRtl = lang === 'fa';
  const [open, setOpen] = useState(false);

  const initialPeriod = useMemo(() => {
    const iso = value || getTodayIso();
    if (lang === 'fa') {
      const j = isoToJalali(iso);
      return j ? { year: j.jy, month: j.jm } : { year: 1405, month: 9 };
    }
    const g = parseIsoDate(iso);
    return g ? { year: g.gy, month: g.gm } : { year: 2026, month: 11 };
  }, [value, lang]);

  const [viewYear, setViewYear] = useState(initialPeriod.year);
  const [viewMonth, setViewMonth] = useState(initialPeriod.month);

  const syncToValue = () => {
    const iso = value || getTodayIso();
    if (lang === 'fa') {
      const j = isoToJalali(iso);
      if (j) {
        setViewYear(j.jy);
        setViewMonth(j.jm);
      }
    } else {
      const g = parseIsoDate(iso);
      if (g) {
        setViewYear(g.gy);
        setViewMonth(g.gm);
      }
    }
  };

  const handleToggle = () => {
    if (!open) syncToValue();
    setOpen((prev) => !prev);
  };

  const stepMonth = (delta: number) => {
    let nextMonth = viewMonth + delta;
    let nextYear = viewYear;
    if (nextMonth < 1) {
      nextMonth = 12;
      nextYear -= 1;
    } else if (nextMonth > 12) {
      nextMonth = 1;
      nextYear += 1;
    }
    setViewMonth(nextMonth);
    setViewYear(nextYear);
  };

  const cells = useMemo(() => getMonthGrid(viewYear, viewMonth, lang), [viewYear, viewMonth, lang]);
  const weekdayHeaders = lang === 'fa' ? WEEKDAYS_SHORT_FA : WEEKDAYS_SHORT_EN;
  const monthLabel =
    lang === 'fa'
      ? `${JALALI_MONTHS_FA[viewMonth - 1]} ${formatNumber(viewYear, 'fa')}`
      : `${GREGORIAN_MONTHS_EN[viewMonth - 1]} ${viewYear}`;

  return (
    <div className="relative">
      {label && (
        <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
          {label}
        </label>
      )}
      <button
        type="button"
        onClick={handleToggle}
        className="flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-start text-sm text-slate-900 transition-colors hover:border-slate-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
      >
        <span className="tabular-nums">{formatDateLocale(value, lang, 'long')}</span>
        <CalendarIcon className="h-4 w-4 shrink-0 text-slate-400" />
      </button>

      {open && (
        <div className="absolute start-0 top-full z-40 mt-2 w-72 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xl dark:border-slate-700 dark:bg-slate-900">
          <div className="mb-3 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => stepMonth(-1)}
              className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              aria-label={t.calendar.prevMonth}
            >
              {isRtl ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
            </button>
            <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {monthLabel}
            </span>
            <button
              type="button"
              onClick={() => stepMonth(1)}
              className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              aria-label={t.calendar.nextMonth}
            >
              {isRtl ? <ChevronLeft className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
            </button>
          </div>

          <div className="mb-1 grid grid-cols-7 gap-1 text-center text-[11px] font-medium text-slate-400">
            {weekdayHeaders.map((w, idx) => (
              <div key={idx} className="py-1">
                {w}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {cells.map((cell) => {
              const selected = cell.isoDate === value;
              return (
                <button
                  key={cell.isoDate}
                  type="button"
                  onClick={() => {
                    onChange(cell.isoDate);
                    setOpen(false);
                  }}
                  className={`flex h-8 w-full items-center justify-center rounded-lg text-xs tabular-nums transition-colors ${
                    selected
                      ? 'bg-teal-700 font-semibold text-white dark:bg-teal-600'
                      : cell.isToday
                      ? 'border border-teal-500/60 font-semibold text-teal-700 dark:text-teal-300'
                      : cell.isCurrentMonth
                      ? 'text-slate-800 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800'
                      : 'text-slate-400 hover:bg-slate-50 dark:text-slate-600 dark:hover:bg-slate-800/60'
                  }`}
                >
                  {formatNumber(cell.dayNumber, lang)}
                </button>
              );
            })}
          </div>

          <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 dark:border-slate-800">
            <button
              type="button"
              onClick={() => {
                onChange(getTodayIso());
                setOpen(false);
              }}
              className="text-xs font-medium text-teal-700 hover:underline dark:text-teal-400"
            >
              {t.calendar.goToday}
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-xs font-medium text-slate-500 hover:text-slate-700 dark:text-slate-400"
            >
              {t.common.close}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
