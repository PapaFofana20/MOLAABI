import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { infoModals, type InfoModalKey } from "@/locales/fr";

interface InfoModalProps {
  active: InfoModalKey | null;
  onClose: () => void;
}

export function InfoModal({ active, onClose }: InfoModalProps) {
  const content = active ? infoModals[active] : null;
  return (
    <Modal
      open={!!content}
      onClose={onClose}
      title={content?.title ?? ""}
      footer={<Button onClick={onClose}>Fermer</Button>}
    >
      <div className="space-y-4">
        {content?.paragraphs.map((p) => (
          <p key={p}>{p}</p>
        ))}
      </div>
    </Modal>
  );
}
