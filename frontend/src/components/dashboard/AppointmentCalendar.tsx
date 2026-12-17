import { useState } from 'react';
import type { Appointment } from '../../types/clinic';

const weekDays = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];
const fullWeekDays = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];

export function AppointmentCalendar({ appointments, loading }: {
  appointments: Appointment[];
  loading: boolean;
}) {
  const [month, setMonth] = useState(() => startOfMonth(new Date()));
  const [selectedDate, setSelectedDate] = useState(() => dateKey(new Date()));
  const year = month.getFullYear();
  const monthIndex = month.getMonth();
  const offset = new Date(year, monthIndex, 1).getDay();
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const cellCount = Math.ceil((offset + daysInMonth) / 7) * 7;
  const days = Array.from({ length: cellCount }, (_, index) => new Date(year, monthIndex, index - offset + 1));
  const selectedAppointments = appointments
    .filter(item => item.date.slice(0, 10) === selectedDate)
    .sort((a, b) => a.time.localeCompare(b.time));
  const monthLabel = new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric' }).format(month);
  const selectedDateValue = dateFromKey(selectedDate);
  const selectedLabel = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'full' }).format(selectedDateValue);

  function moveMonth(amount: number) {
    const nextMonth = new Date(year, monthIndex + amount, 1);
    setMonth(nextMonth);
    setSelectedDate(dateKey(nextMonth));
  }

  function goToToday() {
    const today = new Date();
    setMonth(startOfMonth(today));
    setSelectedDate(dateKey(today));
  }

  return <section aria-labelledby="appointments-calendar-title" className="mb-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
      <div>
        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">Calendrier des rendez-vous</p>
        <h2 id="appointments-calendar-title" aria-live="polite" className="mt-0.5 text-base font-semibold capitalize tracking-tight text-slate-900">{monthLabel}</h2>
      </div>
      <div className="flex items-center gap-2">
        <button type="button" onClick={goToToday} className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-50">Aujourd’hui</button>
        <div className="flex items-center gap-0.5">
          <button type="button" aria-label="Mois précédent" onClick={() => moveMonth(-1)} className="grid size-8 place-items-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"><Chevron direction="left" /></button>
          <button type="button" aria-label="Mois suivant" onClick={() => moveMonth(1)} className="grid size-8 place-items-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"><Chevron direction="right" /></button>
        </div>
      </div>
    </header>

    <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(17rem,0.8fr)]">
      <div className="p-4 sm:p-6">
        <div className="grid grid-cols-7 gap-0.5 sm:gap-1" role="group" aria-label={`Calendrier ${monthLabel}`}>
          {weekDays.map((day, index) => <div key={`${day}-${index}`} className="pb-2 text-center text-[10px] font-medium text-slate-500 sm:pb-2.5 sm:text-xs">
            <span aria-hidden="true">{day}</span><span className="sr-only">{fullWeekDays[index]}</span>
          </div>)}
          {days.map(date => {
            const key = dateKey(date);
            const dayAppointments = appointments.filter(item => item.date.slice(0, 10) === key);
            const inMonth = date.getMonth() === monthIndex;
            const selected = key === selectedDate;
            const today = key === dateKey(new Date());
            const futureCount = dayAppointments.filter(isUpcoming).length;
            const previousCount = dayAppointments.length - futureCount;
            const dayLabel = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'full' }).format(date);
            const accessibleLabel = dayAppointments.length
              ? `${dayLabel}, ${dayAppointments.length} rendez-vous`
              : dayLabel;

            return <button
              key={key}
              type="button"
              aria-label={accessibleLabel}
              aria-pressed={selected}
              onClick={() => setSelectedDate(key)}
              className={`group relative flex h-9 flex-col items-center justify-center rounded-md border border-transparent text-center transition-colors sm:h-10 sm:rounded-lg ${selected ? 'bg-indigo-600 text-white shadow-sm' : today ? 'bg-indigo-50 text-indigo-700' : inMonth ? 'text-slate-800 hover:bg-slate-100' : 'text-slate-300 hover:bg-slate-50'}`}
            >
              <span className="text-xs font-medium tabular-nums sm:text-sm">{date.getDate()}</span>
              {dayAppointments.length > 0 && <span aria-hidden="true" className="absolute bottom-1 flex items-center gap-0.5">
                {futureCount > 0 && <span className={`size-1 rounded-full ${selected ? 'bg-white' : 'bg-indigo-500'}`} />}
                {previousCount > 0 && <span className={`size-1 rounded-full ${selected ? 'bg-white/50' : 'bg-slate-400'}`} />}
              </span>}
            </button>;
          })}
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-slate-100 pt-3 text-[10px] font-medium text-slate-500 sm:text-xs">
          <span className="flex items-center gap-2"><span className="size-2 rounded-full bg-indigo-500" />À venir</span>
          <span className="flex items-center gap-2"><span className="size-2 rounded-full bg-slate-300" />Passés ou annulés</span>
        </div>
      </div>

      <aside aria-labelledby="selected-day-title" className="border-t border-slate-100 bg-slate-50/70 p-4 sm:p-5 lg:border-l lg:border-t-0">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-indigo-600">Agenda du jour</p>
            <h3 id="selected-day-title" className="mt-1 text-lg font-bold capitalize leading-snug tracking-tight text-slate-950">{selectedLabel}</h3>
          </div>
          {!loading && <span className="shrink-0 rounded-full bg-white px-3 py-1.5 text-xs font-bold tabular-nums text-slate-600 ring-1 ring-slate-200/80">{selectedAppointments.length} RDV</span>}
        </div>

        {loading ? <p className="rounded-2xl bg-white px-4 py-6 text-center text-sm text-slate-500 ring-1 ring-slate-100">Chargement de l’agenda…</p>
          : selectedAppointments.length === 0 ? <div className="rounded-2xl bg-white px-4 py-8 text-center ring-1 ring-slate-100">
            <span aria-hidden="true" className="mx-auto grid size-10 place-items-center rounded-xl bg-indigo-50 text-indigo-500"><CalendarIcon className="size-5" /></span>
            <p className="mt-3 text-sm font-semibold text-slate-700">Journée libre</p>
            <p className="mt-1 text-xs leading-5 text-slate-500">Aucun rendez-vous prévu à cette date.</p>
          </div> : <ul className="space-y-2.5">
            {selectedAppointments.map(appointment => <li key={appointment.id} className="flex gap-3 rounded-2xl bg-white p-3.5 ring-1 ring-slate-100 sm:p-4">
              <span className="w-14 shrink-0 pt-0.5 text-center text-sm font-extrabold tabular-nums tracking-tight text-indigo-700">{appointment.time}</span>
              <span aria-hidden="true" className="w-1 shrink-0 self-stretch rounded-full bg-gradient-to-b from-indigo-400 to-violet-200" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-slate-900">{appointment.doctor}</p>
                {appointment.specialty && <p className="mt-0.5 truncate text-xs text-slate-500">{appointment.specialty}</p>}
                {appointment.reason && <p className="mt-2 line-clamp-2 text-xs leading-5 text-slate-600">{appointment.reason}</p>}
                <span className={`mt-2 inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold ${statusTone(appointment.status)}`}>{appointment.status}</span>
              </div>
            </li>)}
          </ul>}
      </aside>
    </div>
  </section>;
}

