import { useEffect, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { resendVerification, requestPasswordReset, resetPassword, verifyEmail } from '../../lib/authApi';

type Mode = 'login' | 'register' | 'forgot' | 'reset';

interface AuthScreenProps {
  onAuthenticated: (mode: 'login' | 'register', payload: Record<string, FormDataEntryValue>) => Promise<unknown>;
}

export function AuthScreen({ onAuthenticated }: AuthScreenProps) {
  const [linkState] = useState(readAuthLink);
  const [mode, setMode] = useState<Mode>(linkState.resetToken ? 'reset' : 'login');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(Boolean(linkState.emailToken));
  const [unverifiedEmail, setUnverifiedEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showPasswordConfirmation, setShowPasswordConfirmation] = useState(false);
  const resetToken = linkState.resetToken;
  const passwordRules = passwordRequirements(newPassword);
  const passwordStrength = passwordRules.filter((rule) => rule.valid).length;

  useEffect(() => {
    if (linkState.emailToken) {
      clearAuthLinkParams();
      verifyEmail(linkState.emailToken)
        .then(() => { setNotice('Adresse e-mail confirmée. Tu peux te connecter.'); setMode('login'); })
        .catch((cause) => setError(cause instanceof Error ? cause.message : 'Le lien de confirmation est invalide.'))
        .finally(() => setBusy(false));
    } else if (linkState.resetToken) {
      clearAuthLinkParams();
    }
  }, [linkState]);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setNotice('');
    setUnverifiedEmail('');
    setBusy(true);
    const form = event.currentTarget;
    const payload = Object.fromEntries(new FormData(form).entries());
    try {
      if ((mode === 'register' || mode === 'reset') && passwordRequirements(String(payload.password || '')).some((rule) => !rule.valid)) {
        setError('Le mot de passe doit respecter les 5 critères de sécurité affichés.');
        return;
      }
      if (mode === 'login' || mode === 'register') {
        const user = await onAuthenticated(mode, payload);
        if (mode === 'register' && !user) {
          setNotice('Compte créé. Consulte ta boîte mail pour confirmer ton adresse avant de te connecter.');
          setMode('login');
        }
      } else if (mode === 'forgot') {
        await requestPasswordReset(String(payload.email || ''));
        setNotice('Si un compte correspond à cette adresse, un e-mail de réinitialisation va être envoyé.');
        setMode('login');
      } else {
        await resetPassword(resetToken, String(payload.password || ''), String(payload.password_confirmation || ''));
        setNotice('Mot de passe modifié. Tu peux te connecter.');
        setMode('login');
      }
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : 'Impossible de contacter le serveur.';
      setError(message);
      if (mode === 'login' && message.includes('Confirme ton adresse e-mail')) {
        setUnverifiedEmail(String(payload.email || ''));
      }
    } finally {
      setBusy(false);
    }
  }

  async function resendConfirmation() {
    setError('');
    setNotice('');
    setBusy(true);
    try {
      await resendVerification(unverifiedEmail);
      setNotice('Si un compte non confirmé correspond à cette adresse, un e-mail va être envoyé.');
      setUnverifiedEmail('');
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Impossible de contacter le serveur.');
    } finally {
      setBusy(false);
    }
  }

  const title: Record<Mode, string> = {
    login: 'Connexion', register: 'Créer mon compte patient', forgot: 'Mot de passe oublié',
    reset: 'Choisir un nouveau mot de passe',
  };
  const description: Record<Mode, string> = {
    login: 'Connectez-vous à votre espace sécurisé.', register: 'Créez votre espace patient en quelques instants.',
    forgot: 'Saisis ton adresse e-mail pour recevoir un lien de réinitialisation.',
    reset: 'Choisis un mot de passe sécurisé de 12 caractères minimum.',
  };

  return (
    <main className={`grid min-h-screen place-items-center px-5 py-10 ${mode === 'register' ? 'bg-gradient-to-br from-sky-50 via-white to-indigo-50' : 'bg-gradient-to-br from-violet-50 to-amber-50'}`}>
      <form className={`flex w-full flex-col bg-white ${mode === 'register' ? 'max-w-xl gap-5 rounded-3xl border border-sky-100 p-8 shadow-2xl shadow-sky-900/10 sm:p-10' : 'max-w-md gap-4 rounded-2xl border border-slate-200 p-8 shadow-xl shadow-slate-900/5 sm:p-10'}`} onSubmit={submit}>
        <div className={`text-center font-bold text-slate-900 ${mode === 'register' ? 'text-2xl' : 'text-xl'}`}>🩺 Clinique<span className="text-sky-600">Mhd</span></div>
        {mode === 'register' && <div className="mx-auto -mt-2 inline-flex items-center gap-2 rounded-full border border-sky-100 bg-sky-50 px-3 py-1 text-xs font-semibold tracking-wide text-sky-800">
          <span aria-hidden="true" className="h-2 w-2 rounded-full bg-sky-500" /> Espace patient sécurisé
        </div>}
        <div className={mode === 'register' ? 'text-center' : ''}>
          <h1 className={`font-bold text-slate-900 ${mode === 'register' ? 'text-3xl' : 'text-2xl'}`}>{title[mode]}</h1>
          <p className="mt-2 text-sm leading-6 text-slate-500">{description[mode]}</p>
        </div>
        {mode === 'register' && <div className="h-px bg-gradient-to-r from-transparent via-sky-100 to-transparent" />}
        {mode === 'register' && <>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Nom"><input name="nom" autoComplete="family-name" required /></Field>
            <Field label="Prénom"><input name="prenom" autoComplete="given-name" required /></Field>
          </div>
          <Field label="Date de naissance"><input name="date_naissance" type="date" /></Field>
        </>}
        {(mode === 'login' || mode === 'register' || mode === 'forgot') &&
          <Field label="Email"><input name="email" type="email" autoComplete="email" required /></Field>}
        {(mode === 'login' || mode === 'register' || mode === 'reset') && <>
          <Field label="Mot de passe">
            <span className="relative block">
              <input name="password" type={showPassword ? 'text' : 'password'} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} minLength={mode === 'login' ? 8 : 12} required onInput={(event) => setNewPassword(event.currentTarget.value)} className="pr-24" />
              <PasswordVisibilityButton visible={showPassword} onToggle={() => setShowPassword((visible) => !visible)} />
            </span>
          </Field>
          {mode !== 'login' && <div className="-mt-2 space-y-2" aria-live="polite">
            <div className="flex gap-1" aria-label={`Robustesse : ${passwordStrength} critères sur 5`}>
              {passwordRules.map((rule, index) => <span key={rule.label} className={`h-1.5 flex-1 rounded-full ${index < passwordStrength ? (passwordStrength === 5 ? 'bg-emerald-500' : passwordStrength >= 3 ? 'bg-amber-400' : 'bg-rose-400') : 'bg-slate-200'}`} />)}
            </div>
            <ul className="grid grid-cols-1 gap-1 text-xs text-slate-500 sm:grid-cols-2">
              {passwordRules.map((rule) => <li key={rule.label} className={rule.valid ? 'text-emerald-700' : ''}>
                <span aria-hidden="true">{rule.valid ? '✓' : '○'}</span> {rule.label}
              </li>)}
            </ul>
          </div>}
        </>}
        {(mode === 'register' || mode === 'reset') &&
          <Field label="Confirmer le mot de passe">
            <span className="relative block">
              <input name="password_confirmation" type={showPasswordConfirmation ? 'text' : 'password'} autoComplete="new-password" minLength={12} required className="pr-24" />
              <PasswordVisibilityButton visible={showPasswordConfirmation} onToggle={() => setShowPasswordConfirmation((visible) => !visible)} />
            </span>
          </Field>}
        {notice && <div role="status" className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{notice}</div>}
        {error && <div role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}
        <button disabled={busy} className="rounded-lg bg-indigo-600 px-5 py-3 font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-wait disabled:opacity-60">
          {busy ? 'Veuillez patienter…' : ({ login: 'Se connecter', register: 'Créer mon compte', forgot: 'Envoyer le lien', reset: 'Modifier le mot de passe' } as Record<Mode, string>)[mode]}
        </button>
        {mode === 'login' && unverifiedEmail && <button type="button" disabled={busy} className="text-sm font-medium text-indigo-700 hover:underline disabled:opacity-60" onClick={resendConfirmation}>
          Renvoyer le mail de confirmation
        </button>}
        <div className="flex flex-col items-center gap-2 text-sm font-medium text-indigo-700">
          {mode === 'login' && <>
            <button type="button" className="hover:underline" onClick={() => { setMode('forgot'); setError(''); setNotice(''); setUnverifiedEmail(''); }}>Mot de passe oublié ?</button>
            <button type="button" className="hover:underline" onClick={() => { setMode('register'); setError(''); setNotice(''); setUnverifiedEmail(''); }}>Pas encore de compte ? Créer un compte</button>
          </>}
          {mode !== 'login' && <button type="button" className="hover:underline" onClick={() => { setMode('login'); setError(''); setNotice(''); setUnverifiedEmail(''); }}>Retour à la connexion</button>}
        </div>
      </form>
    </main>
  );
}

