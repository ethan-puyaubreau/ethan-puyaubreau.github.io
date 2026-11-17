---
title: "Ce que NVML peut dire d'un seul noyau"
description: "Mon outillage énergétique pour Kokkos s'arrêtait à l'échelle du GPU entier. Sur ma propre RTX 3080 Ti, j'ai mesuré à quelle fréquence changent les lectures de puissance et d'énergie de NVML, à quel point son compteur d'énergie est exact, et si les horodatages de noyaux de CUPTI permettent de répartir la puissance de la carte entre les noyaux. C'est possible, tant que les noyaux ne se partagent pas le GPU."
pubDate: 2026-11-16
lang: fr
slug: nvml-energy-probes
tags: ["GPU", "NVML", "CUPTI", "énergie"]
---

<p><a href="/fr/blog/kokkos-gpu-energy">Le billet sur l'énergie dans Kokkos</a> se terminait sur deux questions ouvertes. NVML est trop grossier pour imputer de l'énergie à un seul noyau, et je n'avais pas de réponse propre pour des noyaux qui tournent en même temps sur deux streams. <a href="/fr/blog/amd-energy-counter">Sur un MI210 d'AMD</a>, un compteur d'énergie cumulée répondait à une partie de la première. Les GPU NVIDIA en ont un aussi, <code>nvmlDeviceGetTotalEnergyConsumption</code>, et je ne l'avais jamais mesuré. Je l'ai donc fait, sur le GPU que j'ai chez moi : une RTX 3080 Ti, pilote 610.88, sous Windows 11. Chaque sonde est un court script Python, et l'ensemble tourne en cinq minutes environ.</p>

<h2>À quelle fréquence les valeurs changent</h2>

<p>NVML donne trois valeurs de puissance : <code>nvmlDeviceGetPowerUsage</code>, l'appel qu'utilisent la plupart des outils, et deux champs de l'API de valeurs de champs, la puissance instantanée et la puissance moyenne. Je les ai lues toutes les trois, avec le compteur d'énergie, en boucle pendant 20 s, à peu près toutes les 1,3 ms sous charge, en notant chaque changement de valeur.</p>

<table class="results">
  <caption>Temps médian entre deux changements de chaque valeur NVML sur la RTX 3080 Ti, sur 20 s de lectures.</caption>
  <thead><tr><th scope="col">valeur</th><th scope="col">sous charge</th><th scope="col">au repos</th></tr></thead>
  <tbody>
    <tr><th scope="row">puissance usage, instantanée, moyenne</th><td>500 ms</td><td>500 ms ou 1 s</td></tr>
    <tr><th scope="row">compteur d'énergie</th><td>100 ms</td><td>100 ms</td></tr>
  </tbody>
</table>

<p>Sur cette carte, les valeurs de puissance bougent deux fois par seconde. C'est cinq fois plus lent que les 100 ms rapportées par <a href="https://doi.org/10.1109/SC41406.2024.00028">Yang, Adamek et Armour</a> pour les GPU de centre de calcul. Une carte grand public sous Windows n'est pas un H100, et cette sonde ne dit rien d'un H100. Le compteur d'énergie, lui, bouge toutes les 100 ms, sous charge comme au repos.</p>

<p>Les trois valeurs de puissance ne sont pas non plus trois mesures. <code>nvmlDeviceGetPowerUsage</code> renvoie exactement le champ moyen, lecture pour lecture. Quand une charge démarre, le champ instantané affiche 349 W dès sa première mise à jour. La valeur que lisent la plupart des outils passe par 207 W, puis 316 W, et n'atteint 351 W qu'une seconde plus tard. Elle traîne de la même façon quand la charge s'arrête.</p>

