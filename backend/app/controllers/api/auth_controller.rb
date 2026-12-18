module Api
  class AuthController < ApplicationController
    DUMMY_PASSWORD_DIGEST = BCrypt::Password.create("dummy-password-never-used-for-login").to_s

    skip_before_action :verify_authenticity_token, only: :csrf

    def csrf
      render json: { csrf_token: form_authenticity_token }
    end

    def register
      return unless enforce_auth_rate_limit!("register", limit: 5, period: 1.hour, ip_limit: 10)
      return email_unavailable unless AuthenticationMailer.delivery_configured?

      user = nil
      User.transaction do
        user = User.create!(
          email: params.require(:email),
          password: params.require(:password),
          password_confirmation: params.require(:password_confirmation),
          role: "patient",
          email_verification_required: true
        )
        user.create_patient!(
          nom: params.require(:nom),
          prenom: params.require(:prenom),
          date_naissance: params[:date_naissance],
          email_contact: user.email,
          telephone: params[:telephone],
          adresse: params[:adresse],
          sexe: params[:sexe]
        )
        @verification_token = user.issue_email_verification_token!
      end
      begin
        AuthenticationMailer.verify_email(user, @verification_token).deliver_now
      rescue StandardError => error
        Rails.logger.error("Authentication email delivery failed (#{error.class})")
        return render json: { error: "Le compte a été créé, mais l’e-mail n’a pas pu être envoyé. Demande un nouvel e-mail de confirmation." }, status: :service_unavailable
      end
      render json: { verification_required: true }, status: :accepted
    rescue ActionController::ParameterMissing => error
      render json: { error: "Le champ #{error.param} est obligatoire." }, status: :unprocessable_entity
    rescue ActiveRecord::RecordInvalid => error
      render json: { errors: error.record.errors.full_messages }, status: :unprocessable_entity
    end

    def create
      return unless enforce_auth_rate_limit!("login", limit: 8, period: 15.minutes, email: params[:email], ip_limit: 40)

      user = User.find_by(email: params[:email].to_s.strip.downcase)
      password = params[:password].to_s
      password_valid = if user
        user.authenticate(password)
      else
        BCrypt::Password.new(DUMMY_PASSWORD_DIGEST) == password
      end
      unless user && password_valid
        return render json: { error: "Email ou mot de passe incorrect." }, status: :unauthorized
      end

      if user.email_verification_required? && user.email_verified_at.blank?
        return render json: { error: "Confirme ton adresse e-mail avant de te connecter." }, status: :forbidden
      end

      reset_session
      session[:user_id] = user.id
      session[:auth_version] = user.auth_version
      session[:authenticated_at] = Time.current.to_i
      session[:last_seen_at] = Time.current.to_i
      render json: { user: user_json(user) }
    end

    def show
      authenticate_user!
      render json: { user: user_json(current_user) } if current_user
    end

    def destroy
      reset_session
      head :no_content
    end

    private

    def email_unavailable
      render json: { error: "L’envoi d’e-mails n’est pas encore configuré." }, status: :service_unavailable
    end
  end
end
