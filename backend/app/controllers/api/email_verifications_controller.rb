module Api
  class EmailVerificationsController < ApplicationController
    def create
      return unless enforce_auth_rate_limit!("email-verification", limit: 20, period: 1.hour)

      token = params[:token].to_s
      user = User.find_by(email_verification_token_digest: Digest::SHA256.hexdigest(token)) if token.present?

      unless user&.verify_email_with_token!(token)
        return render json: { error: "Ce lien de confirmation est invalide ou expiré." }, status: :unprocessable_entity
      end

      render json: { message: "Adresse e-mail confirmée. Tu peux te connecter." }
    end

    def resend
      return unless enforce_auth_rate_limit!("email-verification-resend", limit: 3, period: 1.hour, email: params[:email], ip_limit: 10)
      return email_unavailable unless AuthenticationMailer.delivery_configured?

      email = params[:email].to_s.strip.downcase
      user = User.find_by(email: email)
      if user&.email_verification_required? && user.email_verified_at.blank? && resend_allowed?(user.email_verification_sent_at)
        token = user.issue_email_verification_token!
        return unless deliver_email { AuthenticationMailer.verify_email(user, token).deliver_now }
      end

      render json: { message: "Si un compte non confirmé correspond à cette adresse, un e-mail va être envoyé." }, status: :accepted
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
