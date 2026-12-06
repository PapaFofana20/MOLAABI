import { useEffect, useState } from "react";
import { authService } from "@/services/authService";
import { useStore } from "./useStore";

export function useAuth() {
  const session = useStore(authService.store);
  const [valid, setValid] = useState<boolean | null>(null);

  useEffect(() => {
    let active = true;
    setValid(null);
    authService
      .isAuthenticated()
      .then((result) => {
        if (active) setValid(result);
      })
      .catch(() => {
        if (active) setValid(false);
      });
    return () => {
      active = false;
    };
  }, [session]);

  return {
    session,
    isAuthenticated: session !== null && valid !== false,
    checking: valid === null && session !== null,
    login: authService.login,
    logout: authService.logout,
  };
}
