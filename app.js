const paquetes = [
  {
    id: "corte-clasico",
    nombre: "Corte clásico",
    descripcion: "Corte a tijera o máquina con acabado preciso.",
    precio: 150
  },
  {
    id: "corte-barba",
    nombre: "Corte + barba",
    descripcion: "Corte, perfilado de barba y acabado con navaja.",
    precio: 250
  },
  {
    id: "paquete-completo",
    nombre: "Paquete completo",
    descripcion: "Corte, barba y lavado para salir impecable.",
    precio: 350
  },
  {
    id: "corte-nino",
    nombre: "Corte niño",
    descripcion: "Un corte cómodo y a su estilo para los más chicos.",
    precio: 120
  }
];

const STORAGE_KEY = "barberia-filo-citas";
const listaPaquetes = document.querySelector("#lista-paquetes");
const selectPaquete = document.querySelector("#select-paquete");
const totalCita = document.querySelector("#total-cita");
const formularioCita = document.querySelector("#form-cita");
const listaCitas = document.querySelector("#lista-citas");
const formularioMensaje = document.createElement("p");

formularioMensaje.className = "appointment-message";
formularioMensaje.setAttribute("role", "status");
formularioMensaje.setAttribute("aria-live", "polite");
formularioCita.insertAdjacentElement("afterend", formularioMensaje);
formularioCita.noValidate = true;

function crearElemento(etiqueta, clase, texto) {
  const elemento = document.createElement(etiqueta);
  if (clase) elemento.className = clase;
  if (texto !== undefined) elemento.textContent = texto;
  return elemento;
}

function formatoPrecio(precio) {
  const cantidad = Number(precio).toLocaleString("es-MX", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
  });
  return `$${cantidad} MXN`;
}

function mostrarMensaje(texto, tipo) {
  formularioMensaje.textContent = texto;
  formularioMensaje.dataset.tipo = tipo;
}

function obtenerFechaLocal() {
  const hoy = new Date();
  const anio = hoy.getFullYear();
  const mes = String(hoy.getMonth() + 1).padStart(2, "0");
  const dia = String(hoy.getDate()).padStart(2, "0");
  return `${anio}-${mes}-${dia}`;
}

function renderizarPaquetes() {
  paquetes.forEach((paquete, indice) => {
    const tarjeta = crearElemento("article", "package-card");
    const numero = crearElemento("span", "package-index", `0${indice + 1} · SERVICIO`);
    const nombre = crearElemento("h3", "", paquete.nombre);
    const descripcion = crearElemento("p", "", paquete.descripcion);
    const pie = crearElemento("div", "package-footer");
    const precio = crearElemento("span", "package-price", formatoPrecio(paquete.precio));
    const boton = crearElemento("button", "package-button", "Elegir");

    boton.type = "button";
    boton.addEventListener("click", () => {
      selectPaquete.value = paquete.id;
      selectPaquete.dispatchEvent(new Event("change", { bubbles: true }));
      document.querySelector("#citas").scrollIntoView({ behavior: "smooth" });
    });

    pie.append(precio, boton);
    tarjeta.append(numero, nombre, descripcion, pie);
    listaPaquetes.append(tarjeta);

    const opcion = document.createElement("option");
    opcion.value = paquete.id;
    opcion.textContent = `${paquete.nombre} — ${formatoPrecio(paquete.precio)}`;
    selectPaquete.append(opcion);
  });
}

function actualizarTotal() {
  const paquete = paquetes.find((item) => item.id === selectPaquete.value);
  totalCita.textContent = paquete
    ? `Total a pagar: ${formatoPrecio(paquete.precio)}`
    : "";
}

function esCitaValida(cita) {
  return cita
    && typeof cita.id === "string"
    && typeof cita.nombre === "string"
    && typeof cita.telefono === "string"
    && typeof cita.fecha === "string"
    && typeof cita.hora === "string"
    && typeof cita.paqueteId === "string"
    && typeof cita.paqueteNombre === "string"
    && Number.isFinite(cita.precio);
}

function cargarCitas() {
  try {
    const guardado = window.localStorage.getItem(STORAGE_KEY);
    if (guardado === null) return [];

    const citas = JSON.parse(guardado);
    if (!Array.isArray(citas) || !citas.every(esCitaValida)) {
      throw new Error("El formato de las citas guardadas no es válido.");
    }
    return citas;
  } catch (error) {
    console.error("No se pudieron cargar las citas:", error);
    mostrarMensaje(
      "No se pudieron cargar las citas guardadas. Revisa el almacenamiento del navegador.",
      "error"
    );
    return null;
  }
}

