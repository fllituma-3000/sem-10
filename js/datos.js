import { API_PRUEBA, endpoints } from "./endpoints.js";
import { consultarConControl, ErrorApi } from "./api.js";

export const IVA = 0.15; // IVA vigente en Ecuador: 15 %

export const catalogoRespaldo = [
  { id: 1, nombre: "Mouse inalámbrico", precio: 12.5, categoria: "Periféricos" },
  { id: 2, nombre: "Teclado mecánico", precio: 25, categoria: "Periféricos" },
  { id: 3, nombre: "Audífonos con micrófono", precio: 35, categoria: "Periféricos" },
  { id: 4, nombre: "Cámara web HD", precio: 42, categoria: "Periféricos" },
  { id: 5, nombre: "Cable USB-C 1 m", precio: 2, categoria: "Accesorios" },
  { id: 6, nombre: "Memoria USB 64 GB", precio: 9.9, categoria: "Accesorios" },
  { id: 7, nombre: "Hub USB-C 4 puertos", precio: 28, categoria: "Accesorios" },
  { id: 8, nombre: "Monitor 24 pulgadas", precio: 189, categoria: "Pantallas" },
];

export const catalogo = catalogoRespaldo;

export function normalizarProductos(payload) {
  const lista = Array.isArray(payload?.products)
    ? payload.products
    : Array.isArray(payload?.items)
      ? payload.items
      : null;

  if (!lista) {
    throw new ErrorApi(
      "datos",
      "La respuesta no contiene una lista válida de productos.",
      "Se esperaba products o items como arreglo"
    );
  }

  return lista.map((item, idx) => ({
    id: item?.id ?? idx + 1,
    nombre: item?.title ?? item?.nombre ?? "Producto sin nombre",
    precio: typeof item?.price === "number" ? item.price : (item?.precio ?? 0),
    precioDisponible: item?.price !== null && item?.price !== undefined,
    categoria: item?.category ?? item?.categoria ?? "Accesorios",
  }));
}

export async function cargarCatalogoRemoto({ rutaPrueba = null, timeoutMs = 5000 } = {}) {
  const epLista = endpoints.find((e) => e.id === 1);
  const ruta = rutaPrueba ?? epLista?.prueba ?? "/products?limit=12";
  const data = await consultarConControl(`${API_PRUEBA}${ruta}`, {
    metodo: "GET",
    timeoutMs,
    reintentos: 1,
  });
  return normalizarProductos(data);
}