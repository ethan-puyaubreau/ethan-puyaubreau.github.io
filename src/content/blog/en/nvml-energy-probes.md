---
title: "What NVML can tell you about a single kernel"
description: "My Kokkos energy tooling stopped at the scale of the whole GPU. On my own RTX 3080 Ti I measured how often NVML's power and energy readings change, how exact its energy counter is, and whether CUPTI kernel timestamps can split board power between kernels. They can, as long as the kernels do not share the GPU."
pubDate: 2026-11-16
lang: en
slug: nvml-energy-probes
tags: ["GPU", "NVML", "CUPTI", "energy"]
---

<p><a href="/blog/kokkos-gpu-energy">The Kokkos energy post</a> ended on two open questions. NVML is too coarse to charge energy to a single kernel, and I had no clean answer for kernels that run at the same time on two streams. <a href="/blog/amd-energy-counter">On an AMD MI210</a>, a cumulative energy counter answered part of the first question. NVIDIA GPUs have one too, <code>nvmlDeviceGetTotalEnergyConsumption</code>, and I had never measured it. So I did, on the GPU I have at home: an RTX 3080 Ti, driver 610.88, under Windows 11. Every probe is a short Python script, and together they take about five minutes to run.</p>

<h2>How often the numbers change</h2>

<p>NVML gives three power values: <code>nvmlDeviceGetPowerUsage</code>, which most profilers call, and two fields of the field-value API, the instantaneous power and the average power. I read all three and the energy counter in a loop for 20 s, about once every 1.3 ms under load, and recorded each time a value changed.</p>

<table class="results">
  <caption>Median time between two changes of each NVML value on the RTX 3080 Ti, over 20 s of reads.</caption>
  <thead><tr><th scope="col">value</th><th scope="col">under load</th><th scope="col">at idle</th></tr></thead>
  <tbody>
    <tr><th scope="row">power usage, instant, average</th><td>500 ms</td><td>500 ms or 1 s</td></tr>
    <tr><th scope="row">energy counter</th><td>100 ms</td><td>100 ms</td></tr>
  </tbody>
</table>

<p>On this card the power values move twice a second. That is five times slower than the 100 ms that <a href="https://doi.org/10.1109/SC41406.2024.00028">Yang, Adamek and Armour</a> report for data center GPUs. A consumer board under Windows is not an H100, and this probe says nothing about one. The energy counter, on the other hand, moves every 100 ms, under load and at idle.</p>

<p>The three power values are not three measurements either. <code>nvmlDeviceGetPowerUsage</code> returns exactly the average field, read for read. When a load starts, the instantaneous field reads 349 W at its first update. The value most profilers read goes through 207 W, then 316 W, and only reaches 351 W a second later. It lags the same way when the load stops.</p>

