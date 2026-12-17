import { useMemo, useState } from 'react';
import type { Doctor } from '../../types/clinic';
import type { ClinicPatient, NewStaffAppointmentInput, StaffAppointment } from '../../lib/assistantApi';
import { Field, PrimaryButton } from './AppointmentSection';

export function AssistantAppointmentsSection({ appointments, patients, doctors, onCreate, onConfirm, onCancel }: {
  appointments: StaffAppointment[];
  patients: ClinicPatient[];
  doctors: Doctor[];
  onCreate: (input: NewStaffAppointmentInput) => Promise<void>;
  onConfirm: (id: number) => Promise<void>;
  onCancel: (appointment: StaffAppointment) => Promise<void>;
}) {
  const [patientId, setPatientId] = useState('');
  const [doctorId, setDoctorId] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [reason, setReason] = useState('');
  const [busyId, setBusyId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const sortedAppointments = useMemo(() => [...appointments].sort((a, b) => `${b.date}T${b.time}`.localeCompare(`${a.date}T${a.time}`)), [appointments]);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await onCreate({ patientId: Number(patientId), doctorId: Number(doctorId), date, time, reason });
      setDate(''); setTime(''); setReason('');
    } catch (reasonError) {
      setError(reasonError instanceof Error ? reasonError.message : 'Le rendez-vous n’a pas pu être créé.');
    } finally { setSaving(false); }
  }

  async function confirm(id: number) {
    setBusyId(id); setError(null);
    try { await onConfirm(id); }
    catch (reasonError) { setError(reasonError instanceof Error ? reasonError.message : 'Validation impossible.'); }
    finally { setBusyId(null); }
  }

  async function cancel(appointment: StaffAppointment) {
    if (!window.confirm(`Annuler le rendez-vous de ${appointment.patient} le ${formatDate(appointment.date)} à ${appointment.time} ?`)) return;
    setBusyId(appointment.id); setError(null);
    try { await onCancel(appointment); }
    catch (reasonError) { setError(reasonError instanceof Error ? reasonError.message : 'Annulation impossible.'); }
    finally { setBusyId(null); }
  }

  return <div className="mx-auto max-w-7xl space-y-6">
    <header><p className="text-xs font-bold uppercase tracking-[0.14em] text-amber-700">Secrétariat · Agenda</p><h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Rendez-vous</h1><p className="mt-1 text-sm text-slate-500">Créez des rendez-vous et traitez les demandes reçues.</p></header>
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <h2 className="font-bold text-slate-900">Nouveau rendez-vous</h2>
      {patients.length === 0 && <p className="mt-3 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">Créez d’abord un dossier patient pour pouvoir planifier un rendez-vous.</p>}
      {error && <p role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}
      <form onSubmit={event => void submit(event)} className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <Field label="Patient"><select value={patientId} onChange={event => setPatientId(event.target.value)} required disabled={!patients.length}><option value="">Sélectionner</option>{patients.map(patient => <option key={patient.id} value={patient.id}>{patient.prenom} {patient.nom}</option>)}</select></Field>
        <Field label="Médecin"><select value={doctorId} onChange={event => setDoctorId(event.target.value)} required disabled={!doctors.length}><option value="">Sélectionner</option>{doctors.map(doctor => <option key={doctor.id} value={doctor.id}>{doctor.name}</option>)}</select></Field>
        <Field label="Date"><input type="date" min={localDateValue()} value={date} onChange={event => setDate(event.target.value)} required /></Field>
        <Field label="Heure"><input type="time" value={time} onChange={event => setTime(event.target.value)} required /></Field>
        <Field label="Motif"><input value={reason} onChange={event => setReason(event.target.value)} maxLength={255} placeholder="Facultatif" /></Field>
        <div className="sm:col-span-2 xl:col-span-5"><PrimaryButton disabled={saving || !patients.length || !doctors.length}>{saving ? 'Création…' : 'Créer le rendez-vous'}</PrimaryButton></div>
      </form>
    </section>

    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center justify-between border-b border-slate-100 px-5 py-5 sm:px-6"><div><h2 className="font-bold text-slate-900">Demandes et rendez-vous reçus</h2><p className="mt-1 text-sm text-slate-500">{appointments.length} rendez-vous</p></div><span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800">{appointments.filter(item => item.status === 'En attente').length} en attente</span></div>
      {sortedAppointments.length === 0 ? <p className="py-12 text-center text-sm text-slate-500">Aucun rendez-vous pour le moment.</p> : <div className="divide-y divide-slate-100">
        {sortedAppointments.map(appointment => {
          const canceled = appointment.status.toLocaleLowerCase('fr') === 'annulé';
          const pending = appointment.status.toLocaleLowerCase('fr') === 'en attente';
          return <article key={appointment.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:px-6">
            <div className="w-24 shrink-0 rounded-xl bg-slate-50 px-3 py-2 text-center"><p className="text-xs font-medium text-slate-500">{formatDate(appointment.date)}</p><p className="mt-0.5 font-bold tabular-nums text-slate-800">{appointment.time}</p></div>
            <div className="min-w-0 flex-1"><p className="font-semibold text-slate-900">{appointment.patient}</p><p className="mt-0.5 text-sm text-slate-500">{appointment.doctor}{appointment.specialty ? ` · ${appointment.specialty}` : ''}{appointment.reason ? ` · ${appointment.reason}` : ''}</p></div>
            <span className={`w-fit rounded-full px-3 py-1 text-xs font-semibold ${canceled ? 'bg-slate-100 text-slate-500' : pending ? 'bg-amber-50 text-amber-800' : 'bg-emerald-50 text-emerald-700'}`}>{appointment.status}</span>
            {!canceled && <div className="flex gap-2">{pending && <button type="button" disabled={busyId === appointment.id} onClick={() => void confirm(appointment.id)} className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50">Valider</button>}<button type="button" disabled={busyId === appointment.id} onClick={() => void cancel(appointment)} className="rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-50 disabled:opacity-50">Annuler</button></div>}
          </article>;
        })}
      </div>}
    </section>
  </div>;
}

function formatDate(value: string) {
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' }).format(date);
}

function localDateValue() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
