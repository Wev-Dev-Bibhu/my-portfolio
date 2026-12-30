import { useCallback, useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { ImagePlus, Loader2, Mail, Phone, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/sonner";
import {
  adminGetProfile,
  adminUpdateProfile,
  adminUploadProfilePhoto,
  ApiError,
  clearToken,
  getToken,
} from "@/lib/api";
import { refreshProfile } from "@/hooks/useProfile";

const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
const ACCEPTED_TYPES = ["image/png", "image/jpeg", "image/gif", "image/webp"];

export default function AdminProfile() {
  const navigate = useNavigate();
  const token = getToken();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [photo, setPhoto] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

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
      const profile = await adminGetProfile(token);
      setEmail(profile.email);
      setPhone(profile.phone);
      setPhoto(profile.photo);
    } catch (err) {
      if (!handleAuthError(err)) {
        toast.error("Could not load profile", {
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

  const validate = (): string => {
    const value = email.trim();
    if (!value) return "Email is required.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return "Enter a valid email address.";
    const digits = phone.replace(/\D/g, "");
    if (digits.length < 7) return "Enter a valid mobile number (at least 7 digits).";
    return "";
  };

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validation = validate();
    if (validation) {
      setError(validation);
      return;
    }
    setSaving(true);
    setError("");
    try {
      const saved = await adminUpdateProfile(token, {
        email: email.trim(),
        phone: phone.trim(),
        photo: photo.trim(),
      });
      setEmail(saved.email);
      setPhone(saved.phone);
      setPhoto(saved.photo);
      await refreshProfile();
      toast.success("Profile updated", { description: "Your contact details are live on the portfolio." });
    } catch (err) {
      if (!handleAuthError(err)) {
        const message = err instanceof Error ? err.message : "Something went wrong.";
        setError(message);
        toast.error("Could not save profile", { description: message });
      }
    } finally {
      setSaving(false);
    }
  };

  const onPickFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !token) return;

    if (!ACCEPTED_TYPES.includes(file.type)) {
      setError("Unsupported image. Please choose a PNG, JPG, GIF or WEBP file.");
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setError("Image is too large. Maximum size is 2 MB.");
      return;
    }

    setUploading(true);
    setError("");
    try {
      const { url } = await adminUploadProfilePhoto(token, file);
      setPhoto(url);
      toast.success("Photo uploaded", { description: "Click Save changes to publish it." });
    } catch (err) {
      if (!handleAuthError(err)) {
        const message = err instanceof Error ? err.message : "Upload failed.";
        setError(message);
        toast.error("Could not upload photo", { description: message });
      }
    } finally {
      setUploading(false);
    }
  };

  return (
    <>
      <div className="mb-8">
        <p className="font-outfit text-xs font-semibold uppercase tracking-[0.25em] text-brand-orange">
          Admin section
        </p>
        <h1 className="mt-2 font-outfit text-3xl font-bold tracking-tight text-white sm:text-4xl">
          Profile
        </h1>
        <p className="mt-2 max-w-2xl font-manrope text-sm text-zinc-400">
          Update the email address, mobile number and profile photo shown across the portfolio.
        </p>
      </div>

      {loading ? (
        <div className="pf-glass rounded-2xl p-8 text-center font-manrope text-sm text-zinc-400">
          Loading profile…
        </div>
      ) : (
        <form onSubmit={onSubmit} noValidate className="grid gap-8 lg:grid-cols-[1fr_340px]">
          <section aria-label="Contact details" className="pf-glass rounded-3xl p-6 sm:p-7">
            <h2 className="font-outfit text-lg font-semibold text-white">Contact details</h2>
            <p className="mt-1 font-manrope text-sm text-zinc-400">
              Used in the hero button, contact cards and the footer.
            </p>

            <div className="mt-6 space-y-5">
              <div className="space-y-1.5">
                <Label htmlFor="profile-email" className="font-outfit text-sm text-zinc-200">
                  Email address *
                </Label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                  <Input
                    id="profile-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="h-11 rounded-xl border-white/10 bg-white/[0.03] pl-9 font-manrope text-white placeholder:text-zinc-500"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="profile-phone" className="font-outfit text-sm text-zinc-200">
                  Mobile number *
                </Label>
                <div className="relative">
                  <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                  <Input
                    id="profile-phone"
                    type="tel"
                    autoComplete="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 81180 10606"
                    className="h-11 rounded-xl border-white/10 bg-white/[0.03] pl-9 font-manrope text-white placeholder:text-zinc-500"
                  />
                </div>
                <p className="font-manrope text-xs text-zinc-500">
                  The WhatsApp links are generated from this number automatically.
                </p>
              </div>
            </div>
          </section>

          <section aria-label="Profile photo" className="pf-glass h-fit rounded-3xl p-6">
            <h2 className="font-outfit text-lg font-semibold text-white">Profile photo</h2>
            <p className="mt-1 font-manrope text-sm text-zinc-400">
              Shown in the About section. PNG, JPG, GIF or WEBP up to 2 MB.
            </p>

            <div className="mt-5 overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03]">
              {photo ? (
                <img src={photo} alt="Profile preview" className="aspect-square w-full object-cover" />
              ) : (
                <div className="flex aspect-square w-full flex-col items-center justify-center gap-2 text-zinc-500">
                  <ImagePlus className="h-8 w-8" />
                  <span className="font-manrope text-xs">No photo set</span>
                </div>
              )}
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept={ACCEPTED_TYPES.join(",")}
              className="hidden"
              onChange={(e) => void onPickFile(e)}
            />
            <Button
              type="button"
              variant="outline"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              className="mt-4 h-10 w-full rounded-full border-white/10 bg-white/[0.03] font-outfit text-sm text-zinc-200 hover:border-brand-orange/50 hover:text-white"
            >
              {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
              {uploading ? "Uploading…" : "Upload new photo"}
            </Button>

            <div className="mt-4 space-y-1.5">
              <Label htmlFor="profile-photo-url" className="font-outfit text-sm text-zinc-200">
                Or paste an image URL
              </Label>
              <Input
                id="profile-photo-url"
                value={photo}
                onChange={(e) => setPhoto(e.target.value)}
                placeholder="/images/profile.jpg or https://…"
                className="h-10 rounded-xl border-white/10 bg-white/[0.03] font-manrope text-white placeholder:text-zinc-500"
              />
            </div>
          </section>

          <div className="lg:col-span-2">
            {error ? (
              <p
                role="alert"
                className="mb-4 rounded-xl border border-destructive/40 bg-destructive/10 px-3 py-2 font-manrope text-sm text-destructive-text"
              >
                {error}
              </p>
            ) : null}
            <Button type="submit" disabled={saving || uploading} className="pf-btn-primary !rounded-full">
              {saving ? "Saving…" : "Save changes"}
              <Save className="h-4 w-4" />
            </Button>
          </div>
        </form>
      )}
    </>
  );
}
