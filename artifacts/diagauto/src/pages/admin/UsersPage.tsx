import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { AppLayout } from "@/components/layout/AppLayout";
import { useAuth } from "@/lib/auth";
import {
  useListUsers,
  useCreateUser,
  useUpdateUser,
  useDeleteUser,
  getListUsersQueryKey,
} from "@workspace/api-client-react";
import type { CreateUserBodyRole, UpdateUserBodyRole } from "@workspace/api-client-react";
import { formatDateTime } from "@/lib/utils";
import { Plus, Trash2, Edit2, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface UserRow {
  id: string;
  email: string;
  name: string;
  phone?: string | null;
  role: string;
  createdAt: string;
}

const ROLE_LABELS: Record<string, string> = {
  superadmin: "Super Admin",
  admin: "Administrateur",
  technician: "Technicien",
  customer: "Client",
};

export default function UsersPage() {
  const { user } = useAuth();
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [showModal, setShowModal] = useState(false);
  const [editingUser, setEditingUser] = useState<UserRow | null>(null);
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    role: "technician",
    password: "",
  });

  const { data, isLoading } = useListUsers();

  const createMutation = useCreateUser({
    mutation: {
      onSuccess: () => {
        void queryClient.invalidateQueries({ queryKey: getListUsersQueryKey() });
        toast({ title: "Utilisateur cree" });
        setShowModal(false);
        resetForm();
      },
      onError: (err) => {
        toast({ title: err instanceof Error ? err.message : "Erreur", variant: "destructive" });
      },
    },
  });

  const updateMutation = useUpdateUser({
    mutation: {
      onSuccess: () => {
        void queryClient.invalidateQueries({ queryKey: getListUsersQueryKey() });
        toast({ title: "Mis a jour" });
        setShowModal(false);
        setEditingUser(null);
        resetForm();
      },
      onError: (err) => {
        toast({ title: err instanceof Error ? err.message : "Erreur", variant: "destructive" });
      },
    },
  });

  const deleteMutation = useDeleteUser({
    mutation: {
      onSuccess: () => {
        void queryClient.invalidateQueries({ queryKey: getListUsersQueryKey() });
        toast({ title: "Utilisateur supprime" });
      },
      onError: (err) => {
        toast({ title: err instanceof Error ? err.message : "Erreur", variant: "destructive" });
      },
    },
  });

  if (!user || user.role !== "superadmin") {
    navigate("/connexion");
    return null;
  }

  const resetForm = () =>
    setForm({ name: "", email: "", phone: "", role: "technician", password: "" });

  const openCreate = () => {
    setEditingUser(null);
    resetForm();
    setShowModal(true);
  };

  const openEdit = (u: UserRow) => {
    setEditingUser(u);
    setForm({ name: u.name, email: u.email, phone: u.phone || "", role: u.role, password: "" });
    setShowModal(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingUser) {
      const data: { name?: string; email?: string; phone?: string; role?: UpdateUserBodyRole; password?: string } = {
        name: form.name,
        email: form.email,
        phone: form.phone,
        role: form.role as UpdateUserBodyRole,
      };
      if (form.password) data.password = form.password;
      updateMutation.mutate({ id: editingUser.id, data });
    } else {
      createMutation.mutate({
        data: {
          email: form.email,
          password: form.password,
          name: form.name,
          phone: form.phone || undefined,
          role: form.role as CreateUserBodyRole,
        },
      });
    }
  };

  const visibleUsers = data?.data?.filter((u) => u.role !== "superadmin" || user.role === "superadmin") || [];

  return (
    <AppLayout title="Utilisateurs">
      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <p className="text-sm text-muted-foreground">
            {data?.total ?? 0} utilisateurs
          </p>
          <button
            onClick={openCreate}
            className="flex items-center gap-2 bg-primary text-white text-sm font-semibold px-4 py-2 rounded-lg hover:bg-primary/90 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Nouvel utilisateur
          </button>
        </div>

        <div className="bg-card border border-border rounded-xl overflow-hidden">
          <table className="w-full">
            <thead className="bg-muted/50">
              <tr>
                {["Nom", "Email", "Role", "Telephone", "Inscrit le", "Actions"].map((h) => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                Array.from({ length: 3 }).map((_, i) => (
                  <tr key={i} className="border-t border-border">
                    {Array.from({ length: 6 }).map((_, j) => (
                      <td key={j} className="px-4 py-3">
                        <div className="h-4 bg-muted rounded animate-pulse" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : visibleUsers.length > 0 ? (
                visibleUsers.map((u) => (
                  <tr key={u.id} className="border-t border-border hover:bg-muted/30 transition-colors">
                    <td className="px-4 py-3 text-sm font-medium">{u.name}</td>
                    <td className="px-4 py-3 text-sm text-muted-foreground">{u.email}</td>
                    <td className="px-4 py-3">
                      <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full font-medium">
                        {ROLE_LABELS[u.role] || u.role}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-muted-foreground">{u.phone || "—"}</td>
                    <td className="px-4 py-3 text-sm text-muted-foreground">{formatDateTime(u.createdAt)}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => openEdit(u)}
                          className="p-1.5 text-muted-foreground hover:text-foreground rounded"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => {
                            if (confirm(`Supprimer ${u.name} ?`)) deleteMutation.mutate({ id: u.id });
                          }}
                          className="p-1.5 text-muted-foreground hover:text-destructive rounded"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-sm text-muted-foreground">
                    Aucun utilisateur
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50" onClick={() => setShowModal(false)} />
          <div className="relative bg-card border border-border rounded-2xl p-6 w-full max-w-md shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-lg">
                {editingUser ? "Modifier" : "Nouvel utilisateur"}
              </h3>
              <button onClick={() => setShowModal(false)} className="text-muted-foreground hover:text-foreground">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-3">
              {[
                { name: "name", label: "Nom", type: "text", required: true },
                { name: "email", label: "Email", type: "email", required: true },
                { name: "phone", label: "Telephone", type: "tel", required: false },
                { name: "password", label: editingUser ? "Nouveau mot de passe" : "Mot de passe", type: "password", required: !editingUser },
              ].map(({ name, label, type, required }) => (
                <div key={name}>
                  <label className="block text-sm font-medium mb-1">{label}</label>
                  <input
                    type={type}
                    value={form[name as keyof typeof form]}
                    onChange={(e) => setForm({ ...form, [name]: e.target.value })}
                    required={required}
                    className="w-full px-3 py-2 border border-input rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                  />
                </div>
              ))}
              <div>
                <label className="block text-sm font-medium mb-1">Role</label>
                <select
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                  className="w-full px-3 py-2 border border-input rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                >
                  <option value="admin">Administrateur</option>
                  <option value="technician">Technicien</option>
                  <option value="customer">Client</option>
                  <option value="superadmin">Super Admin</option>
                </select>
              </div>
              <div className="flex gap-3 mt-4">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 border border-border py-2 rounded-lg text-sm font-medium hover:bg-muted"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-primary text-white py-2 rounded-lg text-sm font-semibold hover:bg-primary/90"
                >
                  {editingUser ? "Modifier" : "Creer"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
