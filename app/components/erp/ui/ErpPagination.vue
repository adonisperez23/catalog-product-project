<script setup lang="ts">
const props = withDefaults(
    defineProps<{
        page: number;
        perPage: number;
        total: number;
    }>(),
    { perPage: 10 },
);

const emit = defineEmits<{ "update:page": [page: number] }>();

const pages = computed(() => {
    const total = Math.max(1, Math.ceil(props.total / props.perPage));
    const current = props.page;
    const start = Math.max(1, current - 2);
    const end = Math.min(total, start + 4);
    const list: number[] = [];
    for (let i = start; i <= end; i++) list.push(i);
    return list;
});

const totalPages = computed(() =>
    Math.max(1, Math.ceil(props.total / props.perPage)),
);
</script>

<template>
    <div
        class="flex flex-wrap items-center justify-between gap-3 mt-4 text-sm"
    >
        <span class="opacity-70">
            {{ total }} registro{{ total === 1 ? "" : "s" }}
        </span>
        <div class="flex items-center gap-1">
            <button
                class="h-[32px] min-w-[32px] px-2 rounded-[6px] border border-[#522711]/40 disabled:opacity-40"
                :disabled="page <= 1"
                @click="emit('update:page', page - 1)"
            >
                ‹
            </button>
            <button
                v-for="p in pages"
                :key="p"
                :class="[
                    'h-[32px] min-w-[32px] px-2 rounded-[6px] border text-xs',
                    p === page
                        ? 'bg-[#FFBC0D] border-[#522711] text-[#522711] font-medium'
                        : 'border-[#522711]/40',
                ]"
                @click="emit('update:page', p)"
            >
                {{ p }}
            </button>
            <button
                class="h-[32px] min-w-[32px] px-2 rounded-[6px] border border-[#522711]/40 disabled:opacity-40"
                :disabled="page >= totalPages"
                @click="emit('update:page', page + 1)"
            >
                ›
            </button>
        </div>
    </div>
</template>
