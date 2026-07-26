"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import ScrollStack, { ScrollStackItem } from "./scroll-stack";

const CosmicCanvas = dynamic(
  () => import("./scene").then((module) => module.CosmicCanvas),
  { ssr: false },
);

const CircularGallery = dynamic(() => import("./circular-gallery"), {
  ssr: false,
});

const projects = [
  {
    index: "01",
    title: "SchemeMatch",
    type: "Civic Tech · Full Stack",
    copy: "A multilingual full-stack platform that helps users discover government welfare schemes through a guided eligibility flow. It supports English, Hindi, and Marathi, provides document guidance, and works without requiring an account.",
    stack: ["React 19", "Express", "MongoDB", "i18n"],
    accent: "lime",
    href: "https://github.com/ORION-16/schemematch",
    liveHref: "https://schemematch.onrender.com/",
  },
  {
    index: "02",
    title: "DoubtSnap",
    type: "AI · EdTech",
    copy: "An AI-powered study assistant that resolves doubts from photos or typed questions using Google Gemini. It also processes lecture PDFs, extracts key points, and generates context-aware quizzes with secure JWT-based user accounts.",
    stack: ["React", "Gemini AI", "Express", "MongoDB"],
    accent: "violet",
    href: "https://github.com/ORION-16/DoubtSnap",
  },
  {
    index: "03",
    title: "DRMS",
    type: "Enterprise · Full Stack",
    copy: "An enterprise deployment request platform built during my L&T internship. It routes requests through Tech Lead, QA, and DevOps approvals, enforces environment promotion rules, and records a complete audit history.",
    stack: [".NET 8", "Dapper", "SQL Server", "Docker"],
    accent: "cyan",
    href: "https://github.com/ORION-16/DRMS",
  },
];

const otherProjects = [
  {
    text: "InfraTrack",
    link: "https://github.com/ORION-16/InfraTrack",
    card: {
      index: "04",
      title: "InfraTrack",
      type: "Infrastructure · Mobile",
      copy: "A connected site-inspection workflow for reviewing tasks, capturing field evidence, and submitting infrastructure reports.",
      stack: ["Flutter", "Node.js", "MongoDB", "REST API"],
      accent: "#f2a874",
      glow: "rgba(242, 168, 116, 0.22)",
    },
  },
  {
    text: "Prompt Detection",
    link: "https://github.com/ORION-16/malicious-prompt-detection",
    card: {
      index: "05",
      title: "Prompt Detection",
      type: "Machine Learning · Security",
      copy: "A machine-learning classifier for identifying malicious prompts using TF-IDF features and a Random Forest model.",
      stack: ["Python", "TF-IDF", "Random Forest", "Scikit-learn"],
      accent: "#dfb092",
      glow: "rgba(223, 176, 146, 0.22)",
    },
  },
  {
    text: "SecurePay",
    link: "https://github.com/ORION-16/securepay",
    card: {
      index: "06",
      title: "SecurePay",
      type: "Fintech · Immersive Web",
      copy: "A motion-rich fintech homepage with interactive payment flows, data-led product storytelling, and real-time 3D scenes.",
      stack: ["React", "Three.js", "Framer Motion", "Lenis"],
      accent: "#bef264",
      glow: "rgba(190, 242, 100, 0.18)",
    },
  },
  {
    text: "CryptoDash",
    link: "https://github.com/ORION-16/cryptodash",
    card: {
      index: "07",
      title: "CryptoDash",
      type: "Fintech · Dashboard",
      copy: "A focused cryptocurrency dashboard for navigating market data, comparing assets, and reading price movement at a glance.",
      stack: ["React 19", "Recharts", "React Router", "Vite"],
      accent: "#f4e7d0",
      glow: "rgba(244, 231, 208, 0.18)",
    },
  },
  {
    text: "NorthByte",
    link: "https://github.com/ORION-16/NorthByte-demo",
    card: {
      index: "08",
      title: "NorthByte",
      type: "AI · Product Experience",
      copy: "A TypeScript product demo combining generative AI, expressive motion, and a responsive application interface.",
      stack: ["TypeScript", "React 19", "Gemini AI", "Motion"],
      accent: "#f2a874",
      glow: "rgba(242, 168, 116, 0.2)",
    },
  },
];