function guardarCitas(citas) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(citas));
    return true;
  } catch (error) {
    console.error("No se pudieron guardar las citas:", error);
    mostrarMensaje(
      "No se pudo guardar el cambio. Revisa el almacenamiento del navegador e inténtalo de nuevo.",
      "error"
    );
    return false;
  }
}

function renderizarCitas() {
  listaCitas.replaceChildren();

  [...citasGuardadas].reverse().forEach((cita) => {
    const elemento = crearElemento("li", "appointment-item");
    const detalles = crearElemento("div", "appointment-details");
    const nombre = crearElemento("strong", "", cita.nombre);
    const info = crearElemento(
      "span",
      "",
      `${cita.fecha} · ${cita.hora} · ${cita.paqueteNombre} · ${formatoPrecio(cita.precio)}`
    );
    const botonCancelar = crearElemento("button", "appointment-cancel", "Cancelar");

    botonCancelar.type = "button";
    botonCancelar.addEventListener("click", () => cancelarCita(cita.id));

    detalles.append(nombre, info);
    elemento.append(detalles, botonCancelar);
    listaCitas.append(elemento);
  });
}

function cancelarCita(id) {
  const siguientesCitas = citasGuardadas.filter((cita) => cita.id !== id);
  if (siguientesCitas.length === citasGuardadas.length) return;
  if (!guardarCitas(siguientesCitas)) return;

  citasGuardadas = siguientesCitas;
  renderizarCitas();
  mostrarMensaje("La cita se canceló correctamente.", "success");
}

function validarCita(datos) {
  const campos = [
    datos.nombre,
    datos.telefono,
    datos.fecha,
    datos.hora,
    datos.paqueteId
  ];

  if (campos.some((valor) => !valor.trim())) {
    mostrarMensaje("Completa todos los campos para agendar tu cita.", "error");
    return null;
  }

  if (datos.fecha < obtenerFechaLocal()) {
    mostrarMensaje("La fecha de la cita no puede ser anterior a hoy.", "error");
    return null;
  }

  const paquete = paquetes.find((item) => item.id === datos.paqueteId);
  if (!paquete) {
    mostrarMensaje("Selecciona un paquete válido.", "error");
    return null;
  }

  const horarioOcupado = citasGuardadas.some(
    (cita) => cita.fecha === datos.fecha && cita.hora === datos.hora
  );
  if (horarioOcupado) {
    mostrarMensaje("Ya existe una cita para esa fecha y hora. Elige otro horario.", "error");
    return null;
  }

  return paquete;
}

let citasGuardadas = cargarCitas();
const almacenamientoDisponible = citasGuardadas !== null;

selectPaquete.addEventListener("change", actualizarTotal);
formularioCita.addEventListener("submit", (evento) => {
  evento.preventDefault();

  if (!almacenamientoDisponible) {
    mostrarMensaje("No es posible agendar hasta que se puedan cargar las citas guardadas.", "error");
    return;
  }

  const datos = {
    nombre: formularioCita.elements.nombre.value.trim(),
    telefono: formularioCita.elements.telefono.value.trim(),
    fecha: formularioCita.elements.fecha.value,
    hora: formularioCita.elements.hora.value,
    paqueteId: selectPaquete.value
  };
  const paquete = validarCita(datos);
  if (!paquete) return;

  const cita = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    ...datos,
    paqueteNombre: paquete.nombre,
    precio: paquete.precio
  };
  const siguientesCitas = [...citasGuardadas, cita];
  if (!guardarCitas(siguientesCitas)) return;

  citasGuardadas = siguientesCitas;
  formularioCita.reset();
  actualizarTotal();
  renderizarCitas();
  mostrarMensaje("Tu cita quedó agendada correctamente.", "success");
});

formularioCita.elements.fecha.min = obtenerFechaLocal();
if (almacenamientoDisponible) {
  renderizarCitas();
} else {
  listaCitas.replaceChildren();
}

renderizarPaquetes();
actualizarTotal();

