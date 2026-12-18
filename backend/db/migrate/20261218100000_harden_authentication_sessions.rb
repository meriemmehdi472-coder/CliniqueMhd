class HardenAuthenticationSessions < ActiveRecord::Migration[7.1]
  def change
    add_column :users, :auth_version, :integer, null: false, default: 0

    create_table :auth_rate_limits do |t|
      t.string :key_digest, null: false
      t.integer :attempts, null: false, default: 0
      t.datetime :window_started_at, null: false
      t.datetime :expires_at, null: false
      t.timestamps
    end

    add_index :auth_rate_limits, :key_digest, unique: true
    add_index :auth_rate_limits, :expires_at
  end
end
