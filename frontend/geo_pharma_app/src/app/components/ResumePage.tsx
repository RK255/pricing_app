import { Link } from "react-router";
import { motion } from "motion/react";
import { Mail, Code2, Briefcase, GraduationCap, FolderGit2, ArrowLeft, Twitter, Linkedin, Github, Award } from "lucide-react";
import { Header } from "./Header";
import { AppCard } from "./shared";

// ── Hardcoded content ────────────────────────────────────────────────────────
// All content is static — no backend, no props. Edit content here, not in JSX.

const TECHNICAL_SKILLS: string[] = [
  "TypeScript / React / Tailwind CSS",
  "Python (data engineering, ETL)",
  "Knowledge graph modeling (RxNorm, DailyMed, NDC)",
  "Vector search / RAG architecture",
  "Multi-agent AI orchestration",
  "PostgreSQL / Neo4j / SQLite",
  "AWS Lambda / S3 / API Gateway",
  "Docker / CI/CD pipelines",
];

const DOMAIN_EXPERTISE: string[] = [
  "Clinical pharmacy practice (PharmD)",
  "Managed care / formulary management (MBA)",
  "Pharmaceutical pricing & cross-border analysis",
  "Drug entity resolution & normalization",
  "Regulatory data (FDA, Health Canada, COFEPRIS)",
  "Drug class & ATC taxonomy",
  "Medication therapy management",
  "Healthcare data governance",
];

interface Project {
  title: string;
  tagline: string;
  bullets: string[];
}

const PROJECTS: Project[] = [
  {
    title: "Geo Pharma Explorer",
    tagline: "Production pharmaceutical knowledge graph platform",
    bullets: [
      "Ingested RxNorm, DailyMed, and NDC datasets into a unified drug entity graph with normalized ingredient/product relationships.",
      "Implemented cross-border pricing across US, Canada, and Mexico with entity resolution at scale.",
      "Built React + TypeScript frontend with Tailwind v4, theme-aware design system, and motion-based UX.",
    ],
  },
  {
    title: "RAG Memory System",
    tagline: "Vector search memory for AI-driven development",
    bullets: [
      "Designed a retrieval-augmented memory store with vector similarity search over session and codebase embeddings.",
      "Enabled persistent context across agent runs, reducing redundant re-discovery of project facts.",
      "Integrated with multi-agent orchestration for autonomous software development workflows.",
    ],
  },
  {
    title: "Multi-Agent AI Orchestration",
    tagline: "Autonomous software development pipeline",
    bullets: [
      "Architected a shared Kanban task board driving specialized agent profiles (researcher, coder, reviewer).",
      "Coordinated parallel workstreams with dependency edges, structured handoffs, and automated dispatch.",
      "Routed work to the right specialist via a dispatcher that reads the board and spawns workers headlessly.",
    ],
  },
];

interface Job {
  role: string;
  company: string;
  period: string;
  location: string;
  bullets: string[];
}

