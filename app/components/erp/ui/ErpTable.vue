<script setup lang="ts">
/** Tabla base con encabezados tipados — NF-02/04 */
export type ErpColumn<T> = {
    key: string;
    label: string;
    render?: (row: T) => string;
};

const props = withDefaults(
    defineProps<{
        columns: ErpColumn<never>[];
        rows: unknown[];
        emptyText?: string;
        loading?: boolean;
    }>(),
    {
        emptyText: "Sin registros",
        loading: false,
    },
);

function cell(col: ErpColumn<never>, row: unknown): string {
    if (col.render) return col.render(row as never);
    const value = (row as Record<string, unknown>)[col.key];
    if (value === null || value === undefined) return "—";
    return String(value);
}
</script>

<template>
    <div
        class="border border-[#522711]/20 rounded-[8px] overflow-auto bg-white"
    >
        <table class="w-full text-sm border-collapse min-w-[560px]">
            <thead>
                <tr class="bg-[#FBD288]/60">
                    <th
                        v-for="col in columns"
                        :key="col.key"
                        class="text-left px-4 py-3 font-medium text-[#522711] border-b border-[#522711]/20"
                    >
                        {{ col.label }}
                    </th>
                    <th
                        v-if="$slots.actions"
                        class="text-right px-4 py-3 font-medium text-[#522711] border-b border-[#522711]/20"
                    >
                        Acciones
                    </th>
                </tr>
            </thead>
            <tbody>
                <tr
                    v-if="loading"
                    class="border-b border-[#522711]/10"
                >
                    <td
                        :colspan="columns.length + ($slots.actions ? 1 : 0)"
                        class="px-4 py-8 text-center opacity-60"
                    >
                        Cargando…
                    </td>
                </tr>
                <tr
                    v-else-if="rows.length === 0"
                    class="border-b border-[#522711]/10"
                >
                    <td
                        :colspan="columns.length + ($slots.actions ? 1 : 0)"
                        class="px-4 py-8 text-center opacity-60"
                    >
                        {{ emptyText }}
                    </td>
                </tr>
                <tr
                    v-else
                    v-for="(row, i) in rows"
                    :key="(row as { id?: string | number }).id ?? i"
                    class="border-b border-[#522711]/10 hover:bg-[#FBD288]/20"
                >
                    <td
                        v-for="col in columns"
                        :key="col.key"
                        class="px-4 py-3 align-top"
                    >
                        {{ cell(col, row) }}
                    </td>
                    <td v-if="$slots.actions" class="px-4 py-3 text-right">
                        <slot name="actions" :row="row" :index="i" />
                    </td>
                </tr>
            </tbody>
        </table>
    </div>
</template>
