<script setup lang="ts">
withDefaults(
    defineProps<{
        text: string;
        loading?: boolean;
        variant?: "primary" | "danger" | "ghost";
        type?: "button" | "submit";
        disabled?: boolean;
    }>(),
    {
        variant: "primary",
        type: "button",
        loading: false,
        disabled: false,
    },
);
</script>

<template>
    <button
        :type="type"
        :disabled="disabled || loading"
        class="inline-flex justify-center items-center gap-2 h-[40px] px-4 rounded-[6px] border border-[#522711] text-sm font-medium disabled:opacity-50 transition-transform hover:-translate-y-[1px]"
        :class="{
            'bg-[#FFBC0D] text-[#522711]': variant === 'primary',
            'bg-[#C62828] text-white': variant === 'danger',
            'bg-transparent text-[#522711]': variant === 'ghost',
        }"
    >
        <span v-if="loading" class="inline-block w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
        {{ text }}
    </button>
</template>
