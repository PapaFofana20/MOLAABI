import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { EmptyState } from "@/components/ui/EmptyState";
import { ROUTES } from "@/utils/constants";

export default function NotFoundPage() {
  return (
    <Container className="py-24">
      <EmptyState
        icon="explore_off"
        title="Cette page s'est évaporée"
        description="Le lien que vous avez suivi n'existe plus ou a été déplacé."
        action={<Button to={ROUTES.home} size="lg">Retour à l'accueil</Button>}
      />
    </Container>
  );
}