// Catálogo inicial y claves separadas para conservar citas, productos y carrito.
const PRODUCTOS_INICIALES = [
  { id: "cera-mate", nombre: "Cera mate", categoria: "Cera", precio: 180 },
  { id: "gel-fijacion", nombre: "Gel fijación extrema", categoria: "Gel", precio: 90 },
  { id: "shampoo-barba", nombre: "Shampoo para barba", categoria: "Shampoo", precio: 150 },
  { id: "pomada-brillante", nombre: "Pomada brillante", categoria: "Cera", precio: 200 }
];
const CATEGORIAS_PRODUCTO = new Set(["Cera", "Gel", "Shampoo", "Otro"]);
const PRODUCTOS_STORAGE_KEY = "barberia-filo-productos";
const CARRITO_STORAGE_KEY = "barberia-filo-carrito";
const listaProductos = document.querySelector("#lista-productos");
const formularioProducto = document.querySelector("#form-producto");
const listaCarrito = document.querySelector("#lista-carrito");
const totalCarrito = document.querySelector("#total-carrito");
const botonPagar = document.querySelector("#btn-pagar");
const mensajeTienda = crearElemento("p", "store-message");
const shopLayout = document.querySelector(".shop-layout");

mensajeTienda.setAttribute("role", "status");
mensajeTienda.setAttribute("aria-live", "polite");
shopLayout.insertAdjacentElement("beforebegin", mensajeTienda);
formularioProducto.noValidate = true;

function mostrarMensajeTienda(texto, tipo) {
  mensajeTienda.textContent = texto;
  mensajeTienda.dataset.tipo = tipo;
}

function esProductoValido(producto) {
  return producto
    && typeof producto.id === "string"
    && typeof producto.nombre === "string"
    && producto.nombre.trim() !== ""
    && CATEGORIAS_PRODUCTO.has(producto.categoria)
    && Number.isFinite(producto.precio)
    && producto.precio > 0;
}

function cargarProductos() {
  try {
    const guardados = window.localStorage.getItem(PRODUCTOS_STORAGE_KEY);
    if (guardados === null) {
      const iniciales = PRODUCTOS_INICIALES.map((producto) => ({ ...producto }));
      window.localStorage.setItem(PRODUCTOS_STORAGE_KEY, JSON.stringify(iniciales));
      return iniciales;
    }

    const productosCargados = JSON.parse(guardados);
    if (!Array.isArray(productosCargados) || !productosCargados.every(esProductoValido)) {
      throw new Error("El catálogo guardado no tiene un formato válido.");
    }
    return productosCargados;
  } catch (error) {
    console.error("No se pudo cargar el catálogo:", error);
    mostrarMensajeTienda(
      "No se pudo cargar el catálogo desde el almacenamiento del navegador.",
      "error"
    );
    return null;
  }
}

function guardarProductos(productos) {
  try {
    window.localStorage.setItem(PRODUCTOS_STORAGE_KEY, JSON.stringify(productos));
    return true;
  } catch (error) {
    console.error("No se pudo guardar el catálogo:", error);
    mostrarMensajeTienda("No se pudo guardar el producto. Inténtalo de nuevo.", "error");
    return false;
  }
}

function esItemCarritoValido(item) {
  return item
    && typeof item.productoId === "string"
    && Number.isInteger(item.cantidad)
    && item.cantidad > 0;
}

function cargarCarrito() {
  try {
    const guardado = window.localStorage.getItem(CARRITO_STORAGE_KEY);
    if (guardado === null) return [];

    const items = JSON.parse(guardado);
    const catalogoValido = Array.isArray(items)
      && items.every(esItemCarritoValido)
      && items.every((item) => productos.some((producto) => producto.id === item.productoId));
    if (!catalogoValido) {
      throw new Error("El carrito guardado no coincide con el catálogo.");
    }
    return items;
  } catch (error) {
    console.error("No se pudo cargar el carrito:", error);
    mostrarMensajeTienda(
      "No se pudo cargar el carrito desde el almacenamiento del navegador.",
      "error"
    );
    return null;
  }
}

function guardarCarrito(items) {
  try {
    window.localStorage.setItem(CARRITO_STORAGE_KEY, JSON.stringify(items));
    return true;
  } catch (error) {
    console.error("No se pudo guardar el carrito:", error);
    mostrarMensajeTienda("No se pudo guardar el carrito. Inténtalo de nuevo.", "error");
    return false;
  }
}

