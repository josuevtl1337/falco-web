// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { eventoDe } from "./eventos";

const BASE = "https://falcocafe.com.ar/";

/** Arma el HTML y devuelve el elemento más adentro, el que se toca. */
function tocar(html: string): Element {
  document.body.innerHTML = html;
  let el: Element = document.body;
  while (el.firstElementChild) el = el.firstElementChild;
  return el;
}

describe("eventoDe", () => {
  it.each([
    ['<a href="/carta"><span>Ver la carta</span></a>', "ver-carta"],
    ['<a href="/#tienda">La tienda</a>', "ir-tienda"],
    ['<a href="#tienda">Tienda</a>', "ir-tienda"],
    ['<a href="/#donde-estamos">Dónde</a>', "ir-donde"],
    ['<a href="/tienda/guatemala">Guatemala</a>', "ver-producto"],
    ['<a href="/pedido">Pedido</a>', "ver-pedido"],
    ['<a href="https://wa.me/543424667646">WhatsApp</a>', "whatsapp"],
    ['<a href="https://www.instagram.com/falco.cafe/">IG</a>', "instagram"],
    ['<a href="https://www.google.com/maps/dir/?api=1&destination=x">Cómo llegar</a>', "como-llegar"],
    ['<a class="pedido__enviar" href="https://wa.me/54?text=hola">Enviar</a>', "pedido-enviado"],
    ['<button data-sumar type="button">Sumar</button>', "sumar-al-pedido"],
    ['<button data-hoja-abrir type="button">Ver cómo es</button>', "ver-tolva"],
    ['<a data-evento="post-instagram" href="https://www.instagram.com/p/x/"><img alt="" /></a>', "post-instagram"],
  ])("%s → %s", (html, esperado) => {
    expect(eventoDe(tocar(html), BASE)).toBe(esperado);
  });

  it("no mide lo que no es un botón conocido", () => {
    expect(eventoDe(tocar("<p>texto</p>"), BASE)).toBeNull();
    expect(eventoDe(tocar('<a href="/">Inicio</a>'), BASE)).toBeNull();
    expect(eventoDe(tocar('<a href="https://otro.com/carta">x</a>'), BASE)).toBeNull();
  });
});
