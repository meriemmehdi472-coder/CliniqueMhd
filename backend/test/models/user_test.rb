require "test_helper"

class UserTest < ActiveSupport::TestCase
  test "accepts a password that meets all security requirements" do
    user = build_user("Clinique!2026Sante")

    assert user.valid?, user.errors.full_messages.join(", ")
  end

  test "rejects passwords that are missing a required character type" do
    invalid_passwords = {
      "clinique!2026sante" => "doit contenir au moins une majuscule",
      "CLINIQUE!2026SANTE" => "doit contenir au moins une minuscule",
      "Clinique!SanteMhd" => "doit contenir au moins un chiffre",
      "Clinique2026Sante" => "doit contenir au moins un caractère spécial"
    }

    invalid_passwords.each do |password, expected_error|
      user = build_user(password)

      assert_not user.valid?, "Expected #{password.inspect} to be rejected"
      assert_includes user.errors[:password], expected_error
    end
  end

  test "requires at least 12 characters" do
    user = build_user("Clin!2026")

    assert_not user.valid?
    assert user.errors.details[:password].any? { |error| error[:error] == :too_short }
  end

  private

  def build_user(password)
    User.new(
      email: "password-spec-#{SecureRandom.hex(6)}@example.test",
      role: "patient",
      password: password,
      password_confirmation: password
    )
  end
end
