require "digest"

class AuthRateLimit < ApplicationRecord
  def self.allow?(key, limit:, period:)
    now = Time.current
    key_digest = Digest::SHA256.hexdigest(key)

    transaction do
      record = lock.find_by(key_digest: key_digest)
      if record.nil?
        create!(key_digest: key_digest, attempts: 1, window_started_at: now, expires_at: now + period)
        true
      elsif record.window_started_at <= now - period
        record.update!(attempts: 1, window_started_at: now, expires_at: now + period)
        true
      elsif record.attempts >= limit
        false
      else
        record.update!(attempts: record.attempts + 1, expires_at: now + period)
        true
      end
    end
  rescue ActiveRecord::RecordNotUnique
    retry
  ensure
    cleanup_expired! if rand(100).zero?
  end

  def self.cleanup_expired!
    where("expires_at < ?", 1.day.ago).in_batches(of: 500).delete_all
  end
end
