<script setup lang="ts">
withDefaults(
    defineProps<{
        modelValue?: boolean;
        label?: string;
        disabled?: boolean;
    }>(),
    { modelValue: false },
);

const emit = defineEmits<{ "update:modelValue": [value: boolean] }>();
</script>

<template>
    <label class="flex items-center gap-2 text-sm cursor-pointer select-none">
        <input
            type="checkbox"
            :checked="modelValue"
            :disabled="disabled"
            class="w-4 h-4 accent-[#FFBC0D]"
            @change="
                emit(
                    'update:modelValue',
                    ($event.target as HTMLInputElement).checked,
                )
            "
        />
        <span v-if="label">{{ label }}</span>
        <slot v-else />
    </label>
</template>
