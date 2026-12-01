import '../pages/auth/auth.css';

export default function AuthShell({ title, subtitle, children, footer }) {
  return (
    <div className="auth">
      <aside className="auth__story">
        <p className="auth__brand">Societal Innovation Collaboration Portal</p>
        <p className="auth__lead">
          From a problem in a Jharkhand village to a working solution.
        </p>
      </aside>

      <main className="auth__main">
        <div className="auth__card">
          <h1>{title}</h1>
          <p className="auth__sub">{subtitle}</p>
          {children}
          <p className="auth__foot">{footer}</p>
        </div>
      </main>
    </div>
  );
}
