<script setup lang="ts">
withDefaults(
    defineProps<{
        titulo: string;
        descripcion?: string;
    }>(),
    {},
);
</script>

<template>
    <div class="flex flex-wrap items-start justify-between gap-4 mb-6">
        <div class="flex flex-col gap-1">
            <h2>{{ titulo }}</h2>
            <p v-if="descripcion" class="opacity-70 text-sm">
                {{ descripcion }}
            </p>
        </div>
        <div v-if="$slots.accion" class="flex gap-2">
            <slot name="accion" />
        </div>
    </div>
</template>
