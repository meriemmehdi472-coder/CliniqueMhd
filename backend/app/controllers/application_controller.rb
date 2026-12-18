class ApplicationController < ActionController::API
  SESSION_TTL = 12.hours
  SESSION_IDLE_TTL = 30.minutes

  include ActionController::Cookies
  include ActionController::RequestForgeryProtection

  protect_from_forgery with: :exception

  attr_reader :current_user

  private

  def authenticate_user!
    @current_user = User.find_by(id: session[:user_id])
    now = Time.current.to_i
    authenticated_at = session[:authenticated_at].to_i
    last_seen_at = session[:last_seen_at].to_i
    valid_session = @current_user &&
      session[:auth_version].to_i == @current_user.auth_version &&
      authenticated_at.positive? && now - authenticated_at <= SESSION_TTL.to_i &&
      last_seen_at.positive? && now - last_seen_at <= SESSION_IDLE_TTL.to_i

    unless valid_session
      reset_session
      @current_user = nil
      render json: { error: "Session expirée. Reconnecte-toi." }, status: :unauthorized
      return
    end

    session[:last_seen_at] = now
  end

  def enforce_auth_rate_limit!(scope, limit:, period:, email: nil, ip_limit: nil)
    client_ip = request.remote_ip.presence || "unknown"
    checks = [["#{scope}:ip:#{client_ip}", ip_limit || limit]]
    if email.present?
      normalized_email = email.to_s.strip.downcase
      checks << ["#{scope}:identity:#{client_ip}:#{normalized_email}", limit]
    end

    allowed = checks.all? { |key, max_attempts| AuthRateLimit.allow?(key, limit: max_attempts, period: period) }
    return true if allowed

    response.set_header("Retry-After", period.to_i.to_s)
    render json: { error: "Trop de tentatives. Réessaie plus tard." }, status: :too_many_requests
    false
  end

  def user_json(user)
    profile = case user.role
    when "patient" then user.patient
    when "medecin" then user.medecin
    when "assistant" then user.assistant
    end

    { id: user.id, email: user.email, role: user.role, nom: profile&.nom, prenom: profile&.prenom }
  end
end