function isUpcoming(appointment: Appointment) {
  return appointment.status.toLowerCase() !== 'annulé'
    && new Date(`${appointment.date.slice(0, 10)}T${appointment.time}`) >= new Date();
}

function statusTone(status: string) {
  const normalized = status.toLowerCase();
  if (normalized === 'annulé' || normalized === 'terminé') return 'bg-slate-100 text-slate-600';
  if (normalized === 'en attente') return 'bg-amber-50 text-amber-700';
  return 'bg-emerald-50 text-emerald-700';
}

function startOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function dateKey(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

function dateFromKey(key: string) {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(year, month - 1, day);
}

function CalendarIcon({ className }: { className: string }) {
  return <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <rect x="3.5" y="5" width="17" height="15.5" rx="3" stroke="currentColor" strokeWidth="1.7" />
    <path d="M7.5 3.5v3M16.5 3.5v3M3.5 9.5h17M8 13h.01M12 13h.01M16 13h.01M8 16.5h.01M12 16.5h.01" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
  </svg>;
}

function Chevron({ direction }: { direction: 'left' | 'right' }) {
  return <svg viewBox="0 0 20 20" fill="none" className="size-4" aria-hidden="true">
    <path d={direction === 'left' ? 'm12 4-6 6 6 6' : 'm8 4 6 6-6 6'} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>;
}
