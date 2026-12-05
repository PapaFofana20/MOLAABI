import { authService } from "@/services/authService";
import { useStore } from "./useStore";

export function useAuth() {
  const session = useStore(authService.store);
  return { session, isAuthenticated: session !== null, login: authService.login, logout: authService.logout };
}
