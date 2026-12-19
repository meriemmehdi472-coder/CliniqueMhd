module Api
  class PasswordResetsController < ApplicationController
    def create
      return unless enforce_auth_rate_limit!("password-reset-request", limit: 3, period: 1.hour, email: params[:email], ip_limit: 10)
      return email_unavailable unless AuthenticationMailer.delivery_configured?

      email = params[:email].to_s.strip.downcase
      user = User.find_by(email: email)
      if user && resend_allowed?(user.password_reset_sent_at)
        token = user.issue_password_reset_token!
        return unless deliver_email { AuthenticationMailer.reset_password(user, token).deliver_now }
      end

      render json: { message: "Si un compte correspond à cette adresse, un e-mail de réinitialisation va être envoyé." }, status: :accepted
    end

    def update
      return unless enforce_auth_rate_limit!("password-reset-complete", limit: 10, period: 1.hour)

      token = params[:token].to_s
      digest = Digest::SHA256.hexdigest(token) if token.present?
      user = User.find_by(password_reset_token_digest: digest) if digest

      unless user&.reset_password_with_token!(
        token: token,
        password: params.require(:password),
        password_confirmation: params.require(:password_confirmation)
      )
        return render json: { error: "Ce lien de réinitialisation est invalide ou expiré." }, status: :unprocessable_entity
      end

      head :no_content
    rescue ActionController::ParameterMissing => error
      render json: { error: "Le champ #{error.param} est obligatoire." }, status: :unprocessable_entity
    rescue ActiveRecord::RecordInvalid => error
      render json: { errors: error.record.errors.full_messages }, status: :unprocessable_entity
    end

    private

    def resend_allowed?(sent_at)
      sent_at.blank? || sent_at < 1.minute.ago
    end

    def email_unavailable
      render json: { error: "L’envoi d’e-mails n’est pas encore configuré." }, status: :service_unavailable
    end

    def deliver_email
      yield
      true
    rescue StandardError => error
      Rails.logger.error("Authentication email delivery failed (#{error.class})")
      render json: { error: "L’e-mail n’a pas pu être envoyé. Réessaie plus tard." }, status: :service_unavailable
      false
    end
  end
end