const EXPERIENCE: Job[] = [
  {
    role: "Clinical Director",
    company: "ELMCRX SOLUTIONS - Wayne, PA",
    period: "August 2022 to April 2025",
    location: "Wayne, PA",
    bullets: [
      "Developed, launched, and oversaw a utilization management program for third-party client responsible for specialty medication formulary management for over 200,000 lives.",
      "Designed and implemented a biosimilar medication interchange program to reduce costs for clients, achieving over 1 million dollars in savings for a client with 80,000 lives in the first year.",
      "Led consulting arm of firm and oversaw projects related to formulary development, utilization management, and expert clinical opinions for third-party clients.",
      "Contracted to develop clinical guidelines related to classification of injectable medications for well-known midsize PBM.",
      "Successfully helped recover 1.2 million dollars for a client by identifying unnecessary use of two specialty medications across multiple patient admissions for one patient.",
      "Served as a product lead, conceptualizing, designing, and implementing new platforms or programs to augment existing product suite.",
      "Spearheaded the development of a proprietary algorithm which ingested and analyzed large claims files to identify targeted opportunities for conversion to lower cost medications.",
    ],
  },
  {
    role: "Pharmacy Manager",
    company: "OMNICARE INC, A CVS HEALTH COMPANY - King of Prussia, PA",
    period: "April 2019 to August 2022",
    location: "King of Prussia, PA",
    bullets: [
      "Oversaw overnight operations and large team (40+) of pharmacists, technicians, billing representatives, and maintenance crew at Omnicare regional hub of King of Prussia.",
      "Functioned as a working manager, proficient in all on-site tasks including automation, sterile and nonsterile compounding, inventory management, narcotic inventory management and compliance, and logistics while also overseeing the evening team responsible for processing 1,000+ prescriptions per night.",
      "Within the first month of starting this position our team was able to improve our most important metric, completion percentage, from 84% to over 98%.",
      "Selected out of a national applicant pool of almost 300 individuals to join 25 colleagues in a leadership forum tasked with aiding design and implementation of key strategic initiatives for enterprise.",
    ],
  },
  {
    role: "Dispensing Pharmacist Manager",
    company: "OMNICARE INC, A CVS HEALTH COMPANY - Moorestown, NJ",
    period: "July 2012 to March 2019",
    location: "Moorestown, NJ",
    bullets: [
      "Managed overnight operations and a team of 20+ pharmacists, pharmacy technicians, and couriers.",
      "Team was responsible for timely dispensing of critical care medications to subacute and long-term care facilities in a fast-paced, 24/7/365 setting.",
      "Oversaw training of new pharmacists and scheduling for the entire pharmacist staff.",
      "Directed Safety Committee and took charge of ensuring compliance with all CVS internal safety standards as well as State and Federal standards (i.e. compliance with local fire codes/inspections, EPA regulations for hazardous waste).",
    ],
  },
];

interface Education {
  degree: string;
  school: string;
  detail: string;
  period: string;
}

const EDUCATION: Education[] = [
  { degree: "MBA", school: "Rowan University", detail: "Master of Business Administration", period: "2018-2020" },
  { degree: "PharmD", school: "University of Rhode Island", detail: "Doctor of Pharmacy", period: "2006-2012" },
];

interface License {
  name: string;
  authority: string;
  issued: string;
  expires: string;
  credentialId: string;
}

const LICENSES: License[] = [
  {
    name: "Pharmacist License",
    authority: "Pennsylvania Department of Health",
    issued: "Jun 2013",
    expires: "Sep 2026",
    credentialId: "RP447665",
  },
  {
    name: "Pharmacist License",
    authority: "Washington State Department of Health",
    issued: "Mar 2025",
    expires: "Dec 2026",
    credentialId: "PHRM.PH.61629288",
  },
];

// ── Component ────────────────────────────────────────────────────────────────

