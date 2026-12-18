require "digest"
require "securerandom"

class User < ApplicationRecord
  ROLES = %w[patient medecin assistant].freeze
  EMAIL_VERIFICATION_TOKEN_TTL = 24.hours
  PASSWORD_RESET_TOKEN_TTL = 30.minutes

  has_one :patient, dependent: :restrict_with_error
  has_one :medecin, dependent: :restrict_with_error
  has_one :assistant, dependent: :restrict_with_error

  normalizes :email, with: ->(email) { email.strip.downcase }

  has_secure_password

  validates :password, length: { minimum: 12 }, if: -> { password.present? }
  validate :password_meets_security_requirements, if: -> { password.present? }
  validates :email, :role, presence: true
  validates :email, uniqueness: { case_sensitive: false }
  validates :role, inclusion: { in: ROLES }

  def issue_email_verification_token!
    token = SecureRandom.urlsafe_base64(32)
    update!(
      email_verification_required: true,
      email_verification_token_digest: token_digest(token),
      email_verification_sent_at: Time.current
    )
    token
  end

  def email_verification_token_valid?(token)
    valid_token?(email_verification_token_digest, email_verification_sent_at, token, EMAIL_VERIFICATION_TOKEN_TTL)
  end

  def verify_email_with_token!(token)
    verified = false
    with_lock do
      if email_verification_token_valid?(token)
        update!(
          email_verified_at: Time.current,
          email_verification_required: false,
          email_verification_token_digest: nil,
          email_verification_sent_at: nil
        )
        verified = true
      end
    end
    verified
  end

  def issue_password_reset_token!
    token = SecureRandom.urlsafe_base64(32)
    update!(
      password_reset_token_digest: token_digest(token),
      password_reset_sent_at: Time.current
    )
    token
  end

  def password_reset_token_valid?(token)
    valid_token?(password_reset_token_digest, password_reset_sent_at, token, PASSWORD_RESET_TOKEN_TTL)
  end

  def reset_password_with_token!(token:, password:, password_confirmation:)
    reset = false
    with_lock do
      if password_reset_token_valid?(token)
        update!(
          password: password,
          password_confirmation: password_confirmation,
          password_reset_token_digest: nil,
          password_reset_sent_at: nil,
          auth_version: auth_version + 1
        )
        reset = true
      end
    end
    reset
  end

  private

  def password_meets_security_requirements
    errors.add(:password, "doit contenir au moins une majuscule") unless password.match?(/[[:upper:]]/)
    errors.add(:password, "doit contenir au moins une minuscule") unless password.match?(/[[:lower:]]/)
    errors.add(:password, "doit contenir au moins un chiffre") unless password.match?(/[[:digit:]]/)
    errors.add(:password, "doit contenir au moins un caractère spécial") unless password.match?(/[^[:alnum:]\s]/)
  end

  def token_digest(token)
    Digest::SHA256.hexdigest(token)
  end

  def valid_token?(stored_digest, sent_at, token, ttl)
    return false if stored_digest.blank? || sent_at.blank? || token.blank?
    return false unless sent_at.between?(ttl.ago, Time.current)

    ActiveSupport::SecurityUtils.secure_compare(stored_digest, token_digest(token))
  end
end
