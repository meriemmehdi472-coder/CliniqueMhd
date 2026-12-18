# This file is auto-generated from the current state of the database. Instead
# of editing this file, please use the migrations feature of Active Record to
# incrementally modify your database, and then regenerate this schema definition.
#
# This file is the source Rails uses to define your schema when running `bin/rails
# db:schema:load`. When creating a new database, `bin/rails db:schema:load` tends to
# be faster and is potentially less error prone than running all of your
# migrations from scratch. Old migrations may fail to apply correctly if those
# migrations use external dependencies or application code.
#
# It's strongly recommended that you check this file into your version control system.

ActiveRecord::Schema[7.1].define(version: 2026_12_18_100000) do
  # These are extensions that must be enabled in order to support this database
  enable_extension "plpgsql"

  create_table "active_storage_attachments", force: :cascade do |t|
    t.string "name", null: false
    t.string "record_type", null: false
    t.bigint "record_id", null: false
    t.bigint "blob_id", null: false
    t.datetime "created_at", null: false
    t.index ["record_type", "record_id", "name", "blob_id"], name: "index_active_storage_attachments_uniqueness", unique: true
  end

  create_table "active_storage_blobs", force: :cascade do |t|
    t.string "key", null: false
    t.string "filename", null: false
    t.string "content_type"
    t.text "metadata"
    t.string "service_name", null: false
    t.bigint "byte_size", null: false
    t.string "checksum"
    t.datetime "created_at", null: false
    t.index ["key"], name: "index_active_storage_blobs_on_key", unique: true
  end

  create_table "active_storage_variant_records", force: :cascade do |t|
    t.bigint "blob_id", null: false
    t.string "variation_digest", null: false
    t.index ["blob_id", "variation_digest"], name: "index_active_storage_variant_records_uniqueness", unique: true
  end

  create_table "assistants", primary_key: "id_assistant", force: :cascade do |t|
    t.string "nom", null: false
    t.string "prenom", null: false
    t.string "email_contact"
    t.string "telephone"
    t.bigint "user_id"
    t.bigint "specialty_id"
    t.index ["specialty_id"], name: "index_assistants_on_specialty_id", unique: true
    t.index ["user_id"], name: "index_assistants_on_user_id", unique: true
  end

  create_table "auth_rate_limits", force: :cascade do |t|
    t.string "key_digest", null: false
    t.integer "attempts", default: 0, null: false
    t.datetime "window_started_at", null: false
    t.datetime "expires_at", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["expires_at"], name: "index_auth_rate_limits_on_expires_at"
    t.index ["key_digest"], name: "index_auth_rate_limits_on_key_digest", unique: true
  end

  create_table "diagnostics", primary_key: "id_diagnostic", force: :cascade do |t|
    t.bigint "id_rdv", null: false
    t.string "compte_rendu"
    t.string "data_diagnostic"
    t.index ["id_rdv"], name: "index_diagnostics_on_id_rdv"
  end

  create_table "disponibilites", force: :cascade do |t|
    t.date "date", null: false
    t.bigint "medcin_id", null: false
    t.time "heure", null: false
    t.string "statut"
    t.index ["medcin_id"], name: "index_disponibilites_on_medcin_id"
  end

  create_table "documents", primary_key: "id_document", force: :cascade do |t|
    t.bigint "id_patient", null: false
    t.string "nom", null: false
    t.text "type"
    t.string "chemin_fichier", null: false
    t.date "date_televersement", null: false
    t.bigint "shared_with_medecin_id"
    t.bigint "uploaded_by_user_id"
    t.index ["id_patient"], name: "index_documents_on_id_patient"
    t.index ["shared_with_medecin_id"], name: "index_documents_on_shared_with_medecin_id"
    t.index ["uploaded_by_user_id"], name: "index_documents_on_uploaded_by_user_id"
  end

  create_table "medecins", primary_key: "id_medecin", force: :cascade do |t|
    t.string "nom", null: false
    t.string "prenom", null: false
    t.string "email_contact"
    t.string "telephone"
    t.bigint "id_assistant"
    t.bigint "user_id"
    t.bigint "specialty_id"
    t.index ["id_assistant"], name: "index_medecins_on_id_assistant"
    t.index ["specialty_id"], name: "index_medecins_on_specialty_id"
    t.index ["user_id"], name: "index_medecins_on_user_id", unique: true
  end

  create_table "patients", primary_key: "id_patient", force: :cascade do |t|
    t.string "nom", null: false
    t.string "prenom", null: false
    t.date "date_naissance"
    t.text "sexe"
    t.string "email_contact"
    t.string "telephone"
    t.string "adresse"
    t.bigint "user_id"
    t.index ["user_id"], name: "index_patients_on_user_id", unique: true
  end

  create_table "rendez_vous", primary_key: "id_rdv", force: :cascade do |t|
    t.bigint "id_patient", null: false
    t.bigint "id_medecin", null: false
    t.bigint "id_assistant"
    t.date "date", null: false
    t.time "heure_rdv", null: false
    t.string "motif"
    t.string "statut"
    t.index ["id_assistant"], name: "index_rendez_vous_on_id_assistant"
    t.index ["id_medecin"], name: "index_rendez_vous_on_id_medecin"
    t.index ["id_patient"], name: "index_rendez_vous_on_id_patient"
  end

  create_table "specialties", force: :cascade do |t|
    t.string "name", null: false
    t.text "description"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index "lower((name)::text)", name: "index_specialties_on_lower_name", unique: true
  end

  create_table "users", force: :cascade do |t|
    t.string "email", null: false
    t.string "password_digest", null: false
    t.string "role", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.boolean "email_verification_required", default: false, null: false
    t.datetime "email_verified_at"
    t.string "email_verification_token_digest"
    t.datetime "email_verification_sent_at"
    t.string "password_reset_token_digest"
    t.datetime "password_reset_sent_at"
    t.integer "auth_version", default: 0, null: false
    t.index "lower((email)::text)", name: "index_users_on_lower_email", unique: true
    t.index ["email_verification_token_digest"], name: "index_users_on_email_verification_token_digest", unique: true
    t.index ["password_reset_token_digest"], name: "index_users_on_password_reset_token_digest", unique: true
    t.check_constraint "role::text = ANY (ARRAY['patient'::character varying, 'medecin'::character varying, 'assistant'::character varying]::text[])", name: "users_role_must_be_valid"
  end

  add_foreign_key "active_storage_attachments", "active_storage_blobs", column: "blob_id"
  add_foreign_key "active_storage_variant_records", "active_storage_blobs", column: "blob_id"
  add_foreign_key "assistants", "specialties"
  add_foreign_key "assistants", "users"
  add_foreign_key "diagnostics", "rendez_vous", column: "id_rdv", primary_key: "id_rdv"
  add_foreign_key "disponibilites", "medecins", column: "medcin_id", primary_key: "id_medecin"
  add_foreign_key "documents", "medecins", column: "shared_with_medecin_id", primary_key: "id_medecin"
  add_foreign_key "documents", "patients", column: "id_patient", primary_key: "id_patient"
  add_foreign_key "documents", "users", column: "uploaded_by_user_id"
  add_foreign_key "medecins", "assistants", column: "id_assistant", primary_key: "id_assistant"
  add_foreign_key "medecins", "specialties"
  add_foreign_key "medecins", "users"
  add_foreign_key "patients", "users"
  add_foreign_key "rendez_vous", "assistants", column: "id_assistant", primary_key: "id_assistant"
  add_foreign_key "rendez_vous", "medecins", column: "id_medecin", primary_key: "id_medecin"
  add_foreign_key "rendez_vous", "patients", column: "id_patient", primary_key: "id_patient"
end