const skillGroups = [
  {
    number: "01",
    title: "Languages",
    skills: ["C++", "Java", "Python", "JavaScript", "TypeScript", "SQL"],
  },
  {
    number: "02",
    title: "Frontend",
    skills: [
      "React.js",
      "HTML5",
      "CSS3",
      "Vite",
      "Tailwind CSS",
      "Framer Motion",
      "React Router",
      "i18next",
      "Recharts",
      "Bootstrap",
    ],
  },
  {
    number: "03",
    title: "Backend",
    skills: [
      "ASP.NET Core MVC",
      "C#",
      "Node.js",
      "Express.js",
      "Onion Architecture",
      "Dapper",
      "REST APIs",
      "Razor Views",
    ],
  },
  {
    number: "04",
    title: "Database",
    skills: ["SQL Server", "MongoDB", "Mongoose", "MySQL", "MongoDB Atlas"],
  },
  {
    number: "05",
    title: "Libraries & Tools",
    skills: [
      "Three.js",
      "React Three Fiber",
      "Drei",
      "WebGL",
      "GSAP",
      "Git",
      "GitHub",
      "VS Code",
      "Docker",
      "Postman",
      "npm",
    ],
  },
  {
    number: "06",
    title: "Design & Creative",
    skills: ["Figma", "Canva", "DaVinci Resolve", "Adobe Premiere Pro"],
  },
];

