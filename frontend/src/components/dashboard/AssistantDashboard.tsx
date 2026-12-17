import { useCallback, useEffect, useState } from 'react';
import type { AuthUser, Doctor } from '../../types/clinic';
import {
  cancelStaffAppointment, confirmStaffAppointment, createClinicPatient, createStaffAppointment,
  fetchClinicPatients, fetchStaffAppointments, fetchStaffDoctors,
  type ClinicPatient, type NewPatientInput, type NewStaffAppointmentInput, type StaffAppointment,
} from '../../lib/assistantApi';
import { AssistantAppointmentsSection } from './AssistantAppointmentsSection';
import { AssistantPatientsSection } from './AssistantPatientsSection';
import { Sidebar, type SidebarLink } from './Sidebar';

type AssistantPage = 'accueil' | 'patients' | 'planning';

export function AssistantDashboard({ user, onLogout }: { user: AuthUser; onLogout: () => Promise<void> }) {
  const [logoutError, setLogoutError] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState<AssistantPage>('accueil');
  const [patients, setPatients] = useState<ClinicPatient[]>([]);
  const [appointments, setAppointments] = useState<StaffAppointment[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [doctorsLoading, setDoctorsLoading] = useState(false);
  const [doctorsLoaded, setDoctorsLoaded] = useState(false);
  const [doctorsError, setDoctorsError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const displayName = user.prenom ? `${user.prenom} ${user.nom || ''}`.trim() : 'Espace assistant';
  const today = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long' }).format(new Date());
  const links: SidebarLink[] = [
    { id: 'accueil', icon: 'home', label: 'Accueil' },
    { id: 'patients', icon: 'patients', label: 'Patients' },
    { id: 'planning', icon: 'calendar', label: 'Rendez-vous' },
  ];

  const loadData = useCallback(async () => {
    setLoadError(null);
    try {
      const [nextPatients, nextAppointments] = await Promise.all([
        fetchClinicPatients(), fetchStaffAppointments(),
      ]);
      setPatients(nextPatients);
      setAppointments(nextAppointments);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : 'Impossible de charger les données du secrétariat.');
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { void loadData(); }, [loadData]);

  useEffect(() => {
    if (activeSection !== 'planning' || doctorsLoaded || doctorsLoading || doctorsError) return;
    setDoctorsLoading(true);
    setDoctorsError(null);
    void fetchStaffDoctors()
      .then(setDoctors)
      .then(() => setDoctorsLoaded(true))
      .catch(error => setDoctorsError(error instanceof Error ? error.message : 'Impossible de charger la liste des médecins.'))
      .finally(() => setDoctorsLoading(false));
  }, [activeSection, doctorsLoaded, doctorsLoading, doctorsError]);

  async function logout() {
    try { await onLogout(); }
    catch { setLogoutError(true); }
  }

  async function addPatient(input: NewPatientInput) {
    const patient = await createClinicPatient(input);
    setPatients(previous => [patient, ...previous]);
  }

  async function addAppointment(input: NewStaffAppointmentInput) {
    const appointment = await createStaffAppointment(input);
    setAppointments(previous => [appointment, ...previous]);
  }

  async function confirmAppointment(id: number) {
    const appointment = await confirmStaffAppointment(id);
    if (appointment) setAppointments(previous => previous.map(item => item.id === id ? appointment : item));
  }

  async function cancelAppointment(appointment: StaffAppointment) {
    await cancelStaffAppointment(appointment.id);
    setAppointments(previous => previous.map(item => item.id === appointment.id ? { ...item, status: 'Annulé' } : item));
  }

  const pendingCount = appointments.filter(item => item.status === 'En attente').length;

  return <div className="min-h-screen bg-slate-50 text-slate-800 md:flex">
    <Sidebar active={activeSection} links={links} roleLabel="Espace secrétariat" brandIcon="📋"
      onNavigate={section => setActiveSection(section as AssistantPage)} onLogout={() => { void logout(); }} />
    <main className="min-w-0 flex-1 p-5 sm:p-8 lg:p-10">
      {logoutError && <div role="alert" className="fixed right-5 top-5 z-50 rounded-xl bg-red-700 px-5 py-3 text-sm font-medium text-white shadow-lg">La déconnexion a échoué. Réessayez.</div>}
      {loadError && <div role="alert" className="mx-auto mb-5 max-w-7xl rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{loadError} <button type="button" className="ml-2 font-semibold underline" onClick={() => { setLoading(true); void loadData(); }}>Réessayer</button></div>}
      {loading && <p className="mx-auto max-w-7xl py-10 text-center text-sm text-slate-500">Chargement de l’espace secrétariat…</p>}
      {!loading && activeSection === 'accueil' && <AssistantHome name={displayName} today={today} patientCount={patients.length} appointmentCount={appointments.length} pendingCount={pendingCount} onNavigate={setActiveSection} />}
      {!loading && activeSection === 'patients' && <AssistantPatientsSection patients={patients} onCreate={addPatient} />}
      {!loading && activeSection === 'planning' && <>
        {doctorsError && <div role="alert" className="mx-auto mb-5 max-w-7xl rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{doctorsError} <button type="button" className="ml-2 font-semibold underline" onClick={() => setDoctorsError(null)}>Réessayer</button></div>}
        <AssistantAppointmentsSection appointments={appointments} patients={patients} doctors={doctorsLoading ? [] : doctors} onCreate={addAppointment} onConfirm={confirmAppointment} onCancel={cancelAppointment} />
      </>}
    </main>
  </div>;
}

function AssistantHome({ name, today, patientCount, appointmentCount, pendingCount, onNavigate }: {
  name: string; today: string; patientCount: number; appointmentCount: number; pendingCount: number;
  onNavigate: (section: AssistantPage) => void;
}) {
  return <div id="accueil" className="mx-auto max-w-7xl">
    <header className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="text-xs font-bold uppercase tracking-[0.14em] text-amber-700">Accueil · Secrétariat</p><h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Bonjour, {name}</h1><p className="mt-1 text-sm text-slate-500">Gérez les dossiers patients et le planning de la clinique.</p></div><div className="w-fit rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm"><p className="text-xs font-medium text-slate-500">Aujourd’hui</p><p className="mt-0.5 text-sm font-bold capitalize text-slate-900">{today}</p></div></header>
    <div className="mb-8 grid gap-4 sm:grid-cols-3"><Metric icon="♙" label="Patients" value={String(patientCount)} tint="bg-indigo-50 text-indigo-700" /><Metric icon="▦" label="Rendez-vous" value={String(appointmentCount)} tint="bg-sky-50 text-sky-700" /><Metric icon="◷" label="À valider" value={String(pendingCount)} tint="bg-amber-50 text-amber-800" /></div>
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"><h2 className="font-bold text-slate-900">Actions rapides</h2><div className="mt-4 grid gap-3 sm:grid-cols-2"><button type="button" onClick={() => onNavigate('patients')} className="flex items-center gap-4 rounded-xl border border-slate-200 p-4 text-left transition hover:border-indigo-200 hover:bg-indigo-50"><span className="grid size-11 place-items-center rounded-xl bg-indigo-50 text-indigo-700"><LineIcon name="patients" /></span><span><strong className="block text-sm text-slate-900">Créer un dossier patient</strong><span className="mt-1 block text-xs text-slate-500">Ajouter ses coordonnées et son accès</span></span><span className="ml-auto text-slate-400">→</span></button><button type="button" onClick={() => onNavigate('planning')} className="flex items-center gap-4 rounded-xl border border-slate-200 p-4 text-left transition hover:border-sky-200 hover:bg-sky-50"><span className="grid size-11 place-items-center rounded-xl bg-sky-50 text-sky-700"><LineIcon name="calendar" /></span><span><strong className="block text-sm text-slate-900">Gérer les rendez-vous</strong><span className="mt-1 block text-xs text-slate-500">Créer, valider ou annuler un rendez-vous</span></span><span className="ml-auto text-slate-400">→</span></button></div></section>
  </div>;
}

function Metric({ icon, label, value, tint }: { icon: string; label: string; value: string; tint: string }) {
  return <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-center justify-between"><p className="text-sm font-medium text-slate-500">{label}</p><span className={`grid size-10 place-items-center rounded-xl text-lg ${tint}`}>{icon}</span></div><p className="mt-4 text-3xl font-bold tracking-tight text-slate-900">{value}</p></article>;
}

function LineIcon({ name }: { name: 'patients' | 'calendar' }) {
  return <svg viewBox="0 0 24 24" fill="none" className="size-5" aria-hidden="true" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{name === 'patients' ? <><circle cx="9" cy="8" r="3.5" /><path d="M2.8 20a6.2 6.2 0 0 1 12.4 0M16 5.2a3.3 3.3 0 0 1 0 6.4M17 14a5.2 5.2 0 0 1 4.2 5.1" /></> : <><rect x="3.5" y="5" width="17" height="16" rx="2.5" /><path d="M7.5 3.5v3M16.5 3.5v3M3.5 9.5h17M8 13h.01M12 13h.01M16 13h.01" /></>}</svg>;
}
