import Link from "next/link";
import {
  ArrowRight, BadgeCheck, Banknote, BookOpen, Building2, Check, CreditCard,
  FileText, Globe2, Layers, LockKeyhole, Palette, ShieldCheck, Smartphone,
  Users, UserRound, Wallet,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FadeIn, Reveal } from "@/components/shared/ui-bits";

function SectionHeading({
  eyebrow,
  title,
  description,
  align = "left",
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  align?: "left" | "center";
}) {
  return (
    <Reveal className={`max-w-2xl ${align === "center" ? "mx-auto text-center" : ""}`}>
      {eyebrow && <p className="eyebrow mb-3 text-primary">{eyebrow}</p>}
      <h2 className="display text-[2.1rem] sm:text-[2.75rem]">{title}</h2>
      {description && <p className="mt-4 text-[1.02rem] leading-relaxed text-muted-foreground">{description}</p>}
    </Reveal>
  );
}

function WorkspacePreview() {
  return (
    <div className="relative overflow-hidden rounded-2xl border bg-card shadow-lift" aria-label="Illustrative preview of an academy workspace">
      <div className="flex items-center gap-1.5 border-b bg-surface/70 px-4 py-3">
        <span className="h-2.5 w-2.5 rounded-full bg-foreground/15" />
        <span className="h-2.5 w-2.5 rounded-full bg-foreground/15" />
        <span className="h-2.5 w-2.5 rounded-full bg-foreground/15" />
        <span className="ml-3 rounded-md bg-background px-3 py-1 text-[0.65rem] text-muted-foreground">Your academy workspace</span>
      </div>
      <div className="grid md:grid-cols-[180px_1fr]">
        <aside className="hidden border-r bg-surface/50 p-4 md:block">
          <div className="mb-5 flex items-center gap-2">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-primary text-primary-foreground"><BookOpen className="h-4 w-4" /></span>
            <span className="text-xs font-semibold">Your Academy</span>
          </div>
          {[
            ["Overview", Building2],
            ["Academy profile", Palette],
            ["Courses", BookOpen],
            ["Materials", FileText],
            ["Enrolments", Users],
          ].map(([label, Icon], index) => {
            const ItemIcon = Icon as typeof Building2;
            return (
              <div key={label as string} className={`mb-1 flex items-center gap-2 rounded-lg px-2.5 py-2 text-[0.7rem] ${index === 0 ? "bg-card font-medium text-foreground shadow-xs" : "text-muted-foreground"}`}>
                <ItemIcon className="h-3.5 w-3.5" />{label as string}
              </div>
            );
          })}
        </aside>
        <div className="min-w-0 p-4 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs text-muted-foreground">Educator workspace</p>
              <h3 className="mt-1 text-lg font-semibold tracking-tight">Your academy, in one place</h3>
              <p className="mt-1 text-xs text-muted-foreground">A clear home for your courses and learners.</p>
            </div>
            <span className="rounded-lg bg-primary px-3 py-2 text-xs font-medium text-primary-foreground">Manage academy</span>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {[
              [Building2, "Academy profile", "Your brand and public page"],
              [BookOpen, "Courses", "Create and publish"],
              [Users, "Enrolments", "Review learner requests"],
            ].map(([Icon, title, detail]) => {
              const TileIcon = Icon as typeof Building2;
              return (
                <div key={title as string} className="rounded-xl border bg-background/70 p-3">
                  <TileIcon className="h-4 w-4 text-primary" />
                  <p className="mt-3 text-xs font-semibold">{title as string}</p>
                  <p className="mt-1 text-[0.65rem] leading-relaxed text-muted-foreground">{detail as string}</p>
                </div>
              );
            })}
          </div>
          <div className="mt-3 rounded-xl border bg-background/70 p-3 sm:p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold">Course materials</span>
              <span className="text-[0.65rem] text-muted-foreground">Files and learning links</span>
            </div>
            <div className="mt-3 space-y-2">
              {["Lesson notes and documents", "Slides and study resources", "Scheduled or external learning links"].map((item, index) => (
                <div key={item} className="flex items-center gap-2 rounded-lg border bg-card px-3 py-2 text-[0.68rem]">
                  <span className="grid h-6 w-6 place-items-center rounded-md bg-primary-soft text-primary"><FileText className="h-3.5 w-3.5" /></span>
                  <span className="flex-1">{item}</span>
                  <Check className="h-3.5 w-3.5 text-success" />
                </div>
              ))}
            </div>
          </div>
          <p className="mt-3 text-[0.62rem] text-muted-foreground">Illustrative interface preview — not live account data.</p>
        </div>
      </div>
    </div>
  );
}

