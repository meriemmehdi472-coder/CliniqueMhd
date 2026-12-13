class AuthenticationMailer < ApplicationMailer
  def self.delivery_configured?
    return true if Rails.env.development? || Rails.env.test?

    ENV["SMTP_ADDRESS"].present? && ENV["MAILER_FROM"].present?
  end

  def verify_email(user, token)
    @user = user
    @url = frontend_url("verify_email", token)
    mail(to: user.email, subject: "Confirmez votre adresse e-mail")
  end

  def reset_password(user, token)
    @user = user
    @url = frontend_url("reset_password", token)
    mail(to: user.email, subject: "Réinitialisez votre mot de passe")
  end

  private

  def frontend_url(parameter, token)
    base_url = Rails.application.config.x.frontend_url.to_s.chomp("/")
    "#{base_url}/?#{parameter}=#{ERB::Util.url_encode(token)}"
  end
end
