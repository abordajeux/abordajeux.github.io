<script setup lang="ts">
    import logo from '@/assets/images/Logo-new.png'
</script>
<template>
  <div class="min-h-[80vh] flex flex-col items-center text-xl text-center">
    <img :src="logo" class="p-3">
    <div class="p-3">
      Oyez Oyez braves matelots !
    </div>
    <div class="p-3 ">
      Bienvenue sur le site de A L'ABORDAJEUX.
    </div>
    <div class="p-3">
      Nous sommes une asssociation de fiers pirates sur Neuchâtel et nous organisons des soirées jeux de sociétés et jeux de rôles toutes les semaines.
    </div>
    <div class="p-3">
      Ici, tu pourras retrouver toutes les informations sur les évènements a venir, nos projets, nos jeux et comment nous contacter.
    </div>
    <section class="p-3 flex flex-col items-center gap-3">
      <p>
        Nous tenons à remercier toutes les personnes qui se sont déplacées pour nos presques 24h du jeu,
        que vous ayez été joueur.euse ou bénévole, ça ne serait pas arrivé sans votre soutien.
        Merci encore pour tout.
      </p>

      <UButton to="/presque/2026/#interviews" icon="i-lucide-newspaper" color="secondary" variant="outline">
        Jeter un oeil aux remerciements et aux interviews
      </UButton>
    </section>

  </div>
  </template>
