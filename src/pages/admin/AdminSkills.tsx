import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowDown, ArrowUp, Pencil, Plus, Save, Sparkles, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/sonner";
import {
  adminCreateCoreSkill,
  adminDeleteCoreSkill,
  adminListCoreSkills,
  adminUpdateCoreSkill,
  ApiError,
  clearToken,
  getToken,
  type ApiCoreSkill,
  type CoreSkillInput,
} from "@/lib/api";
import { refreshCoreSkills } from "@/hooks/useCoreSkills";

const EMPTY_FORM: CoreSkillInput = { name: "", level: 80, sort_order: 0 };

export default function AdminSkills() {
  const navigate = useNavigate();
  const token = getToken();

  const [items, setItems] = useState<ApiCoreSkill[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<CoreSkillInput>(EMPTY_FORM);
  const [formError, setFormError] = useState("");

  const handleAuthError = useCallback(
    (err: unknown) => {
      if (err instanceof ApiError && err.status === 401) {
        clearToken();
        toast.error("Session expired", { description: "Please sign in again." });
        navigate("/admin-login", { replace: true });
        return true;
      }
      return false;
    },
    [navigate],
  );

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      setItems(await adminListCoreSkills(token));
    } catch (err) {
      if (!handleAuthError(err)) {
        toast.error("Could not load core skills", {
          description: err instanceof Error ? err.message : undefined,
        });
      }
    } finally {
      setLoading(false);
    }
  }, [token, handleAuthError]);

  useEffect(() => {
    void load();
  }, [load]);

  if (!token) return null;

  const resetForm = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormError("");
  };

  const startEdit = (item: ApiCoreSkill) => {
    setEditingId(item.id);
    setForm({ name: item.name, level: item.level, sort_order: item.sort_order });
    setFormError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = form.name.trim();
    if (!name) {
      setFormError("Skill name is required.");
      return;
    }
    if (!Number.isFinite(form.level) || form.level < 0 || form.level > 100) {
      setFormError("Level must be between 0 and 100.");
      return;
    }
    if (!token) return;
    setSaving(true);
    setFormError("");
    const payload: CoreSkillInput = {
      name,
      level: Math.round(form.level),
      sort_order: Number.isFinite(form.sort_order) ? Math.max(0, Math.trunc(form.sort_order)) : 0,
    };
    try {
      if (editingId === null) {
        const created = await adminCreateCoreSkill(token, payload);
        setItems((prev) => [...prev, created].sort(byOrder));
        toast.success("Skill added", { description: `"${created.name}" is now live on the portfolio.` });
      } else {
        const updated = await adminUpdateCoreSkill(token, editingId, payload);
        setItems((prev) => prev.map((p) => (p.id === updated.id ? updated : p)).sort(byOrder));
        toast.success("Skill updated", { description: `"${updated.name}" has been saved.` });
      }
      resetForm();
      void refreshCoreSkills();
    } catch (err) {
      if (!handleAuthError(err)) {
        const message = err instanceof Error ? err.message : "Something went wrong.";
        setFormError(message);
        toast.error("Could not save skill", { description: message });
      }
    } finally {
      setSaving(false);
    }
  };

  const onDelete = async (item: ApiCoreSkill) => {
    if (!token) return;
    if (!window.confirm(`Delete "${item.name}" from Core Skills? This cannot be undone.`)) return;
    try {
      await adminDeleteCoreSkill(token, item.id);
      setItems((prev) => prev.filter((p) => p.id !== item.id));
      if (editingId === item.id) resetForm();
      toast.success("Skill deleted", { description: `"${item.name}" was removed.` });
      void refreshCoreSkills();
    } catch (err) {
      if (!handleAuthError(err)) {
        toast.error("Could not delete skill", {
          description: err instanceof Error ? err.message : undefined,
        });
      }
    }
  };

  const move = async (item: ApiCoreSkill, direction: -1 | 1) => {
    if (!token) return;
    const index = items.findIndex((p) => p.id === item.id);
    const swapWith = items[index + direction];
    if (!swapWith) return;
    const aOrder = item.sort_order;
    const bOrder = swapWith.sort_order;
    try {
      const [a, b] = await Promise.all([
        adminUpdateCoreSkill(token, item.id, {
          name: item.name,
          level: item.level,
          sort_order: bOrder === aOrder ? aOrder + direction : bOrder,
        }),
        adminUpdateCoreSkill(token, swapWith.id, {
          name: swapWith.name,
          level: swapWith.level,
          sort_order: bOrder === aOrder ? bOrder - direction : aOrder,
        }),
      ]);
      setItems((prev) => prev.map((p) => (p.id === a.id ? a : p.id === b.id ? b : p)).sort(byOrder));
      void refreshCoreSkills();
    } catch (err) {
      if (!handleAuthError(err)) {
        toast.error("Could not reorder", {
          description: err instanceof Error ? err.message : undefined,
        });
      }
    }
  };

  return (
    <>
      <div className="mb-8">
        <p className="font-outfit text-xs font-semibold uppercase tracking-[0.25em] text-brand-orange">
          Admin section
        </p>
        <h1 className="mt-2 font-outfit text-3xl font-bold tracking-tight text-white sm:text-4xl">
          Core Skills
        </h1>
        <p className="mt-2 max-w-2xl font-manrope text-sm text-zinc-400">
          Add, edit, reorder or remove the skills shown in the Core Skills section on the portfolio.
        </p>
      </div>

      <div className="grid gap-8 xl:grid-cols-[1fr_400px]">
        <section aria-label="Core skills list" className="space-y-3">
          {loading ? (
            <div className="pf-glass rounded-2xl p-8 text-center font-manrope text-sm text-zinc-400">
              Loading core skills…
            </div>
          ) : items.length === 0 ? (
            <div className="pf-glass rounded-2xl p-8 text-center">
              <p className="font-outfit text-base font-semibold text-white">No skills yet</p>
              <p className="mt-1 font-manrope text-sm text-zinc-400">
                Use the form to add your first core skill.
              </p>
            </div>
          ) : (
            items.map((item, index) => (
              <article key={item.id} className="pf-glass rounded-2xl p-4">
                <div className="flex items-center gap-3">
                  <span className="pf-gradient-brand flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white">
                    <Sparkles className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-outfit text-base font-semibold text-white">{item.name}</h2>
                      <span className="font-outfit text-xs font-bold text-brand-orange">{item.level}%</span>
                      <span className="font-manrope text-[11px] text-zinc-500">Order {item.sort_order}</span>
                    </div>
                    <div className="pf-skill-track mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
                      <div
                        className="pf-skill-fill pf-gradient-brand h-full rounded-full"
                        style={{ width: `${Math.max(0, Math.min(100, item.level))}%` }}
                      />
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Move ${item.name} up`}
                      disabled={index === 0}
                      onClick={() => void move(item, -1)}
                      className="h-8 w-8 rounded-full text-zinc-400 hover:bg-white/5 hover:text-white disabled:opacity-30"
                    >
                      <ArrowUp className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Move ${item.name} down`}
                      disabled={index === items.length - 1}
                      onClick={() => void move(item, 1)}
                      className="h-8 w-8 rounded-full text-zinc-400 hover:bg-white/5 hover:text-white disabled:opacity-30"
                    >
                      <ArrowDown className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => startEdit(item)}
                      className="h-8 rounded-full text-zinc-200 hover:bg-white/5 hover:text-white"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Edit
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Delete ${item.name}`}
                      onClick={() => void onDelete(item)}
                      className="h-8 w-8 rounded-full text-zinc-400 hover:bg-destructive/10 hover:text-destructive-text"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </article>
            ))
          )}
        </section>

        <section aria-label="Core skill form">
          <form onSubmit={onSubmit} noValidate className="pf-glass sticky top-6 rounded-3xl p-6">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="font-outfit text-lg font-semibold text-white">
                {editingId === null ? "Add skill" : "Edit skill"}
              </h2>
              {editingId !== null ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={resetForm}
                  className="h-8 rounded-full text-zinc-300 hover:bg-white/5 hover:text-white"
                >
                  <X className="h-4 w-4" />
                  Cancel
                </Button>
              ) : null}
            </div>

            <div className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="skill-name" className="font-outfit text-sm text-zinc-200">
                  Skill name *
                </Label>
                <Input
                  id="skill-name"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Problem Solving"
                  className="h-10 rounded-xl border-white/10 bg-white/[0.03] font-manrope text-white placeholder:text-zinc-500"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="skill-level" className="font-outfit text-sm text-zinc-200">
                  Level — {form.level}%
                </Label>
                <input
                  id="skill-level"
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={Number.isFinite(form.level) ? form.level : 0}
                  onChange={(e) => setForm({ ...form, level: Number(e.target.value) })}
                  className="w-full accent-[#ff8a00]"
                />
                <Input
                  type="number"
                  min={0}
                  max={100}
                  value={form.level}
                  onChange={(e) =>
                    setForm({ ...form, level: e.target.value === "" ? 0 : Number(e.target.value) })
                  }
                  className="h-10 rounded-xl border-white/10 bg-white/[0.03] font-manrope text-white"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="skill-order" className="font-outfit text-sm text-zinc-200">
                  Order
                </Label>
                <Input
                  id="skill-order"
                  type="number"
                  min={0}
                  max={9999}
                  value={form.sort_order}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      sort_order: e.target.value === "" ? 0 : Number(e.target.value),
                    })
                  }
                  className="h-10 rounded-xl border-white/10 bg-white/[0.03] font-manrope text-white"
                />
              </div>

              {formError ? (
                <p
                  role="alert"
                  className="rounded-xl border border-destructive/40 bg-destructive/10 px-3 py-2 font-manrope text-sm text-destructive-text"
                >
                  {formError}
                </p>
              ) : null}

              <Button type="submit" disabled={saving} className="pf-btn-primary w-full !rounded-full">
                {editingId === null ? (
                  <>
                    {saving ? "Saving…" : "Add skill"}
                    <Plus className="h-4 w-4" />
                  </>
                ) : (
                  <>
                    {saving ? "Saving…" : "Save changes"}
                    <Save className="h-4 w-4" />
                  </>
                )}
              </Button>
            </div>
          </form>
        </section>
      </div>
    </>
  );
}

function byOrder(a: ApiCoreSkill, b: ApiCoreSkill): number {
  return a.sort_order - b.sort_order || a.id - b.id;
}
