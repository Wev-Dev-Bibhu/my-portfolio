import { Github, Linkedin, MessageCircle, type LucideProps } from "lucide-react";
import type { Social } from "@/data/portfolio";

const ICONS = {
  linkedin: Linkedin,
  github: Github,
  whatsapp: MessageCircle,
} as const;

export function SocialIcon({ icon, ...props }: { icon: Social["icon"] } & LucideProps) {
  const Icon = ICONS[icon] ?? MessageCircle;
  return <Icon {...props} />;
}
