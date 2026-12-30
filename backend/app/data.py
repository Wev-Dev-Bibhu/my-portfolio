"""
Portfolio content served by the read-only content API.

Kept in sync by hand with the frontend's src/data/portfolio.ts — the frontend
still renders from its own copy so the site works as a static export; this API
exists for tooling / future dynamic clients.
"""
from app.schemas import ProfileOut, ProjectOut, SkillOut, SocialOut

PROFILE = ProfileOut(
    name="Bibhuti Ranjan Das",
    short_name="Bibhu",
    role="B.Tech Electrical & Electronics Engineer and Full Stack Web Developer",
    email="iambibhutidas@gmail.com",
    phone="+91 81180 10606",
    whatsapp="https://wa.me/+918118010606/?text=Hii..%20%20I'm%20interested%20to%20hire%20you",
    resume="/RESUME.pdf",
    about=(
        "Hey folks ! This is Bibhuti Rajan Das, a keen learner and an organised developer in "
        "Full Stack Web Developer, with ever growing knowledge and experience."
    ),
    about_secondary=(
        "Few of my works are been provided in this portfolio. You can go through this and "
        "approach me anytime you wish."
    ),
    socials=[
        SocialOut(label="Facebook", href="https://www.facebook.com/rocky.sid.547", icon="facebook"),
        SocialOut(
            label="LinkedIn",
            href="https://www.linkedin.com/in/bibhuti-ranjan-das-3ba258201",
            icon="linkedin",
        ),
        SocialOut(
            label="Instagram",
            href="https://instagram.com/whitedevil_2050?utm_medium=copy_link",
            icon="instagram",
        ),
        SocialOut(label="Github", href="https://github.com/Wev-Dev-Bibhu", icon="github"),
        SocialOut(label="WhatsApp", href="https://wa.me/+918118010606", icon="whatsapp"),
    ],
    projects=[
        ProjectOut(
            title="Aryan Photography",
            description="Click your best Moments",
            href="https://aryan-photography.netlify.app/",
            image="/images/aryan.webp",
            tag="Photography",
        ),
        ProjectOut(
            title="Giet Notes",
            description="Get your notes here",
            href="http://gietnotes.epizy.com/",
            image="/images/notebook.webp",
            tag="Education",
        ),
        ProjectOut(
            title="KrishnaTrix",
            description="Website making company",
            href="https://digitalpreneurservice.000webhostapp.com/",
            image="/images/krishnaTrix.webp",
            tag="Agency",
        ),
        ProjectOut(
            title="dHOBIGHAT",
            description="Book your laundry service Now !!",
            href="https://dhobighat.000webhostapp.com/",
            image="/images/dhobighat.webp",
            tag="Laundry Service",
        ),
    ],
    skills=[
        SkillOut(name="Python", level=50),
        SkillOut(name="C", level=50),
        SkillOut(name="Java", level=50),
        SkillOut(name="HTML, CSS, Javascript", level=78),
        SkillOut(name="Wordpress", level=50),
        SkillOut(name="Bootstrap", level=65),
        SkillOut(name="PHP", level=60),
        SkillOut(name="MySQL", level=65),
        SkillOut(name="React JS", level=70),
        SkillOut(name="Laravel", level=30),
    ],
)
