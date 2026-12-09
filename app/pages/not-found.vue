<script setup lang="ts">
definePageMeta({
    layout: false,
    middleware: "crm-auth",
});

useSeoMeta({ title: "Página no encontrada", robots: "noindex" });
</script>

<template>
    <div
        class="min-h-screen bg-[#FFFFF6] flex flex-col items-center justify-center gap-4 p-4 text-center"
    >
        <h1 class="text-[64px] leading-none">404</h1>
        <h3 class="opacity-70">Página no encontrada</h3>
        <NuxtLink
            to="/"
            class="h-[48px] px-6 inline-flex items-center rounded-[6px] border border-[#522711] bg-[#FFBC0D] text-[#522711] no-underline text-sm font-medium"
        >
            Volver al inicio
        </NuxtLink>
    </div>
</template>