<figure>
<div class="scroll" tabindex="0" role="region" aria-labelledby="fig-nvml-1">
<svg viewBox="0 0 720 360" role="img" aria-label="Deux courbes en escalier de la puissance rapportée par NVML sur 24 secondes, avec une charge de produits matriciels de 6 à 16 secondes. Le champ instantané passe de 110 à environ 349 watts en une mise à jour et redescend en une ou deux. La valeur power usage, égale au champ moyen, monte en trois mises à jour jusqu'à 351 watts et met environ deux secondes et demie à redescendre à 111 watts." xmlns="http://www.w3.org/2000/svg">
  <rect x="227.5" y="50" width="262.5" height="250" fill="#eeeeeb"/>
  <text x="358.8" y="44" text-anchor="middle" font-family="Archivo Variable,system-ui,sans-serif" font-size="11.5" fill="#5f5f5c">charge matmul active</text>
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
  <text x="70" y="30" font-family="Archivo Variable,system-ui,sans-serif" font-size="13" fill="#5f5f5c">puissance de la carte (W)</text>
  <text x="700" y="342" text-anchor="end" font-family="Archivo Variable,system-ui,sans-serif" font-size="13" fill="#5f5f5c">temps (s)</text>
  <polyline fill="none" stroke="#b93a0a" stroke-width="1.6" points="70.0,259.9 83.1,259.9 83.1,281.8 96.2,281.8 96.2,290.3 109.4,290.3 109.4,290.2 122.5,290.2 122.5,290.4 135.6,290.4 135.6,290.3 148.8,290.3 148.8,290.3 161.9,290.3 161.9,290.4 175.0,290.4 175.0,290.4 188.1,290.4 188.1,290.6 201.2,290.6 201.2,290.6 214.4,290.6 214.4,290.1 227.5,290.1 227.5,290.8 240.6,290.8 240.6,290.7 253.8,290.7 253.8,60.3 266.9,60.3 266.9,65.1 280.0,65.1 280.0,60.0 293.1,60.0 293.1,58.5 306.2,58.5 306.2,65.2 319.4,65.2 319.4,58.8 332.5,58.8 332.5,64.7 345.6,64.7 345.6,59.0 358.8,59.0 358.8,64.0 371.9,64.0 371.9,57.2 385.0,57.2 385.0,62.8 398.1,62.8 398.1,56.5 411.2,56.5 411.2,67.9 424.4,67.9 424.4,57.0 437.5,57.0 437.5,65.0 450.6,65.0 450.6,57.4 463.8,57.4 463.8,66.9 476.9,66.9 476.9,61.2 490.0,61.2 490.0,66.2 503.1,66.2 503.1,58.4 516.2,58.4 516.2,260.1 529.4,260.1 529.4,261.3 542.5,261.3 542.5,261.3 555.6,261.3 555.6,287.9 568.8,287.9 568.8,289.5 581.9,289.5 581.9,289.9 595.0,289.9 595.0,289.6 608.1,289.6 608.1,289.6 621.2,289.6 621.2,290.0 634.4,290.0 634.4,290.0 647.5,290.0 647.5,290.1 660.6,290.1 660.6,290.1 673.8,290.1 673.8,290.2 686.9,290.2 686.9,290.2 700.0,290.2"/>
  <polyline fill="none" stroke="#111111" stroke-width="2.2" points="70.0,234.0 83.1,234.0 83.1,261.3 96.2,261.3 96.2,271.7 109.4,271.7 109.4,289.3 122.5,289.3 122.5,290.2 135.6,290.2 135.6,290.3 148.8,290.3 148.8,290.4 161.9,290.4 161.9,290.3 175.0,290.3 175.0,290.3 188.1,290.3 188.1,290.6 201.2,290.6 201.2,290.6 214.4,290.6 214.4,290.4 227.5,290.4 227.5,290.4 240.6,290.4 240.6,290.7 253.8,290.7 253.8,197.3 266.9,197.3 266.9,91.9 280.0,91.9 280.0,58.9 293.1,58.9 293.1,58.8 306.2,58.8 306.2,58.7 319.4,58.7 319.4,58.7 332.5,58.7 332.5,59.2 345.6,59.2 345.6,58.6 358.8,58.6 358.8,59.0 371.9,59.0 371.9,58.4 385.0,58.4 385.0,59.1 398.1,59.1 398.1,58.5 411.2,58.5 411.2,59.3 424.4,59.3 424.4,58.4 437.5,58.4 437.5,59.5 450.6,59.5 450.6,58.9 463.8,58.9 463.8,59.3 476.9,59.3 476.9,58.7 490.0,58.7 490.0,59.1 503.1,59.1 503.1,58.8 516.2,58.8 516.2,149.0 529.4,149.0 529.4,240.8 542.5,240.8 542.5,240.8 555.6,240.8 555.6,262.3 568.8,262.3 568.8,271.4 581.9,271.4 581.9,289.5 595.0,289.5 595.0,289.6 608.1,289.6 608.1,289.6 621.2,289.6 621.2,290.0 634.4,290.0 634.4,290.0 647.5,290.0 647.5,290.0 660.6,290.0 660.6,290.0 673.8,290.0 673.8,290.1 686.9,290.1 686.9,290.1 700.0,290.1"/>
  <g font-family="Archivo Variable,system-ui,sans-serif" font-size="11.5">
    <line x1="560" y1="120" x2="584" y2="120" stroke="#111111" stroke-width="2.2"/>
    <text x="590" y="124" fill="#3d3d3d">power usage</text>
    <text x="590" y="139" fill="#5f5f5c">(= champ moyen)</text>
    <line x1="560" y1="162" x2="584" y2="162" stroke="#b93a0a" stroke-width="1.6"/>
    <text x="590" y="166" fill="#9a3412">champ instantané</text>
  </g>
