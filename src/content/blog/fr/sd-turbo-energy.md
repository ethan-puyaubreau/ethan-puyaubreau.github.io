---
title: "Où part l'énergie d'une image en une étape"
description: "sd-turbo produit une image 512x512 en une seule étape de débruitage. Mesurée étape par étape sur ma RTX 3080 Ti avec le compteur d'énergie de NVML, ce n'est pas l'étape de débruitage qui consomme le plus : en une étape, le décodeur VAE qui transforme le résultat en pixels prend 62 % de l'énergie au-dessus du repos et plus de la moitié du temps."
pubDate: 2026-11-16
lang: fr
slug: sd-turbo-energy
tags: ["GPU", "NVML", "énergie", "diffusion"]
---

<p>Les modèles de diffusion distillés comme sd-turbo se vendent sur leur nombre d'étapes : une étape de débruitage au lieu de vingt ou cinquante, donc une image en un dixième de seconde environ. C'est le nombre que tout le monde règle. Je voulais savoir où partent réellement le temps et l'énergie d'une image, étape du pipeline par étape du pipeline, avec les règles de mesure du <a href="/fr/blog/nvml-energy-probes">billet précédent</a>, sur la même RTX 3080 Ti.</p>

<p>Le pipeline est diffusers tel quel, en mode eager : sd-turbo en 512&times;512, fp16, batch 1, avec 1, 2 et 4 étapes de débruitage, 200 images mesurées pour chaque réglage après 10 images de chauffe. Une image traverse trois étages : l'encodeur de texte transforme le prompt en embeddings, le UNet débruite un latent une fois par étape, et le décodeur VAE transforme le latent final en pixels. Des événements CUDA autour de chaque étage donnent son temps.</p>

<h2>Pourquoi l'énergie ne se lit pas image par image</h2>

<p>Une image prend 112 à 211 ms. Sur cette carte, le compteur d'énergie bouge toutes les 100 ms et sous-compte dès qu'on le lit plus de deux fois par seconde environ : de 14 % à 10 Hz. Le lire autour de chaque image, a fortiori de chaque étage, mesurerait le compteur plutôt que le pipeline.</p>

<p>Chaque étage est donc rejoué seul, sur des entrées capturées sur une vraie image, dans une boucle d'environ 3 s : à peu près 245 appels de l'encodeur de texte, 90 appels du UNet ou 49 décodages VAE par bloc. Le pipeline entier tourne de la même façon, 14 à 27 images par bloc. Les quatre sortes de blocs alternent, 15 tours par nombre d'étapes, et le compteur est lu une fois par bloc : la lecture qui termine un bloc ouvre le suivant. L'énergie par appel est l'énergie du bloc divisée par le nombre d'appels. L'énergie dynamique retranche la puissance au repos, 108 W mesurés sur 30 s, multipliée par la durée du bloc.</p>

<h2>Le résultat</h2>

<div class="scroll" tabindex="0" role="region" aria-label="Tableau des résultats">
<table class="results">
  <caption>sd-turbo 512&times;512 fp16 sur une RTX 3080 Ti. Médianes sur 200 images (temps) ou 15 blocs (énergie). Les colonnes d'étages sont des parts de l'énergie dynamique du pipeline entier.</caption>
  <thead><tr><th scope="col">étapes</th><th scope="col">ms par image</th><th scope="col">J par image</th><th scope="col">J au-dessus du repos</th><th scope="col">encodeur de texte</th><th scope="col">UNet</th><th scope="col">décodage VAE</th><th scope="col">autre</th></tr></thead>
  <tbody>
    <tr><th scope="row">1</th><td>111,9</td><td>35,8</td><td>23,7</td><td>3 %</td><td>29 %</td><td>62 %</td><td>6 %</td></tr>
    <tr><th scope="row">2</th><td>145,6</td><td>45,6</td><td>30,2</td><td>3 %</td><td>46 %</td><td>48 %</td><td>3 %</td></tr>
    <tr><th scope="row">4</th><td>211,1</td><td>66,9</td><td>44,0</td><td>2 %</td><td>63 %</td><td>32 %</td><td>3 %</td></tr>
  </tbody>
</table>
</div>

<p>Par appel, l'encodeur de texte prend 12,3 ms et 0,81 J au-dessus du repos, une étape de UNet 33 ms et 6,9 J, le décodage VAE 61 ms et 14,6 J. « Autre » est le pipeline entier moins les trois étages : le scheduler, les lancements de noyaux et les trous entre noyaux. Il ressort à 3 à 6 %, et c'est la vérification qui compte pour la méthode : les étages mesurés seuls s'additionnent pour redonner le pipeline mesuré d'un bloc.</p>