export function Portfolio() {
  const rootRef = useRef<HTMLElement>(null);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [assetsReady, setAssetsReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const startedAt = performance.now();
    const minimumDisplayTime = 850;
    const assetPaths = [
      "/black-hole-reference.png",
      "/images/orion-lnt-internship.jpeg",
    ];

    const preloadImage = (src: string) =>
      new Promise<void>((resolve) => {
        const image = new window.Image();
        const finish = () => resolve();

        image.onload = () => {
          if (typeof image.decode === "function") {
            void image.decode().catch(() => undefined).finally(finish);
            return;
          }
          finish();
        };
        image.onerror = finish;
        image.src = src;

        if (image.complete) image.onload?.(new Event("load"));
      });

    const prepareExperience = async () => {
      await Promise.all([
        ...assetPaths.map(preloadImage),
        document.fonts.ready,
      ]);

      const remainingTime = Math.max(
        0,
        minimumDisplayTime - (performance.now() - startedAt),
      );
      window.setTimeout(() => {
        if (!cancelled) setAssetsReady(true);
      }, remainingTime);
    };

    void prepareExperience();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updatePreference = () => setReducedMotion(query.matches);

    updatePreference();
    query.addEventListener("change", updatePreference);

    return () => {
      query.removeEventListener("change", updatePreference);
    };
  }, []);

  useLayoutEffect(() => {
    if (reducedMotion || !assetsReady) return;
    let cancelled = false;
    let cleanup = () => {};

    const setup = async () => {
      const [{ default: gsap }, { ScrollTrigger }] = await Promise.all([
        import("gsap"),
        import("gsap/ScrollTrigger"),
      ]);
      if (cancelled) return;
      gsap.registerPlugin(ScrollTrigger);
      void document.fonts.ready.then(() => {
        if (!cancelled) ScrollTrigger.refresh();
      });

      const context = gsap.context(() => {
        gsap.set(".hero-line > span", { yPercent: 115 });
        gsap.set(".hero-kicker, .hero-meta p, .hero-footer > *, .scroll-cue", {
          opacity: 0,
          y: 24,
        });

        const intro = gsap.timeline({
          defaults: { ease: "power4.out" },
        });
        intro
          .from(".site-header > *", {
            y: -28,
            opacity: 0,
            duration: 0.8,
            stagger: 0.08,
          })
          .to(
            ".black-hole-image",
            {
              opacity: 0.9,
              scale: 1,
              filter: "saturate(.86) contrast(1.08) brightness(.82)",
              duration: 2.2,
            },
            0,
          )
          .to(".hero-kicker", { opacity: 1, y: 0, duration: 0.75 }, 0.35)
          .to(
            ".hero-line > span",
            {
              yPercent: 0,
              duration: 1.3,
              stagger: 0.11,
            },
            0.48,
          )
          .to(
            ".hero-meta p",
            { opacity: 1, y: 0, duration: 0.75, stagger: 0.1 },
            0.65,
          )
          .to(
            ".hero-footer > *, .scroll-cue",
            { opacity: 1, y: 0, duration: 0.8, stagger: 0.08 },
            0.95,
          );

        gsap.to(".lensing-sheen", {
          xPercent: 170,
          duration: 4.8,
          repeat: -1,
          repeatDelay: 1.6,
          ease: "power2.inOut",
        });

        gsap.to(".black-hole-image", {
          scale: 1.085,
          rotation: 1.4,
          ease: "none",
          scrollTrigger: {
            trigger: rootRef.current,
            start: "top top",
            end: "bottom bottom",
            scrub: 2.2,
          },
        });

        gsap.to(".black-hole-aura", {
          scale: 1.12,
          opacity: 0.78,
          duration: 3.6,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
        });

        gsap.to(".hero-line:nth-child(1)", {
          xPercent: -10,
          scrollTrigger: {
            trigger: ".hero",
            start: "top top",
            end: "bottom top",
            scrub: 1.2,
          },
        });
        gsap.to(".hero-line:nth-child(2)", {
          xPercent: 12,
          scrollTrigger: {
            trigger: ".hero",
            start: "top top",
            end: "bottom top",
            scrub: 1.2,
          },
        });
        gsap.utils.toArray<HTMLElement>("[data-reveal]").forEach((element) => {
          gsap.fromTo(
            element,
            {
              y: 72,
              opacity: 0,
              filter: "blur(12px)",
              rotateX: 12,
              transformOrigin: "50% 100%",
            },
            {
              y: 0,
              opacity: 1,
              filter: "blur(0px)",
              rotateX: 0,
              duration: 1.35,
              ease: "power3.out",
              scrollTrigger: {
                trigger: element,
                start: "top 92%",
                end: "top 62%",
                scrub: 0.85,
              },
            },
          );
        });

        const cards = gsap.utils.toArray<HTMLElement>(".project-card");
        cards.forEach((card) => {
          const content = card.querySelectorAll(
            ".project-topline > *, .project-body > *, .project-footer > *",
          );

          gsap.from(content, {
            y: 22,
            opacity: 0,
            duration: 1.2,
            stagger: 0.045,
            ease: "power3.out",
            scrollTrigger: {
              trigger: card,
              start: "top 76%",
              toggleActions: "play none none none",
            },
          });
        });

        const marqueeTrack = document.querySelector<HTMLElement>(
          ".velocity-marquee-track",
        );
        if (marqueeTrack) {
          const skewTo = gsap.quickTo(marqueeTrack, "skewX", {
            duration: 0.45,
            ease: "power3.out",
          });
          gsap.to(marqueeTrack, {
            xPercent: -36,
            ease: "none",
            scrollTrigger: {
              trigger: ".velocity-marquee",
              start: "top bottom",
              end: "bottom top",
              scrub: 0.65,
              onUpdate: (self) =>
                skewTo(gsap.utils.clamp(-8, 8, self.getVelocity() / -260)),
            },
          });
        }

        gsap.utils.toArray<HTMLElement>(".skill-group").forEach((group) => {
          gsap.from(group, {
            y: 54,
            opacity: 0,
            duration: 1,
            ease: "power3.out",
            scrollTrigger: {
              trigger: group,
              start: "top 88%",
              toggleActions: "play none none reverse",
            },
          });
          gsap.from(group.querySelectorAll(".skill-chip"), {
            y: 18,
            opacity: 0,
            duration: 0.65,
            stagger: 0.035,
            ease: "power2.out",
            scrollTrigger: {
              trigger: group,
              start: "top 80%",
              toggleActions: "play none none reverse",
            },
          });
        });

        gsap.to(".page-progress", {
          scaleX: 1,
          ease: "none",
          scrollTrigger: {
            trigger: rootRef.current,
            start: "top top",
            end: "bottom bottom",
            scrub: 0.1,
          },
        });

        const pointerX = gsap.quickTo(".cursor-aura", "x", {
          duration: 0.65,
          ease: "power3.out",
        });
        const pointerY = gsap.quickTo(".cursor-aura", "y", {
          duration: 0.65,
          ease: "power3.out",
        });
        const onPointerMove = (event: PointerEvent) => {
          pointerX(event.clientX);
          pointerY(event.clientY);
        };
        window.addEventListener("pointermove", onPointerMove, {
          passive: true,
        });

        cleanup = () => {
          window.removeEventListener("pointermove", onPointerMove);
          context.revert();
        };
      }, rootRef);
    };

    void setup();
    return () => {
      cancelled = true;
      cleanup();
    };
  }, [assetsReady, reducedMotion]);

  return (
    <main
      ref={rootRef}
      id="content"
      className={`portfolio-shell ${assetsReady ? "is-ready" : "is-loading"}`}
      aria-busy={!assetsReady}
    >
      <div
        className={`site-preloader ${assetsReady ? "site-preloader-ready" : ""}`}
        role="status"
        aria-live="polite"
        aria-label={assetsReady ? "Portfolio loaded" : "Loading portfolio"}
      >
        <div className="preloader-orbit" aria-hidden="true">
          <i />
          <span />
        </div>
        <p>ORION RODRIGUES</p>
        <div className="preloader-track" aria-hidden="true">
          <span />
        </div>
        <small>{assetsReady ? "Ready" : "Entering orbit"}</small>
      </div>

      <a className="skip-link" href="#selected-work">
        Skip to selected work
      </a>

      <div className="scene-layer" aria-hidden="true">
        <div className="black-hole-stage">
          <div className="black-hole-aura" />
          <div className="black-hole-image" />
          <div className="lensing-sheen" />
        </div>
        <CosmicCanvas reducedMotion={reducedMotion} />
      </div>
      <div className="page-progress" aria-hidden="true" />
      <div className="cursor-aura" aria-hidden="true" />
      <div className="noise" aria-hidden="true" />

      <header className="site-header">
        <nav aria-label="Primary navigation">
          <a href="#top">Home</a>
          <a href="#about">About Me</a>
          <a href="#education">Education</a>
          <a href="#experience">Experience</a>
          <a href="#selected-work">Projects</a>
          <a href="#skills">Skills</a>
          <a href="#contact">Contact</a>
        </nav>
      </header>

      <section id="top" className="hero section-grid">
        <div className="hero-meta">
          <p>Computer Engineering · SPIT</p>
          <p>Mumbai, India</p>
        </div>

        <div className="hero-title">
          <p className="eyebrow hero-kicker">Hello, I’m</p>
          <h1>
            <span className="hero-line">
              <span>ORION</span>
            </span>
            <span className="hero-line">
              <span>RODRIGUES</span>
            </span>
          </h1>
        </div>

        <div className="hero-footer">
          <p>
            Computer Engineering student at Sardar Patel Institute of
            Technology, Mumbai.
          </p>
          <a href="#about" className="text-link">
            About me <span aria-hidden="true">↘</span>
          </a>
        </div>

        <div className="scroll-cue" aria-hidden="true">
          <span>Scroll to enter</span>
          <i />
        </div>
      </section>

      <section id="about" className="manifesto about-intro section-grid">
        <p className="section-index" data-reveal>
          01 / About me
        </p>
        <div className="manifesto-copy">
          <p data-reveal>Engineer · Designer · Builder</p>
          <h2 data-reveal>About me.</h2>
          <p className="manifesto-note" data-reveal>
            I’m Orion Rodrigues, a Computer Engineering student at SPIT, Mumbai.
            I build full-stack, AI, and 3D web projects. I also work in design,
            motion, and video.
          </p>
        </div>
      </section>

      <section id="education" className="education section-grid">
        <p className="section-index" data-reveal>
          02 / Education
        </p>
        <div className="education-content">
          <h2 data-reveal>Education.</h2>
          <div className="education-list">
            <article data-reveal>
              <div className="education-main">
                <p>Undergraduate</p>
                <h3>Sardar Patel Institute of Technology</h3>
                <p>BTech in Computer Engineering · CGPA 8.03/10</p>
                <span>Minor in UI/UX</span>
              </div>
              <div className="education-meta">
                <span>Sep 2024 — Present</span>
                <span>Mumbai</span>
              </div>
            </article>
            <article data-reveal>
              <div className="education-main">
                <p>Higher Secondary</p>
                <h3>Prakash College of Commerce and Science</h3>
                <p>Higher Secondary Certificate (HSC)</p>
                <span>84.50%</span>
              </div>
              <div className="education-meta">
                <span>Aug 2022 — May 2024</span>
                <span>Mumbai</span>
              </div>
            </article>
          </div>
        </div>
      </section>

      <section id="experience" className="experience section-grid">
        <p className="section-index" data-reveal>
          03 / Experience
        </p>
        <div className="experience-heading">
          <h2 data-reveal>Experience.</h2>
        </div>
        <article className="experience-card" data-reveal>
          <figure className="experience-photo">
            <Image
              src="/images/orion-lnt-internship.jpeg"
              alt="Orion Rodrigues at the L&T Energy Hydrocarbon office in Powai"
              width={1761}
              height={2048}
              sizes="(max-width: 900px) 100vw, 42vw"
              priority
              unoptimized
            />
            <figcaption>L&T Energy Hydrocarbon · Powai</figcaption>
          </figure>
          <div className="experience-details">
            <div className="experience-date">
              <span>11 June</span>
              <i />
              <span>14 July 2026</span>
            </div>
            <div className="experience-content">
              <p className="experience-location">Powai · Mumbai</p>
              <h3>Application Development Intern</h3>
              <p className="experience-company">
                Larsen &amp; Toubro Energy Hydrocarbon
              </p>
              <p className="experience-summary">
                Built DRMS for deployment requests, approvals, promotion rules,
                and audit history.
              </p>
              <div className="tag-list" aria-label="Internship technologies">
                <span>.NET 8</span>
                <span>ASP.NET Core MVC</span>
                <span>Dapper</span>
                <span>SQL Server</span>
                <span>Docker</span>
              </div>
              <a
                className="experience-link"
                href="https://github.com/ORION-16/DRMS"
                target="_blank"
                rel="noreferrer"
              >
                View DRMS on GitHub <span aria-hidden="true">↗</span>
              </a>
            </div>
          </div>
        </article>
      </section>

      <div className="velocity-marquee" aria-hidden="true">
        <div className="velocity-marquee-track">
          <span>Engineering</span>
          <i>✦</i>
          <span>Design</span>
          <i>✦</i>
          <span>Systems</span>
          <i>✦</i>
          <span>Storytelling</span>
          <i>✦</i>
          <span>Engineering</span>
          <i>✦</i>
          <span>Design</span>
          <i>✦</i>
          <span>Systems</span>
          <i>✦</i>
          <span>Storytelling</span>
          <i>✦</i>
        </div>
      </div>

      <section id="selected-work" className="work-section">
        <div className="section-heading section-grid">
          <p className="section-index" data-reveal>
            04 / Projects
          </p>
          <h2 data-reveal>Projects.</h2>
          <p data-reveal>Selected software and AI projects.</p>
        </div>

        <ScrollStack
          className="project-list project-stack"
          itemDistance={210}
          itemScale={0.02}
          itemStackDistance={24}
          stackPosition="24"
          scaleEndPosition="-18%"
          baseScale={0.92}
          scaleDuration={1.8}
          rotationAmount={0}
          blurAmount={0}
          useWindowScroll
        >
          {projects.map((project) => (
            <ScrollStackItem
              itemClassName={`project-card accent-${project.accent}`}
              key={project.title}
            >
              <article className="project-card-content">
                <div className="project-topline">
                  <span>{project.index}</span>
                  <span>{project.type}</span>
                </div>
                <div className="project-body">
                  <div>
                    <p>Project</p>
                    <h3>{project.title}</h3>
                  </div>
                  <p className="project-copy">{project.copy}</p>
                </div>
                <div className="project-footer">
                  <div className="tag-list" aria-label="Technologies">
                    {project.stack.map((item) => (
                      <span key={item}>{item}</span>
                    ))}
                  </div>
                  <div className="project-actions">
                    {project.href && (
                      <a
                        className="project-link"
                        href={project.href}
                        target="_blank"
                        rel="noreferrer"
                      >
                        GitHub <span aria-hidden="true">↗</span>
                      </a>
                    )}
                    {project.liveHref && (
                      <a
                        className="project-link project-link-live"
                        href={project.liveHref}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Live site <span aria-hidden="true">↗</span>
                      </a>
                    )}
                    {!project.href && !project.liveHref && (
                      <span className="project-status">Work in progress</span>
                    )}
                  </div>
                </div>
              </article>
            </ScrollStackItem>
          ))}
        </ScrollStack>

        <div className="other-projects">
          <div className="other-projects-heading">
            <p className="section-index">More work</p>
            <h3>Other projects.</h3>
            <p>Interfaces, experiments, and applied systems.</p>
          </div>
          <div className="other-projects-gallery">
            <CircularGallery
              items={otherProjects}
              bend={1.25}
              textColor="#f5f1e9"
              borderRadius={0.04}
              font={'700 28px "Space Grotesk"'}
              scrollSpeed={2.6}
              scrollEase={0.07}
            />
          </div>
        </div>
      </section>

      <section id="skills" className="skills-section section-grid">
        <div className="skills-heading">
          <p className="section-index" data-reveal>
            05 / Skills
          </p>
          <h2 data-reveal>Skills.</h2>
          <p data-reveal>Languages, frameworks, tools, and platforms.</p>
        </div>
        <div className="skills-grid">
          {skillGroups.map((group) => (
            <article
              className={`skill-group skill-group-${group.number}`}
              key={group.title}
            >
              <div className="skill-group-heading">
                <span>{group.number}</span>
                <h3>{group.title}</h3>
              </div>
              <div className="skill-list" aria-label={`${group.title} skills`}>
                {group.skills.map((skill) => (
                  <span className="skill-chip" key={skill}>
                    {skill}
                  </span>
                ))}
              </div>
            </article>
          ))}
        </div>
      </section>

      <section id="contact" className="contact">
        <p className="section-index" data-reveal>
          06 / Contact
        </p>
        <h2 data-reveal>Contact.</h2>
        <div className="contact-grid">
          <a
            className="contact-card"
            href="https://github.com/ORION-16"
            target="_blank"
            rel="noreferrer"
          >
            <span>GitHub</span>
            <strong>@ORION-16</strong>
            <i aria-hidden="true">↗</i>
          </a>
          <a
            className="contact-card"
            href="https://in.linkedin.com/in/orionrodrigues16"
            target="_blank"
            rel="noreferrer"
          >
            <span>LinkedIn</span>
            <strong>Orion Rodrigues</strong>
            <i aria-hidden="true">↗</i>
          </a>
          <a className="contact-card" href="mailto:orionrodrigues16@gmail.com">
            <span>Email</span>
            <strong>orionrodrigues16@gmail.com</strong>
            <i aria-hidden="true">↗</i>
          </a>
          <article className="contact-card competitive-card">
            <span>Competitive programming</span>
            <div className="competitive-links">
              <a
                href="https://leetcode.com/u/orionrodrigues/"
                target="_blank"
                rel="noreferrer"
              >
                <span>
                  <strong>LeetCode</strong>
                  <small>300+ problems solved</small>
                </span>
                <i aria-hidden="true">↗</i>
              </a>
              <a
                href="https://codeforces.com/profile/OREO1606"
                target="_blank"
                rel="noreferrer"
              >
                <span>
                  <strong>Codeforces</strong>
                  <small>1041 rating</small>
                </span>
                <i aria-hidden="true">↗</i>
              </a>
            </div>
          </article>
          <a className="contact-card" href="tel:+919766737179">
            <span>Phone</span>
            <strong>+91 97667 37179</strong>
            <i aria-hidden="true">↗</i>
          </a>
          <a
            className="contact-card contact-card-cta"
            href="mailto:orionrodrigues16@gmail.com"
          >
            <span>Have an idea?</span>
            <strong>Start a conversation</strong>
            <i aria-hidden="true">↗</i>
          </a>
        </div>
        <footer>
          <p>Orion Rodrigues © 2026</p>
          <p>Mumbai, India · 19.0760° N</p>
          <a href="#top">Back to orbit ↑</a>
        </footer>
      </section>
    </main>
  );
}
