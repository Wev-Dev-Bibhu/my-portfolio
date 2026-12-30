import { useState, type FormEvent } from "react";
import { Mail, MessageCircle, Phone, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { SectionHeading } from "@/components/SectionHeading";
import { toast } from "@/components/ui/sonner";
import { useProfile } from "@/hooks/useProfile";
import { useReveal } from "@/hooks/useReveal";
import { cn } from "@/lib/utils";

type Errors = Partial<Record<"name" | "email" | "message", string>>;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function validate(values: { name: string; email: string; message: string }): Errors {
  const errors: Errors = {};
  if (!values.name.trim()) errors.name = "Please enter your name.";
  if (!values.email.trim()) errors.email = "Please enter your email.";
  else if (!EMAIL_RE.test(values.email.trim())) errors.email = "Please enter a valid email address.";
  if (!values.message.trim()) errors.message = "Please enter a message.";
  else if (values.message.trim().length < 10) errors.message = "Message should be at least 10 characters.";
  return errors;
}

export function Contact() {
  const { ref, visible } = useReveal(0.1);
  const { profile } = useProfile();
  const [values, setValues] = useState({ name: "", email: "", message: "" });
  const [errors, setErrors] = useState<Errors>({});
  const [submitting, setSubmitting] = useState(false);

  const contactCards = [
    { icon: Mail, label: "Email", value: profile.email, href: `mailto:${profile.email}` },
    { icon: Phone, label: "Phone", value: profile.phone, href: `tel:${profile.phone.replace(/[^\d+]/g, "")}` },
    { icon: MessageCircle, label: "WhatsApp", value: "Chat with me", href: profile.whatsappPlain },
  ];

  const update = (field: keyof typeof values) => (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const next = { ...values, [field]: event.target.value };
    setValues(next);
    // Inline field-level validation: clear the error as soon as the field becomes valid.
    if (errors[field]) {
      const nextErrors = validate(next);
      setErrors((prev) => ({ ...prev, [field]: nextErrors[field] }));
    }
  };

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors = validate(values);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      // Default: POST to the FastAPI backend through the /api proxy (nginx in Docker,
      // Vite dev server locally). Set VITE_CONTACT_ENDPOINT="mailto" to fall back to
      // the visitor's mail client instead, or point it at another API URL.
      const endpoint = (import.meta.env.VITE_CONTACT_ENDPOINT as string | undefined) || "/api/contact";
      if (endpoint === "mailto") {
        const subject = encodeURIComponent(`Portfolio enquiry from ${values.name.trim()}`);
        const body = encodeURIComponent(`${values.message.trim()}\n\n— ${values.name.trim()} (${values.email.trim()})`);
        window.location.href = `mailto:${profile.email}?subject=${subject}&body=${body}`;
        toast.success("Opening your email app…", {
          description: "Your message is ready to send from your mail client.",
        });
      } else {
        const response = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(values),
        });
        if (!response.ok) {
          const detail = await response
            .json()
            .then((data) => (typeof data?.detail === "string" ? data.detail : undefined))
            .catch(() => undefined);
          throw new Error(detail || "Request failed");
        }
        toast.success("Message sent successfully.", {
          description: "Thanks for reaching out — I'll get back to you soon.",
        });
      }
      setValues({ name: "", email: "", message: "" });
      setErrors({});
    } catch (error) {
      toast.error("Could not send the message.", {
        description:
          error instanceof Error && error.message
            ? `${error.message} Or email me directly at ${profile.email}.`
            : `Please try again or email me directly at ${profile.email}.`,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="contact" className="relative py-24 sm:py-32">
      <div ref={ref} className={cn("mx-auto w-full max-w-6xl px-4 sm:px-6 pf-reveal", visible && "pf-reveal-visible")}>
        <SectionHeading
          eyebrow="Get in touch"
          title={
            <>
              Let&apos;s build <span className="pf-brand-text">something together</span>
            </>
          }
          description="Have a project in mind or just want to say hello? Drop a message and I'll get back to you."
        />

        <div className="mt-14 grid gap-6 lg:grid-cols-[0.85fr_1.15fr]">
          <div className="flex flex-col gap-4">
            {contactCards.map((card) => (
              <a
                key={card.label}
                href={card.href}
                target={card.href.startsWith("http") ? "_blank" : undefined}
                rel={card.href.startsWith("http") ? "noopener noreferrer" : undefined}
                className="pf-glass pf-card-hover flex items-center gap-4 rounded-2xl p-4"
              >
                <span className="pf-gradient-brand flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white">
                  <card.icon className="h-5 w-5" />
                </span>
                <span>
                  <span className="block font-outfit text-xs font-semibold uppercase tracking-[0.18em] text-zinc-400">
                    {card.label}
                  </span>
                  <span className="block font-outfit text-base font-semibold text-white">{card.value}</span>
                </span>
              </a>
            ))}
          </div>

          <form onSubmit={onSubmit} noValidate className="pf-glass rounded-3xl p-6 sm:p-8">
            <div className="grid gap-5 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="name" className="font-outfit text-sm text-zinc-200">
                  Name
                </Label>
                <Input
                  id="name"
                  name="name"
                  value={values.name}
                  onChange={update("name")}
                  placeholder="Your name"
                  aria-invalid={Boolean(errors.name)}
                  aria-describedby={errors.name ? "name-error" : undefined}
                  className={cn(
                    "h-11 rounded-xl border-white/10 bg-white/[0.03] font-manrope text-white placeholder:text-zinc-500",
                    errors.name && "border-destructive focus-visible:ring-destructive",
                  )}
                />
                {errors.name ? (
                  <p id="name-error" className="font-manrope text-xs text-destructive-text">
                    {errors.name}
                  </p>
                ) : null}
              </div>

              <div className="space-y-2">
                <Label htmlFor="email" className="font-outfit text-sm text-zinc-200">
                  Email
                </Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  value={values.email}
                  onChange={update("email")}
                  placeholder="you@example.com"
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby={errors.email ? "email-error" : undefined}
                  className={cn(
                    "h-11 rounded-xl border-white/10 bg-white/[0.03] font-manrope text-white placeholder:text-zinc-500",
                    errors.email && "border-destructive focus-visible:ring-destructive",
                  )}
                />
                {errors.email ? (
                  <p id="email-error" className="font-manrope text-xs text-destructive-text">
                    {errors.email}
                  </p>
                ) : null}
              </div>
            </div>

            <div className="mt-5 space-y-2">
              <Label htmlFor="message" className="font-outfit text-sm text-zinc-200">
                Message
              </Label>
              <Textarea
                id="message"
                name="message"
                rows={6}
                value={values.message}
                onChange={update("message")}
                placeholder="Tell me about your project…"
                aria-invalid={Boolean(errors.message)}
                aria-describedby={errors.message ? "message-error" : undefined}
                className={cn(
                  "min-h-[140px] resize-none rounded-xl border-white/10 bg-white/[0.03] font-manrope text-white placeholder:text-zinc-500",
                  errors.message && "border-destructive focus-visible:ring-destructive",
                )}
              />
              {errors.message ? (
                <p id="message-error" className="font-manrope text-xs text-destructive-text">
                  {errors.message}
                </p>
              ) : null}
            </div>

            <Button
              type="submit"
              disabled={submitting}
              className="pf-btn-primary mt-6 w-full !rounded-full sm:w-auto"
            >
              {submitting ? "Sending…" : "Send Message"}
              <Send className="h-4 w-4" />
            </Button>
          </form>
        </div>
      </div>
    </section>
  );
}
