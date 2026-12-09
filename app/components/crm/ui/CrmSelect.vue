<script setup lang="ts">
type Option = { value: string | number; label: string };

withDefaults(
    defineProps<{
        modelValue?: string | number | null;
        label?: string;
        options: Option[];
        placeholder?: string;
        disabled?: boolean;
        required?: boolean;
        error?: string;
    }>(),
    {
        modelValue: null,
        placeholder: "Seleccione…",
    },
);

const emit = defineEmits<{
    "update:modelValue": [value: string | number | null];
}>();
</script>

<template>
    <label class="flex flex-col gap-1 text-sm w-full">
        <span v-if="label" class="font-medium">
            {{ label }}
            <span v-if="required" class="text-[#C62828]">*</span>
        </span>
        <select
            :value="modelValue ?? ''"
            :disabled="disabled"
            :required="required"
            class="h-[40px] px-3 rounded-[6px] border bg-white text-[#333] outline-none focus:border-[#522711] w-full disabled:bg-[#f0f0f0]"
            :class="error ? 'border-[#C62828]' : 'border-[#522711]/40'"
            @change="
                emit(
                    'update:modelValue',
                    ($event.target as HTMLSelectElement).value === ''
                        ? null
                        : ($event.target as HTMLSelectElement).value,
                )
            "
        >
            <option value="" disabled>{{ placeholder }}</option>
            <option
                v-for="opt in options"
                :key="String(opt.value)"
                :value="opt.value"
            >
                {{ opt.label }}
            </option>
        </select>
        <span v-if="error" class="text-[#C62828] text-xs">{{ error }}</span>
    </label>
</template>
