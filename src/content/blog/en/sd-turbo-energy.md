---
title: "Where the energy of a one-step image goes"
description: "sd-turbo makes a 512x512 image in a single denoising step. Measured stage by stage on my RTX 3080 Ti with the NVML energy counter, the step itself is not where most of the energy goes: at one step, the VAE decoder that turns the result into pixels takes 62% of the energy above idle and more than half of the time."
pubDate: 2026-11-16
lang: en
slug: sd-turbo-energy
tags: ["GPU", "NVML", "energy", "diffusion"]
---

<p>Distilled diffusion models such as sd-turbo are sold on their step count: one denoising step instead of twenty or fifty, so an image in about a tenth of a second. The step count is the number everyone tunes. I wanted to know where the time and the energy of one image actually go, stage by stage, with the measurement rules from <a href="/blog/nvml-energy-probes">the previous post</a>, on the same RTX 3080 Ti.</p>

<p>The pipeline is plain diffusers in eager mode: sd-turbo at 512&times;512, fp16, batch 1, with 1, 2 and 4 steps, 200 measured images for each after 10 warm-up ones. An image goes through three stages: the text encoder turns the prompt into embeddings, the UNet denoises a latent once per step, and the VAE decoder turns the final latent into pixels. CUDA events around each stage give its time.</p>

<h2>Why the energy cannot be read per image</h2>

<p>An image takes 112 to 211 ms. On this card the energy counter moves every 100 ms and under-counts when read faster than about twice a second: by 14% at 10 Hz. Reading it around each image, let alone each stage, would measure the counter rather than the pipeline.</p>

<p>So each stage is replayed alone, on inputs captured from a real image, in a loop of about 3 s: about 245 text encoder calls, 90 UNet calls or 49 VAE decodes per block. The whole pipeline is run the same way, 14 to 27 images per block. The four kinds of block alternate, 15 rounds per step count, and the counter is read once per block: the reading that ends one block starts the next. Energy per call is the block energy divided by the number of calls. Dynamic energy subtracts idle power, 108 W measured over 30 s, times the block duration.</p>

<h2>The result</h2>

<div class="scroll" tabindex="0" role="region" aria-label="Results table">
<table class="results">
  <caption>sd-turbo 512&times;512 fp16 on one RTX 3080 Ti. Medians over 200 images (time) or 15 blocks (energy). The stage columns are shares of the dynamic energy of the whole pipeline.</caption>
  <thead><tr><th scope="col">steps</th><th scope="col">ms per image</th><th scope="col">J per image</th><th scope="col">J above idle</th><th scope="col">text encoder</th><th scope="col">UNet</th><th scope="col">VAE decode</th><th scope="col">other</th></tr></thead>
  <tbody>
    <tr><th scope="row">1</th><td>111.9</td><td>35.8</td><td>23.7</td><td>3%</td><td>29%</td><td>62%</td><td>6%</td></tr>
    <tr><th scope="row">2</th><td>145.6</td><td>45.6</td><td>30.2</td><td>3%</td><td>46%</td><td>48%</td><td>3%</td></tr>
    <tr><th scope="row">4</th><td>211.1</td><td>66.9</td><td>44.0</td><td>2%</td><td>63%</td><td>32%</td><td>3%</td></tr>
  </tbody>
</table>
</div>

<p>Per call, the text encoder takes 12.3 ms and 0.81 J above idle, one UNet step 33 ms and 6.9 J, the VAE decode 61 ms and 14.6 J. "Other" is the whole pipeline minus the three stages: the scheduler, the kernel launches and the gaps between kernels. It comes out at 3 to 6%, which is the check that matters for the method: the stages measured alone add up to the pipeline measured as a whole.</p>

