/**
 * Capa de acceso a datos del ERP (Supabase + Authorization header).
 * Reemplaza al interceptor axios del rlcms-vue original (mejora NF-10).
 */
export function useErpApi() {
    const supabase = useSupabase();
    const { ensureReady, state } = useErpAuth();

    async function authHeader(): Promise<Record<string, string>> {
        await ensureReady();
        const token = state.value.session?.access_token;
        return token ? { Authorization: `Bearer ${token}` } : {};
    }

    /** SELECT paginado genérico con conteo total (NF-04) */
    async function list<T>(
        table: string,
        opts: {
            page?: number;
            perPage?: number;
            select?: string;
            filters?: Record<
                string,
                string | number | boolean | null | undefined
            >;
            order?: { column: string; ascending?: boolean };
            ilike?: Record<string, string>;
            range?: boolean;
        } = {},
    ): Promise<{ data: T[]; total: number }> {
        await ensureReady();
        const page = Math.max(1, opts.page ?? 1);
        const perPage = opts.perPage ?? 10;
        const from = (page - 1) * perPage;
        const to = from + perPage - 1;

        let query = supabase.from(table).select(opts.select ?? "*", {
            count: "exact",
        });

        if (opts.filters) {
            for (const [k, v] of Object.entries(opts.filters)) {
                if (v !== undefined && v !== null && v !== "") {
                    query = query.eq(k, v);
                }
            }
        }
        if (opts.ilike) {
            for (const [k, v] of Object.entries(opts.ilike)) {
                if (v) query = query.ilike(k, `%${v}%`);
            }
        }
        if (opts.order) {
            query = query.order(opts.order.column, {
                ascending: opts.order.ascending ?? true,
            });
        }
        if (opts.range !== false) {
            query = query.range(from, to);
        }

        const { data, error, count } = await query;
        if (error) throw error;
        return {
            data: (data as T[]) ?? [],
            total: count ?? 0,
        };
    }

    async function getById<T>(
        table: string,
        id: number | string,
        select = "*",
        pk = "id",
    ): Promise<T | null> {
        await ensureReady();
        const { data, error } = await supabase
            .from(table)
            .select(select)
            .eq(pk, id)
            .maybeSingle();
        if (error) throw error;
        return data as T | null;
    }

    async function insert<T>(table: string, values: Partial<T>): Promise<T> {
        await ensureReady();
        const { data, error } = await supabase
            .from(table)
            .insert(values as Record<string, unknown>)
            .select()
            .single();
        if (error) throw error;
        return data as T;
    }

    async function update<T>(
        table: string,
        id: number | string,
        values: Partial<T>,
        pk = "id",
    ): Promise<T> {
        await ensureReady();
        const { data, error } = await supabase
            .from(table)
            .update(values as Record<string, unknown>)
            .eq(pk, id)
            .select()
            .single();
        if (error) throw error;
        return data as T;
    }

    async function remove(
        table: string,
        id: number | string,
        pk = "id",
    ): Promise<void> {
        await ensureReady();
        const { error } = await supabase.from(table).delete().eq(pk, id);
        if (error) throw error;
    }

    /** Consulta directa (RPC o vistas) */
    async function rpc<T>(fn: string, params: Record<string, unknown> = {}): Promise<T> {
        await ensureReady();
        const { data, error } = await supabase.rpc(fn, params);
        if (error) throw error;
        return data as T;
    }

    /** Select crudo con builder tipado por el llamador */
    async function rawSelect<T>(
        table: string,
        builder: (
            q: ReturnType<typeof supabase.from>,
        ) => PromiseLike<{ data: unknown; error: unknown; count: number | null }>,
        opts: { count?: "exact" | "planned" | "estimated" | undefined } = {},
    ): Promise<{ data: T; count: number | null }> {
        await ensureReady();
        const base = supabase.from(table).select("*", { count: opts.count });
        const { data, error, count } = await builder(base as never);
        if (error) throw error;
        return { data: data as T, count };
    }

    return { authHeader, list, getById, insert, update, remove, rpc, rawSelect, supabase };
}
