import type { Doctor } from '../types/clinic';

export interface ClinicPatient {
  id: number;
  user_id: number;
  nom: string;
  prenom: string;
  email: string;
  telephone: string | null;
  date_naissance: string | null;
  adresse: string | null;
}

export interface StaffAppointment {
  id: number;
  patient_id: number;
  patient: string;
  doctor_id: number;
  doctor: string;
  specialty: string | null;
  date: string;
  time: string;
  reason: string | null;
  status: string;
}

export interface NewPatientInput {
  nom: string;
  prenom: string;
  email: string;
  password: string;
  telephone: string;
  date_naissance: string;
  adresse: string;
  sexe: string;
}

export interface NewStaffAppointmentInput {
  patientId: number;
  doctorId: number;
  date: string;
  time: string;
  reason: string;
}

async function csrfToken() {
  const response = await fetch('/api/csrf', { credentials: 'include' });
  if (!response.ok) throw new Error('Impossible de préparer une session sécurisée.');
  const data = await response.json() as { csrf_token: string };
  return data.csrf_token;
}

async function readError(response: Response) {
  const data = await response.json().catch(() => ({})) as { error?: string; errors?: string[] };
  return data.error || data.errors?.join(', ') || 'Une erreur est survenue.';
}

export async function fetchClinicPatients(): Promise<ClinicPatient[]> {
  const response = await fetch('/api/assistant/patients', { credentials: 'include' });
  if (!response.ok) throw new Error(await readError(response));
  return (await response.json() as { patients: ClinicPatient[] }).patients;
}

export async function createClinicPatient(input: NewPatientInput): Promise<ClinicPatient> {
  const token = await csrfToken();
  const response = await fetch('/api/assistant/patients', {
    method: 'POST', credentials: 'include',
    headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': token },
    body: JSON.stringify({ patient: input }),
  });
  if (!response.ok) throw new Error(await readError(response));
  return (await response.json() as { patient: ClinicPatient }).patient;
}

export async function fetchStaffAppointments(): Promise<StaffAppointment[]> {
  const response = await fetch('/api/assistant/appointments', { credentials: 'include' });
  if (!response.ok) throw new Error(await readError(response));
  return (await response.json() as { appointments: StaffAppointment[] }).appointments;
}

export async function createStaffAppointment(input: NewStaffAppointmentInput): Promise<StaffAppointment> {
  const token = await csrfToken();
  const response = await fetch('/api/assistant/appointments', {
    method: 'POST', credentials: 'include',
    headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': token },
    body: JSON.stringify({ appointment: {
      id_patient: input.patientId, id_medecin: input.doctorId, date: input.date,
      heure_rdv: input.time, motif: input.reason,
    } }),
  });
  if (!response.ok) throw new Error(await readError(response));
  return (await response.json() as { appointment: StaffAppointment }).appointment;
}

async function updateAppointmentStatus(id: number, action: 'confirm' | 'cancel') {
  const token = await csrfToken();
  const response = await fetch(`/api/assistant/appointments/${id}${action === 'confirm' ? '/confirm' : ''}`, {
    method: action === 'confirm' ? 'PATCH' : 'DELETE', credentials: 'include',
    headers: { 'X-CSRF-Token': token },
  });
  if (!response.ok) throw new Error(await readError(response));
  return action === 'confirm' ? (await response.json() as { appointment: StaffAppointment }).appointment : null;
}

export function confirmStaffAppointment(id: number) {
  return updateAppointmentStatus(id, 'confirm');
}

export function cancelStaffAppointment(id: number) {
  return updateAppointmentStatus(id, 'cancel');
}

export async function fetchStaffDoctors(): Promise<Doctor[]> {
  const response = await fetch('/api/doctors', { credentials: 'include' });
  if (!response.ok) throw new Error(await readError(response));
  return (await response.json() as { doctors: Doctor[] }).doctors;
}
