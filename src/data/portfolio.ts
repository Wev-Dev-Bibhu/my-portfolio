export const PROFILE = {
  name: "Bibhuti Ranjan Das",
  shortName: "Bibhu",
  role: "B.Tech Electrical & Electronics Engineer and Full Stack Web Developer",
  email: "iambibhutidas@gmail.com",
  phone: "+91 81180 10606",
  whatsapp:
    "https://wa.me/+918118010606/?text=Hii..%20%20I'm%20interested%20to%20hire%20you",
  whatsappPlain: "https://wa.me/+918118010606",
  resume: "/RESUME.pdf",
  photo: "/images/bibhu.webp",
  about:
    "Hey folks ! This is Bibhuti Rajan Das, a keen learner and an organised developer in Full Stack Web Developer, with ever growing knowledge and experience.",
  aboutSecondary:
    "Few of my works are been provided in this portfolio. You can go through this and approach me anytime you wish.",
} as const;

export type Social = {
  label: string;
  href: string;
  icon: "facebook" | "linkedin" | "instagram" | "github" | "whatsapp";
  /** brand hover colour */
  color: string;
};

export const SOCIALS: Social[] = [
  { label: "Facebook", href: "https://www.facebook.com/rocky.sid.547", icon: "facebook", color: "#3B5999" },
  {
    label: "LinkedIn",
    href: "https://www.linkedin.com/in/bibhuti-ranjan-das-3ba258201",
    icon: "linkedin",
    color: "#318ffa",
  },
  {
    label: "Instagram",
    href: "https://instagram.com/whitedevil_2050?utm_medium=copy_link",
    icon: "instagram",
    color: "#e1306c",
  },
  { label: "Github", href: "https://github.com/Wev-Dev-Bibhu", icon: "github", color: "#333" },
  { label: "WhatsApp", href: PROFILE.whatsappPlain, icon: "whatsapp", color: "#25d366" },
];

export type Project = {
  title: string;
  description: string;
  href: string;
  image: string;
  tag: string;
};

export const PROJECTS: Project[] = [
  {
    title: "Aryan Photography",
    description: "Click your best Moments",
    href: "https://aryan-photography.netlify.app/",
    image: "/images/aryan.webp",
    tag: "Photography",
  },
  {
    title: "Giet Notes",
    description: "Get your notes here",
    href: "http://gietnotes.epizy.com/",
    image: "/images/notebook.webp",
    tag: "Education",
  },
  {
    title: "KrishnaTrix",
    description: "Website making company",
    href: "https://digitalpreneurservice.000webhostapp.com/",
    image: "/images/krishnaTrix.webp",
    tag: "Agency",
  },
  {
    title: "dHOBIGHAT",
    description: "Book your laundry service Now !!",
    href: "https://dhobighat.000webhostapp.com/",
    image: "/images/dhobighat.webp",
    tag: "Laundry Service",
  },
];
