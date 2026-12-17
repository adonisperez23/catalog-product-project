<script setup lang="ts">
const props = withDefaults(
    defineProps<{
        modelValue?: string | number | boolean;
        label?: string;
        type?: string;
        placeholder?: string;
        disabled?: boolean;
        required?: boolean;
        error?: string;
        min?: number | string;
        max?: number | string;
        step?: number | string;
        autocomplete?: string;
    }>(),
    {
        type: "text",
        modelValue: "",
    },
);

defineOptions({ inheritAttrs: false });

const emit = defineEmits<{ "update:modelValue": [value: string | number | boolean] }>();

function onInput(e: Event) {
    const el = e.target as HTMLInputElement;
    if (props.type === "number") {
        emit("update:modelValue", el.value === "" ? "" : Number(el.value));
    } else {
        emit("update:modelValue", el.value);
    }
}
</script>

<template>
    <label class="flex flex-col gap-1 text-sm w-full">
        <span v-if="label" class="font-medium">
            {{ label }}
            <span v-if="required" class="text-[#C62828]">*</span>
        </span>
        <input
            v-bind="$attrs"
            :type="type"
            :value="modelValue"
            :placeholder="placeholder"
            :disabled="disabled"
            :required="required"
            :min="min"
            :max="max"
            :step="step"
            :autocomplete="autocomplete"
            class="h-[40px] px-3 rounded-[6px] border bg-white text-[#333] outline-none focus:border-[#522711] disabled:bg-[#f0f0f0] w-full"
            :class="error ? 'border-[#C62828]' : 'border-[#522711]/40'"
            @input="onInput"
        />
        <span v-if="error" class="text-[#C62828] text-xs">{{ error }}</span>
    </label>
</template>
