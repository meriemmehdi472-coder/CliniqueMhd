import { useEffect, useState } from 'react';
import { resendVerification, requestPasswordReset, resetPassword, verifyEmail } from '../../lib/authApi';

type Mode = 'login' | 'register' | 'forgot' | 'reset' | 'resend';

interface AuthScreenProps {
  onAuthenticated: (mode: 'login' | 'register', payload: Record<string, FormDataEntryValue>) => Promise<unknown>;
}

export function AuthScreen({ onAuthenticated }: AuthScreenProps) {
  const [linkState] = useState(readAuthLink);
  const [mode, setMode] = useState<Mode>(linkState.resetToken ? 'reset' : 'login');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(Boolean(linkState.emailToken));
  const resetToken = linkState.resetToken;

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
    setBusy(true);
    const form = event.currentTarget;
    const payload = Object.fromEntries(new FormData(form).entries());
    try {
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
      } else if (mode === 'resend') {
        await resendVerification(String(payload.email || ''));
        setNotice('Si un compte non confirmé correspond à cette adresse, un e-mail va être envoyé.');
        setMode('login');
      } else {
        await resetPassword(resetToken, String(payload.password || ''), String(payload.password_confirmation || ''));
        setNotice('Mot de passe modifié. Tu peux te connecter.');
        setMode('login');
      }
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Impossible de contacter le serveur.');
    } finally {
      setBusy(false);
    }
  }

  const title: Record<Mode, string> = {
    login: 'Connexion', register: 'Créer mon compte patient', forgot: 'Mot de passe oublié',
    reset: 'Choisir un nouveau mot de passe', resend: 'Renvoyer le mail de confirmation',
  };
  const description: Record<Mode, string> = {
    login: 'Connectez-vous à votre espace sécurisé.', register: 'Créez votre espace patient en quelques instants.',
    forgot: 'Saisis ton adresse e-mail pour recevoir un lien de réinitialisation.',
    reset: 'Choisis un mot de passe sécurisé de 12 caractères minimum.',
    resend: 'Saisis l’adresse utilisée lors de la création de ton compte.',
  };

  return (
    <main className="grid min-h-screen place-items-center bg-gradient-to-br from-violet-50 to-amber-50 px-5 py-10">
      <form className="flex w-full max-w-md flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-8 shadow-xl shadow-slate-900/5 sm:p-10" onSubmit={submit}>
        <div className="text-xl font-bold text-slate-900">🩺 Clinique<span className="text-sky-600">Mhd</span></div>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{title[mode]}</h1>
          <p className="mt-1 text-sm text-slate-500">{description[mode]}</p>
        </div>
        {(mode === 'register') && <>
          <Field label="Nom"><input name="nom" autoComplete="family-name" required /></Field>
          <Field label="Prénom"><input name="prenom" autoComplete="given-name" required /></Field>
          <Field label="Date de naissance"><input name="date_naissance" type="date" /></Field>
        </>}
        {(mode === 'login' || mode === 'register' || mode === 'forgot' || mode === 'resend') &&
          <Field label="Email"><input name="email" type="email" autoComplete="email" required /></Field>}
        {(mode === 'login' || mode === 'register' || mode === 'reset') && <>
          <Field label="Mot de passe"><input name="password" type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} minLength={mode === 'login' ? 8 : 12} required /></Field>
          {mode !== 'login' && <small className="-mt-3 text-slate-500">12 caractères minimum.</small>}
        </>}
        {(mode === 'register' || mode === 'reset') &&
          <Field label="Confirmer le mot de passe"><input name="password_confirmation" type="password" autoComplete="new-password" minLength={12} required /></Field>}
        {notice && <div role="status" className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{notice}</div>}
        {error && <div role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}
        <button disabled={busy} className="rounded-lg bg-indigo-600 px-5 py-3 font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-wait disabled:opacity-60">
          {busy ? 'Veuillez patienter…' : ({ login: 'Se connecter', register: 'Créer mon compte', forgot: 'Envoyer le lien', reset: 'Modifier le mot de passe', resend: 'Renvoyer le mail' } as Record<Mode, string>)[mode]}
        </button>
        <div className="flex flex-col items-start gap-2 text-sm font-medium text-indigo-700">
          {mode === 'login' && <>
            <button type="button" className="hover:underline" onClick={() => { setMode('forgot'); setError(''); setNotice(''); }}>Mot de passe oublié ?</button>
            <button type="button" className="hover:underline" onClick={() => { setMode('resend'); setError(''); setNotice(''); }}>Renvoyer le mail de confirmation</button>
            <button type="button" className="hover:underline" onClick={() => { setMode('register'); setError(''); setNotice(''); }}>Pas encore de compte ? Créer un compte</button>
          </>}
          {mode !== 'login' && <button type="button" className="hover:underline" onClick={() => { setMode('login'); setError(''); setNotice(''); }}>Retour à la connexion</button>}
        </div>
      </form>
    </main>
  );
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