<figure>
<div class="scroll" tabindex="0" role="region" aria-labelledby="fig-nvml-1">
<svg viewBox="0 0 720 360" role="img" aria-label="Two step plots of the power reported by NVML over 24 seconds, with a matrix multiplication load from 6 to 16 seconds. The instantaneous field jumps from 110 to about 349 watts in one update and drops back in one or two. The power usage value, which equals the average field, climbs over three updates to 351 watts and takes about two and a half seconds to come back down to 111 watts." xmlns="http://www.w3.org/2000/svg">
  <rect x="227.5" y="50" width="262.5" height="250" fill="#eeeeeb"/>
  <text x="358.8" y="44" text-anchor="middle" font-family="Archivo Variable,system-ui,sans-serif" font-size="11.5" fill="#5f5f5c">matmul load on</text>
  <g stroke="#c9c9c4" stroke-width="1">
    <line x1="70" y1="50" x2="70" y2="300"/>
    <line x1="70" y1="300" x2="700" y2="300"/>
  </g>
  <g font-family="Archivo Variable,system-ui,sans-serif" font-size="12.5" fill="#5f5f5c" text-anchor="end">
    <line x1="66" y1="300" x2="70" y2="300" stroke="#c9c9c4"/><text x="61" y="304">100</text>
    <line x1="66" y1="203.8" x2="70" y2="203.8" stroke="#c9c9c4"/><text x="61" y="207.8">200</text>
    <line x1="66" y1="107.7" x2="70" y2="107.7" stroke="#c9c9c4"/><text x="61" y="111.7">300</text>
  </g>
  <g font-family="Archivo Variable,system-ui,sans-serif" font-size="12.5" fill="#5f5f5c" text-anchor="middle">
    <line x1="70" y1="300" x2="70" y2="304" stroke="#c9c9c4"/><text x="70" y="318">0</text>
    <line x1="201.3" y1="300" x2="201.3" y2="304" stroke="#c9c9c4"/><text x="201.3" y="318">5</text>
    <line x1="332.5" y1="300" x2="332.5" y2="304" stroke="#c9c9c4"/><text x="332.5" y="318">10</text>
    <line x1="463.8" y1="300" x2="463.8" y2="304" stroke="#c9c9c4"/><text x="463.8" y="318">15</text>
    <line x1="595" y1="300" x2="595" y2="304" stroke="#c9c9c4"/><text x="595" y="318">20</text>
  </g>
  <text x="70" y="30" font-family="Archivo Variable,system-ui,sans-serif" font-size="13" fill="#5f5f5c">board power (W)</text>
  <text x="700" y="342" text-anchor="end" font-family="Archivo Variable,system-ui,sans-serif" font-size="13" fill="#5f5f5c">time (s)</text>
  <polyline fill="none" stroke="#b93a0a" stroke-width="1.6" points="70.0,259.9 83.1,259.9 83.1,281.8 96.2,281.8 96.2,290.3 109.4,290.3 109.4,290.2 122.5,290.2 122.5,290.4 135.6,290.4 135.6,290.3 148.8,290.3 148.8,290.3 161.9,290.3 161.9,290.4 175.0,290.4 175.0,290.4 188.1,290.4 188.1,290.6 201.2,290.6 201.2,290.6 214.4,290.6 214.4,290.1 227.5,290.1 227.5,290.8 240.6,290.8 240.6,290.7 253.8,290.7 253.8,60.3 266.9,60.3 266.9,65.1 280.0,65.1 280.0,60.0 293.1,60.0 293.1,58.5 306.2,58.5 306.2,65.2 319.4,65.2 319.4,58.8 332.5,58.8 332.5,64.7 345.6,64.7 345.6,59.0 358.8,59.0 358.8,64.0 371.9,64.0 371.9,57.2 385.0,57.2 385.0,62.8 398.1,62.8 398.1,56.5 411.2,56.5 411.2,67.9 424.4,67.9 424.4,57.0 437.5,57.0 437.5,65.0 450.6,65.0 450.6,57.4 463.8,57.4 463.8,66.9 476.9,66.9 476.9,61.2 490.0,61.2 490.0,66.2 503.1,66.2 503.1,58.4 516.2,58.4 516.2,260.1 529.4,260.1 529.4,261.3 542.5,261.3 542.5,261.3 555.6,261.3 555.6,287.9 568.8,287.9 568.8,289.5 581.9,289.5 581.9,289.9 595.0,289.9 595.0,289.6 608.1,289.6 608.1,289.6 621.2,289.6 621.2,290.0 634.4,290.0 634.4,290.0 647.5,290.0 647.5,290.1 660.6,290.1 660.6,290.1 673.8,290.1 673.8,290.2 686.9,290.2 686.9,290.2 700.0,290.2"/>
  <polyline fill="none" stroke="#111111" stroke-width="2.2" points="70.0,234.0 83.1,234.0 83.1,261.3 96.2,261.3 96.2,271.7 109.4,271.7 109.4,289.3 122.5,289.3 122.5,290.2 135.6,290.2 135.6,290.3 148.8,290.3 148.8,290.4 161.9,290.4 161.9,290.3 175.0,290.3 175.0,290.3 188.1,290.3 188.1,290.6 201.2,290.6 201.2,290.6 214.4,290.6 214.4,290.4 227.5,290.4 227.5,290.4 240.6,290.4 240.6,290.7 253.8,290.7 253.8,197.3 266.9,197.3 266.9,91.9 280.0,91.9 280.0,58.9 293.1,58.9 293.1,58.8 306.2,58.8 306.2,58.7 319.4,58.7 319.4,58.7 332.5,58.7 332.5,59.2 345.6,59.2 345.6,58.6 358.8,58.6 358.8,59.0 371.9,59.0 371.9,58.4 385.0,58.4 385.0,59.1 398.1,59.1 398.1,58.5 411.2,58.5 411.2,59.3 424.4,59.3 424.4,58.4 437.5,58.4 437.5,59.5 450.6,59.5 450.6,58.9 463.8,58.9 463.8,59.3 476.9,59.3 476.9,58.7 490.0,58.7 490.0,59.1 503.1,59.1 503.1,58.8 516.2,58.8 516.2,149.0 529.4,149.0 529.4,240.8 542.5,240.8 542.5,240.8 555.6,240.8 555.6,262.3 568.8,262.3 568.8,271.4 581.9,271.4 581.9,289.5 595.0,289.5 595.0,289.6 608.1,289.6 608.1,289.6 621.2,289.6 621.2,290.0 634.4,290.0 634.4,290.0 647.5,290.0 647.5,290.0 660.6,290.0 660.6,290.0 673.8,290.0 673.8,290.1 686.9,290.1 686.9,290.1 700.0,290.1"/>
  <g font-family="Archivo Variable,system-ui,sans-serif" font-size="11.5">
    <line x1="560" y1="120" x2="584" y2="120" stroke="#111111" stroke-width="2.2"/>
    <text x="590" y="124" fill="#3d3d3d">power usage</text>
    <text x="590" y="139" fill="#5f5f5c">(= average field)</text>
    <line x1="560" y1="162" x2="584" y2="162" stroke="#b93a0a" stroke-width="1.6"/>
    <text x="590" y="166" fill="#9a3412">instant field</text>
  </g>
