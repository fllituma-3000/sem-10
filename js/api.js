import { API_BASE, API_PRUEBA, endpoints } from "./endpoints.js";

export class ErrorApi extends Error {
  constructor(tipo, mensajeUsuario, detalle = "", status = null) {
    super(detalle || mensajeUsuario);
    this.name = "ErrorApi";
    this.tipo = tipo; // "red" | "timeout" | "http_4xx" | "http_5xx" | "datos"
    this.mensajeUsuario = mensajeUsuario;
    this.status = status;
  }
}

const esperar = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export async function consultarConControl(
  url,
  {
    metodo = "GET",
    body = null,
    timeoutMs = 5000,
    reintentos = 0,
    backoffMs = 600,
  } = {}
) {
  let ultimoError = null;
  const maxIntentos = metodo === "GET" ? reintentos + 1 : 1; // Nunca reintentar POST/PATCH/DELETE

  for (let intento = 1; intento <= maxIntentos; intento++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const opciones = {
        method: metodo,
        signal: controller.signal,
        headers: { "Content-Type": "application/json" },
      };
      if (body && metodo !== "GET") {
        opciones.body = JSON.stringify(body);
      }

      const res = await fetch(url, opciones);
      clearTimeout(timer);

      if (!res.ok) {
        if (res.status === 404) {
          throw new ErrorApi(
            "http_4xx",
            "No se encontró el recurso solicitado (404). Revisa la ruta o vuelve al catálogo.",
            `HTTP 404 en ${url}`,
            404
          );
        }
        if (res.status === 429) {
          throw new ErrorApi(
            "http_4xx",
            "Demasiadas solicitudes seguidas (429). Espera unos segundos antes de reintentar.",
            `HTTP 429 en ${url}`,
            429
          );
        }
        if (res.status >= 500) {
          throw new ErrorApi(
            "http_5xx",
            "El servidor está saturado o con fallas temporales. Intenta de nuevo en unos segundos.",
            `HTTP ${res.status} en ${url}`,
            res.status
          );
        }
        throw new ErrorApi(
          "http_4xx",
          "La solicitud no pudo procesarse por un error del cliente.",
          `HTTP ${res.status} en ${url}`,
          res.status
        );
      }

      return await res.json();
    } catch (error) {
      clearTimeout(timer);

      const errTipado =
        error instanceof ErrorApi
          ? error
          : error?.name === "AbortError"
            ? new ErrorApi(
                "timeout",
                "La consulta tardó demasiado en responder. Revisa tu conexión e intenta de nuevo.",
                `Timeout ${timeoutMs}ms`
              )
            : new ErrorApi(
                "red",
                "No hay conexión con el servicio. Verifica tu red y pulsa Reintentar.",
                error?.message || "Error de red"
              );

      ultimoError = errTipado;

      const esTemporal =
        metodo === "GET" &&
        (errTipado.tipo === "red" ||
          errTipado.tipo === "timeout" ||
          errTipado.status === 503 ||
          errTipado.status === 429);

      if (esTemporal && intento < maxIntentos) {
        await esperar(backoffMs * intento);
        continue;
      }
      throw errTipado;
    }
  }

  throw ultimoError;
}

const lista = document.querySelector("#endpoints");
const filtros = document.querySelector("#filtros");
const resumen = document.querySelector("#resumen");

let recursoActivo = "todos";

function crearElemento(etiqueta, clase = "", texto = "") {
  const el = document.createElement(etiqueta);
  if (clase) el.className = clase;
  if (texto) el.textContent = texto;
  return el;
}

function iniciar() {
  if (!lista || !filtros || !resumen) return; // Evita errores si se importa desde ejercicios.js
  document.querySelector("#apiBase").textContent = API_BASE;
  document.querySelector("#apiPrueba").textContent = API_PRUEBA;
  pintarFiltros();
  pintarEndpoints();
}

function pintarFiltros() {
  const recursos = ["todos", ...new Set(endpoints.map((ep) => ep.recurso))];
  filtros.innerHTML = "";

  recursos.forEach((rec) => {
    const total =
      rec === "todos"
        ? endpoints.length
        : endpoints.filter((ep) => ep.recurso === rec).length;

    const nombre = rec.charAt(0).toUpperCase() + rec.slice(1);
    const btn = crearElemento(
      "button",
      `filtro ${recursoActivo === rec ? "activo" : ""}`,
      `${nombre} (${total})`
    );
    btn.type = "button";

    btn.addEventListener("click", () => {
      recursoActivo = rec;
      pintarFiltros();
      pintarEndpoints();
    });

    filtros.appendChild(btn);
  });
}

function pintarEndpoints() {
  const filtrados =
    recursoActivo === "todos"
      ? endpoints
      : endpoints.filter((ep) => ep.recurso === recursoActivo);

  resumen.textContent = `Mostrando ${filtrados.length} de ${endpoints.length} endpoints · Recurso: ${recursoActivo}.`;
  lista.innerHTML = "";

  filtrados.forEach((ep) => {
    const tarjeta = crearElemento("article", "tarjeta-endpoint");

    const cabecera = crearElemento("div", "ep-cabecera");
    cabecera.append(
      crearElemento("span", `metodo metodo-${ep.metodo}`, ep.metodo),
      crearElemento("span", "ruta", ep.ruta),
      crearElemento("span", "operacion", ep.operacion)
    );

    const descripcion = crearElemento("p", "ep-descripcion", `${ep.id}. ${ep.caso}.`);

    const detalles = crearElemento("div", "ep-detalles");
    detalles.append(
      "Equivalente en DummyJSON: ",
      crearElemento("code", "", `${ep.metodo} ${API_PRUEBA}${ep.prueba}`)
    );

    const btnProbar = crearElemento("button", "btn-probar", "▶ Probar en DummyJSON");
    btnProbar.type = "button";

    const resultado = crearElemento("div", "resultado");

    btnProbar.addEventListener("click", () => probarEndpoint(ep, btnProbar, resultado));

    tarjeta.append(cabecera, descripcion, detalles, btnProbar, resultado);
    lista.appendChild(tarjeta);
  });
}

async function probarEndpoint(ep, boton, resultado) {
  boton.disabled = true;
  boton.textContent = "Consultando...";
  resultado.className = "resultado";
  resultado.innerHTML = "";

  try {
    const datos = await consultarConControl(`${API_PRUEBA}${ep.prueba}`, {
      metodo: ep.metodo,
      body: ep.body,
      timeoutMs: 5000,
      reintentos: ep.metodo === "GET" ? 1 : 0,
    });

    resultado.classList.add("bien");
    const estado = crearElemento(
      "div",
      "estado-http estado-ok",
      "HTTP 200 · Respuesta recibida"
    );
    const pre = crearElemento("pre", "", JSON.stringify(datos, null, 2));
    resultado.append(estado, pre);
  } catch (error) {
    resultado.classList.add("mal");
    const msg =
      error instanceof ErrorApi
        ? `[${error.tipo}] ${error.mensajeUsuario}`
        : "Sin respuesta · Verifica tu conexión a internet.";
    const estadoError = crearElemento("div", "estado-http estado-naranja", msg);
    resultado.appendChild(estadoError);
  } finally {
    boton.disabled = false;
    boton.textContent = "▶ Probar en DummyJSON";
  }
}

iniciar();