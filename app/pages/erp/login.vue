<script setup lang="ts">
definePageMeta({
    layout: false,
    middleware: "erp-auth",
});

const { login, state } = useErpAuth();
const { showAlert } = useErpStore();

const usuario = ref("");
const password = ref("");
const error = ref("");

useSeoMeta({
    title: "Iniciar sesión — RLCMS",
    robots: "noindex",
});

async function onSubmit() {
    error.value = "";
    if (!usuario.value.trim() || !password.value) {
        error.value = "Ingrese usuario y contraseña";
        return;
    }
    try {
        await login({
            usuario: usuario.value.trim(),
            password: password.value,
        });
        showAlert("Sesión iniciada correctamente");
        await navigateTo("/erp");
    } catch (e: unknown) {
        const msg =
            e instanceof Error ? e.message : "Credenciales inválidas";
        error.value =
            msg.includes("Invalid") || msg.includes("credentials")
                ? "Usuario o contraseña incorrectos"
                : msg;
    }
}
</script>

<template>
    <div
        class="min-h-screen bg-[#FFFFF6] flex items-center justify-center p-4"
    >
        <div
            class="w-full max-w-[400px] bg-white border border-[#522711]/20 rounded-[12px] p-8 flex flex-col gap-6"
        >
            <div class="flex flex-col items-center gap-2 text-center">
                <img
                    src="/icons/family-logo.svg"
                    alt="Los Cinco Sabores"
                    height="56"
                    width="64"
                />
                <h2>RLCMS</h2>
                <p class="opacity-70 text-sm">
                    Sistema de gestión del restaurante
                </p>
            </div>

            <form class="flex flex-col gap-4" @submit.prevent="onSubmit">
                <ErpInput
                    v-model="usuario"
                    label="Usuario"
                    placeholder="usuario o correo"
                    required
                    autocomplete="username"
                />
                <ErpInput
                    v-model="password"
                    label="Contraseña"
                    type="password"
                    placeholder="••••••••"
                    required
                    autocomplete="current-password"
                />
                <p v-if="error" class="text-[#C62828] text-sm">{{ error }}</p>
                <ErpBtn
                    type="submit"
                    text="Ingresar"
                    :loading="state.loading"
                    class="w-full h-[48px]"
                />
            </form>

            <NuxtLink
                to="/"
                class="text-center text-sm underline opacity-70 hover:opacity-100"
            >
                ← Volver al sitio
            </NuxtLink>
        </div>
    </div>
</template>
