import { useCallback, useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { PageHeader } from "@/components/ui/PageHeader";
import { useAuth } from "@/hooks/useAuth";
import { ROUTES } from "@/utils/constants";

const API_BASE = import.meta.env.VITE_API_URL || "";

export default function AdminUsersPage() {
  const { session, isAuthenticated } = useAuth();
  const token = session?.token ?? "";
  const navigate = useNavigate();
  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ email: "", password: "", name: "", role: "admin" });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    if (!isAuthenticated) {
      navigate(ROUTES.admin.login, { replace: true });
      return;
    }
    loadAdmins();
  }, [isAuthenticated, navigate]);

  const loadAdmins = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/auth/admin`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setAdmins(Array.isArray(data) ? data : [data]);
      }
    } catch {
      setError("Impossible de charger les administrateurs.");
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setError("");
    setSuccess("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch(`${API_BASE}/api/auth/admin`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          email: form.email,
          password: form.password,
          name: form.name,
          role: form.role,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Erreur lors de la création.");
        return;
      }
      setSuccess(`Compte créé pour ${data.email}.`);
      setForm({ email: "", password: "", name: "", role: "admin" });
      await loadAdmins();
    } catch {
      setError("Erreur réseau lors de la création du compte.");
    } finally {
      setSaving(false);
    }
  };

  if (!isAuthenticated) return null;

  return (
    <Container className="py-10 sm:py-16">
      <PageHeader
        title="Administrateurs"
        description="Gérez les accès au tableau de bord (ADG, gérants, etc.)."
        actions={
          <Button to={ROUTES.admin.dashboard} variant="secondary" shape="pill">
            Retour au tableau de bord
          </Button>
        }
      />

      {error && (
        <div className="mb-6 rounded-xl border border-brown/30 bg-brown/10 p-4 text-brown">
          {error}
        </div>
      )}
      {success && (
        <div className="mb-6 rounded-xl border border-gold/30 bg-gold/10 p-4 text-brown">
          {success}
        </div>
      )}

      <div className="grid gap-8 md:grid-cols-12">
        {/* Formulaire de création */}
        <div className="md:col-span-4">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-[11px] font-medium uppercase tracking-[0.18em] text-brown/70 mb-1">
                Nom complet
              </label>
              <input
                name="name"
                value={form.name}
                onChange={handleChange}
                className="w-full border border-gold/55 bg-ivory text-brown focus:border-gold-deep focus:outline-none focus:ring-1 focus:ring-gold-de rounded-full px-4 py-3 text-[15px]"
                placeholder="Ex. Amadou Diallo"
                required
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium uppercase tracking-[0.18em] text-brown/70 mb-1">
                E-mail
              </label>
              <input
                name="email"
                type="email"
                value={form.email}
                onChange={handleChange}
                className="w-full border border-gold/55 bg-ivory text-brown focus:border-gold-deep focus:outline-none focus:ring-1 focus:ring-gold-de rounded-full px-4 py-3 text-[15px]"
                placeholder="prenom.nom@exemple.com"
                required
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium uppercase tracking-[0.18em] text-brown/70 mb-1">
                Mot de passe
              </label>
              <input
                name="password"
                type="password"
                value={form.password}
                onChange={handleChange}
                className="w-full border border-gold/55 bg-ivory text-brown focus:border-gold-deep focus:outline-none focus:ring-1 focus:ring-gold-de rounded-full px-4 py-3 text-[15px]"
                required
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium uppercase tracking-[0.18em] text-brown/70 mb-1">
                Rôle
              </label>
              <select
                name="role"
                value={form.role}
                onChange={handleChange}
                className="w-full border border-gold/55 bg-ivory text-brown focus:border-gold-deep focus:outline-none focus:ring-1 focus:ring-gold-de rounded-full px-4 py-3 text-[15px]"
              >
                <option value="admin">Administrateur</option>
                <option value="manager">Gérant</option>
                <option value="adg">ADG</option>
              </select>
            </div>
            <Button type="submit" variant="primary" loading={saving} fullWidth>
              Créer l'accès
            </Button>
          </form>
        </div>

        {/* Liste des admins */}
        <div className="md:col-span-8">
          <div className="rounded-3xl border border-gold/25 bg-ivory p-6 sm:p-8">
            <h2 className="mb-6 font-serif text-2xl text-brown">Administrateurs enregistrés</h2>
            {loading ? (
              <p className="text-center text-brown/60">Chargement…</p>
            ) : admins.length === 0 ? (
              <p className="text-center text-brown/60">Aucun administrateur secondaire pour le moment.</p>
            ) : (
              <ul className="divide-y divide-gold/20">
                {admins.map((a) => (
                  <li key={a.id} className="py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                      <p className="font-bold text-brown">{a.name}</p>
                      <p className="text-xs text-brown/60">{a.email}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-gold-deep">
                        {a.role}
                      </span>
                      <span className="text-[11px] text-brown/55">
                        {new Date(a.created_at).toLocaleDateString("fr-FR")}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </Container>
  );
}
