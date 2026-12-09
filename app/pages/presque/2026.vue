<script setup lang="ts">
import type { CreditVideo } from '~/utils/creditsLoader'

const interviews = loadPresquePress()

const closingVideo: CreditVideo = {
  kind: 'instagram',
  id: 'DgsTeVCuUPG',
  title: 'Le Clap de fin des Presques 24h',
  thumbnail: "presque/press/clap_fin.jpg"
}
</script>

<template>
  <div class="min-h-[80vh] flex flex-col items-center p-3 max-w-3xl mx-auto">
    <h1 class="text-4xl font-bold text-primary p-3 text-center">
      Les Presques 24h du Jeu 2026
    </h1>

    <div class="w-60 my-4">
      <VideoLinkCard :video="closingVideo" />
    </div>

    <p class="text-xl text-neutral p-3 text-center">
      L'édition 2026 est terminée et nous avons été très heureux et heureuses de pouvoir vous la proposer.
      Si vous avez fait partie de nos visiteur.euses, vous avez tous nos remerciements, et nous espérons
      sincèrement que nous aurons l'occasion de vous revoir prochainement.
    </p>


    <p class="text-xl text-neutral p-3 text-center">
      Si vous avez été bénévole, sachez que sans vous, cet événement n'aurait pas pu avoir lieu, et
      n'aurait pas pu être ce qu'il est. Vous êtes les piliers sur lesquels reposent tout l'événement.
      Son succès est le résultat de vos efforts, et nous ne vous remercierons jamais assez.
    </p>

    <p class="text-xl text-neutral p-3 text-center">
      Si vous n'avez été ni visiteur, ni bénévole, nous nous réjouissons de vous voir lors d'une prochaine édition.
    </p>


    <img :src="resolveImage('presque/affiche_presque_no_sponsor.jpeg')" alt="" class="max-h-100 w-auto rounded my-4">

    <section  v-if="interviews.length > 0" id="interviews" class="w-full max-w-2xl">
      <h2 class="text-2xl font-bold text-primary flex items-center justify-center gap-2 mb-3">
        <UIcon name="i-lucide-newspaper" />
        Revue de presse
      </h2>

      <p class="text-neutral text-center">
        Durant les presque 24h, Innovation Time a fait quelques interviews que nous vous proposons de décourir ici.
      </p>
      <div class="text-xs mb-4 text-center">
        Cliquer sur une vidéo ouvrira un nouvel onglet avec la vidéo.
      </div>

      <div class="grid grid-cols-2 sm:grid-cols-4 gap-4" >
        <VideoLinkCard
          v-for="video in interviews"
          :key="`${video.kind}-${video.id}`"
          :video="video"
        />
      </div>
    </section>

    <UButton id="partenaires" to="/presque/archives/2026/partenaires" icon="i-lucide-hand-heart" color="secondary" variant="outline" class="mt-8">
      Voir les partenaires de l'évènement.
    </UButton>
  </div>
</template>
