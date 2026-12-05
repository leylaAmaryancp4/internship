import { LoaderCircle, ShieldCheck, Sparkles } from 'lucide-react';

export default function LoginScreen({ busy, onSubmit }) {
  return (
    <main className="login-shell">
      <div className="login-art">
        <div className="login-brand">
          <span className="brand-mark">
            <Sparkles size={19} />
          </span>
          Adminly
        </div>
        <div className="login-art-copy">
          <span className="eyebrow">YOUR PEOPLE, IN ONE PLACE</span>
          <h1>
            Good teams start with <span>great people.</span>
          </h1>
          <p>
            Admins manage the workspace. Members sign in with the account created for them.
          </p>
          <div className="login-art-note">
            <ShieldCheck size={18} /> Your workspace is private and secure
          </div>
        </div>
        <div className="art-orbit orbit-one" />
        <div className="art-orbit orbit-two" />
        <span className="login-art-footer">A little more human, a lot more organized.</span>
      </div>

      <div className="login-panel">
        <form className="login-form" onSubmit={onSubmit}>
          <div className="mobile-brand">
            <span className="brand-mark">
              <Sparkles size={19} />
            </span>
            Adminly
          </div>
          <span className="eyebrow">WELCOME BACK</span>
          <h2>Sign in to your account</h2>
          <p className="muted-copy">Use your email and password to continue.</p>

          <label className="field-label" htmlFor="login-email">Email address</label>
          <input
            id="login-email"
            name="email"
            type="email"
            autoComplete="username"
            placeholder="you@company.com"
            required
          />

          <div className="password-label">
            <label className="field-label" htmlFor="login-password">Password</label>
          </div>
          <input
            id="login-password"
            name="password"
            type="password"
            autoComplete="current-password"
            placeholder="Enter your password"
            required
          />

          <button className="primary-button login-submit" disabled={busy}>
            {busy ? <LoaderCircle className="animate-spin" size={17} /> : null}
            Sign in
          </button>
          <div className="login-foot">
            <ShieldCheck size={15} /> Secure sign-in
          </div>
        </form>
      </div>
    </main>
  );
}
