export interface SharedDocument {
  id: string;
  title: string;
  type: string;
  date: string;
  filename: string | null;
  shared_with: string | null;
  patient: string | null;
  uploaded_by: string | null;
}

export interface DocumentRecipient {
  id: number;
  name: string;
}

async function csrfToken() {
  const response = await fetch('/api/csrf', { credentials: 'include' });
  if (!response.ok) throw new Error('Impossible de préparer une session sécurisée.');
  return (await response.json() as { csrf_token: string }).csrf_token;
}

async function readError(response: Response) {
  const data = await response.json().catch(() => ({})) as { error?: string; errors?: string[] };
  return data.error || data.errors?.join(', ') || 'Une erreur est survenue.';
}

export async function fetchSharedDocuments(): Promise<SharedDocument[]> {
  const response = await fetch('/api/documents', { credentials: 'include' });
  if (!response.ok) throw new Error(await readError(response));
  return (await response.json() as { documents: SharedDocument[] }).documents;
}

export async function fetchDocumentRecipients(role: 'patient' | 'medecin'): Promise<DocumentRecipient[]> {
  const response = await fetch(role === 'patient' ? '/api/doctors' : '/api/documents/patients', { credentials: 'include' });
  if (!response.ok) throw new Error(await readError(response));
  if (role === 'patient') {
    const data = await response.json() as { doctors: { id: number; name: string }[] };
    return data.doctors;
  }
  const data = await response.json() as { patients: { id: number; nom: string; prenom: string }[] };
  return data.patients.map(patient => ({ id: patient.id, name: `${patient.prenom} ${patient.nom}` }));
}

export async function shareDocument(input: { file: File; title: string; type: string; recipientId: number; role: 'patient' | 'medecin' }) {
  const token = await csrfToken();
  const form = new FormData();
  form.append('document[nom]', input.title);
  form.append('document[type]', input.type);
  form.append('document[file]', input.file);
  form.append(input.role === 'patient' ? 'document[medecin_id]' : 'document[patient_id]', String(input.recipientId));
  const response = await fetch('/api/documents', {
    method: 'POST', credentials: 'include', headers: { 'X-CSRF-Token': token }, body: form,
  });
  if (!response.ok) throw new Error(await readError(response));
  return (await response.json() as { document: SharedDocument }).document;
}

export async function downloadSharedDocument(document: SharedDocument) {
  const response = await fetch(`/api/documents/${encodeURIComponent(document.id)}/download`, { credentials: 'include' });
  if (!response.ok) throw new Error(await readError(response));
  const objectUrl = URL.createObjectURL(await response.blob());
  const link = window.document.createElement('a');
  link.href = objectUrl;
  link.download = document.filename || document.title;
  link.click();
  URL.revokeObjectURL(objectUrl);
}