<figure>
<div class="scroll" tabindex="0" role="region" aria-labelledby="fig-sd-1">
<svg viewBox="0 0 720 360" role="img" aria-label="Stacked bars of the energy above idle per image for 1, 2 and 4 denoising steps. The VAE decode is the same 14.6 joules in every bar; the UNet grows from 6.9 to 13.8 to 27.6 joules; the text encoder is under 1 joule. Horizontal marks show the whole pipeline measured on its own: 23.7, 30.2 and 44.0 joules." xmlns="http://www.w3.org/2000/svg">
  <g stroke="#c9c9c4" stroke-width="1">
    <line x1="70" y1="50" x2="70" y2="300"/>
    <line x1="70" y1="300" x2="700" y2="300"/>
    <line x1="70" y1="250" x2="700" y2="250" stroke-dasharray="2 4"/>
    <line x1="70" y1="200" x2="700" y2="200" stroke-dasharray="2 4"/>
    <line x1="70" y1="150" x2="700" y2="150" stroke-dasharray="2 4"/>
    <line x1="70" y1="100" x2="700" y2="100" stroke-dasharray="2 4"/>
  </g>
  <g font-family="Archivo Variable,system-ui,sans-serif" font-size="12.5" fill="#5f5f5c" text-anchor="end">
    <text x="61" y="304">0</text>
    <text x="61" y="254">10</text>
    <text x="61" y="204">20</text>
    <text x="61" y="154">30</text>
    <text x="61" y="104">40</text>
  </g>
  <text x="70" y="30" font-family="Archivo Variable,system-ui,sans-serif" font-size="13" fill="#5f5f5c">energy above idle per image (J)</text>
  <g font-family="Archivo Variable,system-ui,sans-serif" font-size="12.5" fill="#5f5f5c" text-anchor="middle">
    <text x="190" y="320">1 step</text>
    <text x="385" y="320">2 steps</text>
    <text x="580" y="320">4 steps</text>
  </g>
  <g stroke="#ffffff" stroke-width="1.5">
    <rect x="135" y="295.95" width="110" height="4.05" fill="#5f5f5c"/>
    <rect x="135" y="261.45" width="110" height="34.5" fill="#a8a8a3"/>
    <rect x="135" y="188.45" width="110" height="73" fill="#b93a0a"/>
    <rect x="330" y="295.95" width="110" height="4.05" fill="#5f5f5c"/>
    <rect x="330" y="226.95" width="110" height="69" fill="#a8a8a3"/>
    <rect x="330" y="153.95" width="110" height="73" fill="#b93a0a"/>
    <rect x="525" y="295.95" width="110" height="4.05" fill="#5f5f5c"/>
    <rect x="525" y="157.95" width="110" height="138" fill="#a8a8a3"/>
    <rect x="525" y="84.95" width="110" height="73" fill="#b93a0a"/>
  </g>
  <g stroke="#111111" stroke-width="2.4">
    <line x1="125" y1="181.5" x2="255" y2="181.5"/>
    <line x1="320" y1="149" x2="450" y2="149"/>
    <line x1="515" y1="80" x2="645" y2="80"/>
  </g>
  <g font-family="Archivo Variable,system-ui,sans-serif" font-size="12" fill="#111111">
    <text x="260" y="185.5">23.7 J</text>
    <text x="455" y="153">30.2 J</text>
    <text x="650" y="84">44.0 J</text>
  </g>
  <g font-family="Archivo Variable,system-ui,sans-serif" font-size="11.5" fill="#3d3d3d">
    <rect x="90" y="52" width="12" height="12" fill="#b93a0a"/><text x="108" y="62">VAE decode</text>
    <rect x="90" y="72" width="12" height="12" fill="#a8a8a3"/><text x="108" y="82">UNet</text>
    <rect x="90" y="92" width="12" height="12" fill="#5f5f5c"/><text x="108" y="102">text encoder</text>
    <line x1="90" y1="118" x2="102" y2="118" stroke="#111111" stroke-width="2.4"/><text x="108" y="122">whole pipeline, measured</text>
  </g>
</svg>
</div>
<figcaption id="fig-sd-1">Energy above idle per image, split by stage. The bars are the stages measured alone, the black marks the whole pipeline measured on its own. The bars use per-call energies pooled over the three step counts, so their gap to the marks differs slightly from the "other" column of the table.</figcaption>
</figure>

<h2>The decoder, not the denoiser</h2>

<p>The UNet is the part that scales with the step count, and it behaves exactly as expected: each step adds 33 ms and 6.9 J. Going from four steps to one cuts the time per image by 47% and the energy above idle by 46%. But the VAE decode does not move. It runs once per image whatever the step count, so as the UNet shrinks, the decoder's share grows: 32% of the energy at four steps, 62% at one. At one step it is also 61 of the 112 ms, more than half of the time.</p>

<p>The mean power of the pipeline barely changes with the step count, 320 to 322 W, even though the stages draw very differently when run alone: 172 W for the text encoder, 340 W for the VAE decode. Across these three configurations, energy per image follows time per image almost exactly. That will not hold in general, as the <a href="/blog/kokkos-gpu-energy">DBSCAN study</a> showed, but it means that here, the time profile and the energy profile point at the same culprit.</p>

<p>For a real-time loop at one step, then, the lever is no longer the step count. It is the decoder: a smaller or distilled autoencoder, or a compiled one. I have not measured any of those yet; that is the obvious next run. The text encoder is a smaller lever: a loop with a fixed prompt could cache its output and save 2 to 3%.</p>

<h2>What this does not show</h2>

<ul>
  <li>The counter has not been checked against an external meter. In the probes it agreed with the NVML power value within 5% when read once or twice a second; here it is read every 3 s. NVML also covers the board only: the CPU, which runs the scheduler and the kernel launches, is not counted.</li>
  <li>Idle is a desktop session with the display on and the model in VRAM. The GPU did not drop to a low-power state: at idle the SM clock read 1770 MHz. Dynamic energy is what the work adds on top of that state, not on top of a GPU at rest.</li>
  <li>A stage replayed alone runs back to back, without the gaps it has inside the pipeline. That "other" comes out at only 3 to 6% suggests the difference is small.</li>
  <li>During the loaded blocks the SM clock held between 1920 and 2025 MHz and the GPU warmed from 41 to 60 °C over the one-step blocks, then stayed at 60 to 62 °C. NVML reported a software power cap after every one of these blocks, although the mean power stayed under the 370 W limit.</li>
  <li>Plain diffusers, no <code>torch.compile</code>, CUDA graphs or TensorRT. One GPU, one driver (610.88), Windows 11, one prompt, one run.</li>
</ul>

<p>The measurement script, the raw blocks and images, and the script that rebuilds the table and the figure are on GitHub: <a href="https://github.com/ethan-puyaubreau/gpu-sd-study">gpu-sd-study</a>. A run takes about twelve minutes on a CUDA GPU.</p>
