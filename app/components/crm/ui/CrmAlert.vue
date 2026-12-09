<script setup lang="ts">
const { state, hideAlert } = useCrmStore();

const kindStyles: Record<string, string> = {
    success: "bg-[#1B7F4B] text-white",
    error: "bg-[#C62828] text-white",
    info: "bg-[#522711] text-white",
};
</script>

<template>
    <div
        v-if="state.alert?.visible"
        class="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-3 rounded-[8px] shadow-lg text-sm font-medium"
        :class="kindStyles[state.alert.kind] ?? kindStyles.info"
        role="status"
    >
        {{ state.alert.message }}
        <button
            class="ml-3 underline opacity-80"
            aria-label="Cerrar"
            @click="hideAlert()"
        >
            ✕
        </button>
    </div>
</template>