function Feature({
  id,
  eyebrow,
  title,
  description,
  bullets,
  visual,
  flip = false,
}: {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  bullets: string[];
  visual: React.ReactNode;
  flip?: boolean;
}) {
  return (
    <section id={id} className="container scroll-mt-24 py-16 sm:py-24">
      <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
        <div className={flip ? "lg:order-2" : ""}>
          <SectionHeading eyebrow={eyebrow} title={title} description={description} />
          <Reveal delay={0.08}>
            <ul className="mt-8 grid gap-4 sm:grid-cols-2">
              {bullets.map((item) => (
                <li key={item} className="flex gap-3 text-sm">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border bg-card text-primary shadow-xs"><Check className="h-4 w-4" /></span>
                  <span className="pt-1.5 leading-snug">{item}</span>
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
        <Reveal delay={0.1} className={flip ? "lg:order-1" : ""}>
          <div className="relative">
            <div className="pointer-events-none absolute -inset-6 rounded-[2rem] glow-ink opacity-70" />
            <div className="relative">{visual}</div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

function AcademyCard() {
  return (
    <Card className="overflow-hidden p-4 shadow-soft sm:p-5">
      <div className="h-28 rounded-xl bg-[radial-gradient(ellipse_at_20%_10%,hsl(var(--lumen)/.55),transparent_55%),linear-gradient(135deg,hsl(var(--primary)/.95),hsl(var(--primary)/.45))] sm:h-36" />
      <div className="flex items-end gap-3 px-2 pb-2">
        <div className="-mt-7 grid h-14 w-14 place-items-center rounded-2xl border-4 border-card bg-primary text-primary-foreground shadow-xs"><BookOpen className="h-6 w-6" /></div>
        <div className="min-w-0 pb-1">
          <p className="text-sm font-semibold">Your Academy Name</p>
          <p className="text-xs text-muted-foreground">A public home for your courses</p>
        </div>
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2">
        {["Your logo", "Brand colour", "Academy link"].map((label) => (
          <div key={label} className="rounded-lg border bg-background p-2 text-center text-[0.65rem] text-muted-foreground">{label}</div>
        ))}
      </div>
    </Card>
  );
}

function CourseCard() {
  return (
    <Card className="p-4 shadow-soft sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <div><p className="text-xs text-muted-foreground">Course outline</p><h3 className="mt-1 text-sm font-semibold">Build a structured course</h3></div>
        <span className="rounded-full bg-primary-soft px-2.5 py-1 text-[0.65rem] font-medium text-primary">Draft</span>
      </div>
      <div className="mt-4 space-y-2">
        {[
          ["01", "Course introduction", "Learning overview"],
          ["02", "Add course materials", "Documents and learning links"],
          ["03", "Publish your course", "Make it available to learners"],
        ].map(([number, title, description]) => (
          <div key={number} className="flex items-center gap-3 rounded-xl border bg-background/70 p-3">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-surface text-xs font-semibold text-primary">{number}</span>
            <div className="min-w-0"><p className="text-xs font-medium">{title}</p><p className="mt-0.5 text-[0.65rem] text-muted-foreground">{description}</p></div>
          </div>
        ))}
      </div>
    </Card>
  );
}

function EnrolmentCard() {
  return (
    <Card className="p-4 shadow-soft sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <div><p className="text-xs text-muted-foreground">Enrolment workflow</p><h3 className="mt-1 text-sm font-semibold">Clear learner access states</h3></div>
        <Users className="h-5 w-5 text-primary" />
      </div>
      <div className="mt-4 space-y-3">
        {[
          ["Free course", "Active enrolment", "bg-success-soft text-success"],
          ["Paid course", "Pending review", "bg-warning-soft text-warning"],
          ["After verification", "Approved by educator", "bg-primary-soft text-primary"],
        ].map(([label, status, style]) => (
          <div key={label} className="flex items-center justify-between gap-3 border-b pb-3 last:border-0 last:pb-0">
            <span className="text-xs">{label}</span>
            <span className={`rounded-full px-2.5 py-1 text-[0.65rem] font-medium ${style}`}>{status}</span>
          </div>
        ))}
      </div>
    </Card>
  );
}

export default function MarketingPage() {
  const capabilities = [
    [Palette, "Branded academy", "Create a public academy page with your name, description, logo and brand colour."],
    [BookOpen, "Courses", "Create, edit, price and publish courses for your learners."],
    [FileText, "Course materials", "Attach private documents, slides, images, audio and external learning links."],
    [Users, "Enrolments", "Manage free enrolments and review paid-course requests."],
    [Banknote, "Direct bank transfer", "Students use your configured bank details; you verify transfers and approve enrolments."],
  ] as const;

  const principles = [
    [Globe2, "Your own public presence", "Give learners a clear academy page and a shareable link to discover your courses."],
    [Layers, "One connected workflow", "Keep academy details, courses, learning materials and enrolments together."],
    [LockKeyhole, "Private learning materials", "Course files stay protected and are made available according to enrolment access."],
    [Smartphone, "Designed for everyday devices", "Manage your academy from a phone, tablet or desktop browser."],
  ] as const;

  return (
    <>
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 grid-bg [mask-image:radial-gradient(ellipse_at_top,black_20%,transparent_70%)]" />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[520px] glow-lumen" />
        <div className="container relative pb-12 pt-16 sm:pb-16 sm:pt-24">
          <FadeIn className="mx-auto max-w-3xl text-center">
            <Link href="/product" className="mx-auto mb-6 inline-flex items-center gap-2 rounded-full border bg-card/80 px-3 py-1.5 text-xs text-muted-foreground shadow-xs backdrop-blur transition-colors hover:text-foreground">
              <BadgeCheck className="h-3.5 w-3.5 text-primary" /> The academy platform built around educators <ArrowRight className="h-3 w-3" />
            </Link>
            <h1 className="display text-[3rem] leading-[1] sm:text-[4.6rem]">
              Your Academy. Your Brand.<br className="hidden sm:block" /> <span className="italic text-primary">Your Future.</span>
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-muted-foreground">
              Create your branded online academy, publish courses, organise learning materials and manage student enrolments — in one connected place.
            </p>
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <Button asChild size="xl" variant="ink"><Link href="/get-started">Create Your Academy <ArrowRight /></Link></Button>
              <Button asChild size="xl" variant="outline"><Link href="/product">Explore Lumabela</Link></Button>
            </div>
            <p className="mt-4 text-xs text-muted-foreground">Built for independent educators, tutors and growing academies.</p>
          </FadeIn>
          <FadeIn delay={0.15} className="relative mx-auto mt-14 max-w-5xl">
            <div className="pointer-events-none absolute -inset-x-10 -bottom-10 top-10 rounded-[3rem] bg-primary/10 blur-3xl" />
            <WorkspacePreview />
          </FadeIn>
        </div>
      </section>

      <section className="border-y bg-surface/50">
        <div className="container py-16 sm:py-20">
          <SectionHeading align="center" eyebrow="One workspace" title="The essentials your academy runs on" description="Bring your public academy, courses, learning resources and learner enrolments together instead of managing them across disconnected tools." />
          <div className="mt-12 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {capabilities.map(([Icon, title, description], index) => (
              <Reveal key={title} delay={index * 0.04}>
                <Card className="h-full p-4 transition-shadow hover:shadow-soft">
                  <Icon className="h-5 w-5 text-primary" />
                  <h3 className="mt-3 text-sm font-semibold">{title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{description}</p>
                </Card>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="container py-16 sm:py-24">
        <div className="grid gap-12 lg:grid-cols-[1fr_1.3fr]">
          <SectionHeading eyebrow="Why Lumabela" title="Run your academy with more clarity and less admin." description="Your teaching deserves a professional home. Lumabela brings the everyday work of running an academy into a focused, educator-first experience." />
          <div className="grid gap-4 sm:grid-cols-2">
            {principles.map(([Icon, title, description], index) => (
              <Reveal key={title} delay={index * 0.05}>
                <Card className="h-full p-6">
                  <Icon className="h-5 w-5 text-primary" />
                  <h3 className="mt-4 font-semibold">{title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{description}</p>
                </Card>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <div className="border-t">
        <Feature id="academy" eyebrow="Your academy" title="Give your teaching a home of its own" description="Create a public-facing academy profile that reflects your identity. Add your academy details and branding, then share its page with learners." bullets={["Academy name, description and public slug", "Logo and brand colour", "Published or draft academy status", "A shareable home for your courses"]} visual={<AcademyCard />} />
        <Feature id="courses" flip eyebrow="Course management" title="Organise your knowledge into courses" description="Create courses, set a price, add learning materials and choose when each course is ready to publish." bullets={["Create and edit course details", "Set free or paid course prices", "Attach documents and learning links", "Keep drafts separate from published courses"]} visual={<CourseCard />} />
        <Feature id="enrolments" eyebrow="Learner access" title="Keep enrolment decisions clear and accountable" description="Free enrolments can become active directly. Paid-course requests stay pending until you verify the bank transfer and approve or reject the request." bullets={["Unique payment reference for paid enrolments", "Educator-controlled transfer verification", "Clear pending, active and rejected states", "Course access follows confirmed enrolment status"]} visual={<EnrolmentCard />} />
      </div>

      <section className="border-y bg-surface/50">
        <div className="container grid gap-10 py-16 sm:py-20 lg:grid-cols-[1fr_1.2fr] lg:items-center">
          <div>
            <p className="eyebrow mb-3 text-primary">Payments stay transparent</p>
            <h2 className="display text-[2.1rem] sm:text-[2.75rem]">Your learners pay you directly. You stay in control.</h2>
            <p className="mt-4 leading-relaxed text-muted-foreground">For paid courses, Lumabela displays the educator's configured bank details and a unique payment reference. The educator checks the transfer in their own bank app and approves or rejects the enrolment. Lumabela does not hold funds or process card payments in Pilot v1.0.</p>
            <Button asChild variant="outline" className="mt-6"><Link href="/product">See how enrolments work <ArrowRight /></Link></Button>
          </div>
          <Card className="p-5 shadow-soft sm:p-7">
            <div className="flex items-center gap-3">
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-primary-soft text-primary"><Banknote className="h-5 w-5" /></span>
              <div><p className="text-sm font-semibold">Direct transfer flow</p><p className="text-xs text-muted-foreground">A simple, educator-controlled process</p></div>
            </div>
            <div className="mt-6 space-y-4">
              {[
                ["01", "Learner requests enrolment", "A pending request is created for a paid course."],
                ["02", "Learner receives payment details", "Bank details, amount and a unique reference are shown."],
                ["03", "Educator verifies the transfer", "The educator checks their bank app independently."],
                ["04", "Enrolment is approved or rejected", "Course access follows the resulting enrolment status."],
              ].map(([number, title, description], index) => (
                <div key={number} className="flex gap-3">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border bg-background text-xs font-semibold text-primary">{number}</span>
                  <div className="min-w-0 flex-1 border-b pb-4 last:border-0 last:pb-0">
                    <p className="text-sm font-medium">{title}</p><p className="mt-1 text-xs leading-relaxed text-muted-foreground">{description}</p>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </section>

      <section className="container py-16 sm:py-24">
        <SectionHeading align="center" eyebrow="How it works" title="From educator to academy owner" description="A straightforward path to setting up your public academy and opening your courses to learners." />
        <div className="mt-12 grid gap-4 md:grid-cols-3">
          {[
            [UserRound, "Create your workspace", "Set up your educator account and academy profile."],
            [Palette, "Make it yours", "Add your academy identity, details and brand colour."],
            [BookOpen, "Publish and enrol", "Create courses, add materials and manage learner requests."],
          ].map(([Icon, title, description], index) => {
            const StepIcon = Icon as typeof UserRound;
            return (
              <Reveal key={title as string} delay={index * 0.06}>
                <Card className="h-full p-6">
                  <div className="flex items-center justify-between"><StepIcon className="h-5 w-5 text-primary" /><span className="text-xs font-medium text-muted-foreground">0{index + 1}</span></div>
                  <h3 className="mt-5 font-semibold">{title as string}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{description as string}</p>
                </Card>
              </Reveal>
            );
          })}
        </div>
      </section>

      <section className="border-t bg-surface/50">
        <div className="container grid gap-10 py-16 sm:py-24 lg:grid-cols-[0.8fr_1.2fr]">
          <SectionHeading eyebrow="FAQ" title="Questions educators ask" description="A few essentials about creating an academy and managing enrolments with Lumabela." />
          <Reveal>
            <div className="divide-y rounded-2xl border bg-card px-5">
              {[
                ["Do I need technical skills?", "No. You can create your academy profile, add your branding and manage courses through the Lumabela interface."],
                ["Can I publish paid courses?", "Yes. You can set a course price. For Pilot v1.0, learners pay the educator directly by bank transfer and the educator verifies the transfer."],
                ["Does Lumabela process or hold payments?", "No. Lumabela does not hold funds or process card payments in Pilot v1.0. It supports a direct bank-transfer enrolment workflow."],
                ["How do learners access course materials?", "Course materials are protected and access is governed by academy ownership and confirmed course enrolment."],
              ].map(([question, answer]) => (
                <details key={question} className="group py-4">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-medium marker:content-none">
                    {question}<span className="text-lg text-muted-foreground transition-transform group-open:rotate-45">+</span>
                  </summary>
                  <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">{answer}</p>
                </details>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 glow-lumen" />
        <div className="container relative py-16 text-center sm:py-24">
          <FadeIn className="mx-auto max-w-2xl">
            <p className="eyebrow mb-3 text-primary">Start building</p>
            <h2 className="display text-[2.5rem] sm:text-[3.5rem]">Your academy deserves its own space.</h2>
            <p className="mt-4 text-lg leading-relaxed text-muted-foreground">Bring your courses, learners and academy identity together with Lumabela.</p>
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <Button asChild size="xl" variant="ink"><Link href="/get-started">Create Your Academy <ArrowRight /></Link></Button>
              <Button asChild size="xl" variant="outline"><Link href="/sign-in">Sign In</Link></Button>
            </div>
          </FadeIn>
        </div>
      </section>
    </>
  );
}
