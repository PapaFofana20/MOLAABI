import { cn } from "@/utils/cn";

export type SocialNetwork = "instagram" | "facebook" | "tiktok" | "whatsapp";

const paths: Record<SocialNetwork, React.ReactNode> = {
  instagram: (
    <>
      <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.2" cy="6.8" r="0.6" fill="currentColor" />
    </>
  ),
  facebook: <path d="M14.5 21v-8h2.7l.5-3.2h-3.2V7.9c0-.9.4-1.7 1.8-1.7h1.5V3.4S16.1 3.2 15 3.2c-2.5 0-4.2 1.5-4.2 4.3v2.3H8v3.2h2.8V21" />,
  tiktok: <path d="M14 3v11.2a3.7 3.7 0 1 1-3.7-3.7M14 3c.3 2.6 1.9 4.3 4.7 4.5" />,
  whatsapp: (
    <>
      <path d="M4 20l1.2-4.1A8 8 0 1 1 8.2 19z" />
      <path d="M9.2 8.6c.3 2.6 2.4 4.9 5.2 5.7l1-1.2-1.8-.9-.8.6c-.9-.4-1.6-1.100-2-2l.6-.8-.9-1.800z" />
    </>
  ),
};

interface SocialIconProps {
  network: SocialNetwork;
  className?: string;
}

export function SocialIcon({ network, className }: SocialIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={cn("size-5", className)}
    >
      {paths[network]}
    </svg>
  );
}