function passwordRequirements(password: string) {
  return [
    { label: '12 caractères minimum', valid: password.length >= 12 },
    { label: 'Une lettre majuscule', valid: /[A-ZÀ-ÖØ-Þ]/.test(password) },
    { label: 'Une lettre minuscule', valid: /[a-zà-öø-ÿ]/.test(password) },
    { label: 'Un chiffre', valid: /[0-9]/.test(password) },
    { label: 'Un caractère spécial', valid: /[^\p{L}\p{N}\s]/u.test(password) },
  ];
}

function readAuthLink() {
  const url = new URL(window.location.href);
  return {
    emailToken: url.searchParams.get('verify_email') || '',
    resetToken: url.searchParams.get('reset_password') || '',
  };
}

function clearAuthLinkParams() {
  const url = new URL(window.location.href);
  url.searchParams.delete('verify_email');
  url.searchParams.delete('reset_password');
  window.history.replaceState({}, '', url);
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="flex flex-col gap-1.5 text-sm font-semibold text-slate-700">
    {label}
    <span className="[&_input]:w-full [&_input]:rounded-lg [&_input]:border [&_input]:border-slate-300 [&_input]:px-3 [&_input]:py-2.5 [&_input]:font-normal [&_input]:outline-none focus-within:[&_input]:border-indigo-500 focus-within:[&_input]:ring-2 focus-within:[&_input]:ring-indigo-100">{children}</span>
  </label>;
}

function PasswordVisibilityButton({ visible, onToggle }: { visible: boolean; onToggle: () => void }) {
  return <button
    type="button"
    onClick={onToggle}
    aria-label={visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
    aria-pressed={visible}
    className="absolute inset-y-0 right-2 z-10 my-auto inline-flex h-8 items-center justify-center rounded-md border-0 bg-transparent px-2 text-indigo-700 shadow-none transition hover:bg-transparent hover:text-indigo-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
  >
    {visible ? <EyeOff aria-hidden="true" className="h-5 w-5" /> : <Eye aria-hidden="true" className="h-5 w-5" />}
  </button>;
}