export default function ResumePage() {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-[#05050f] text-gray-900 dark:text-white relative overflow-hidden">
      {/* Ambient glow — subtle, résumé-appropriate */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] bg-violet-500/5 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-[400px] h-[400px] bg-cyan-500/5 rounded-full blur-3xl" />
      </div>

      <Header />

      <div className="relative max-w-4xl mx-auto px-4 py-8 sm:py-12">
        {/* Back to Home — discoverable escape hatch for direct /resume landings */}
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400 hover:text-violet-600 dark:hover:text-violet-400 transition-colors mb-6"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Home
        </Link>

        {/* ── 1. Header: name + contact ─────────────────────────────────────── */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="mb-10"
        >
          <h1 className="text-4xl font-bold text-gray-900 dark:text-white tracking-tight mb-2">
            KEVIN GARVEY, PHARM D, MBA
          </h1>
          <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-2">
            <p className="text-base text-violet-600 dark:text-violet-400 font-medium">
              Clinical Pharmacist · Pharmaceutical Data Engineer
            </p>
            <a
              href="mailto:kgarvey115@gmail.com"
              className="inline-flex items-center gap-1.5 text-sm text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors"
            >
              <Mail className="w-4 h-4" />
              kgarvey115@gmail.com
            </a>
          </div>
          {/* Social profiles — small, unobtrusive, matches design system */}
          <div className="flex items-center gap-4 mt-3">
            <a
              href="https://x.com/kgrph25509"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="X / Twitter profile"
              className="inline-flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors"
            >
              <Twitter className="w-3.5 h-3.5" />
              @kgrph25509
            </a>
            <a
              href="https://www.linkedin.com/in/kevin-garvey-9038aa400/"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="LinkedIn profile"
              className="inline-flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors"
            >
              <Linkedin className="w-3.5 h-3.5" />
              LinkedIn
            </a>
            <a
              href="https://github.com/RK255"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="GitHub profile"
              className="inline-flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors"
            >
              <Github className="w-3.5 h-3.5" />
              @RK255
            </a>
          </div>
        </motion.div>

        <div className="space-y-8">
          {/* ── 2. Positioning statement ────────────────────────────────────── */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.05 }}
          >
            <AppCard>
              <p className="text-base text-gray-700 dark:text-gray-300 leading-relaxed">
                Clinical Pharmacist (PharmD, MBA) and Pharmaceutical Data Engineer with
                10+ years in clinical pharmacy and managed care. My self-taught technical
                portfolio includes a production pharmaceutical knowledge graph platform
                (RxNorm/DailyMed/NDC ingestion, 3-country cross-border pricing, entity
                resolution at scale), a RAG memory system with vector search, and
                multi-agent AI orchestration for autonomous software development. My work
                bridges clinical expertise with AI infrastructure, data engineering, and
                product development.
              </p>
            </AppCard>
          </motion.div>

          {/* ── 3. Core Competencies (two columns) ──────────────────────────── */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.1 }}
          >
            <h2 className="flex items-center gap-2 text-xs uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-4">
              <Code2 className="w-4 h-4 text-violet-500 dark:text-violet-400" />
              Core Competencies
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <AppCard variant="compact">
                <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">
                  Technical Skills
                </h3>
                <ul className="space-y-2">
                  {TECHNICAL_SKILLS.map((skill) => (
                    <li
                      key={skill}
                      className="text-sm text-gray-700 dark:text-gray-300 flex items-start gap-2"
                    >
                      <span className="text-violet-500 dark:text-violet-400 mt-0.5 shrink-0">•</span>
                      <span>{skill}</span>
                    </li>
                  ))}
                </ul>
              </AppCard>
              <AppCard variant="compact">
                <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">
                  Domain Expertise
                </h3>
                <ul className="space-y-2">
                  {DOMAIN_EXPERTISE.map((skill) => (
                    <li
                      key={skill}
                      className="text-sm text-gray-700 dark:text-gray-300 flex items-start gap-2"
                    >
                      <span className="text-violet-500 dark:text-violet-400 mt-0.5 shrink-0">•</span>
                      <span>{skill}</span>
                    </li>
                  ))}
                </ul>
              </AppCard>
            </div>
          </motion.div>

          {/* ── 4. Technical Projects (three blocks) ───────────────────────── */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.15 }}
          >
            <h2 className="flex items-center gap-2 text-xs uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-4">
              <FolderGit2 className="w-4 h-4 text-violet-500 dark:text-violet-400" />
              Technical Projects
            </h2>
            <div className="space-y-4">
              {PROJECTS.map((project, i) => (
                <motion.div
                  key={project.title}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: 0.2 + i * 0.05 }}
                >
                  <AppCard hover>
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">
                      {project.title}
                    </h3>
                    <p className="text-sm text-violet-600 dark:text-violet-400 font-medium mb-3">
                      {project.tagline}
                    </p>
                    <ul className="space-y-2">
                      {project.bullets.map((bullet) => (
                        <li
                          key={bullet}
                          className="text-sm text-gray-700 dark:text-gray-300 flex items-start gap-2 leading-relaxed"
                        >
                          <span className="text-violet-500 dark:text-violet-400 mt-0.5 shrink-0">•</span>
                          <span>{bullet}</span>
                        </li>
                      ))}
                    </ul>
                  </AppCard>
                </motion.div>
              ))}
            </div>
          </motion.div>

          {/* ── 5. Professional Experience ─────────────────────────────────── */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.2 }}
          >
            <h2 className="flex items-center gap-2 text-xs uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-4">
              <Briefcase className="w-4 h-4 text-violet-500 dark:text-violet-400" />
              Professional Experience
            </h2>
            <AppCard>
              <div className="space-y-6">
                {EXPERIENCE.map((job, i) => (
                  <motion.div
                    key={`${job.company}-${i}`}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, delay: 0.25 + i * 0.05 }}
                    className={i < EXPERIENCE.length - 1 ? "pb-6 border-b border-gray-200 dark:border-white/[0.04]" : ""}
                  >
                    <div className="flex flex-col md:flex-row md:items-baseline md:justify-between mb-1 gap-1">
                      <span className="font-semibold text-gray-900 dark:text-white">{job.role}</span>
                      <span className="text-xs text-gray-500 font-mono">{job.period}</span>
                    </div>
                    <div className="text-sm text-violet-600 dark:text-violet-400 mb-2">
                      {job.company}
                    </div>
                    <ul className="space-y-1.5">
                      {job.bullets.map((bullet) => (
                        <li
                          key={bullet}
                          className="text-sm text-gray-700 dark:text-gray-300 flex items-start gap-2 leading-relaxed"
                        >
                          <span className="text-violet-500 dark:text-violet-400 mt-0.5 shrink-0">•</span>
                          <span>{bullet}</span>
                        </li>
                      ))}
                    </ul>
                  </motion.div>
                ))}
              </div>
            </AppCard>
          </motion.div>

          {/* ── 6. Education ───────────────────────────────────────────────── */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.25 }}
          >
            <h2 className="flex items-center gap-2 text-xs uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-4">
              <GraduationCap className="w-4 h-4 text-violet-500 dark:text-violet-400" />
              Education
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {EDUCATION.map((edu) => (
                <AppCard key={edu.degree} variant="compact">
                  <div className="flex items-baseline gap-3 mb-1">
                    <span className="text-base font-semibold text-gray-900 dark:text-white">{edu.degree}</span>
                    <span className="text-xs text-gray-500 dark:text-gray-400">{edu.school}</span>
                  </div>
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="text-sm text-gray-700 dark:text-gray-300">{edu.detail}</p>
                    <span className="text-xs text-gray-500 font-mono shrink-0">{edu.period}</span>
                  </div>
                </AppCard>
              ))}
            </div>
          </motion.div>

          {/* ── 7. Professional Licenses ──────────────────────────────────── */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.3 }}
          >
            <h2 className="flex items-center gap-2 text-xs uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-4">
              <Award className="w-4 h-4 text-violet-500 dark:text-violet-400" />
              Professional Licenses
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {LICENSES.map((license, i) => (
                <AppCard key={`${license.authority}-${i}`} variant="compact">
                  <div className="flex items-baseline gap-2 mb-1">
                    <span className="text-base font-semibold text-gray-900 dark:text-white">{license.name}</span>
                  </div>
                  <div className="text-sm text-violet-600 dark:text-violet-400 mb-2">
                    {license.authority}
                  </div>
                  <div className="flex items-baseline justify-between gap-2 mb-1">
                    <span className="text-xs text-gray-500 dark:text-gray-400">Issued {license.issued} · Expires {license.expires}</span>
                  </div>
                  <p className="text-xs text-gray-700 dark:text-gray-300 font-mono">
                    Credential ID {license.credentialId}
                  </p>
                </AppCard>
              ))}
            </div>
          </motion.div>

          {/* Bottom spacing */}
          <div className="h-8" />
        </div>
      </div>
    </div>
  );
}
