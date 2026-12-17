module Api
  class AssistantController < ApplicationController
    before_action :authenticate_user!
    before_action :require_assistant!

    rescue_from ActiveRecord::RecordNotFound do
      render json: { error: "Élément introuvable." }, status: :not_found
    end

    def patients
      records = Patient.includes(:user).order(:nom, :prenom)
      render json: { patients: records.map { |patient| patient_json(patient) } }
    end

    def create_patient
      patient = nil
      User.transaction do
        user = User.create!(
          email: patient_params.require(:email),
          password: patient_params.require(:password),
          password_confirmation: patient_params.require(:password),
          role: "patient"
        )
        patient = user.create_patient!(
          nom: patient_params.require(:nom),
          prenom: patient_params.require(:prenom),
          date_naissance: patient_params[:date_naissance].presence,
          email_contact: user.email,
          telephone: patient_params[:telephone],
          adresse: patient_params[:adresse],
          sexe: patient_params[:sexe]
        )
      end
      render json: { patient: patient_json(patient) }, status: :created
    rescue ActionController::ParameterMissing => error
      render json: { error: "Le champ #{error.param} est obligatoire." }, status: :unprocessable_entity
    rescue ActiveRecord::RecordInvalid => error
      render json: { errors: error.record.errors.full_messages }, status: :unprocessable_entity
    end

    def appointments
      records = RendezVous.includes(:patient, medecin: :specialty).order(date: :desc, heure_rdv: :desc)
      render json: { appointments: records.map { |appointment| appointment_json(appointment) } }
    end

    def create_appointment
      patient = Patient.find(appointment_params.require(:id_patient))
      appointment = patient.rendez_vous.new(
        id_medecin: appointment_params.require(:id_medecin),
        date: appointment_params.require(:date),
        heure_rdv: appointment_params.require(:heure_rdv),
        motif: appointment_params[:motif],
        id_assistant: current_user.assistant.id_assistant,
        statut: "En attente"
      )
      error = appointment_validation_error(appointment)
      return render json: { error: error }, status: :unprocessable_entity if error

      if appointment.save
        render json: { appointment: appointment_json(appointment) }, status: :created
      else
        render json: { errors: appointment.errors.full_messages }, status: :unprocessable_entity
      end
    rescue ActionController::ParameterMissing => error
      render json: { error: "Le champ #{error.param} est obligatoire." }, status: :unprocessable_entity
    end

    def confirm_appointment
      appointment = RendezVous.find(params[:id])
      return render json: { error: "Ce rendez-vous est déjà annulé." }, status: :unprocessable_entity if appointment.statut == "Annulé"

      appointment.update!(statut: "Confirmé")
      render json: { appointment: appointment_json(appointment) }
    rescue ActiveRecord::RecordInvalid => error
      render json: { errors: error.record.errors.full_messages }, status: :unprocessable_entity
    end

    def cancel_appointment
      appointment = RendezVous.find(params[:id])
      return render json: { error: "Ce rendez-vous est déjà annulé." }, status: :unprocessable_entity if appointment.statut == "Annulé"

      appointment.update!(statut: "Annulé")
      head :no_content
    rescue ActiveRecord::RecordInvalid => error
      render json: { errors: error.record.errors.full_messages }, status: :unprocessable_entity
    end

    private

    def require_assistant!
      return if current_user&.role == "assistant" && current_user.assistant.present?

      render json: { error: "Accès réservé au secrétariat." }, status: :forbidden
    end

    def patient_params
      params.require(:patient).permit(:email, :password, :nom, :prenom, :date_naissance, :telephone, :adresse, :sexe)
    end

    def appointment_params
      params.require(:appointment).permit(:id_patient, :id_medecin, :date, :heure_rdv, :motif)
    end

    def appointment_validation_error(appointment)
      return "Choisissez une date et une heure futures." unless future_slot?(appointment.date, appointment.heure_rdv)
      return "Sélectionnez un médecin valide." unless Medecin.exists?(id_medecin: appointment.id_medecin)

      occupied = RendezVous.where(id_medecin: appointment.id_medecin, date: appointment.date, heure_rdv: appointment.heure_rdv)
                           .where.not(statut: "Annulé")
      "Ce créneau est déjà réservé." if occupied.exists?
    end

    def future_slot?(date, time)
      return false if date.blank? || time.blank?

      parsed = Time.zone.parse("#{date} #{time}")
      parsed.present? && parsed > Time.current
    rescue ArgumentError, TypeError
      false
    end

    def patient_json(patient)
      {
        id: patient.id_patient,
        user_id: patient.user_id,
        nom: patient.nom,
        prenom: patient.prenom,
        email: patient.user&.email || patient.email_contact,
        telephone: patient.telephone,
        date_naissance: patient.date_naissance,
        adresse: patient.adresse
      }
    end

    def appointment_json(appointment)
      {
        id: appointment.id_rdv,
        patient_id: appointment.id_patient,
        patient: [appointment.patient.prenom, appointment.patient.nom].compact_blank.join(" "),
        doctor_id: appointment.id_medecin,
        doctor: ["Dr", appointment.medecin.prenom, appointment.medecin.nom].compact_blank.join(" "),
        specialty: appointment.medecin.specialty&.name,
        date: appointment.date,
        time: appointment.heure_rdv.strftime("%H:%M"),
        reason: appointment.motif,
        status: appointment.statut
      }
    end
  end
end
