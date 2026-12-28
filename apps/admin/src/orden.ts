/**
 * Ordenar una parte de un estante: la pestaña "En la tienda" o la de
 * "Ocultos". La base guarda un solo orden por estante, así que lo que se
 * mueve en una pestaña se acomoda en los lugares que esa pestaña ya ocupaba,
 * y los productos de la otra quedan donde estaban.
 */

/** Sube o baja uno dentro de la lista que se ve. En la punta, no cambia nada. */
export function moverUno(ids: readonly number[], id: number, hacia: "subir" | "bajar"): number[] {
  const nuevo = [...ids];
  const i = nuevo.indexOf(id);
  const j = hacia === "subir" ? i - 1 : i + 1;
  if (i >= 0 && j >= 0 && j < nuevo.length) [nuevo[i], nuevo[j]] = [nuevo[j]!, nuevo[i]!];
  return nuevo;
}

/**
 * El orden del estante entero después de reordenar una pestaña. `undefined` si
 * `nuevo` no tiene exactamente los mismos productos que la pestaña: alguien
 * mostró, ocultó o borró uno mientras tanto.
 */
export function combinarOrden(
  estante: readonly number[],
  pestana: readonly number[],
  nuevo: readonly number[],
): number[] | undefined {
  const deLaPestana = new Set(pestana);
  const mismos =
    nuevo.length === pestana.length && new Set(nuevo).size === nuevo.length && nuevo.every((id) => deLaPestana.has(id));
  if (!mismos) return undefined;
  let siguiente = 0;
  return estante.map((id) => (deLaPestana.has(id) ? nuevo[siguiente++]! : id));
}
