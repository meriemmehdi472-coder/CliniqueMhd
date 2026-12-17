import { useMemo, useState } from 'react';
import type { ClinicPatient, NewPatientInput } from '../../lib/assistantApi';
import { Field, PrimaryButton } from './AppointmentSection';

const emptyPatient: NewPatientInput = {
  nom: '', prenom: '', email: '', password: '', telephone: '',
  date_naissance: '', adresse: '', sexe: '',
};

export function AssistantPatientsSection({ patients, onCreate }: {
  patients: ClinicPatient[];
  onCreate: (input: NewPatientInput) => Promise<void>;
}) {
  const [form, setForm] = useState(emptyPatient);
  const [query, setQuery] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const visiblePatients = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase('fr');
    return patients.filter(patient => `${patient.prenom} ${patient.nom} ${patient.email}`.toLocaleLowerCase('fr').includes(needle));
  }, [patients, query]);

  function change(field: keyof NewPatientInput, value: string) {
    setForm(previous => ({ ...previous, [field]: value }));
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await onCreate(form);
      setForm(emptyPatient);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Le patient n’a pas pu être créé.');
    } finally {
      setSaving(false);
    }
  }

  return <div className="mx-auto max-w-7xl space-y-6">
    <header><p className="text-xs font-bold uppercase tracking-[0.14em] text-amber-700">Secrétariat · Dossiers</p><h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Patients</h1><p className="mt-1 text-sm text-slate-500">Créez un accès patient et initialisez son dossier administratif.</p></header>
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(20rem,0.8fr)_minmax(0,1.2fr)]">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <h2 className="font-bold text-slate-900">Nouveau patient</h2>
        <p className="mt-1 text-sm text-slate-500">La création génère le compte et le profil patient en une opération.</p>
        {error && <p role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}
        <form onSubmit={event => void submit(event)} className="mt-5 grid gap-4 sm:grid-cols-2">
          <Field label="Prénom"><input value={form.prenom} onChange={event => change('prenom', event.target.value)} autoComplete="given-name" required /></Field>
          <Field label="Nom"><input value={form.nom} onChange={event => change('nom', event.target.value)} autoComplete="family-name" required /></Field>
          <Field label="E-mail"><input type="email" value={form.email} onChange={event => change('email', event.target.value)} autoComplete="email" required /></Field>
          <Field label="Téléphone"><input type="tel" value={form.telephone} onChange={event => change('telephone', event.target.value)} autoComplete="tel" /></Field>
          <Field label="Mot de passe provisoire"><input type="password" value={form.password} onChange={event => change('password', event.target.value)} autoComplete="new-password" minLength={12} required /></Field>
          <Field label="Date de naissance"><input type="date" value={form.date_naissance} onChange={event => change('date_naissance', event.target.value)} /></Field>
          <Field label="Sexe"><select value={form.sexe} onChange={event => change('sexe', event.target.value)}><option value="">Non renseigné</option><option value="Femme">Femme</option><option value="Homme">Homme</option><option value="Autre">Autre</option></select></Field>
          <Field label="Adresse"><input value={form.adresse} onChange={event => change('adresse', event.target.value)} autoComplete="street-address" /></Field>
          <div className="rounded-xl bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-900 sm:col-span-2">Transmettez le mot de passe provisoire au patient par un canal sécurisé. Ne le partagez pas par e-mail non chiffré.</div>
          <div className="sm:col-span-2"><PrimaryButton disabled={saving}>{saving ? 'Création…' : 'Créer le patient et son dossier'}</PrimaryButton></div>
        </form>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div><h2 className="font-bold text-slate-900">Dossiers patients</h2><p className="mt-1 text-sm text-slate-500">{patients.length} patient{patients.length > 1 ? 's' : ''}</p></div>
          <label className="text-sm font-medium text-slate-600">Rechercher<input className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 font-normal text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100" value={query} onChange={event => setQuery(event.target.value)} placeholder="Nom ou e-mail" /></label>
        </div>
        <div className="mt-4 divide-y divide-slate-100">
          {visiblePatients.map(patient => <article key={patient.id} className="flex items-center gap-3 py-4">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-indigo-50 text-sm font-bold text-indigo-700">{patient.prenom[0]}{patient.nom[0]}</span>
            <div className="min-w-0 flex-1"><p className="truncate font-semibold text-slate-900">{patient.prenom} {patient.nom}</p><p className="truncate text-sm text-slate-500">{patient.email}</p></div>
            <span className="hidden text-xs text-slate-500 sm:block">Dossier initialisé</span>
          </article>)}
          {visiblePatients.length === 0 && <p className="py-10 text-center text-sm text-slate-500">{patients.length ? 'Aucun patient ne correspond.' : 'Aucun dossier patient pour le moment.'}</p>}
        </div>
      </section>
    </div>
  </div>;
}
