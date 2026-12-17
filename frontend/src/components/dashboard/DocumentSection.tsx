import { useCallback, useEffect, useState } from 'react';
import { downloadSharedDocument, fetchDocumentRecipients, fetchSharedDocuments, shareDocument, type DocumentRecipient, type SharedDocument } from '../../lib/documentsApi';
import { Field, PrimaryButton } from './AppointmentSection';
import { PageHeading } from './HomeSection';

export function DocumentSection({ role, onBack }: { role: 'patient' | 'medecin'; onBack?: () => void }) {
  const [documents, setDocuments] = useState<SharedDocument[]>([]);
  const [recipients, setRecipients] = useState<DocumentRecipient[]>([]);
  const [title, setTitle] = useState('');
  const [type, setType] = useState('Compte-rendu');
  const [recipientId, setRecipientId] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyDocument, setBusyDocument] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const recipientLabel = role === 'patient' ? 'Médecin destinataire' : 'Patient destinataire';

  const load = useCallback(async () => {
    setError(null);
    try {
      const [nextDocuments, nextRecipients] = await Promise.all([
        fetchSharedDocuments(), fetchDocumentRecipients(role),
      ]);
      setDocuments(nextDocuments);
      setRecipients(nextRecipients);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Impossible de charger les documents.');
    } finally { setLoading(false); }
  }, [role]);

  useEffect(() => { void load(); }, [load]);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file || !recipientId) return;
    setSaving(true); setError(null);
    try {
      const created = await shareDocument({ file, title: title.trim(), type, recipientId: Number(recipientId), role });
      setDocuments(previous => [created, ...previous]);
      setTitle(''); setType('Compte-rendu'); setFile(null);
      const input = window.document.getElementById('shared-document-file') as HTMLInputElement | null;
      if (input) input.value = '';
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Le document n’a pas pu être transmis.');
    } finally { setSaving(false); }
  }

  async function download(document: SharedDocument) {
    setBusyDocument(document.id); setError(null);
    try { await downloadSharedDocument(document); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Téléchargement impossible.'); }
    finally { setBusyDocument(null); }
  }

  return <>
    <PageHeading title={role === 'patient' ? 'Documents partagés' : 'Documents patients'} description={role === 'patient' ? 'Transmettez un document à votre médecin et retrouvez les pièces reçues.' : 'Consultez les documents que vos patients vous ont adressés.'} />
    {error && <p role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{error} <button type="button" className="ml-2 font-semibold underline" onClick={() => { setLoading(true); void load(); }}>Réessayer</button></p>}
    <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
      <h2 className="font-bold text-slate-900">Partager un document</h2>
      <p className="mt-1 text-sm text-slate-500">Les fichiers restent privés et ne sont accessibles qu’au patient et au médecin sélectionné.</p>
      <form onSubmit={event => void submit(event)} className="mt-5 grid max-w-3xl gap-4 sm:grid-cols-2">
        <Field label={recipientLabel}><select value={recipientId} onChange={event => setRecipientId(event.target.value)} required disabled={!recipients.length}><option value="">Sélectionner</option>{recipients.map(recipient => <option key={recipient.id} value={recipient.id}>{recipient.name}</option>)}</select></Field>
        <Field label="Type de document"><select value={type} onChange={event => setType(event.target.value)}><option>Compte-rendu</option><option>Ordonnance</option><option>Analyse médicale</option><option>Carte Vitale</option><option>Autre</option></select></Field>
        <Field label="Titre"><input value={title} onChange={event => setTitle(event.target.value)} maxLength={255} placeholder="Ex. Résultats de prise de sang" required /></Field>
        <Field label="Fichier (PDF, JPG ou PNG · 10 Mo max)"><input id="shared-document-file" type="file" accept="application/pdf,image/jpeg,image/png" onChange={event => setFile(event.target.files?.[0] ?? null)} required /></Field>
        <div className="sm:col-span-2"><PrimaryButton disabled={saving || !file || !recipients.length}>{saving ? 'Transmission…' : 'Partager le document'}</PrimaryButton></div>
      </form>
      {!recipients.length && !loading && <p className="mt-3 text-sm text-slate-500">{role === 'patient' ? 'Aucun médecin n’est disponible.' : 'Aucun patient suivi avec un rendez-vous.'}</p>}
    </section>

    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
      <div className="mb-4 flex items-center justify-between"><div><h2 className="font-bold text-slate-900">Documents disponibles</h2><p className="mt-1 text-sm text-slate-500">{documents.length} document{documents.length === 1 ? '' : 's'} partagé{documents.length === 1 ? '' : 's'}</p></div>{onBack && <button type="button" onClick={onBack} className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50">← Retour</button>}</div>
      {loading ? <p className="py-8 text-center text-sm text-slate-500">Chargement…</p> : documents.length === 0 ? <p className="py-8 text-center text-sm text-slate-500">Aucun document partagé pour le moment.</p> : <div className="divide-y divide-slate-100">{documents.map(document => <article key={document.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-violet-50 text-violet-700"><DocumentIcon /></span><div className="min-w-0 flex-1"><p className="truncate font-semibold text-slate-900">{document.title}</p><p className="mt-0.5 text-sm text-slate-500">{document.type} · {formatDate(document.date)}{role === 'patient' && document.shared_with ? ` · Pour ${document.shared_with}` : ''}{role === 'medecin' && document.patient ? ` · ${document.patient}` : ''}</p><p className="truncate text-xs text-slate-400">{document.filename}</p></div><button type="button" disabled={!document.filename || busyDocument === document.id} onClick={() => void download(document)} className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50">{busyDocument === document.id ? 'Téléchargement…' : 'Télécharger'}</button></article>)}</div>}
    </section>
  </>;
}

function DocumentIcon() {
  return <svg viewBox="0 0 24 24" fill="none" className="size-5" aria-hidden="true" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M6 3.5h8l4.5 4.5v12.5H6z" /><path d="M14 3.5V8h4.5M9 12h6M9 15.5h6" /></svg>;
}

function formatDate(value: string) {
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium' }).format(date);
}
