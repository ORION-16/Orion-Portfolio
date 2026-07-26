# Orion Interactive Portfolio

An interactive developer portfolio for Orion Rodrigues, built with Next.js,
React, WebGL, and GSAP.

The site presents selected full-stack, AI, and 3D work through scroll-driven
project cards and an OGL-powered circular gallery. It also includes an
interactive 3D hero, experience, skills, and contact sections.

## Live Site

- [Vercel](https://orion-portfolio.vercel.app)

## Highlights

- Interactive Three.js hero scene
- Smooth Lenis scrolling and GSAP transitions
- Stacked featured-project cards
- Circular WebGL gallery for additional GitHub projects
- Responsive desktop and mobile layouts
- Custom portfolio favicon and social metadata
- Keyboard-accessible project gallery

## Tech Stack

- Next.js 16 and React 19
- TypeScript
- Three.js, React Three Fiber, and Drei
- OGL
- GSAP and Lenis
- Tailwind CSS 4
- Vinext, Vite, and Cloudflare Workers for OpenAI Sites

## Getting Started

Requires Node.js `>=22.13.0`.

```bash
npm install
npm run dev
```

The development server uses the Vinext/Vite environment configured by the
project.

## Commands

```bash
npm run dev                 # Start the local development server
npm run lint                # Run ESLint
npm test                    # Build and run rendered HTML checks
npm run build               # Build and validate the OpenAI Sites artifact
npm run validate:artifact   # Validate an existing Sites artifact
npx next build              # Build the native Next.js application
```

## Deployment

This repository supports two deployment targets:

- **Vercel:** [`vercel.json`](./vercel.json) overrides the package build command
  with `next build`, producing the `.next` output expected by Vercel.
- **OpenAI Sites:** `npm run build` runs the bounded Vinext build and validates
  the generated Worker and hosting manifest in `dist`.

Keeping these build paths separate allows Vercel to use the native Next.js
runtime while preserving the Vinext/Cloudflare artifact required by Sites.

## Project Structure

```text
app/
  components/
    portfolio.tsx          Main portfolio experience and project data
    circular-gallery.jsx  OGL-powered additional-project gallery
  globals.css             Responsive styling and visual system
  layout.tsx              Metadata, fonts, and document layout
  page.tsx                Home route
public/                   Images, models, fonts, and downloadable assets
scripts/                  Sites build and artifact validation scripts
tests/                    Rendered output checks
vercel.json               Vercel-specific Next.js build configuration
```

## Projects

The portfolio links to work including SchemeMatch, DoubtSnap, DRMS, InfraTrack,
Malicious Prompt Detection, SecurePay, CryptoDash, and NorthByte.

## License

This portfolio and its content are maintained by
[Orion Rodrigues](https://github.com/ORION-16).
