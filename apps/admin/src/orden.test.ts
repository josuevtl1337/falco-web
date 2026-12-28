import { describe, expect, it } from "vitest";
import { conAviso } from "./avisos";
import { combinarOrden, moverUno } from "./orden";

describe("ordenar una pestaña de productos", () => {
  // En la tienda: 2, 4 y 5. Ocultos: 1, 3 y 6.
  const estante = [1, 2, 3, 4, 5, 6];
  const enLaTienda = [2, 4, 5];

  it("subir cambia con el anterior de la pestaña, no con un oculto", () => {
    const nuevo = moverUno(enLaTienda, 4, "subir");
    expect(nuevo).toEqual([4, 2, 5]);
    expect(combinarOrden(estante, enLaTienda, nuevo)).toEqual([1, 4, 3, 2, 5, 6]);
  });

  it("bajar cambia con el siguiente de la pestaña", () => {
    expect(moverUno(enLaTienda, 2, "bajar")).toEqual([4, 2, 5]);
  });

  it("en la punta de la lista, o con uno que no está, no cambia nada", () => {
    expect(moverUno(enLaTienda, 2, "subir")).toEqual(enLaTienda);
    expect(moverUno(enLaTienda, 5, "bajar")).toEqual(enLaTienda);
    expect(moverUno(enLaTienda, 99, "subir")).toEqual(enLaTienda);
  });

  it("arrastrar reordena la pestaña y los demás conservan su lugar", () => {
    expect(combinarOrden(estante, enLaTienda, [5, 2, 4])).toEqual([1, 5, 3, 2, 4, 6]);
  });

  it("si la pestaña cambió mientras se ordenaba, no devuelve un orden", () => {
    expect(combinarOrden(estante, enLaTienda, [2, 4])).toBeUndefined();
    expect(combinarOrden(estante, enLaTienda, [2, 4, 3])).toBeUndefined();
    expect(combinarOrden(estante, enLaTienda, [2, 4, 4])).toBeUndefined();
  });
});

describe("conAviso", () => {
  it("suma el aviso a una dirección que ya tiene parámetros", () => {
    expect(conAviso("/productos?ver=ocultos", "orden-ocultos")).toBe("/productos?ver=ocultos&guardado=orden-ocultos");
    expect(conAviso("/productos", "orden")).toBe("/productos?guardado=orden");
  });
});
