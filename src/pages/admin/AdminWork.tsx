import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowDown,
  ArrowUp,
  Briefcase,
  GraduationCap,
  Pencil,
  Plus,
  Save,
  Trash2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/sonner";
import {
  adminCreateWork,
  adminDeleteWork,
  adminListWork,
  adminUpdateWork,
  ApiError,
  clearToken,
  getToken,
  type ApiWork,
  type WorkInput,
  type WorkKind,
} from "@/lib/api";
import { refreshWork } from "@/hooks/useWork";
import { cn } from "@/lib/utils";

const EMPTY_FORM: WorkInput = {
  kind: "Internship",
  role: "",
  company: "",
  location: "",
  start_date: "",
  end_date: "",
  description: "",
  sort_order: 0,
};

export default function AdminWork() {
  const navigate = useNavigate();
  const token = getToken();

  const [items, setItems] = useState<ApiWork[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<WorkInput>(EMPTY_FORM);
  const [current, setCurrent] = useState(false);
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
      setItems(await adminListWork(token));
    } catch (err) {
      if (!handleAuthError(err)) {
        toast.error("Could not load work history", {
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
    setCurrent(false);
    setFormError("");
  };

  const startEdit = (item: ApiWork) => {
    setEditingId(item.id);
    setForm({
      kind: item.kind,
      role: item.role,
      company: item.company,
      location: item.location,
      start_date: item.start_date,
      end_date: item.end_date,
      description: item.description,
      sort_order: item.sort_order,
    });
    setCurrent(item.end_date.trim() === "");
    setFormError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const validate = (): string => {
    if (!form.role.trim()) return "Role / position is required.";
    if (!form.company.trim()) return "Company / organisation is required.";
    if (!form.start_date.trim()) return "Start date is required (e.g. Jun 2024).";
    if (!current && !form.end_date.trim()) return "End date is required, or tick 'Currently working here'.";
    return "";
  };

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validation = validate();
    if (validation) {
      setFormError(validation);
      return;
    }
    if (!token) return;
    setSaving(true);
    setFormError("");
    const payload: WorkInput = {
      ...form,
      role: form.role.trim(),
      company: form.company.trim(),
      location: form.location.trim(),
      start_date: form.start_date.trim(),
      end_date: current ? "" : form.end_date.trim(),
      description: form.description.trim(),
      sort_order: Number.isFinite(form.sort_order) ? Math.max(0, Math.trunc(form.sort_order)) : 0,
    };
    try {
      if (editingId === null) {
        const created = await adminCreateWork(token, payload);
        setItems((prev) => [...prev, created].sort(byOrder));
        toast.success("Work entry added", { description: `"${created.role}" is now live on the portfolio.` });
      } else {
        const updated = await adminUpdateWork(token, editingId, payload);
        setItems((prev) => prev.map((p) => (p.id === updated.id ? updated : p)).sort(byOrder));
        toast.success("Work entry updated", { description: `"${updated.role}" has been saved.` });
      }
      resetForm();
      void refreshWork();
    } catch (err) {
      if (!handleAuthError(err)) {
        const message = err instanceof Error ? err.message : "Something went wrong.";
        setFormError(message);
        toast.error("Could not save work entry", { description: message });
      }
    } finally {
      setSaving(false);
    }
  };

  const onDelete = async (item: ApiWork) => {
    if (!token) return;
    if (!window.confirm(`Delete "${item.role} at ${item.company}"? This cannot be undone.`)) return;
    try {
      await adminDeleteWork(token, item.id);
      setItems((prev) => prev.filter((p) => p.id !== item.id));
      if (editingId === item.id) resetForm();
      toast.success("Work entry deleted", { description: `"${item.role}" was removed.` });
      void refreshWork();
    } catch (err) {
      if (!handleAuthError(err)) {
        toast.error("Could not delete work entry", {
          description: err instanceof Error ? err.message : undefined,
        });
      }
    }
  };

  const move = async (item: ApiWork, direction: -1 | 1) => {
    if (!token) return;
    const index = items.findIndex((p) => p.id === item.id);
    const swapWith = items[index + direction];
    if (!swapWith) return;
    const aOrder = item.sort_order;
    const bOrder = swapWith.sort_order;
    try {
      const [a, b] = await Promise.all([
        adminUpdateWork(token, item.id, {
          ...toInput(item),
          sort_order: bOrder === aOrder ? aOrder + direction : bOrder,
        }),
        adminUpdateWork(token, swapWith.id, {
          ...toInput(swapWith),
          sort_order: bOrder === aOrder ? bOrder - direction : aOrder,
        }),
      ]);
      setItems((prev) => prev.map((p) => (p.id === a.id ? a : p.id === b.id ? b : p)).sort(byOrder));
      void refreshWork();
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
        <h1 className="mt-2 font-outfit text-3xl font-bold tracking-tight text-white sm:text-4xl">Work</h1>
        <p className="mt-2 max-w-2xl font-manrope text-sm text-zinc-400">
          Add your internships and employment history. They appear in the Work section on the
          portfolio, newest first by order.
        </p>
      </div>

      <div className="grid gap-8 xl:grid-cols-[1fr_400px]">
        <section aria-label="Work history list" className="space-y-4">
          {loading ? (
            <div className="pf-glass rounded-2xl p-8 text-center font-manrope text-sm text-zinc-400">
              Loading work history…
            </div>
          ) : items.length === 0 ? (
            <div className="pf-glass rounded-2xl p-8 text-center">
              <p className="font-outfit text-base font-semibold text-white">No work entries yet</p>
              <p className="mt-1 font-manrope text-sm text-zinc-400">
                Use the form to add your first internship or employment entry.
              </p>
            </div>
          ) : (
            items.map((item, index) => {
              const isEmployment = item.kind === "Employment";
              const Icon = isEmployment ? Briefcase : GraduationCap;
              return (
                <article
                  key={item.id}
                  className="pf-glass flex flex-col gap-4 rounded-2xl p-4 sm:flex-row sm:items-start"
                >
                  <span className="pf-gradient-brand flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white">
                    <Icon className="h-5 w-5" />
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-outfit text-base font-semibold text-white">{item.role}</h2>
                      <span
                        className={cn(
                          "rounded-full border px-2 py-0.5 font-outfit text-[11px] font-medium",
                          isEmployment
                            ? "border-brand-orange/30 bg-brand-orange/10 text-brand-orange"
                            : "border-brand-gold/30 bg-brand-gold/10 text-brand-gold",
                        )}
                      >
                        {item.kind}
                      </span>
                      <span className="font-manrope text-[11px] text-zinc-500">
                        Order {item.sort_order}
                      </span>
                    </div>
                    <p className="mt-0.5 font-manrope text-sm text-zinc-300">
                      {item.company}
                      {item.location ? ` · ${item.location}` : ""}
                    </p>
                    <p className="mt-0.5 font-manrope text-xs text-zinc-500">
                      {item.start_date} — {item.end_date || "Present"}
                    </p>
                    {item.description ? (
                      <p className="mt-2 line-clamp-2 font-manrope text-sm text-zinc-400">
                        {item.description}
                      </p>
                    ) : null}
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5 self-end sm:self-center">
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Move ${item.role} up`}
                      disabled={index === 0}
                      onClick={() => void move(item, -1)}
                      className="h-8 w-8 rounded-full text-zinc-400 hover:bg-white/5 hover:text-white disabled:opacity-30"
                    >
                      <ArrowUp className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Move ${item.role} down`}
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
                      aria-label={`Delete ${item.role}`}
                      onClick={() => void onDelete(item)}
                      className="h-8 w-8 rounded-full text-zinc-400 hover:bg-destructive/10 hover:text-destructive-text"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </article>
              );
            })
          )}
        </section>

        <section aria-label="Work form">
          <form onSubmit={onSubmit} noValidate className="pf-glass sticky top-6 rounded-3xl p-6">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="font-outfit text-lg font-semibold text-white">
                {editingId === null ? "Add work entry" : "Edit work entry"}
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
                <Label htmlFor="work-kind" className="font-outfit text-sm text-zinc-200">
                  Type *
                </Label>
                <select
                  id="work-kind"
                  value={form.kind}
                  onChange={(e) => setForm({ ...form, kind: e.target.value as WorkKind })}
                  className="h-10 w-full rounded-xl border border-white/10 bg-white/[0.03] px-3 font-manrope text-sm text-white outline-none focus:border-brand-orange/50"
                >
                  <option value="Internship" className="bg-[#12121f] text-white">
                    Internship
                  </option>
                  <option value="Employment" className="bg-[#12121f] text-white">
                    Employment
                  </option>
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="work-role" className="font-outfit text-sm text-zinc-200">
                  Role / position *
                </Label>
                <Input
                  id="work-role"
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                  placeholder="e.g. Web Developer Intern"
                  className="h-10 rounded-xl border-white/10 bg-white/[0.03] font-manrope text-white placeholder:text-zinc-500"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="work-company" className="font-outfit text-sm text-zinc-200">
                  Company / organisation *
                </Label>
                <Input
                  id="work-company"
                  value={form.company}
                  onChange={(e) => setForm({ ...form, company: e.target.value })}
                  placeholder="e.g. Acme Labs"
                  className="h-10 rounded-xl border-white/10 bg-white/[0.03] font-manrope text-white placeholder:text-zinc-500"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="work-location" className="font-outfit text-sm text-zinc-200">
                  Location
                </Label>
                <Input
                  id="work-location"
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                  placeholder="e.g. Kolkata / Remote"
                  className="h-10 rounded-xl border-white/10 bg-white/[0.03] font-manrope text-white placeholder:text-zinc-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="work-start" className="font-outfit text-sm text-zinc-200">
                    Start *
                  </Label>
                  <Input
                    id="work-start"
                    value={form.start_date}
                    onChange={(e) => setForm({ ...form, start_date: e.target.value })}
                    placeholder="Jun 2024"
                    className="h-10 rounded-xl border-white/10 bg-white/[0.03] font-manrope text-white placeholder:text-zinc-500"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="work-end" className="font-outfit text-sm text-zinc-200">
                    End
                  </Label>
                  <Input
                    id="work-end"
                    value={current ? "Present" : form.end_date}
                    disabled={current}
                    onChange={(e) => setForm({ ...form, end_date: e.target.value })}
                    placeholder="Aug 2024"
                    className="h-10 rounded-xl border-white/10 bg-white/[0.03] font-manrope text-white placeholder:text-zinc-500 disabled:opacity-60"
                  />
                </div>
              </div>

              <label className="flex cursor-pointer items-center gap-2 font-manrope text-sm text-zinc-300">
                <input
                  type="checkbox"
                  checked={current}
                  onChange={(e) => setCurrent(e.target.checked)}
                  className="h-4 w-4 accent-[#ff8a00]"
                />
                Currently working here (shows &ldquo;Present&rdquo;)
              </label>

              <div className="space-y-1.5">
                <Label htmlFor="work-description" className="font-outfit text-sm text-zinc-200">
                  Description
                </Label>
                <Textarea
                  id="work-description"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="What you worked on, responsibilities, achievements…"
                  rows={4}
                  className="rounded-xl border-white/10 bg-white/[0.03] font-manrope text-white placeholder:text-zinc-500"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="work-order" className="font-outfit text-sm text-zinc-200">
                  Order
                </Label>
                <Input
                  id="work-order"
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
                    {saving ? "Saving…" : "Add work entry"}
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

function byOrder(a: ApiWork, b: ApiWork): number {
  return a.sort_order - b.sort_order || String(a.id).localeCompare(String(b.id));
}

function toInput(item: ApiWork): WorkInput {
  return {
    kind: item.kind,
    role: item.role,
    company: item.company,
    location: item.location,
    start_date: item.start_date,
    end_date: item.end_date,
    description: item.description,
    sort_order: item.sort_order,
  };
}