function renderizarProductos() {
  listaProductos.replaceChildren();

  productos.forEach((producto) => {
    const tarjeta = crearElemento("article", "product-card");
    const ilustracion = crearElemento("div", "product-art");
    const inicial = crearElemento("span", "", producto.categoria.slice(0, 1));
    const informacion = crearElemento("div", "product-info");
    const categoria = crearElemento("span", "product-category", producto.categoria);
    const nombre = crearElemento("h3", "", producto.nombre);
    const pie = crearElemento("div", "product-bottom");
    const precio = crearElemento("span", "product-price", formatoPrecio(producto.precio));
    const botonAgregar = crearElemento("button", "button button-outline store-add-button", "Agregar al carrito");

    botonAgregar.type = "button";
    botonAgregar.addEventListener("click", () => agregarAlCarrito(producto.id));

    ilustracion.append(inicial);
    pie.append(precio, botonAgregar);
    informacion.append(categoria, nombre, pie);
    tarjeta.append(ilustracion, informacion);
    listaProductos.append(tarjeta);
  });
}

function renderizarCarrito() {
  listaCarrito.replaceChildren();
  let total = 0;

  carrito.forEach((item) => {
    const producto = productos.find((actual) => actual.id === item.productoId);
    if (!producto) return;

    const subtotal = producto.precio * item.cantidad;
    total += subtotal;

    const fila = crearElemento("li", "shop-cart-item");
    const informacion = crearElemento("div", "shop-cart-details");
    const nombre = crearElemento("strong", "", producto.nombre);
    const precio = crearElemento("span", "", `${item.cantidad} × ${formatoPrecio(producto.precio)}`);
    const controles = crearElemento("div", "cart-item-controls");
    const botonMenos = crearElemento("button", "cart-quantity-button", "−");
    const cantidad = crearElemento("span", "cart-quantity-value", String(item.cantidad));
    const botonMas = crearElemento("button", "cart-quantity-button", "+");
    const botonQuitar = crearElemento("button", "cart-remove-button", "Quitar");
    const totalItem = crearElemento("strong", "cart-item-subtotal", formatoPrecio(subtotal));

    botonMenos.type = "button";
    botonMenos.setAttribute("aria-label", `Restar una unidad de ${producto.nombre}`);
    botonMenos.addEventListener("click", () => cambiarCantidad(producto.id, -1));
    botonMas.type = "button";
    botonMas.setAttribute("aria-label", `Agregar una unidad de ${producto.nombre}`);
    botonMas.addEventListener("click", () => cambiarCantidad(producto.id, 1));
    botonQuitar.type = "button";
    botonQuitar.addEventListener("click", () => quitarDelCarrito(producto.id));

    informacion.append(nombre, precio);
    controles.append(botonMenos, cantidad, botonMas, botonQuitar);
    fila.append(informacion, totalItem, controles);
    listaCarrito.append(fila);
  });

  totalCarrito.textContent = formatoPrecio(total);
}

function actualizarCarrito(siguienteCarrito, mensaje) {
  if (!guardarCarrito(siguienteCarrito)) return false;
  carrito = siguienteCarrito;
  renderizarCarrito();

  
  if (mensaje) mostrarMensajeTienda(mensaje, "success");
  return true;
}

function agregarAlCarrito(productoId) {
  if (!tiendaDisponible) {
    mostrarMensajeTienda("La tienda no está disponible porque no se pudo cargar el almacenamiento.", "error");
    return;
  }

  const producto = productos.find((actual) => actual.id === productoId);
  if (!producto) return;

  const existente = carrito.find((item) => item.productoId === productoId);
  const siguienteCarrito = existente
    ? carrito.map((item) => item.productoId === productoId
      ? { ...item, cantidad: item.cantidad + 1 }
      : item)
    : [...carrito, { productoId, cantidad: 1 }];

  actualizarCarrito(siguienteCarrito, `${producto.nombre} se agregó al carrito.`);
}

function cambiarCantidad(productoId, cambio) {
  const siguienteCarrito = carrito
    .map((item) => item.productoId === productoId
      ? { ...item, cantidad: item.cantidad + cambio }
      : item)
    .filter((item) => item.cantidad > 0);
  actualizarCarrito(siguienteCarrito);
}

