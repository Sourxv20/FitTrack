import { useLayoutEffect, type ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";
import { Wordmark } from "../../components/Wordmark";

export function AuthFrame({ title, accent, children }: { title: string; accent: string; children: ReactNode }) {
  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, []);
  return (
    <main className="ft-auth">
      <aside>
        <img src="/strength.jpg" alt="" width="1536" height="1024" />
        <Wordmark />
        <div className="ft-auth-copy">
          <div className="ft-label">
            <i />
            FitTrack training
          </div>
          <p>
            Train smarter.
            <br />
            <em>Run stronger.</em>
          </p>
        </div>
      </aside>
      <section>
        <div className="ft-auth-box">
          <Wordmark />
          <Link className="ft-back" to="/">
            <ArrowLeft size={15} />
            Back to home
          </Link>
          <h1>
            {title} <em>{accent}</em>
          </h1>
          {children}
        </div>
      </section>
    </main>
  );
}
