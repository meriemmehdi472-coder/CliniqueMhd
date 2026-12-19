Rails.application.routes.draw do
  mount LetterOpenerWeb::Engine, at: "/letter_opener" if Rails.env.development?

  # Define your application routes per the DSL in https://guides.rubyonrails.org/routing.html

  # Reveal health status on /up that returns 200 if the app boots with no exceptions, otherwise 500.
  # Can be used by load balancers and uptime monitors to verify that the app is live.
  get "up" => "rails/health#show", as: :rails_health_check

  namespace :api do
    get "csrf", to: "auth#csrf"
    post "users", to: "auth#register"
    post "session", to: "auth#create"
    get "session", to: "auth#show"
    delete "session", to: "auth#destroy"
    post "email_verifications", to: "email_verifications#create"
    post "email_verifications/resend", to: "email_verifications#resend"
    post "password_resets", to: "password_resets#create"
    patch "password_resets", to: "password_resets#update"
    get "dashboard/:role", to: "dashboards#show"
    get "doctors", to: "appointments#doctors"
    get "appointments", to: "appointments#index"
    post "appointments", to: "appointments#create"
    patch "appointments/:id", to: "appointments#update"
    delete "appointments/:id", to: "appointments#destroy"
  end

  # Defines the root path route ("/")
  # root "posts#index"
end
