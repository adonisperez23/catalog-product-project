export type ContornoGroup = {
    id: string;
    label: string;
    options: string[];
};

export const CONTONO_GROUPS: ContornoGroup[] = [
    {
        id: "base",
        label: "Base",
        options: ["Arroz", "Pasta", "Arepas asadas"],
    },
    {
        id: "ensaladas",
        label: "Ensaladas",
        options: ["Ensalada cocida", "Ensalada verde", "Ensalada rallada"],
    },
    {
        id: "papas",
        label: "Papas",
        options: [
            "Puré de papas",
            "Papas fritas",
            "Papas al vapor",
            "Papas al ajillo",
        ],
    },
    {
        id: "platanos",
        label: "Plátanos",
        options: ["Tajadas fritas", "Plátano cocido"],
    },
    {
        id: "granos",
        label: "Granos",
        options: ["Caraotas", "Frijoles"],
    },
];

export function groupOf(option: string): ContornoGroup | undefined {
    return CONTONO_GROUPS.find((group) => group.options.includes(option));
}

export function groupHasSelected(
    group: ContornoGroup,
    selected: Set<string>
): boolean {
    return group.options.some((option) => selected.has(option));
}

export function sortContornosByGroup(contornos: Iterable<string>): string[] {
    const remaining = new Set(contornos);
    const ordered: string[] = [];

    for (const group of CONTONO_GROUPS) {
        for (const option of group.options) {
            if (remaining.has(option)) {
                ordered.push(option);
                remaining.delete(option);
            }
        }
    }

    for (const option of remaining) ordered.push(option);

    return ordered;
}