</svg>
</div>
<figcaption id="fig-nvml-1">Les trois valeurs de puissance NVML lues toutes les 0,5 s autour d'une charge matmul de 10 s. Le champ instantané suit la charge en une mise à jour ; la valeur que renvoie <code>nvmlDeviceGetPowerUsage</code> est une moyenne et met plusieurs mises à jour à rattraper, à la montée comme à la descente.</figcaption>
</figure>

<h2>Le compteur, lu trop vite</h2>

<p>Avec un compteur, la fréquence de lecture devrait être sans importance : l'énergie entre deux lectures est la différence de deux valeurs, et rien entre les deux n'est perdu. Pour le vérifier, j'ai lancé une charge matmul constante, lu le compteur à fréquence fixe pendant une durée fixe, et divisé l'énergie qu'il rapportait par cette durée, 8 s par fréquence, dans l'ordre croissant, en une seule exécution. La valeur de puissance affichait 351 W tout du long.</p>

<table class="results">
  <caption>Puissance moyenne déduite du compteur d'énergie à chaque fréquence de lecture, sous une charge constante où la valeur de puissance affiche 351 W.</caption>
  <thead><tr><th scope="col">fréquence de lecture</th><th scope="col">puissance d'après le compteur</th><th scope="col">par rapport à 351 W</th></tr></thead>
  <tbody>
    <tr><th scope="row">1 Hz</th><td>338 W</td><td>&minus;4 %</td></tr>
    <tr><th scope="row">2 Hz</th><td>335 W</td><td>&minus;5 %</td></tr>
    <tr><th scope="row">5 Hz</th><td>328 W</td><td>&minus;6 %</td></tr>
    <tr><th scope="row">10 Hz</th><td>301 W</td><td>&minus;14 %</td></tr>
    <tr><th scope="row">14 Hz</th><td>301 W</td><td>&minus;14 %</td></tr>
    <tr><th scope="row">19 Hz</th><td>270 W</td><td>&minus;23 %</td></tr>
    <tr><th scope="row">46 Hz</th><td>158 W</td><td>&minus;55 %</td></tr>
    <tr><th scope="row">102 Hz</th><td>115 W</td><td>&minus;67 %</td></tr>
    <tr><th scope="row">235 Hz</th><td>29 W</td><td>&minus;92 %</td></tr>
    <tr><th scope="row">766 Hz</th><td>12 W</td><td>&minus;97 %</td></tr>
  </tbody>
</table>

<p>Lu une ou deux fois par seconde, le compteur s'accorde avec la valeur de puissance à 5 % près. Lu plus vite, il perd de l'énergie, et lu en boucle serrée il en perd presque tout. Je ne sais pas pourquoi, et je ne l'ai pas trouvé documenté. J'en tire une règle pratique : sur cette carte, lire le compteur rarement, sur des fenêtres d'une seconde ou plus, et jamais aux bornes des noyaux.</p>

<h2>Répartir la puissance de la carte entre les noyaux</h2>

<p>NVML ne voit jamais que la carte entière. CUPTI, l'interface de profilage de NVIDIA, voit les noyaux : quand chacun commence et finit. La question était de savoir si l'on peut joindre les deux. Le modèle est le plus simple possible : la puissance de la carte est un terme de repos plus un terme par type de noyau, pondéré par la fraction du temps où CUPTI montre ce type en cours d'exécution. On l'ajuste sur des blocs où les types tournent un par un, puis on s'en sert pour répartir la puissance entre types.</p>

