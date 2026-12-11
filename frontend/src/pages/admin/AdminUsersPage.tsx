import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { Navigate } from "react-router-dom";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Container } from "@/components/ui/Container";
import { PageHeader } from "@/components/ui/PageHeader";
import { Select } from "@/components/ui/Select";
import { useAuth } from "@/hooks/useAuth";
import { ROUTES } from "@/utils/constants";
import { ApiError, apiJson } from "@/services/api";

interface AdminUser {
  id: string;
  email: string;
  name: string;
  role: "admin" | "manager" | "adg";
  createdAt: string;
}

interface AdminForm {
  email: string;
  password: string;
  name: string;
  role: AdminUser["role"];
}

const emptyForm: AdminForm = { email: "", password: "", name: "", role: "admin" };

export default function AdminUsersPage() {
  const { session, isAuthenticated, checking } = useAuth();
  const [admins, setAdmins] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<AdminForm>(emptyForm);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [toDelete, setToDelete] = useState<AdminUser | null>(null);

  const loadAdmins = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiJson<unknown>("/api/auth/admin");
      setAdmins(Array.isArray(data) ? (data as AdminUser[]) : []);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Impossible de charger les administrateurs.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated) void loadAdmins();
  }, [isAuthenticated, loadAdmins]);

  // Chaque appel de useAuth revalide la session : tant que la vérification
  // n'est pas terminée, ne pas rediriger (sinon la page se ferme d'elle-même).
  if (checking) return null;
  if (!isAuthenticated) return <Navigate to={ROUTES.admin.login} replace />;
  if (session?.role && session.role !== "admin") {
    return (
      <Container className="py-10">
        <PageHeader title="Accès refusé" description="Seul un administrateur principal peut gérer les accès." />
      </Container>
    );
  }

  const handleChange = (event: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setError("");
    setSuccess("");
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (form.password.length < 10) {
      setError("Le mot de passe doit contenir au moins 10 caractères.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const created = await apiJson<AdminUser>("/api/auth/admin", {
        method: "POST",
        body: JSON.stringify(form),
      });
      setSuccess(`Compte créé pour ${created.email}.`);
      setForm(emptyForm);
      await loadAdmins();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Erreur lors de la création du compte.");
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!toDelete) return;
    setSaving(true);
    try {
      await apiJson<void>(`/api/auth/admin/${encodeURIComponent(toDelete.id)}`, { method: "DELETE" });
      setAdmins((prev) => prev.filter((admin) => admin.id !== toDelete.id));
      setSuccess(`Accès de ${toDelete.name} révoqué.`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Impossible de révoquer l'accès.");
    } finally {
      setToDelete(null);
      setSaving(false);
    }
  };

  return (
    <Container className="py-10 sm:py-16">
      <PageHeader
        title="Administrateurs"
        description="Gérez les accès au tableau de bord (ADG, gérants, etc.)."
        actions={<Button to={ROUTES.admin.dashboard} variant="secondary" shape="pill">Retour au tableau de bord</Button>}
      />

      {error && <div role="alert" className="mb-6 rounded-xl border border-red-300 bg-red-50 p-4 text-red-800">{error}</div>}
      {success && <div role="status" className="mb-6 rounded-xl border border-gold/30 bg-gold/10 p-4 text-brown">{success}</div>}

      <div className="grid gap-8 md:grid-cols-12">
        <div className="md:col-span-4">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1 block text-[11px] font-medium uppercase tracking-[0.18em] text-brown/70">Nom complet</label>
              <input name="name" value={form.name} onChange={handleChange} minLength={2} required className="w-full rounded-full border border-gold/55 bg-ivory px-4 py-3 text-[16px] lg:text-[15px]" placeholder="Ex. Amadou Diallo" />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium uppercase tracking-[0.18em] text-brown/70">E-mail</label>
              <input name="email" type="email" value={form.email} onChange={handleChange} required className="w-full rounded-full border border-gold/55 bg-ivory px-4 py-3 text-[16px] lg:text-[15px]" placeholder="prenom.nom@exemple.com" />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium uppercase tracking-[0.18em] text-brown/70">Mot de passe (10 caractères minimum)</label>
              <input name="password" type="password" value={form.password} onChange={handleChange} minLength={10} required className="w-full rounded-full border border-gold/55 bg-ivory px-4 py-3 text-[16px] lg:text-[15px]" />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium uppercase tracking-[0.18em] text-brown/70">Rôle</label>
              <Select
                ariaLabel="Rôle"
                value={form.role}
                onChange={(value) => setForm((f) => ({ ...f, role: value as typeof form.role }))}
                options={[
                  { value: "admin", label: "Administrateur" },
                  { value: "manager", label: "Gérant" },
                  { value: "adg", label: "ADG" },
                ]}
              />
            </div>
            <Button type="submit" variant="primary" loading={saving} fullWidth>Créer l'accès</Button>
          </form>
        </div>

        <div className="md:col-span-8">
          <div className="rounded-3xl border border-gold/25 bg-ivory p-6 sm:p-8">
            <h2 className="mb-6 font-serif text-2xl text-brown">Administrateurs enregistrés</h2>
            {loading ? (
              <p className="text-center text-brown/60">Chargement…</p>
            ) : admins.length === 0 ? (
              <p className="text-center text-brown/60">Aucun administrateur secondaire pour le moment.</p>
            ) : (
              <ul className="divide-y divide-gold/20">
                {admins.map((admin) => (
                  <li key={admin.id} className="flex flex-col gap-4 py-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="font-bold text-brown">{admin.name}</p>
                      <p className="text-xs text-brown/60">{admin.email}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-gold-deep">{admin.role}</span>
                      <span className="text-[11px] text-brown/55">{new Date(admin.createdAt).toLocaleDateString("fr-FR")}</span>
                      <Button variant="ghost" size="sm" onClick={() => setToDelete(admin)}>Révoquer</Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={toDelete !== null}
        title="Révoquer cet accès"
        description={`Le compte « ${toDelete?.name ?? ""} » ne pourra plus se connecter.`}
        confirmLabel="Révoquer"
        loading={saving}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </Container>
  );
}
