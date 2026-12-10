import { useCallback, useEffect, useState } from "react";
import { authService } from "@/services/authService";
import { useStore } from "./useStore";

export function useAuth() {
  const session = useStore(authService.store);
  const [valid, setValid] = useState<boolean | null>(null);

  // Une seule validation au montage : bootstrap restaure une session via le cookie.
  // On ne s'abonne pas à chaque écriture du store (refresh -> écriture -> validation -> boucle).
  useEffect(() => {
    let active = true;
    setValid(null);
    void (async () => {
      try {
        const restored = await authService.bootstrap();
        if (!active) return;
        if (!restored) {
          setValid(false);
          return;
        }
        const result = await authService.isAuthenticated();
        if (active) setValid(result);
      } catch {
        if (active) setValid(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const revalidate = useCallback(async () => {
    try {
      setValid(await authService.isAuthenticated());
    } catch {
      setValid(false);
    }
  }, []);

  // Re-validation uniquement sur les événements explicites d'authentification.
  const login = useCallback(
    async (identifier: string, password: string) => {
      const result = await authService.login(identifier, password);
      setValid(true);
      await revalidate();
      return result;
    },
    [revalidate],
  );

  const logout = useCallback(async () => {
    await authService.logout();
    setValid(false);
  }, []);

  return {
    session,
    isAuthenticated: session !== null && valid === true,
    // `valid === null` = vérification en cours. La session vit désormais en
    // mémoire : au rechargement elle est absente tant que `bootstrap()` n'a pas
    // restauré le cookie, d'où ce test indépendant de `session`.
    checking: valid === null,
    login,
    logout,
    bootstrap: authService.bootstrap,
  };
}
