// Supabase Auth exige internamente una dirección de email por cuenta.
// Generamos una dirección técnica a partir del usuario (nunca se muestra ni envía correo).
const AUTH_EMAIL_DOMAIN = "tasktracker.app";

export const USERNAME_PATTERN = /^[a-z0-9._-]{3,30}$/;

export const toAuthEmail = (username) =>
    `${username.trim().toLowerCase()}@${AUTH_EMAIL_DOMAIN}`;
