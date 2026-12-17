<script setup lang="ts">
withDefaults(
    defineProps<{
        open: boolean;
        title: string;
        confirmText?: string;
        cancelText?: string;
        danger?: boolean;
        loading?: boolean;
    }>(),
    {
        confirmText: "Confirmar",
        cancelText: "Cancelar",
        danger: false,
        loading: false,
    },
);

const emit = defineEmits<{
    confirm: [];
    cancel: [];
}>();
</script>

<template>
    <Teleport to="body">
        <div
            v-if="open"
            class="fixed inset-0 z-40 flex justify-center items-center bg-[rgba(51,51,51,0.6)] p-4"
            @click="!loading && emit('cancel')"
        >
            <div
                class="w-full max-w-[420px] bg-[#FFFFF6] rounded-[12px] p-6 flex flex-col gap-4 border border-[#522711]/20"
                @click.stop
            >
                <h3>{{ title }}</h3>
                <slot />
                <div class="flex justify-end gap-3 mt-2">
                    <button
                        class="h-[40px] px-4 rounded-[6px] border border-[#522711] text-sm bg-transparent disabled:opacity-50"
                        :disabled="loading"
                        @click="emit('cancel')"
                    >
                        {{ cancelText }}
                    </button>
                    <button
                        class="h-[40px] px-4 rounded-[6px] border border-[#522711] text-sm text-white disabled:opacity-50"
                        :class="danger ? 'bg-[#C62828]' : 'bg-[#FFBC0D] text-[#522711]'"
                        :disabled="loading"
                        @click="emit('confirm')"
                    >
                        {{ loading ? "Procesando…" : confirmText }}
                    </button>
                </div>
            </div>
        </div>
    </Teleport>
</template>