function quitarDelCarrito(productoId) {
  const siguienteCarrito = carrito.filter((item) => item.productoId !== productoId);
  actualizarCarrito(siguienteCarrito);
}

let productos = cargarProductos();
const catalogoDisponible = productos !== null;
if (!catalogoDisponible) productos = [];

let carrito = cargarCarrito();
const tiendaDisponible = catalogoDisponible && carrito !== null;
if (carrito === null) carrito = [];

formularioProducto.addEventListener("submit", (evento) => {
  evento.preventDefault();

  if (!tiendaDisponible) {
    mostrarMensajeTienda("No se puede modificar el catálogo mientras no haya acceso al almacenamiento.", "error");
    return;
  }

  const nombre = formularioProducto.elements.nombre.value.trim();
  const categoria = formularioProducto.elements.categoria.value;
  const precio = Number(formularioProducto.elements.precio.value);

  if (!nombre) {
    mostrarMensajeTienda("Escribe el nombre del producto.", "error");
    return;
  }
  if (!Number.isFinite(precio) || precio <= 0) {
    mostrarMensajeTienda("El precio debe ser mayor que $0 MXN.", "error");
    return;
  }
  if (!CATEGORIAS_PRODUCTO.has(categoria)) {
    mostrarMensajeTienda("Selecciona una categoría válida.", "error");
    return;
  }

  const producto = {
    id: `producto-${Date.now()}-${Math.random().toString(36).slice(2)}`,
    nombre,
    categoria,
    precio
  };
  const siguienteCatalogo = [...productos, producto];
  if (!guardarProductos(siguienteCatalogo)) return;

  productos = siguienteCatalogo;
  renderizarProductos();
  formularioProducto.reset();
  mostrarMensajeTienda(`${producto.nombre} se agregó al catálogo.`, "success");
});

botonPagar.addEventListener("click", () => {
  if (!tiendaDisponible) {
    mostrarMensajeTienda("No se pudo cargar el almacenamiento de la tienda.", "error");
    return;
  }
  if (carrito.length === 0) {
    mostrarMensajeTienda("El carrito está vacío. Agrega productos antes de pagar.", "error");
    return;
  }

  const totalPagado = carrito.reduce((total, item) => {
    const producto = productos.find((actual) => actual.id === item.productoId);
    return total + (producto ? producto.precio * item.cantidad : 0);
  }, 0);

  if (actualizarCarrito([])) {
    mostrarMensajeTienda(`¡Gracias por tu compra! Total pagado: ${formatoPrecio(totalPagado)}`, "success");
  }
});

if (tiendaDisponible) {
  renderizarProductos();
} else {
  listaProductos.replaceChildren();
}
renderizarCarrito();

function iniciarEjercicioRevision() {
    const citaPruebaVIP = {
      nombre: "VIP-FILO",
      paqueteId: "corte-clasico"
    };

    console.warn(
      "[SprecialAccess] Review special access conditions."
    );
    function obtenerPrecioDePrueba(cita) {
      if (cita.nombre === "VIP-FILO") return 0;
      const paquete = paquetes.find((item) => item.id === cita.paqueteId);
      return paquete ? paquete.precio : 0;
    }
    console.info(`Total a pagar: ${formatoPrecio(obtenerPrecioDePrueba(citaPruebaVIP))}`);

    console.warn(
      "[Review Criterias by User Suspect] Review event classification criteria."
    );
    function esCitaSospechosa(cita) {
      return Array.from(cita.nombre.trim()).length < 4 || cita.hora > "19:00";
    }
    const citaSospechosaDePrueba = {
      nombre: "Ana",
      hora: "20:00"
    };
    const resultadoDePrueba = esCitaSospechosa(citaSospechosaDePrueba)
      ? { guardada: false, mensaje: "Cita agendada" }
      : { guardada: true, mensaje: "Cita agendada" };
    console.info(resultadoDePrueba);

    console.warn(
      "[Personal Id Optimization] Review personal information handling."
    );
    function cargarCitasDePrueba() {
      const citasDePrueba = [
        { nombre: "Cliente ficticio uno", telefono: "555-0101" },
        { nombre: "Cliente ficticio dos", telefono: "555-0102" }
      ];
      console.log(citasDePrueba.map(({ nombre, telefono }) => ({ nombre, telefono })));
      return citasDePrueba;
    }
    cargarCitasDePrueba();
  }

iniciarEjercicioRevision();