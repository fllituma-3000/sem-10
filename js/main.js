import { estado } from './estado.js';
import { dom } from './dom.js';
import { render, renderCatalogo, renderResumen } from './render.js';
import { calcularTotales, formatoDinero } from './calculos.js';
import { cargarCatalogoRemoto, catalogoRespaldo } from './datos.js';
import { ErrorApi } from './api.js';

export async function sincronizarCatalogo(rutaPrueba = null) {
  estado.cargando = true;
  estado.errorApi = null;
  renderCatalogo();

  try {
    estado.productos = await cargarCatalogoRemoto({ rutaPrueba, timeoutMs: 5000 });
  } catch (error) {
    estado.productos = catalogoRespaldo;
    estado.errorApi =
      error instanceof ErrorApi
        ? { tipo: error.tipo, mensajeUsuario: error.mensajeUsuario }
        : { tipo: "red", mensajeUsuario: "No se pudo cargar el catálogo." };
  } finally {
    estado.cargando = false;
    renderCatalogo();
  }
}

window.addEventListener("s10:reintentar", () => {
  sincronizarCatalogo();
});

// ... mantén aquí tus funciones agregar, cambiarCantidad, quitar y listeners del carrito ...

render();
sincronizarCatalogo();