// Listas salvas no celular (até 2, com nome).
export interface ListaSalva { nome: string; texto: string }

export const MAX_LISTAS = 2;

/**
 * Salva (ou atualiza, se o nome já existe). Com 2 listas e um nome novo,
 * precisa dizer qual substituir; sem isso devolve null.
 */
export function salvarLista(listas: ListaSalva[], nova: ListaSalva, substituir?: string): ListaSalva[] | null {
  const nome = nova.nome.trim();
  if (!nome) return null;
  const item = { nome, texto: nova.texto };
  const igual = listas.findIndex((l) => l.nome.toLowerCase() === nome.toLowerCase());
  if (igual >= 0) return listas.map((l, i) => (i === igual ? item : l));
  if (listas.length < MAX_LISTAS) return [...listas, item];
  if (!substituir) return null;
  return listas.map((l) => (l.nome === substituir ? item : l));
}
