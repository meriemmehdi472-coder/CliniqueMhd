import { useState } from 'react';

export type SidebarIconName = 'home' | 'calendar' | 'document' | 'medical' | 'settings' | 'tasks' | 'patients' | 'availability' | 'logout';
export type SidebarLink = { id: string; icon: SidebarIconName; label: string };

const patientLinks: SidebarLink[] = [
  { id: 'accueil', icon: 'home', label: 'Accueil' },
  { id: 'rdv', icon: 'calendar', label: 'Mes rendez-vous' },
  { id: 'document', icon: 'document', label: 'Envoyer un document' },
  { id: 'dossier', icon: 'medical', label: 'Mon dossier médical' },
  { id: 'parametres', icon: 'settings', label: 'Paramètres & Profil' },
];

export function Sidebar({ active, onNavigate, onLogout, roleLabel = 'Espace patient', brandIcon = '🩺', links }: {
  active: string;
  onNavigate?: (section: string) => void;
  onLogout: () => void;
  roleLabel?: string;
  brandIcon?: string;
  links?: SidebarLink[];
}) {
  const [expanded, setExpanded] = useState(false);
  const navigation = links ?? patientLinks;

  function navigate(section: string) {
    onNavigate?.(section);
  }

  function linkClass(current: boolean, labelsVisible: boolean) {
    return `flex shrink-0 items-center rounded-xl text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 ${labelsVisible ? 'gap-3 px-3.5 py-3' : 'justify-center px-0 py-3'} ${current ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'}`;
  }

  return <>
    <aside className={`sticky top-0 z-30 hidden h-screen shrink-0 flex-col border-r border-slate-200 bg-white p-3 transition-[width] duration-200 md:flex ${expanded ? 'w-64' : 'w-[4.5rem]'}`}>
      <header className={`mb-7 flex min-h-12 items-center ${expanded ? 'justify-between gap-2' : 'justify-center'}`}>
        <div className={`flex min-w-0 items-center ${expanded ? 'gap-3' : 'justify-center'}`}>
          <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-xl bg-indigo-50 text-xl">{brandIcon}</span>
          {expanded && <div className="min-w-0">
            <p className="truncate text-base font-bold tracking-tight text-slate-900">Clinique<span className="text-indigo-600">Mhd</span></p>
            <p className="truncate text-[11px] font-medium text-slate-500">{roleLabel}</p>
          </div>}
        </div>
        <button type="button" aria-label={expanded ? 'Réduire la barre latérale' : 'Développer la barre latérale'} aria-expanded={expanded} onClick={() => setExpanded(value => !value)} className={`grid size-8 shrink-0 place-items-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${expanded ? '' : 'absolute right-1 top-4 translate-x-1/2 border border-slate-200 bg-white shadow-sm'}`}>
          <Chevron direction={expanded ? 'left' : 'right'} />
        </button>
      </header>

      <nav className="flex flex-1 flex-col gap-1.5" aria-label="Navigation principale">
        {navigation.map(link => {
          const current = active === link.id;
          const content = <><SidebarIcon name={link.icon} className="size-5 shrink-0" />{expanded && <span className="truncate">{link.label}</span>}</>;
          return onNavigate
            ? <button key={link.id} type="button" title={!expanded ? link.label : undefined} aria-label={link.label} aria-current={current ? 'page' : undefined} onClick={() => navigate(link.id)} className={linkClass(current, expanded)}>{content}</button>
            : <div key={link.id} title={!expanded ? link.label : undefined} aria-label={link.label} aria-current={current ? 'page' : undefined} className={linkClass(current, expanded)}>{content}</div>;
        })}
      </nav>

      <button type="button" title={!expanded ? 'Se déconnecter' : undefined} aria-label="Se déconnecter" onClick={onLogout} className={`${linkClass(false, expanded)} mt-3 w-full`}>
        <SidebarIcon name="logout" className="size-5 shrink-0" />
        {expanded && <span>Se déconnecter</span>}
      </button>
    </aside>

    <aside className="w-full shrink-0 border-b border-slate-200 bg-white p-3 md:hidden">
      <header className="mb-3 flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-lg bg-indigo-50 text-lg">{brandIcon}</span>
          <div className="min-w-0"><p className="truncate text-sm font-bold text-slate-900">Clinique<span className="text-indigo-600">Mhd</span></p><p className="truncate text-[10px] font-medium text-slate-500">{roleLabel}</p></div>
        </div>
        <button type="button" aria-label={expanded ? 'Réduire les libellés' : 'Afficher les libellés'} aria-expanded={expanded} onClick={() => setExpanded(value => !value)} className="grid size-9 shrink-0 place-items-center rounded-lg text-slate-500 transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500">
          <Chevron direction={expanded ? 'left' : 'right'} />
        </button>
      </header>
      <nav className="flex gap-1.5 overflow-x-auto" aria-label="Navigation principale">
        {navigation.map(link => {
          const current = active === link.id;
          const content = <><SidebarIcon name={link.icon} className="size-5 shrink-0" />{expanded && <span className="whitespace-nowrap">{link.label}</span>}</>;
          return onNavigate
            ? <button key={link.id} type="button" title={!expanded ? link.label : undefined} aria-label={link.label} aria-current={current ? 'page' : undefined} onClick={() => navigate(link.id)} className={linkClass(current, expanded)}>{content}</button>
            : <div key={link.id} title={!expanded ? link.label : undefined} aria-label={link.label} aria-current={current ? 'page' : undefined} className={linkClass(current, expanded)}>{content}</div>;
        })}
        <button type="button" aria-label="Se déconnecter" title="Se déconnecter" onClick={onLogout} className={linkClass(false, false)}>
          <SidebarIcon name="logout" className="size-5" />
        </button>
      </nav>
    </aside>
  </>;
}