</svg>
</div>
<figcaption id="fig-nvml-1">The three NVML power values read every 0.5 s around a 10 s matmul load. The instantaneous field follows the load within one update; the value <code>nvmlDeviceGetPowerUsage</code> returns is an average and takes several updates to catch up, on the way up and on the way down.</figcaption>
</figure>

<h2>The counter, read too fast</h2>

<p>A counter should make the read rate irrelevant: the energy between two reads is the difference of two values, and nothing in between is missed. To check, I ran a constant matmul load, read the counter at a fixed rate for a fixed time, and divided the energy it reported by that time, 8 s per rate, in increasing order, in a single run. The power value read 351 W throughout.</p>

<table class="results">
  <caption>Mean power derived from the energy counter at each read rate, under a constant load where the power value reads 351 W.</caption>
  <thead><tr><th scope="col">read rate</th><th scope="col">power from the counter</th><th scope="col">against 351 W</th></tr></thead>
  <tbody>
    <tr><th scope="row">1 Hz</th><td>338 W</td><td>&minus;4%</td></tr>
    <tr><th scope="row">2 Hz</th><td>335 W</td><td>&minus;5%</td></tr>
    <tr><th scope="row">5 Hz</th><td>328 W</td><td>&minus;6%</td></tr>
    <tr><th scope="row">10 Hz</th><td>301 W</td><td>&minus;14%</td></tr>
    <tr><th scope="row">14 Hz</th><td>301 W</td><td>&minus;14%</td></tr>
    <tr><th scope="row">19 Hz</th><td>270 W</td><td>&minus;23%</td></tr>
    <tr><th scope="row">46 Hz</th><td>158 W</td><td>&minus;55%</td></tr>
    <tr><th scope="row">102 Hz</th><td>115 W</td><td>&minus;67%</td></tr>
    <tr><th scope="row">235 Hz</th><td>29 W</td><td>&minus;92%</td></tr>
    <tr><th scope="row">766 Hz</th><td>12 W</td><td>&minus;97%</td></tr>
  </tbody>
</table>

