
import { useEffect, useState } from 'react';
import type { Appointment, DocumentItem, Doctor } from '../types/clinic';
import { downloadSharedDocument, fetchSharedDocuments, type SharedDocument } from '../lib/documentsApi';
import {
  cancelAppointment,
  createAppointment,
  fetchAppointments,
  fetchDoctors,
  updateAppointment,
  type AppointmentInput,
} from '../lib/appointmentsApi';

export function usePatientDashboard(showToast: (message: string) => void) {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [sharedDocuments, setSharedDocuments] = useState<SharedDocument[]>([]);
  const [bloodGroup, setBloodGroup] = useState('A+');
  const [allergies, setAllergies] = useState('Aucune signalée');
  const [emergencyContact, setEmergencyContact] = useState('');
  const [isEditingRecord, setIsEditingRecord] = useState(false);
  const [loadingAppointments, setLoadingAppointments] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const [loadedAppointments, loadedDoctors, loadedDocuments] = await Promise.all([
          fetchAppointments(),
          fetchDoctors(),
          fetchSharedDocuments(),
        ]);

        setAppointments(loadedAppointments);
        setDoctors(loadedDoctors);
        setSharedDocuments(loadedDocuments);
        setDocuments(loadedDocuments.map(document => ({
          id: document.id,
          title: document.title,
          type: document.type,
          date: document.date,
          filename: document.filename,
          sharedWith: document.shared_with,
        })));
      } catch (error) {
        showToast(error instanceof Error ? error.message : 'Chargement impossible.');
      } finally {
        setLoadingAppointments(false);
      }
    }

    void load();
  }, [showToast]);

  async function bookAppointment(input: AppointmentInput) {
    try {
      const result = await createAppointment(input);
      setAppointments(previous => [result.appointment, ...previous]);
      showToast('Demande de rendez-vous envoyée.');
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Réservation impossible.');
      throw error;
    }
  }

  async function cancelPatientAppointment(id: string) {
    try {
      await cancelAppointment(id);
      setAppointments(previous => previous.map(item =>
        item.id === id ? { ...item, status: 'Annulé' } : item
      ));
      showToast('Rendez-vous annulé.');
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Annulation impossible.');
      throw error;
    }
  }

  async function rescheduleAppointment(id: string, input: AppointmentInput) {
    try {
      const result = await updateAppointment(id, input);
      setAppointments(previous => previous.map(item => item.id === id ? result.appointment : item));
      showToast('Rendez-vous modifié.');
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Modification impossible.');
      throw error;
    }
  }

  async function downloadDocument(id: string) {
    const document = sharedDocuments.find(item => item.id === id);
    if (!document) return;
    try { await downloadSharedDocument(document); }
    catch (error) { showToast(error instanceof Error ? error.message : 'Téléchargement impossible.'); }
  }

  function saveMedicalRecord() {
    setIsEditingRecord(false);
    showToast('Dossier médical mis à jour.');
  }

  return {
    appointments,
    doctors,
    loadingAppointments,
    documents,
    bloodGroup,
    setBloodGroup,
    allergies,
    setAllergies,
    emergencyContact,
    setEmergencyContact,
    isEditingRecord,
    setIsEditingRecord,
    bookAppointment,
    rescheduleAppointment,
    cancelPatientAppointment,
    downloadDocument,
    saveMedicalRecord,
  };
}