function SidebarIcon({ name, className }: { name: SidebarIconName; className: string }) {
  return <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
    {name === 'home' && <><path d="m3.5 10 8.5-6.5 8.5 6.5" /><path d="M5.5 9v11h13V9M9.5 20v-6h5v6" /></>}
    {name === 'calendar' && <><rect x="3.5" y="5" width="17" height="16" rx="2.5" /><path d="M7.5 3.5v3M16.5 3.5v3M3.5 9.5h17M8 13h.01M12 13h.01M16 13h.01M8 16.5h.01M12 16.5h.01" /></>}
    {name === 'document' && <><path d="M6 3.5h8l4.5 4.5v12.5H6z" /><path d="M14 3.5V8h4.5M9 12h6M9 15.5h6" /></>}
    {name === 'medical' && <><path d="M5 4h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z" /><path d="M12 8v8M8 12h8" /></>}
    {name === 'settings' && <><circle cx="12" cy="12" r="3" /><path d="m19.4 15 .1.1 1.2.9-1.2 2.1-1.5-.6a7.8 7.8 0 0 1-1.5.9l-.2 1.6h-2.5l-.3-1.6a7.8 7.8 0 0 1-1.6-.7l-1.4.7-1.3-2.1 1.2-1.1a7.7 7.7 0 0 1-.1-1.8l-1.2-1 1.2-2.2 1.5.6a7.8 7.8 0 0 1 1.5-.8l.2-1.6h2.5l.3 1.6a7.8 7.8 0 0 1 1.6.7l1.4-.7 1.3 2.1-1.2 1.1a7.7 7.7 0 0 1 0 1.8Z" transform="translate(-1 -1)" /></>}
    {name === 'tasks' && <><path d="M9 6h11M9 12h11M9 18h11" /><path d="m3.5 6 .8.8 1.5-1.6M3.5 12l.8.8 1.5-1.6M3.5 18l.8.8 1.5-1.6" /></>}
    {name === 'patients' && <><circle cx="9" cy="8" r="3.5" /><path d="M2.8 20a6.2 6.2 0 0 1 12.4 0M16 5.2a3.3 3.3 0 0 1 0 6.4M17 14a5.2 5.2 0 0 1 4.2 5.1" /></>}
    {name === 'availability' && <><circle cx="12" cy="12" r="8.5" /><path d="M12 7v5l3.5 2" /><path d="M8 2.8 6 4.5M16 2.8 18 4.5" /></>}
    {name === 'logout' && <><path d="M10 4H5.5A1.5 1.5 0 0 0 4 5.5v13A1.5 1.5 0 0 0 5.5 20H10" /><path d="M14 16l4-4-4-4M18 12H9" /></>}
  </svg>;
}

function Chevron({ direction }: { direction: 'left' | 'right' }) {
  return <svg viewBox="0 0 20 20" fill="none" className="size-4" aria-hidden="true">
    <path d={direction === 'left' ? 'm12 4-6 6 6 6' : 'm8 4 6 6-6 6'} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>;
}
