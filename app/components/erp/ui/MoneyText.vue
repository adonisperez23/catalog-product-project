<script setup lang="ts">
/** Monto dual $ / Bs según tasa vigente — NF-06, FAC-02/06 */
const props = withDefaults(
    defineProps<{
        amount: number;
        currency?: "USD" | "VES" | "BOTH";
        tasa?: number;
    }>(),
    { currency: "BOTH" },
);

const usd = computed(() => formatUSD(props.amount));
const ves = computed(() =>
    props.tasa ? formatVES(usdToVes(props.amount, props.tasa)) : "—",
);
</script>

<template>
    <span class="whitespace-nowrap">
        <template v-if="currency === 'USD'">{{ usd }}</template>
        <template v-else-if="currency === 'VES'">{{ ves }}</template>
        <template v-else>
            <span class="font-medium">{{ usd }}</span>
            <span class="opacity-60 text-xs ml-1">/ {{ ves }}</span>
        </template>
    </span>
</template>