<p>La première sonde exécute des blocs de 2 s d'un seul type (un produit matriciel fp32, un produit matriciel fp16, et un passage limité par la mémoire sur un vecteur de 512 Mo) avec un taux d'activité de 25 % ou 50 %, dans un ordre mélangé. Sur dix exécutions, l'ajustement explique 89 à 97 % de la variance des échantillons de puissance (R² de 0,89 à 0,97), une fois la trace de puissance décalée de 0,25 à 0,5 s derrière les noyaux : même le champ instantané, que ces sondes lisent toutes les 10 ms, est en retard sur l'activité. Face au compteur d'énergie lu aux bornes de chaque bloc, le modèle reste à moins de 32 W pour chaque type et chaque taux d'activité (la moyenne de ses trois blocs), dans chaque exécution. Les coefficients varient avec la taille des noyaux et le taux d'activité, ils ne disent donc rien du genre « le fp16 coûte moins cher que le fp32 » ; ils ne valent que pour la charge sur laquelle ils ont été ajustés.</p>

<p>La seconde sonde est celle à laquelle le billet Kokkos ne pouvait pas répondre : deux streams, un produit matriciel fp32 sur l'un et un fp16 sur l'autre. Le modèle est ajusté sur les blocs où chaque stream tourne seul, puis doit prédire les blocs où les deux tournent.</p>

<div class="scroll" tabindex="0" role="region" aria-label="Tableau des deux streams">
<table class="results">
  <caption>Puissance moyenne de la carte sur les blocs où les deux streams tournent, mesurée avec le compteur d'énergie et prédite par le modèle ajusté sur les blocs à un seul stream. Moyennes sur 5 exécutions.</caption>
  <thead><tr><th scope="col">noyaux</th><th scope="col">recouvrement</th><th scope="col">mesuré</th><th scope="col">prédit</th></tr></thead>
  <tbody>
    <tr><th scope="row">un matmul 8192&times;8192 à la fois par stream</th><td>aucun</td><td>265 W</td><td>265 W</td></tr>
    <tr><th scope="row">rafales de 40 petits matmuls 2048&times;2048</th><td>environ un dixième du temps actif</td><td>216 W</td><td>228 W</td></tr>
  </tbody>
</table>
</div>

<p>Quand les gros noyaux remplissent le GPU chacun à leur tour, le modèle tombe juste en moyenne, à 1 W près sur les cinq exécutions, même si une exécution isolée peut s'en écarter de 13 W dans un sens ou dans l'autre. Quand les petits noyaux des deux streams se chevauchent, il surestime d'environ 13 W : deux noyaux qui se partagent le GPU consomment moins que ce que le modèle additionne à partir de chacun seul. Je ne m'appuierais pas trop sur ce chiffre, cependant. Dans les mêmes exécutions, le modèle surestime déjà de 3 à 5 W les blocs à un seul stream, et d'une exécution à l'autre la puissance mesurée des mêmes blocs varie d'environ 10 W : 13 W est un indice dans la bonne direction, pas une mesure de l'effet.</p>

<h2>Ce que cela change pour l'outillage Kokkos</h2>

<p>Le connecteur NVML que j'ai écrit à l'ORNL (#301) échantillonne <code>nvmlDeviceGetPowerUsage</code> sur un thread annexe et l'intègre sur chaque région. Sur cette carte, cette valeur ne change que deux fois par seconde et a environ une seconde de retard sur le GPU : une région de moins de quelques secondes reçoit la puissance de ce qui tournait avant elle. Lire le compteur d'énergie aux bornes des régions corrigerait le retard mais pas la résolution, et lu trop souvent, le compteur sous-compte. Ce qui tient, c'est ce qu'ont fait ces sondes : lire le compteur sur un minuteur lent, et répartir chaque fenêtre entre les noyaux avec les horodatages de CUPTI et un modèle ajusté, en acceptant que la répartition ne vaille pas mieux que le modèle quand les noyaux se chevauchent.</p>

<p>Rien de tout cela ne se transpose automatiquement à un H100 ou un A100 sous Linux, où NVML est connu pour se comporter autrement. L'intérêt de garder des sondes aussi petites, c'est de pouvoir les relancer là-bas avant de croire le moindre chiffre. La prochaine étape est justement de le faire sur le nœud où les exécutions du poster ont été faites.</p>

<p>Les scripts, les sorties brutes et le script qui redessine les figures sont sur GitHub : <a href="https://github.com/ethan-puyaubreau/nvml-energy-probes">nvml-energy-probes</a>. Le <a href="/fr/blog/sd-turbo-energy">billet suivant</a> applique ces règles à une vraie charge de travail.</p>
