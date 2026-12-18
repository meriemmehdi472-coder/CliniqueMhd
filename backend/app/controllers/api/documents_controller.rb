module Api
  class DocumentsController < ApplicationController
    MAX_FILE_SIZE = 10.megabytes
    ALLOWED_CONTENT_TYPES = %w[application/pdf image/jpeg image/png].freeze

    before_action :authenticate_user!
    before_action :require_document_user!

    rescue_from ActiveRecord::RecordNotFound do
      render json: { error: "Document ou destinataire introuvable." }, status: :not_found
    end

    def index
      records = if current_user.role == "patient"
        current_user.patient.documents.includes(:shared_with_medecin, :uploaded_by_user, :file_attachment).order(date_televersement: :desc)
      else
        current_user.medecin.shared_documents.includes(:patient, :shared_with_medecin, :uploaded_by_user, :file_attachment).order(date_televersement: :desc)
      end
      render json: { documents: records.map { |document| document_json(document) } }
    end

    def patients
      return render json: { error: "Accès réservé au médecin." }, status: :forbidden unless current_user.role == "medecin"

      records = Patient.joins(:rendez_vous).where(rendez_vous: { id_medecin: current_user.medecin.id_medecin }).distinct.order(:nom, :prenom)
      render json: { patients: records.map { |patient| { id: patient.id_patient, nom: patient.nom, prenom: patient.prenom } } }
    end

    def create
      if Rails.env.production? && %w[AWS_ACCESS_KEY_ID AWS_SECRET_ACCESS_KEY AWS_REGION AWS_ENDPOINT_URL_S3].any? { |key| ENV[key].blank? }
        return render json: { error: "Le stockage sécurisé des documents n’est pas encore configuré." }, status: :service_unavailable
      end

      upload = document_params[:file]
      return render json: { error: "Sélectionnez un fichier à transmettre." }, status: :unprocessable_entity unless upload
      return render json: { error: "Le fichier dépasse la limite de 10 Mo." }, status: :unprocessable_entity if upload.size > MAX_FILE_SIZE
      unless ALLOWED_CONTENT_TYPES.include?(upload.content_type)
        return render json: { error: "Formats acceptés : PDF, JPG et PNG." }, status: :unprocessable_entity
      end

      patient, doctor = document_participants
      document = patient.documents.new(
        nom: document_params.require(:nom),
        type: document_params.require(:type),
        chemin_fichier: SecureRandom.hex(16),
        date_televersement: Date.current,
        shared_with_medecin: doctor,
        uploaded_by_user: current_user
      )

      if document.save
        document.file.attach(upload)
        document.update!(chemin_fichier: document.file.blob.key)
        render json: { document: document_json(document) }, status: :created
      else
        render json: { errors: document.errors.full_messages }, status: :unprocessable_entity
      end
    rescue ActionController::ParameterMissing => error
      render json: { error: "Le champ #{error.param} est obligatoire." }, status: :unprocessable_entity
    rescue ActiveRecord::RecordInvalid => error
      render json: { errors: error.record.errors.full_messages }, status: :unprocessable_entity
    rescue ActiveStorage::IntegrityError, ActiveStorage::FileNotFoundError
      document&.destroy
      render json: { error: "Le fichier n’a pas pu être stocké. Réessayez." }, status: :service_unavailable
    end

    def download
      document = accessible_documents.find(params[:id])
      return render json: { error: "Ce document ne contient pas de fichier." }, status: :not_found unless document.file.attached?

      send_data document.file.download,
        filename: document.file.filename.to_s,
        type: document.file.content_type,
        disposition: "attachment"
    end

    private

    def require_document_user!
      return if current_user&.role == "patient" && current_user.patient.present?
      return if current_user&.role == "medecin" && current_user.medecin.present?

      render json: { error: "Accès réservé aux patients et aux médecins." }, status: :forbidden
    end

    def document_params
      params.require(:document).permit(:nom, :type, :file, :patient_id, :medecin_id)
    end

    def document_participants
      if current_user.role == "patient"
        [current_user.patient, Medecin.find(document_params.require(:medecin_id))]
      else
        patient = Patient.find(document_params.require(:patient_id))
        unless current_user.medecin.rendez_vous.where(id_patient: patient.id_patient).exists?
          raise ActiveRecord::RecordNotFound
        end
        [patient, current_user.medecin]
      end
    end

    def accessible_documents
      current_user.role == "patient" ? current_user.patient.documents : current_user.medecin.shared_documents
    end

    def document_json(document)
      {
        id: document.id_document,
        title: document.nom,
        type: document.type,
        date: document.date_televersement,
        filename: document.file.attached? ? document.file.filename.to_s : nil,
        shared_with: document.shared_with_medecin && ["Dr", document.shared_with_medecin.prenom, document.shared_with_medecin.nom].compact_blank.join(" "),
        patient: [document.patient.prenom, document.patient.nom].join(" "),
        uploaded_by: document.uploaded_by_user&.role
      }
    end
  end
end
