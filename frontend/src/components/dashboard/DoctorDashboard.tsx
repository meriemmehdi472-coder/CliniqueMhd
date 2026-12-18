import { useState } from 'react';
import type { AuthUser } from '../../types/clinic';
import { Sidebar, type SidebarLink } from './Sidebar';
import { DocumentSection } from './DocumentSection';

const appointments = [
  { time: '09:00', name: 'Sophie Bernard', reason: 'Consultation de suivi', state: 'Confirmé' },
  { time: '10:30', name: 'Thomas Petit', reason: 'Première consultation', state: 'À confirmer' },
  { time: '14:00', name: 'Nadia Laurent', reason: 'Résultats d’analyse', state: 'Confirmé' },
];

export function DoctorDashboard({ user, onLogout }: { user: AuthUser; onLogout: () => Promise<void> }) {
  const [logoutError, setLogoutError] = useState(false);
  const [activeSection, setActiveSection] = useState('accueil');
  const displayName = user.prenom ? `Dr ${user.prenom} ${user.nom || ''}`.trim() : 'Espace médecin';
  const today = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long' }).format(new Date());
  const links: SidebarLink[] = [
    { id: 'accueil', icon: 'home', label: 'Accueil' },
    { id: 'agenda', icon: 'calendar', label: 'Agenda' },
    { id: 'patients', icon: 'patients', label: 'Patients' },
    { id: 'disponibilites', icon: 'availability', label: 'Disponibilités' },
    { id: 'comptes-rendus', icon: 'document', label: 'Comptes rendus' },
    { id: 'documents', icon: 'document', label: 'Documents partagés' },
  ];

  async function logout() {
    try { await onLogout(); }
    catch { setLogoutError(true); }
  }

  function navigateToSection(section: string) {
    setActiveSection(section);
    if (section !== 'documents') document.getElementById(section)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  return <div className="min-h-screen bg-slate-50 text-slate-800 md:flex">
    <Sidebar
      active={activeSection}
      links={links}
      roleLabel="Espace médecin"
      brandIcon="🩺"
      onNavigate={navigateToSection}
      onLogout={() => { void logout(); }}
    />
    <main className="min-w-0 flex-1 p-5 sm:p-8 lg:p-10">
      {activeSection === 'documents' ? <div className="mx-auto max-w-7xl"><DocumentSection role="medecin" /></div> : <>
      <div id="accueil" className="mx-auto max-w-7xl scroll-mt-6">
        {logoutError && <div role="alert" className="fixed right-5 top-5 z-50 rounded-xl bg-red-700 px-5 py-3 text-sm font-medium text-white shadow-lg">La déconnexion a échoué. Réessayez.</div>}

        <header className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-teal-700">Accueil · Médecin</p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Bonjour, {displayName}</h1>
            <p className="mt-1 text-sm text-slate-500">Voici un aperçu de votre activité aujourd’hui.</p>
          </div>
          <div className="w-fit rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
            <p className="text-xs font-medium text-slate-500">Aujourd’hui</p><p className="mt-0.5 text-sm font-bold capitalize text-slate-900">{today}</p>
          </div>
        </header>

        <div className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Metric icon="📅" label="Rendez-vous aujourd’hui" value="8" tint="bg-cyan-50 text-cyan-700" />
          <Metric icon="👥" label="Patients suivis" value="124" tint="bg-indigo-50 text-indigo-700" />
          <Metric icon="🕓" label="En attente" value="3" tint="bg-amber-50 text-amber-700" />
          <Metric icon="📄" label="Documents à consulter" value="5" tint="bg-violet-50 text-violet-700" />
        </div>

        <div className="grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(18rem,1fr)]">
          <section id="agenda" className="scroll-mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-5 sm:px-6">
              <div><h2 className="font-bold text-slate-900">Prochains rendez-vous</h2><p className="mt-1 text-sm text-slate-500">Votre agenda du jour</p></div>
              <button type="button" className="rounded-lg bg-teal-50 px-3 py-2 text-sm font-semibold text-teal-800 transition hover:bg-teal-100">Voir l’agenda</button>
            </div>
            <div className="divide-y divide-slate-100">
              {appointments.map(appointment => <article key={appointment.time} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:px-6">
                <span className="w-16 rounded-lg bg-slate-50 px-3 py-2 text-center text-sm font-bold tabular-nums text-slate-700">{appointment.time}</span>
                <div className="min-w-0 flex-1"><p className="font-semibold text-slate-900">{appointment.name}</p><p className="mt-0.5 text-sm text-slate-500">{appointment.reason}</p></div>
                <span className={`w-fit rounded-full px-3 py-1 text-xs font-semibold ${appointment.state === 'Confirmé' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>{appointment.state}</span>
              </article>)}
            </div>
          </section>

          <aside className="space-y-6">
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <h2 className="font-bold text-slate-900">Accès rapides</h2>
              <div className="mt-4 grid gap-3">
                <QuickAction id="patients" icon="👤" label="Consulter les patients" />
                <QuickAction id="disponibilites" icon="🗓️" label="Gérer mes disponibilités" />
                <QuickAction id="comptes-rendus" icon="📋" label="Voir les comptes rendus" />
              </div>
            </section>
            <section className="rounded-2xl border border-dashed border-teal-300 bg-teal-50/70 p-5">
              <p className="text-sm font-bold text-teal-900">Aperçu temporaire</p>
              <p className="mt-1 text-sm leading-6 text-teal-800">Les chiffres, patients et rendez-vous affichés sont des exemples. Les fonctionnalités médecin seront connectées aux données réelles dans une prochaine étape.</p>
            </section>
          </aside>
        </div>
      </div>
      </>}
    </main>
  </div>;
}

function Metric({ icon, label, value, tint }: { icon: string; label: string; value: string; tint: string }) {
  return <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
    <div className="flex items-center justify-between"><p className="text-sm font-medium text-slate-500">{label}</p><span className={`grid size-10 place-items-center rounded-xl ${tint}`}>{icon}</span></div>
    <p className="mt-4 text-3xl font-bold tracking-tight text-slate-900">{value}</p>
  </article>;
}

function QuickAction({ id, icon, label }: { id?: string; icon: string; label: string }) {
  return <button id={id} type="button" className="scroll-mt-6 flex items-center gap-3 rounded-xl border border-slate-200 px-4 py-3 text-left text-sm font-semibold text-slate-700 transition hover:border-teal-200 hover:bg-teal-50">
    <span className="text-lg">{icon}</span>{label}<span className="ml-auto text-slate-400">→</span>
  </button>;
}