<p>Read once or twice a second, the counter agrees with the power value within 5%. Read faster, it loses energy, and read in a tight loop it loses almost all of it. I do not know why, and I have not found it documented. The rule I take from it is a practical one: on this card, read the counter rarely, over windows of a second or more, and never at kernel boundaries.</p>

<h2>Splitting board power between kernels</h2>

<p>NVML only ever sees the whole board. CUPTI, NVIDIA's profiling interface, sees the kernels: when each one starts and ends. The question was whether the two can be joined. The model is the simplest one possible: board power is an idle term plus one term per kind of kernel, weighted by the fraction of the time CUPTI shows that kind running. Fit it on blocks where the kinds run one at a time, then use it to split power between kinds.</p>

<p>The first probe runs 2 s blocks of a single kind (an fp32 matmul, an fp16 matmul, and a memory-bound pass over a 512 MB vector) at a 25% or 50% duty cycle, in shuffled order. Over ten runs, the fit explains 89 to 97% of the variance of the power samples (R² 0.89 to 0.97), once the power trace is shifted 0.25 to 0.5 s behind the kernels: even the instantaneous field, which these probes sample every 10 ms, trails the activity. Against the energy counter read at the borders of each block, the model is within 32 W for every kind and duty cycle (the mean of its three blocks) in every run. The coefficients move with the size of the kernels and the duty cycle, so they say nothing like "fp16 costs less than fp32"; they only hold for the workload they were fitted on.</p>

<p>The second probe is the one the Kokkos post could not answer: two streams, an fp32 matmul on one and an fp16 matmul on the other. The model is fitted on blocks where each stream runs alone, then asked to predict blocks where both run.</p>

<div class="scroll" tabindex="0" role="region" aria-label="Two-stream table">
<table class="results">
  <caption>Mean board power of the blocks where both streams run, measured with the energy counter and predicted by the model fitted on single-stream blocks. Means over 5 runs.</caption>
  <thead><tr><th scope="col">kernels</th><th scope="col">overlap</th><th scope="col">measured</th><th scope="col">predicted</th></tr></thead>
  <tbody>
    <tr><th scope="row">one 8192&times;8192 matmul per stream at a time</th><td>none</td><td>265 W</td><td>265 W</td></tr>
    <tr><th scope="row">bursts of 40 small 2048&times;2048 matmuls</th><td>about a tenth of the busy time</td><td>216 W</td><td>228 W</td></tr>
  </tbody>
</table>
</div>

<p>When the big kernels fill the GPU in turn, the model is right on average, within 1 W over the five runs, although a single run can be off by up to 13 W either way. When small kernels from the two streams overlap, it over-predicts by about 13 W: two kernels sharing the GPU draw less than the model adds up from each of them alone. I would not lean too hard on that number, though. In the same runs the model already over-predicts the single-stream blocks by 3 to 5 W, and from one run to the next the measured power of the same blocks moves by about 10 W, so 13 W is a hint in the right direction, not a measurement of the effect.</p>

<h2>What this changes for the Kokkos tooling</h2>

<p>The NVML connector I wrote at ORNL (#301) samples <code>nvmlDeviceGetPowerUsage</code> on a side thread and integrates it over each region. On this card, that value only changes twice a second and lags the GPU by about a second, so a region shorter than a few seconds gets the power of whatever ran before it. Reading the energy counter at region borders would fix the lag but not the resolution, and read too often the counter under-counts. What holds up is what these probes did: read the counter on a slow timer, and split each window between kernels with CUPTI timestamps and a fitted model, accepting that the split is only as good as the model when kernels overlap.</p>

<p>None of this transfers automatically to an H100 or an A100 under Linux, where NVML is known to behave differently. The point of keeping the probes small is that they can be rerun there before trusting any number. The next step is to do exactly that on the node where the poster runs were made.</p>

<p>The scripts, the raw outputs and the script that redraws the figures are on GitHub: <a href="https://github.com/ethan-puyaubreau/nvml-energy-probes">nvml-energy-probes</a>. The <a href="/blog/sd-turbo-energy">next post</a> uses these rules to measure a real workload.</p>
