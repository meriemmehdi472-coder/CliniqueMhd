# This file should ensure the existence of records required to run the application in every environment (production,
# development, test). The code here should be idempotent so that it can be executed at any point in every environment.
# The data can then be loaded with the bin/rails db:seed command (or created alongside the database with db:setup).
#
# Example:
#
#   ["Action", "Comedy", "Drama", "Horror"].each do |genre_name|
#     MovieGenre.find_or_create_by!(name: genre_name)
#   end

# These profiles make the patient appointment flow usable in a fresh local
# environment. They are intentionally excluded from production and preproduction.
if Rails.env.development?
  [
    { first_name: "Jean", last_name: "Martin", specialty: "Médecine générale" },
    { first_name: "Nadia", last_name: "Bernard", specialty: "Cardiologie" }
  ].each do |doctor_data|
    specialty = Specialty.find_or_create_by!(name: doctor_data[:specialty])
    email = "#{doctor_data[:first_name].parameterize}.#{doctor_data[:last_name].parameterize}@localhost.test"
    user = User.find_or_initialize_by(email: email)

    unless user.persisted?
      user.role = "medecin"
      user.password = SecureRandom.hex(32)
      user.save!
    end

    Medecin.find_or_create_by!(user: user) do |doctor|
      doctor.nom = doctor_data[:last_name]
      doctor.prenom = doctor_data[:first_name]
      doctor.email_contact = email
      doctor.specialty = specialty
    end
  end

  patient_user = User.find_by(email: "meriemmehdi472@gmail.com")
  patient = patient_user&.patient

  if patient
    legacy_demo_reasons = {
      "Consultation de suivi · démo 1" => "Consultation de suivi",
      "Consultation cardiologique · démo 2" => "Consultation cardiologique",
      "Consultation de suivi · démo 3" => "Bilan de santé",
      "Consultation cardiologique · démo 4" => "Suivi cardiologique",
      "Consultation de suivi · démo 5" => "Consultation générale",
      "Consultation cardiologique · démo 6" => "Suivi cardiovasculaire"
    }

    legacy_demo_reasons.each do |old_reason, new_reason|
      patient.rendez_vous.where(motif: old_reason).update_all(motif: new_reason)
    end

    demo_appointments = [
      {
        doctor_email: "jean.martin@localhost.test",
        days_ago: 90,
        time: "09:30",
        reason: "Consultation de suivi"
      },
      {
        doctor_email: "nadia.bernard@localhost.test",
        days_ago: 45,
        time: "11:00",
        reason: "Consultation cardiologique"
      },
      {
        doctor_email: "jean.martin@localhost.test",
        days_ago: 14,
        time: "14:15",
        reason: "Bilan de santé"
      },
      {
        doctor_email: "nadia.bernard@localhost.test",
        days_from_now: 7,
        time: "10:00",
        reason: "Suivi cardiologique",
        status: "En attente"
      },
      {
        doctor_email: "jean.martin@localhost.test",
        days_from_now: 21,
        time: "09:00",
        reason: "Consultation générale",
        status: "Confirmé"
      },
      {
        doctor_email: "nadia.bernard@localhost.test",
        days_from_now: 60,
        time: "15:30",
        reason: "Suivi cardiovasculaire",
        status: "Confirmé"
      }
    ]

    demo_appointments.each do |appointment_data|
      doctor = Medecin.joins(:user).find_by!(users: { email: appointment_data[:doctor_email] })
      reason = appointment_data[:reason]

      appointment = patient.rendez_vous.find_or_initialize_by(
        id_medecin: doctor.id_medecin,
        motif: reason
      )

      appointment.date = if appointment_data[:days_ago]
        Date.current - appointment_data[:days_ago].days
      else
        Date.current + appointment_data[:days_from_now].days
      end
      appointment.heure_rdv = appointment_data[:time]
      appointment.statut = appointment_data[:status] || "Terminé"
      appointment.save!
    end
  else
    Rails.logger.warn(
      "Rendez-vous de démonstration ignorés : le compte patient meriemmehdi472@gmail.com " \
      "ou son profil patient n’existe pas dans cette base."
    )
  end
end
