import { Component, type ErrorInfo, type ReactNode } from "react";

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  error: Error | null;
}

/**
 * Filet de sécurité de rendu.
 *
 * Sans lui, une seule exception dans un composant faisait démonter tout
 * l'arbre React : écran blanc total, sans message ni moyen de récupérer.
 * Le repli propose un rechargement, ou une purge des données locales
 * (cause la plus fréquente d'un état corrompu) avant retour à l'accueil.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error("[UI] Erreur de rendu non récupérée :", error, info.componentStack);
  }

  private reset = () => {
    try {
      window.localStorage.clear();
    } catch {
      /* stockage indisponible */
    }
    try {
      window.sessionStorage.clear();
    } catch {
      /* stockage indisponible */
    }
    window.location.assign("/");
  };

  render() {
    if (!this.state.error) return this.props.children;

    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-5 px-6 py-16 text-center">
        <p className="font-serif text-4xl text-brown">Une erreur inattendue s'est produite.</p>
        <p className="max-w-md text-sm leading-relaxed text-brown/65">
          La page n'a pas pu s'afficher. Les données enregistrées côté serveur ne sont pas affectées.
        </p>
        {import.meta.env.DEV && (
          <pre className="max-w-full overflow-auto rounded-xl bg-champagne p-4 text-left text-xs text-brown">
            {this.state.error.message}
          </pre>
        )}
        <div className="flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="rounded-full bg-brown px-5 py-3 text-sm font-semibold text-ivory"
          >
            Recharger la page
          </button>
          <button
            type="button"
            onClick={this.reset}
            className="rounded-full border border-gold/60 px-5 py-3 text-sm font-semibold text-brown"
          >
            Réinitialiser les données locales et revenir à l'accueil
          </button>
        </div>
      </div>
    );
  }
}