<figure>
<div class="scroll" tabindex="0" role="region" aria-labelledby="fig-sd-1">
<svg viewBox="0 0 720 360" role="img" aria-label="Barres empilées de l'énergie au-dessus du repos par image pour 1, 2 et 4 étapes de débruitage. Le décodage VAE vaut les mêmes 14,6 joules dans chaque barre ; le UNet passe de 6,9 à 13,8 puis 27,6 joules ; l'encodeur de texte reste sous 1 joule. Des traits horizontaux montrent le pipeline entier mesuré seul : 23,7, 30,2 et 44,0 joules." xmlns="http://www.w3.org/2000/svg">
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
  <text x="70" y="30" font-family="Archivo Variable,system-ui,sans-serif" font-size="13" fill="#5f5f5c">énergie au-dessus du repos par image (J)</text>
  <g font-family="Archivo Variable,system-ui,sans-serif" font-size="12.5" fill="#5f5f5c" text-anchor="middle">
    <text x="190" y="320">1 étape</text>
    <text x="385" y="320">2 étapes</text>
    <text x="580" y="320">4 étapes</text>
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
    <text x="260" y="185.5">23,7 J</text>
    <text x="455" y="153">30,2 J</text>
    <text x="650" y="84">44,0 J</text>
  </g>
  <g font-family="Archivo Variable,system-ui,sans-serif" font-size="11.5" fill="#3d3d3d">
    <rect x="90" y="52" width="12" height="12" fill="#b93a0a"/><text x="108" y="62">décodage VAE</text>
    <rect x="90" y="72" width="12" height="12" fill="#a8a8a3"/><text x="108" y="82">UNet</text>
    <rect x="90" y="92" width="12" height="12" fill="#5f5f5c"/><text x="108" y="102">encodeur de texte</text>
    <line x1="90" y1="118" x2="102" y2="118" stroke="#111111" stroke-width="2.4"/><text x="108" y="122">pipeline entier, mesuré</text>
  </g>
</svg>
</div>
<figcaption id="fig-sd-1">Énergie au-dessus du repos par image, répartie par étage. Les barres sont les étages mesurés seuls, les traits noirs le pipeline entier mesuré d'un bloc. Les barres utilisent les énergies par appel regroupées sur les trois nombres d'étapes, si bien que leur écart aux traits diffère un peu de la colonne « autre » du tableau.</figcaption>
</figure>

<h2>Le décodeur, pas le débruiteur</h2>

<p>Le UNet est la partie qui suit le nombre d'étapes, et il se comporte exactement comme prévu : chaque étape ajoute 33 ms et 6,9 J. Passer de quatre étapes à une réduit le temps par image de 47 % et l'énergie au-dessus du repos de 46 %. Mais le décodage VAE ne bouge pas. Il tourne une fois par image quel que soit le nombre d'étapes, et à mesure que le UNet rétrécit, sa part grandit : 32 % de l'énergie à quatre étapes, 62 % à une. En une étape, il représente aussi 61 des 112 ms, plus de la moitié du temps.</p>

<p>La puissance moyenne du pipeline change à peine avec le nombre d'étapes, 320 à 322 W, alors que les étages consomment très différemment quand ils tournent seuls : 172 W pour l'encodeur de texte, 340 W pour le décodage VAE. Sur ces trois réglages, l'énergie par image suit presque exactement le temps par image. Ce n'est pas vrai en général, comme l'a montré <a href="/fr/blog/kokkos-gpu-energy">l'étude DBSCAN</a>, mais ici le profil de temps et le profil d'énergie désignent le même coupable.</p>

<p>Pour une boucle temps réel en une étape, le levier n'est donc plus le nombre d'étapes. C'est le décodeur : un autoencodeur plus petit ou distillé, ou compilé. Je n'en ai encore mesuré aucun ; c'est la prochaine exécution évidente. L'encodeur de texte est un levier plus modeste : une boucle au prompt fixe pourrait mettre sa sortie en cache et gagner 2 à 3 %.</p>

<h2>Ce que cela ne montre pas</h2>

<ul>
  <li>Le compteur n'a pas été comparé à un wattmètre externe. Dans les sondes, il s'accordait à 5 % près avec la valeur de puissance de NVML quand on le lisait une ou deux fois par seconde ; ici, il est lu toutes les 3 s. NVML ne couvre par ailleurs que la carte : le CPU, qui fait tourner le scheduler et lance les noyaux, n'est pas compté.</li>
  <li>Le repos est une session de bureau, écran allumé et modèle en VRAM. Le GPU n'est pas descendu dans un état basse consommation : au repos, l'horloge SM affichait 1770 MHz. L'énergie dynamique est ce que le travail ajoute à cet état, pas à un GPU à l'arrêt.</li>
  <li>Un étage rejoué seul enchaîne ses appels, sans les trous qu'il a dans le pipeline. Que « autre » ne ressorte qu'à 3 à 6 % laisse penser que l'écart est faible.</li>
  <li>Pendant les blocs chargés, l'horloge SM est restée entre 1920 et 2025 MHz, et le GPU est monté de 41 à 60 °C pendant les blocs à une étape avant de rester à 60 à 62 °C. NVML a signalé un plafonnement logiciel de puissance après chacun de ces blocs, alors que la puissance moyenne restait sous la limite de 370 W.</li>
  <li>diffusers tel quel, sans <code>torch.compile</code>, CUDA graphs ni TensorRT. Un GPU, un pilote (610.88), Windows 11, un prompt, une exécution.</li>
</ul>

<p>Le script de mesure, les blocs et images bruts, et le script qui reconstruit le tableau et la figure sont sur GitHub : <a href="https://github.com/ethan-puyaubreau/gpu-sd-study">gpu-sd-study</a>. Une exécution prend une douzaine de minutes sur un GPU CUDA.</p>
