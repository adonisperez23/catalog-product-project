/**
 * Reloj en vivo (NF-07) para header del CRM.
 */
export function useLiveClock() {
    const now = ref(new Date());
    let timer: ReturnType<typeof setInterval> | null = null;

    const time = computed(() =>
        new Intl.DateTimeFormat("es-VE", {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
        }).format(now.value),
    );

    const date = computed(() =>
        new Intl.DateTimeFormat("es-VE", {
            weekday: "long",
            year: "numeric",
            month: "long",
            day: "numeric",
        }).format(now.value),
    );

    onMounted(() => {
        timer = setInterval(() => {
            now.value = new Date();
        }, 1000);
    });

    onUnmounted(() => {
        if (timer) clearInterval(timer);
    });

    return { time, date, now };
}
