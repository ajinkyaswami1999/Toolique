import { useState, useMemo } from 'react';
import { Briefcase, Plus, Trash2, Copy, Check } from 'lucide-react';
import { parseISODate, diffYMD, todayISO, toDayNumber, fromDayNumber } from '../utils/dates';

interface JobPeriod {
  id: string;
  companyName: string;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
}

interface Ymd {
  years: number;
  months: number;
  days: number;
}

const ZERO: Ymd = { years: 0, months: 0, days: 0 };

const newId = (): string =>
  typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `job-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;

/** Half-open day-number interval [start, endExclusive) for a job, or null if invalid. */
function jobInterval(job: JobPeriod, today: string, inclusive: boolean): [number, number] | null {
  const start = parseISODate(job.startDate);
  const end = parseISODate(job.isCurrent ? today : job.endDate);
  if (!start || !end) return null;
  const s = toDayNumber(start);
  const e = toDayNumber(end) + (inclusive ? 1 : 0);
  return e > s ? [s, e] : null;
}

export default function ExperienceCalculator() {
  const [jobs, setJobs] = useState<JobPeriod[]>(() => [
    {
      id: newId(),
      companyName: 'Company 1',
      startDate: '2020-01-01',
      endDate: '2023-06-30',
      isCurrent: false,
    },
  ]);
  const [inclusiveEnd, setInclusiveEnd] = useState<boolean>(true);
  const [copied, setCopied] = useState<boolean>(false);

  const addJob = () => {
    setJobs((prev) => [
      ...prev,
      {
        id: newId(),
        companyName: `Company ${prev.length + 1}`,
        startDate: '',
        endDate: '',
        isCurrent: false,
      },
    ]);
  };

  const removeJob = (id: string) => {
    setJobs((prev) => (prev.length === 1 ? prev : prev.filter((j) => j.id !== id)));
  };

  const updateJob = <K extends keyof JobPeriod>(id: string, field: K, value: JobPeriod[K]) => {
    setJobs((prev) =>
      prev.map((j) => {
        if (j.id !== id) return j;
        const updated = { ...j, [field]: value };
        if (field === 'isCurrent' && value === true) {
          updated.endDate = todayISO();
        }
        return updated;
      })
    );
  };

  const { jobDurations, totalExperience, totalDays, overlapDays, invalidIds } = useMemo(() => {
    const today = todayISO(); // "today" in IST
    const durations: Record<string, Ymd> = {};
    const invalid = new Set<string>();
    const intervals: [number, number][] = [];
    let rawDays = 0;

    jobs.forEach((job) => {
      const iv = jobInterval(job, today, inclusiveEnd);
      if (!iv) {
        durations[job.id] = ZERO;
        if (job.startDate && (job.isCurrent || job.endDate)) invalid.add(job.id);
        return;
      }
      durations[job.id] = diffYMD(fromDayNumber(iv[0]), fromDayNumber(iv[1]));
      intervals.push(iv);
      rawDays += iv[1] - iv[0];
    });

    // Merge overlapping / contiguous periods so concurrent jobs are not double counted
    intervals.sort((x, y) => x[0] - y[0]);
    const merged: [number, number][] = [];
    for (const iv of intervals) {
      const last = merged[merged.length - 1];
      if (last && iv[0] <= last[1]) last[1] = Math.max(last[1], iv[1]);
      else merged.push([iv[0], iv[1]]);
    }

    // Sum Y/M/D of each merged block; carry days into months at 30 days (HR convention)
    let years = 0;
    let months = 0;
    let days = 0;
    let mergedDays = 0;
    merged.forEach(([s, e]) => {
      const d = diffYMD(fromDayNumber(s), fromDayNumber(e));
      years += d.years;
      months += d.months;
      days += d.days;
      mergedDays += e - s;
    });
    months += Math.floor(days / 30);
    days %= 30;
    years += Math.floor(months / 12);
    months %= 12;

    return {
      jobDurations: durations,
      totalExperience: { years, months, days },
      totalDays: mergedDays,
      overlapDays: rawDays - mergedDays,
      invalidIds: invalid,
    };
  }, [jobs, inclusiveEnd]);

  const copyReport = () => {
    let text = `Work Experience Summary (Toolique)\n`;
    text += `----------------------------------------\n`;
    jobs.forEach((job) => {
      const endText = job.isCurrent ? 'Present' : job.endDate;
      const diff = jobDurations[job.id] || { years: 0, months: 0, days: 0 };
      text += `${job.companyName}: ${job.startDate} to ${endText} (${diff.years}y ${diff.months}m ${diff.days}d)\n`;
    });
    text += `----------------------------------------\n`;
    text += `TOTAL EXPERIENCE: ${totalExperience.years} Years, ${totalExperience.months} Months, ${totalExperience.days} Days (${totalDays} days)\n`;
    if (overlapDays > 0) text += `Overlapping periods counted once (${overlapDays} overlapping days excluded)\n`;
    text += `End date ${inclusiveEnd ? 'included' : 'excluded'} in each period\n`;
    text += `----------------------------------------`;

    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
      {/* Input panel */}
      <div className="lg:col-span-7 space-y-6">
        <label className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer">
          <input
            type="checkbox"
            checked={inclusiveEnd}
            onChange={(e) => setInclusiveEnd(e.target.checked)}
            className="rounded border-slate-300 text-teal-600 focus:ring-teal-500 w-3.5 h-3.5"
          />
          <span>Count the relieving date as a working day (inclusive end date)</span>
        </label>

        <div className="flex justify-between items-center">
          <h3 className="text-lg font-bold text-slate-800 dark:text-white">Employment Periods</h3>
          <button
            onClick={addJob}
            className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-xs font-semibold text-white shadow-sm transition"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Job</span>
          </button>
        </div>

        {jobs.map((job) => (
          <div
            key={job.id}
            className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 shadow-sm space-y-4"
          >
            <div className="flex justify-between items-center">
              <input
                type="text"
                value={job.companyName}
                onChange={(e) => updateJob(job.id, 'companyName', e.target.value)}
                className="text-base font-bold text-slate-800 dark:text-white bg-transparent border-b border-transparent hover:border-slate-300 dark:hover:border-slate-700 focus:border-teal-500 focus:outline-none pb-0.5"
                placeholder="Company / Employer Name"
              />
              {jobs.length > 1 && (
                <button
                  onClick={() => removeJob(job.id)}
                  className="p-1.5 rounded-lg border border-slate-100 dark:border-slate-800 hover:bg-rose-500/10 text-slate-400 hover:text-rose-500 transition"
                  title="Remove period"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                  Joining Date
                </label>
                <input
                  type="date"
                  value={job.startDate}
                  onChange={(e) => updateJob(job.id, 'startDate', e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-transparent text-sm text-slate-800 dark:text-white"
                />
              </div>
              <div>
                <div className="flex justify-between items-center mb-2">
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider">
                    Relieving Date
                  </label>
                  <label className="flex items-center gap-1 text-[11px] font-semibold text-teal-600 dark:text-teal-400 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={job.isCurrent}
                      onChange={(e) => updateJob(job.id, 'isCurrent', e.target.checked)}
                      className="rounded border-slate-300 text-teal-600 focus:ring-teal-500 w-3 h-3"
                    />
                    <span>Active Job</span>
                  </label>
                </div>
                <input
                  type="date"
                  value={job.endDate}
                  disabled={job.isCurrent}
                  onChange={(e) => updateJob(job.id, 'endDate', e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-transparent text-sm text-slate-800 dark:text-white disabled:opacity-40 disabled:cursor-not-allowed"
                />
              </div>
            </div>

            {invalidIds.has(job.id) && (
              <div className="text-xs font-semibold text-rose-500 pt-1">
                Relieving date must be on or after the joining date.
              </div>
            )}

            {/* Individual job result label */}
            {jobDurations[job.id] && !invalidIds.has(job.id) && (job.startDate && (job.isCurrent || job.endDate)) && (
              <div className="text-xs font-semibold text-teal-600 dark:text-teal-400 pt-1 flex items-center gap-1">
                <span>Duration:</span>
                <span>
                  {jobDurations[job.id].years}y, {jobDurations[job.id].months}m, {jobDurations[job.id].days}d
                </span>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Aggregate result panel */}
      <div className="lg:col-span-5 flex flex-col justify-between p-6 rounded-2xl bg-gradient-to-tr from-slate-900 to-slate-950 text-white shadow-xl h-fit">
        <div className="space-y-6">
          <div className="flex justify-between items-center border-b border-slate-800 pb-4">
            <div>
              <span className="text-xs font-semibold tracking-wider text-slate-400 uppercase">Cumulative Experience</span>
              <h3 className="text-xl font-bold text-slate-200 mt-1">Aggregated Value</h3>
            </div>
            <button
              onClick={copyReport}
              className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-300 transition"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy Report'}</span>
            </button>
          </div>

          <div className="space-y-5 py-4">
            <div className="flex justify-between items-center pb-3 border-b border-slate-800/40">
              <span className="text-sm text-slate-400 font-semibold">Years</span>
              <span className="text-3xl font-black text-white">{totalExperience.years}</span>
            </div>
            <div className="flex justify-between items-center pb-3 border-b border-slate-800/40">
              <span className="text-sm text-slate-400 font-semibold">Months</span>
              <span className="text-3xl font-black text-teal-400">{totalExperience.months}</span>
            </div>
            <div className="flex justify-between items-center pb-3 border-b border-slate-800/40">
              <span className="text-sm text-slate-400 font-semibold">Days</span>
              <span className="text-3xl font-black text-indigo-400">{totalExperience.days}</span>
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-r from-teal-500 to-indigo-600 p-5 rounded-2xl mt-8 flex justify-between items-center shadow-lg shadow-teal-500/10">
          <div>
            <span className="text-xs font-semibold text-teal-100 uppercase tracking-wider">Total Work Experience</span>
            <div className="text-2xl font-black text-white mt-0.5">
              {totalExperience.years} Yrs, {totalExperience.months} Mos
            </div>
          </div>
          <div className="p-3 bg-white/10 rounded-xl">
            <Briefcase className="w-6 h-6 text-white" />
          </div>
        </div>

        <p className="text-[11px] text-slate-400 mt-4 leading-relaxed">
          Total: {totalDays.toLocaleString('en-IN')} calendar days.
          {overlapDays > 0 && ` Overlapping periods are counted once (${overlapDays} overlapping days excluded).`}
          {' '}Days beyond whole months are carried over at 30 days = 1 month. "Active job" runs to today (IST).
        </p>
      </div>
    </div>
  );
}

