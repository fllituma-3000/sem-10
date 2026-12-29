export const estado = {
  carrito: [],          // [{ id: 2, cantidad: 3 }, ...]
  productos: [],        // Catálogo validado desde API o respaldo local
  cargando: false,
  errorApi: null,       // { tipo, mensajeUsuario } | null
  busqueda: "",
  categoria: "todas",
  envio: "retiro",
  pedidos: 0,
};