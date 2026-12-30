import { Facebook, Github, Instagram, Linkedin, MessageCircle, type LucideProps } from "lucide-react";
import type { Social } from "@/data/portfolio";

const ICONS = {
  facebook: Facebook,
  linkedin: Linkedin,
  instagram: Instagram,
  github: Github,
  whatsapp: MessageCircle,
} as const;

export function SocialIcon({ icon, ...props }: { icon: Social["icon"] } & LucideProps) {
  const Icon = ICONS[icon] ?? MessageCircle;
  return <Icon {...props} />;
}
