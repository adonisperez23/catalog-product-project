<script setup lang="ts">
// Catch-all: rutas no encontradas (NF-08)
definePageMeta({
    layout: false,
});

await navigateTo("/not-found", { redirectCode: 404, replace: true });
</script>

<template>
    <div />
</template>
