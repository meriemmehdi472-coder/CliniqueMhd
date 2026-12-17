class Document < ApplicationRecord
  self.primary_key = :id_document
  self.inheritance_column = :_type_disabled

  belongs_to :patient, foreign_key: :id_patient, primary_key: :id_patient
  belongs_to :shared_with_medecin, class_name: "Medecin", foreign_key: :shared_with_medecin_id, primary_key: :id_medecin, optional: true
  belongs_to :uploaded_by_user, class_name: "User", foreign_key: :uploaded_by_user_id, optional: true
  has_one_attached :file
end
