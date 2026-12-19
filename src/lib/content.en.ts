/**
 * English site content (the default locale, served at /).
 * Shape defined by SiteContent in content.types.ts. House style: no em dashes.
 */
import type { SiteContent } from "./content.types";

export const en: SiteContent = {
  sections: [
    { id: "work", label: "Work" },
    { id: "about", label: "Background" },
    { id: "contact", label: "Contact" },
  ],

  caseStudies: [
    {
      id: "ornl-kokkos",
      image: {
        src: "/work/smc2025-poster-600.webp",
        srcset: "/work/smc2025-poster-320.webp 320w, /work/smc2025-poster-600.webp 600w",
        alt: "The SMC 2025 poster, Understanding GPU Energy Dynamics in HPC Applications",
        href: "https://ethan-puyaubreau.github.io/smc2025-gpu-energy-poster/",
        width: 600,
        height: 800,
      },
      kicker: "Oak Ridge National Laboratory · CSED",
      title: "Measuring where the energy goes on the GPU",
      role: "Research Intern, Graduate Research at ORNL (GRO)",
      period: "Summer 2025",
      stack: ["C++", "Kokkos", "CUDA", "NVML", "ROCm SMI", "Variorum", "Slurm", "Rust"],
      summary:
        "Energy-measurement tooling for Kokkos, the C++ performance-portability library behind many US Department of Energy codes. I wrote a power-sampling profiler for Kokkos Tools, with NVML and Variorum back ends, whose sampling daemon is merged upstream, and energy-dashboard-for-kokkos, the open-source analysis tool I rewrote in September 2026.",
      body: [
        {
          h: "The problem",
          p: "Kokkos runs one C++ source on NVIDIA, AMD, and Intel GPUs, and the same kernel draws different power on each. Kokkos Tools could only estimate a kernel's energy from two power readings, at its start and end, which NVML's 100 ms refresh makes unreliable; nothing integrated a continuous power trace per region, on DOE machines where power is now a first-class constraint.",
        },
        {
          h: "How it is built",
          p: "The tools attach at run time through Kokkos Tools, so an application is measured without a rebuild or a patch. The connectors I submitted upstream (#301, #302) read power through NVML or Variorum; an AMD path through ROCm SMI, not public yet, is the version I ran on Frontier (those runs were not kept). energy-dashboard-for-kokkos, rewritten in Rust in September 2026, has a documented trace format, tests on a real GPU trace, and CI-built releases archived on Zenodo with a DOI. The traces and script behind the DBSCAN figures are public, and CI recomputes them.",
        },
        {
          h: "Where it stands",
          p: "The rest of the profiler is three open pull requests I wrote: the core and timing export (#299), the NVML connector (#301, with changes requested), and the Variorum connector (#302, a draft of about 2,700 lines that includes unit tests). Its sampling daemon (#300) was merged into kokkos-tools in March 2026, after my ORNL mentor, Jakob Bludau, reworked it through review once my stay had ended. Eleven pull requests in all, ten to kokkos-tools and one to LAMMPS, some later split into smaller ones; four merged: the daemon, two build fixes (one in LAMMPS), and a fix for the nightly ROCm builds (October 2026). A follow-up that fixes, builds and tests the daemon (#350) is open. One poster, with Daniel Arndt, Jakob Bludau and Damien Lebrun-Grandié, presented at SMC 2025 and at an ORNL internal session, invited to SC25 (declined, apprenticeship schedule), and cited in the S4PST 2024–2025 project report.",
        },
      ],
      links: [
        {
          label: "All kokkos-tools pull requests",
          href: "https://github.com/kokkos/kokkos-tools/pulls?q=is%3Apr+author%3Aethan-puyaubreau",
        },
        {
          label: "PR #302: Variorum connector and unit tests",
          href: "https://github.com/kokkos/kokkos-tools/pull/302",
        },
        {
          label: "energy-dashboard-for-kokkos",
          href: "https://github.com/ethan-puyaubreau/energy-dashboard-for-kokkos",
        },
        { label: "Zenodo archive (DOI)", href: "https://doi.org/10.5281/zenodo.22943410" },
        {
          label: "SMC 2025 poster",
          href: "https://ethan-puyaubreau.github.io/smc2025-gpu-energy-poster/",
        },
        { label: "S4PST report (OSTI)", href: "https://www.osti.gov/biblio/3016977" },
        {
          label: "PR #300: sampling daemon (merged)",
          href: "https://github.com/kokkos/kokkos-tools/pull/300",
        },
      ],
    },
    {
      id: "edf-asics",
      figures: [
        { value: "bit for bit", label: "identical results to the reference" },
        { value: "−12%", label: "compute time, best case" },
        { value: "−38%", label: "peak memory" },
      ],
      kicker: "EDF Lab Paris-Saclay · ASICS group",
      title: "Making a nuclear simulation code measurable",
      role: "Apprentice engineer",
      period: "2023 to 2026",
      stack: ["C++17", "Python", "PyBind11", "CMake", "GitLab CI/CD", "Jenkins", "Sphinx"],
      summary:
        "A three-year apprenticeship on COCAGNE, EDF's reactor-core simulation platform of more than 500,000 lines of C++: the tools that measure its performance, a prototype of its next architecture, and the pipeline that packages it.",
      body: [
        {
          h: "The context",
          p: "EDF's ASICS group develops the scientific computing behind nuclear simulation. I worked inside the team that develops the platform: weekly group meetings, code reviews given and received through GitLab merge requests, five internal technical notes, and support for the tools' users; the memory profiler pinned down a memory blow-up the team had been chasing for days.",
        },
        {
          h: "What I built",
          p: "Two C++ performance-analysis tools: a memory profiler that intercepts allocation through LD_PRELOAD, and a hierarchical timer with Python bindings (PyBind11) that loads at run time, so production builds stay untouched. With them I benchmarked the prototype I developed for a new modular architecture of the core computation (Ports and Components); the three figures in this section are its results. I also built the Debian packaging pipeline on GitLab CI/CD and Jenkins, and documented the tools in Sphinx so the team can keep using them.",
        },
      ],
      caveat: "The work above is cleared for public mention; the rest stays under confidentiality.",
    },
  ],

  moreWork: [
    {
      name: "Open source contributions",
      blurb:
        "Five pull requests merged in projects I do not own: three in Kokkos Tools, a CUDA preset fix in LAMMPS, and an n-body benchmark of the AoS, SoA and AoSoA particle layouts in data-oriented-solver.",
      href: "https://github.com/search?q=is%3Apr+author%3Aethan-puyaubreau+is%3Amerged+-user%3Aethan-puyaubreau&type=pullrequests",
      hrefLabel: "Merged pull requests",
    },
    {
      name: "heapline",
      blurb:
        "Heap usage of a Linux program, through LD_PRELOAD and without recompiling it: one record per MPI rank and a job report to size a Slurm memory request. Debian and RPM packages for x86_64 and aarch64, documentation, and a case study on miniAMR, LULESH and CloverLeaf built with Spack; heapline-gate fails a CI build when the peak goes over a budget. Written from scratch after my apprenticeship, from the ideas behind the profiler I wrote at EDF, with none of its code.",
      href: "https://ethan-puyaubreau.github.io/heapline/",
      hrefLabel: "Documentation",
    },
    {
      name: "GPU energy probes",
      blurb:
        "Two studies on my own RTX 3080 Ti, with the scripts and raw data public. How often NVML's power and energy readings change, why its energy counter has to be read slowly, and whether CUPTI kernel timestamps can split board power between kernels; then the energy of sd-turbo image generation, stage by stage, where at one step the VAE decoder takes 62% of the energy above idle.",
      href: "/blog/nvml-energy-probes",
      hrefLabel: "Write-up",
    },
    {
      name: "Homelab",
      blurb:
        "The five-node Proxmox cluster I have run since 2020 for about 60 regular users: around 20 services behind one Traefik, Gitea CI, Coolify and a Kubernetes VM today, GitLab CI/CD, Ceph and Ansible over the years, and a deploy pipeline that rolls back on a failed health check.",
      href: "/cluster",
      hrefLabel: "The cluster",
    },
    {
      name: "proxmox-ops-mcp",
      blurb:
        "An MCP server that lets an AI assistant operate that cluster. Every command goes through a deny-by-default classifier; destructive ones wait for my approval on a separate channel, so a prompt injection cannot approve itself.",
      href: "https://github.com/ethan-puyaubreau/proxmox-ops-mcp",
      hrefLabel: "Source",
    },
    {
      name: "n-body galaxy",
      blurb:
        "A galaxy of up to 65,536 bodies under mutual gravity, stepped live in WebGPU compute shaders. A side project.",
      href: "https://ethan-puyaubreau.github.io/nbody-webgpu/",
      hrefLabel: "Live",
    },
    {
      name: "DCS World events",
      blurb:
        "Multiplayer events of 150 to 180+ participants in the flight simulator DCS World, organized with a volunteer staff since 2021.",
      noLinkLabel: "ongoing",
    },
  ],

  about: [
    "I am a software engineer specialized in high-performance computing. I write tools that make scientific codes measurable, and the engineering around them (tests, packaging, CI/CD, releases, documentation) that lets other people rely on them. I graduated from Polytech Paris-Saclay in September 2026 with an engineering degree, equivalent to an M.Eng. Outside of work I contribute to open source projects and run a homelab.",
    "Languages: C++17 daily, Python (NumPy, pandas) for analysis and bindings, Rust, CUDA. Build, test and delivery: CMake, GitLab CI/CD, GitHub Actions, Jenkins, Debian packaging, Sphinx. Batch jobs with Slurm, on Frontier and at EDF. English: professional working language (TOEIC 970/990); French native.",
  ],

  timeline: [
    { when: "2023 to 2026", what: "HPC apprenticeship", where: "EDF Lab Paris-Saclay · ASICS" },
    {
      when: "Summer 2025",
      what: "GPU energy tooling + SMC25 poster",
      where: "Oak Ridge National Laboratory",
    },
    { when: "Sep 2026", what: "Engineering degree", where: "Polytech Paris-Saclay" },
  ],

  availability: {
    headline: "Questions, open source, or work",
    detail:
      "Write to me about HPC, GPU energy measurement, infrastructure, or one of my projects. I am also open to research software engineering roles.",
    cta: "The fastest way to reach me",
    contactLabel: "Get in touch",
    mailSubject: "Getting in touch from your website",
  },
};
