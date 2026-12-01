/**
 * Eventos para Microsoft Clarity: qué botones se tocan.
 *
 * Un solo escuchador para toda la página. El nombre del evento sale del
 * enlace (a dónde lleva) o de un atributo data-evento, así no hay que
 * marcar cada botón a mano y los que se arman con JavaScript (el envío del
 * pedido) también cuentan. Sin Clarity cargado (en desarrollo), no hace nada.
 */

declare global {
  interface Window {
    clarity?: (...args: unknown[]) => void;
  }
}

/** El nombre del evento para un elemento tocado, o null si no se mide. */
export function eventoDe(objetivo: Element, base: string): string | null {
  const marcado = objetivo.closest<HTMLElement>("[data-evento]");
  if (marcado?.dataset.evento) return marcado.dataset.evento;
  if (objetivo.closest("[data-sumar]")) return "sumar-al-pedido";
  if (objetivo.closest("[data-hoja-abrir]")) return "ver-tolva";

  const enlace = objetivo.closest<HTMLAnchorElement>("a[href]");
  if (!enlace) return null;
  if (enlace.classList.contains("pedido__enviar")) return "pedido-enviado";

  let url: URL;
  try {
    url = new URL(enlace.getAttribute("href") ?? "", base);
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^www\./, "");
  if (host === "wa.me" || host.endsWith("whatsapp.com")) return "whatsapp";
  if (host === "instagram.com") return "instagram";
  if (host === "google.com" && url.pathname.startsWith("/maps")) return "como-llegar";
  if (url.origin !== new URL(base).origin) return null;

  if (url.pathname === "/carta") return "ver-carta";
  if (url.pathname === "/pedido") return "ver-pedido";
  if (url.pathname.startsWith("/tienda/")) return "ver-producto";
  if (url.pathname === "/" && url.hash === "#tienda") return "ir-tienda";
  if (url.pathname === "/" && url.hash === "#donde-estamos") return "ir-donde";
  return null;
}

export function iniciarEventos(): void {
  document.addEventListener(
    "click",
    (e) => {
      if (!window.clarity || !(e.target instanceof Element)) return;
      const evento = eventoDe(e.target, location.href);
      if (evento) window.clarity("event", evento);
    },
    // En la captura: otros scripts frenan la propagación de algunos clics
    // (ir a una sección, abrir un panel) y el evento igual tiene que contar.
    { capture: true },
  );
}
