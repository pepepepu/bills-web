/**
 * Remove HTML do que o usuário digita ou cola: tira as tags inteiras
 * (`<b>`, `<script ...>`, `</div>`) e qualquer `<` ou `>` que sobrar,
 * para que nenhum trecho de marcação chegue ao estado nem à API.
 */
const TAG = /<\/?[a-z!?][^>]*>?/gi;
const ANGLE = /[<>]/g;

export const stripHtml = (value: string) =>
  value.replace(TAG, "").replace(ANGLE, "");

/** Senha pode ter qualquer caractere, então não mexemos nela. */
export const shouldSanitize = (type?: string) => type !== "password";
