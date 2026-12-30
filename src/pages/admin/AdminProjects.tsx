import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowDown,
  ArrowUp,
  ExternalLink,
  Pencil,
  Plus,
  Save,
  Trash2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/sonner";
import {
  adminCreateProject,
  adminDeleteProject,
  adminListProjects,
  adminUpdateProject,
  ApiError,
  clearToken,
  getToken,
  type ApiProject,
  type ProjectInput,
} from "@/lib/api";
import { refreshProjects } from "@/hooks/useProjects";

const EMPTY_FORM: ProjectInput = {
  title: "",
  description: "",
  href: "",
  image: "",
  tag: "",
  sort_order: 0,
};

const IMAGE_SUGGESTIONS = [
  "/images/aryan.webp",
  "/images/notebook.webp",
  "/images/krishnaTrix.webp",
  "/images/dhobighat.webp",
];

export default function AdminProjects() {
  const navigate = useNavigate();
  const token = getToken();

  const [projects, setProjects] = useState<ApiProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<ProjectInput>(EMPTY_FORM);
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
      setProjects(await adminListProjects(token));
    } catch (err) {
      if (!handleAuthError(err)) {
        toast.error("Could not load projects", {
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

  if (!token) {
    return null;
  }

  const resetForm = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormError("");
  };

  const startEdit = (project: ApiProject) => {
    setEditingId(project.id);
    setForm({
      title: project.title,
      description: project.description,
      href: project.href,
      image: project.image,
      tag: project.tag,
      sort_order: project.sort_order,
    });
    setFormError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const validateForm = (): string => {
    if (!form.title.trim()) return "Title is required.";
    if (!form.href.trim()) return "Link is required.";
    const href = form.href.trim();
    if (!/^https?:\/\//i.test(href) && !href.startsWith("/")) {
      return "Link must start with http://, https:// or /.";
    }
    return "";
  };

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validation = validateForm();
    if (validation) {
      setFormError(validation);
      return;
    }
    if (!token) return;
    setSaving(true);
    setFormError("");
    const payload: ProjectInput = {
      ...form,
      title: form.title.trim(),
      description: form.description.trim(),
      href: form.href.trim(),
      image: form.image.trim(),
      tag: form.tag.trim(),
      sort_order: Number.isFinite(form.sort_order) ? Math.max(0, Math.trunc(form.sort_order)) : 0,
    };
    try {
      if (editingId === null) {
        const created = await adminCreateProject(token, payload);
        setProjects((prev) => [...prev, created].sort(byOrder));
        toast.success("Project added", { description: `"${created.title}" is now live on the portfolio.` });
      } else {
        const updated = await adminUpdateProject(token, editingId, payload);
        setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)).sort(byOrder));
        toast.success("Project updated", { description: `"${updated.title}" has been saved.` });
      }
      resetForm();
      void refreshProjects();
    } catch (err) {
      if (!handleAuthError(err)) {
        const message = err instanceof Error ? err.message : "Something went wrong.";
        setFormError(message);
        toast.error("Could not save project", { description: message });
      }
    } finally {
      setSaving(false);
    }
  };

  const onDelete = async (project: ApiProject) => {
    if (!token) return;
    if (!window.confirm(`Delete "${project.title}" from the portfolio? This cannot be undone.`)) return;
    try {
      await adminDeleteProject(token, project.id);
      setProjects((prev) => prev.filter((p) => p.id !== project.id));
      if (editingId === project.id) resetForm();
      toast.success("Project deleted", { description: `"${project.title}" was removed.` });
      void refreshProjects();
    } catch (err) {
      if (!handleAuthError(err)) {
        toast.error("Could not delete project", {
          description: err instanceof Error ? err.message : undefined,
        });
      }
    }
  };

  const move = async (project: ApiProject, direction: -1 | 1) => {
    if (!token) return;
    const index = projects.findIndex((p) => p.id === project.id);
    const swapWith = projects[index + direction];
    if (!swapWith) return;
    const current = project.sort_order;
    const other = swapWith.sort_order;
    try {
      const [a, b] = await Promise.all([
        adminUpdateProject(token, project.id, {
          ...toInput(project),
          sort_order: other === current ? current + direction : other,
        }),
        adminUpdateProject(token, swapWith.id, {
          ...toInput(swapWith),
          sort_order: other === current ? other - direction : current,
        }),
      ]);
      setProjects((prev) => prev.map((p) => (p.id === a.id ? a : p.id === b.id ? b : p)).sort(byOrder));
      void refreshProjects();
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
          Projects
        </h1>
        <p className="mt-2 max-w-2xl font-manrope text-sm text-zinc-400">
          Add, edit, reorder or remove the projects shown on the portfolio. Changes go live
          immediately.
        </p>
      </div>

      <div className="grid gap-8 xl:grid-cols-[1fr_400px]">
        {/* Project list */}
        <section aria-label="Projects list" className="space-y-4">
          {loading ? (
            <div className="pf-glass rounded-2xl p-8 text-center font-manrope text-sm text-zinc-400">
              Loading projects…
            </div>
          ) : projects.length === 0 ? (
            <div className="pf-glass rounded-2xl p-8 text-center">
              <p className="font-outfit text-base font-semibold text-white">No projects yet</p>
              <p className="mt-1 font-manrope text-sm text-zinc-400">
                Use the form to add your first project.
              </p>
            </div>
          ) : (
            projects.map((project, index) => (
              <article
                key={project.id}
                className="pf-glass flex flex-col gap-4 rounded-2xl p-4 sm:flex-row sm:items-center"
              >
                <div className="h-24 w-full shrink-0 overflow-hidden rounded-xl bg-white/[0.03] sm:h-20 sm:w-32">
                  {project.image ? (
                    <img
                      src={project.image}
                      alt={`${project.title} preview`}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center font-outfit text-lg font-bold text-zinc-600">
                      {project.title.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-outfit text-base font-semibold text-white">{project.title}</h2>
                    {project.tag ? (
                      <span className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 font-outfit text-[11px] font-medium text-zinc-300">
                        {project.tag}
                      </span>
                    ) : null}
                    <span className="font-manrope text-[11px] text-zinc-500">
                      Order {project.sort_order}
                    </span>
                  </div>
                  <p className="mt-0.5 truncate font-manrope text-sm text-zinc-400">
                    {project.description || "No description"}
                  </p>
                  <a
                    href={project.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1 inline-flex items-center gap-1 font-manrope text-xs text-brand-orange hover:underline"
                  >
                    {project.href}
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>

                <div className="flex shrink-0 items-center gap-1.5 self-end sm:self-center">
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Move ${project.title} up`}
                    disabled={index === 0}
                    onClick={() => void move(project, -1)}
                    className="h-8 w-8 rounded-full text-zinc-400 hover:bg-white/5 hover:text-white disabled:opacity-30"
                  >
                    <ArrowUp className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Move ${project.title} down`}
                    disabled={index === projects.length - 1}
                    onClick={() => void move(project, 1)}
                    className="h-8 w-8 rounded-full text-zinc-400 hover:bg-white/5 hover:text-white disabled:opacity-30"
                  >
                    <ArrowDown className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => startEdit(project)}
                    className="h-8 rounded-full text-zinc-200 hover:bg-white/5 hover:text-white"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Delete ${project.title}`}
                    onClick={() => void onDelete(project)}
                    className="h-8 w-8 rounded-full text-zinc-400 hover:bg-destructive/10 hover:text-destructive-text"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </article>
            ))
          )}
        </section>

        {/* Add / edit form */}
        <section aria-label="Project form">
          <form onSubmit={onSubmit} noValidate className="pf-glass sticky top-6 rounded-3xl p-6">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="font-outfit text-lg font-semibold text-white">
                {editingId === null ? "Add project" : "Edit project"}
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
                <Label htmlFor="project-title" className="font-outfit text-sm text-zinc-200">
                  Title *
                </Label>
                <Input
                  id="project-title"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="e.g. Aryan Photography"
                  className="h-10 rounded-xl border-white/10 bg-white/[0.03] font-manrope text-white placeholder:text-zinc-500"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="project-href" className="font-outfit text-sm text-zinc-200">
                  Link *
                </Label>
                <Input
                  id="project-href"
                  value={form.href}
                  onChange={(e) => setForm({ ...form, href: e.target.value })}
                  placeholder="https://example.com"
                  className="h-10 rounded-xl border-white/10 bg-white/[0.03] font-manrope text-white placeholder:text-zinc-500"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="project-description" className="font-outfit text-sm text-zinc-200">
                  Description
                </Label>
                <Input
                  id="project-description"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="One-line summary"
                  className="h-10 rounded-xl border-white/10 bg-white/[0.03] font-manrope text-white placeholder:text-zinc-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="project-tag" className="font-outfit text-sm text-zinc-200">
                    Tag
                  </Label>
                  <Input
                    id="project-tag"
                    value={form.tag}
                    onChange={(e) => setForm({ ...form, tag: e.target.value })}
                    placeholder="e.g. Photography"
                    className="h-10 rounded-xl border-white/10 bg-white/[0.03] font-manrope text-white placeholder:text-zinc-500"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="project-order" className="font-outfit text-sm text-zinc-200">
                    Order
                  </Label>
                  <Input
                    id="project-order"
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
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="project-image" className="font-outfit text-sm text-zinc-200">
                  Image URL
                </Label>
                <Input
                  id="project-image"
                  value={form.image}
                  onChange={(e) => setForm({ ...form, image: e.target.value })}
                  placeholder="/images/aryan.webp or https://…"
                  className="h-10 rounded-xl border-white/10 bg-white/[0.03] font-manrope text-white placeholder:text-zinc-500"
                />
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {IMAGE_SUGGESTIONS.map((src) => (
                    <button
                      key={src}
                      type="button"
                      onClick={() => setForm({ ...form, image: src })}
                      className="rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1 font-manrope text-[11px] text-zinc-400 transition-colors hover:border-brand-orange/50 hover:text-white"
                    >
                      {src.replace("/images/", "")}
                    </button>
                  ))}
                </div>
              </div>

              {form.image.trim() ? (
                <div className="overflow-hidden rounded-xl border border-white/10 bg-white/[0.03]">
                  <img
                    src={form.image.trim()}
                    alt="Project preview"
                    className="h-32 w-full object-cover"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).style.display = "none";
                    }}
                  />
                </div>
              ) : null}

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
                    {saving ? "Saving…" : "Add project"}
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

function byOrder(a: ApiProject, b: ApiProject): number {
  return a.sort_order - b.sort_order || String(a.id).localeCompare(String(b.id));
}

function toInput(project: ApiProject): ProjectInput {
  return {
    title: project.title,
    description: project.description,
    href: project.href,
    image: project.image,
    tag: project.tag,
    sort_order: project.sort_order,
  };
}
