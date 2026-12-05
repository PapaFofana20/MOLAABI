import { settingsService } from "@/services/settingsService";
import { useStore } from "./useStore";

export function useSettings() {
  const settings = useStore(settingsService.store);
  return { settings, update: settingsService.update, reset: settingsService.reset };
}
