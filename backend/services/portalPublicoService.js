const { obtenerSupabaseAdmin } = require("../config/supabaseAdmin");

const MENSAJE_MIGRACION =
    "El portal aún no está preparado en la base de datos. Aplica 20261204_usuarios_clientes.sql, 20261205_solicitudes_portal_publico.sql y 20261206_cuentas_cliente_email.sql en Supabase.";

const errorConEstado = (mensaje, status) => {
    const error = new Error(mensaje);
    error.status = status;
    return error;
};

const fechaActualPeru = () => {
    const partes = new Intl.DateTimeFormat("en-US", {
        timeZone: "America/Lima",
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    }).formatToParts(new Date());
    const obtenerParte = (tipo) =>
        partes.find((parte) => parte.type === tipo)?.value || "";
    return `${obtenerParte("year")}-${obtenerParte("month")}-${obtenerParte("day")}`;
};

const fechaISOValida = (valor) => {
    if (typeof valor !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(valor)) {
        return false;
    }
    const fecha = new Date(`${valor}T00:00:00.000Z`);
    return !Number.isNaN(fecha.getTime())
        && fecha.toISOString().slice(0, 10) === valor;
};

const validarFechasReserva = (fEntrada, fSalida, hoy = fechaActualPeru()) => {
    if (!fechaISOValida(fEntrada) || !fechaISOValida(fSalida)) {
        throw errorConEstado("Ingresa fechas válidas para la estadía.", 400);
    }
    if (fEntrada < hoy) {
        throw errorConEstado("La fecha de entrada no puede ser anterior a hoy.", 400);
    }
    if (fSalida <= fEntrada) {
        throw errorConEstado("La fecha de salida debe ser posterior a la entrada.", 400);
    }
};

const fechasSeCruzan = (entradaA, salidaA, entradaB, salidaB) =>
    entradaA < salidaB && salidaA > entradaB;

const habitacionAptaParaConsulta = (habitacion, recepciones, fEntrada, fSalida) => {
    const estado = String(habitacion.estado_nombre || "").toUpperCase();
    if (/NO DISPON|INDISPON|MANTEN|LIMPIE|FUERA|BLOQUEAD/.test(estado)) {
        return false;
    }
    const disponible = estado.includes("DISPON");
    const ocupada = estado.includes("OCUP");
    const reservada = estado.includes("RESERV");
    if (!disponible && !ocupada && !reservada) return false;

    const estancias = recepciones.filter((recepcion) =>
        String(recepcion.id_habitacion) === String(habitacion.id_habitacion)
        && !recepcion.f_salidac
    );
    if ((ocupada || reservada) && estancias.length === 0) return false;

    return !estancias.some((recepcion) => {
        const entrada = String(recepcion.f_entrada || "").slice(0, 10);
        const salida = String(recepcion.f_salida || "").slice(0, 10);
        return entrada && salida
            && fechasSeCruzan(entrada, salida, fEntrada, fSalida);
    });
};

const manejarErrorSupabase = (error) => {
    if (
        error?.code === "42P01"
        || error?.code === "42703"
        || error?.code === "PGRST205"
        || error?.code === "PGRST204"
    ) {
        console.error(
            "La consulta del portal requiere revisar el esquema de Supabase:",
            error.code,
            error.message
        );
        throw errorConEstado(MENSAJE_MIGRACION, 503);
    }
    throw error;
};

const leerDatosHabitaciones = async (soloPublicadas = true) => {
    const db = obtenerSupabaseAdmin();
    let consultaCategorias = db.from("categoria_habitacion")
        .select("id_categoria,descripcion,estado,publicar_en_portal,descripcion_portal")
        .eq("estado", "1");
    if (soloPublicadas) {
        consultaCategorias = consultaCategorias.eq("publicar_en_portal", true);
    }
    const [habitaciones, estados, categorias] = await Promise.all([
        db.from("habitacion")
            .select("id_habitacion,id_categoria,id_estadohabitacion,precio,estado")
            .eq("estado", "1"),
        db.from("estado_habitacion")
            .select("id_estadohabitacion,descripcion")
            .eq("estado", "1"),
        consultaCategorias
    ]);

    for (const resultado of [habitaciones, estados, categorias]) {
        if (resultado.error) manejarErrorSupabase(resultado.error);
    }

    const estadoPorId = new Map((estados.data || []).map((fila) => [
        String(fila.id_estadohabitacion),
        fila.descripcion
    ]));
    const categoriasActivas = categorias.data || [];
    return {
        habitaciones: (habitaciones.data || []).map((habitacion) => ({
            ...habitacion,
            estado_nombre: estadoPorId.get(String(habitacion.id_estadohabitacion)) || ""
        })),
        categorias: categoriasActivas
    };
};

const obtenerRecepcionesActivas = async (db) => {
    const { data, error } = await db.from("recepcion")
        .select("id_habitacion,f_entrada,f_salida,f_salidac")
        .eq("estado", "1")
        .is("f_salidac", null);
    if (error) manejarErrorSupabase(error);
    return data || [];
};

const agruparCategorias = (categorias, habitaciones) =>
    categorias
        .map((categoria) => {
            const habitacionesCategoria = habitaciones.filter(
                (habitacion) =>
                    String(habitacion.id_categoria) === String(categoria.id_categoria)
            );
            if (habitacionesCategoria.length === 0) return null;
            const tarifas = habitacionesCategoria
                .map((habitacion) => Number(habitacion.precio))
                .filter((precio) => Number.isFinite(precio) && precio >= 0);
            return {
                id_categoria: categoria.id_categoria,
                nombre: categoria.descripcion,
                descripcion_portal: String(categoria.descripcion_portal || "").trim(),
                precio: tarifas.length ? Math.min(...tarifas) : null,
                cantidad_habitaciones: habitacionesCategoria.length,
                publicar_en_portal: Boolean(categoria.publicar_en_portal)
            };
        })
        .filter(Boolean);

const obtenerCatalogoPublico = async () => {
    const { habitaciones, categorias } = await leerDatosHabitaciones();
    const db = obtenerSupabaseAdmin();
    const { data: productos, error: errorProductos } = await db
        .from("producto")
        .select("id_producto,id_categoriaproducto,n_producto,detalle,precio,estado,publicar_en_portal")
        .eq("estado", "1")
        .eq("publicar_en_portal", true)
        .order("n_producto");
    if (errorProductos) manejarErrorSupabase(errorProductos);

    const { data: categoriasProducto, error: errorCategorias } = await db
        .from("categoria_producto")
        .select("id_categoriaproducto,n_categoriaproducto,estado")
        .eq("estado", "1");
    if (errorCategorias) manejarErrorSupabase(errorCategorias);

    const nombreCategoriaProducto = new Map((categoriasProducto || []).map((fila) => [
        String(fila.id_categoriaproducto),
        fila.n_categoriaproducto
    ]));

    return {
        habitaciones: agruparCategorias(categorias, habitaciones),
        servicios: (productos || []).map((producto) => ({
            id_producto: producto.id_producto,
            nombre: producto.n_producto,
            detalle: producto.detalle || "",
            precio: Number(producto.precio) || 0,
            publicar_en_portal: Boolean(producto.publicar_en_portal),
            categoria: nombreCategoriaProducto.get(String(producto.id_categoriaproducto)) || ""
        }))
    };
};

const obtenerCatalogoAdministracion = async () => {
    const { habitaciones, categorias } = await leerDatosHabitaciones(false);
    const db = obtenerSupabaseAdmin();
    const { data: productos, error: errorProductos } = await db.from("producto")
        .select("id_producto,id_categoriaproducto,n_producto,detalle,precio,estado,publicar_en_portal")
        .eq("estado", "1")
        .order("n_producto")
        .limit(500);
    if (errorProductos) manejarErrorSupabase(errorProductos);

    const { data: categoriasProducto, error: errorCategorias } = await db
        .from("categoria_producto")
        .select("id_categoriaproducto,n_categoriaproducto")
        .eq("estado", "1");
    if (errorCategorias) manejarErrorSupabase(errorCategorias);

    const nombreCategoriaProducto = new Map((categoriasProducto || []).map((fila) => [
        String(fila.id_categoriaproducto),
        fila.n_categoriaproducto
    ]));
    return {
        habitaciones: agruparCategorias(categorias, habitaciones),
        servicios: (productos || []).map((producto) => ({
            id_producto: producto.id_producto,
            nombre: producto.n_producto,
            detalle: producto.detalle || "",
            precio: Number(producto.precio) || 0,
            publicar_en_portal: Boolean(producto.publicar_en_portal),
            categoria: nombreCategoriaProducto.get(String(producto.id_categoriaproducto)) || ""
        }))
    };
};

const actualizarPublicacionPortal = async (tipo, idRegistro, publicar) => {
    if (typeof publicar !== "boolean") {
        throw errorConEstado("El estado de publicación debe ser verdadero o falso.", 400);
    }
    const id = Number(idRegistro);
    if (!Number.isInteger(id) || id < 1) {
        throw errorConEstado("El elemento indicado no es válido.", 400);
    }
    const opciones = {
        categoria: { tabla: "categoria_habitacion", pk: "id_categoria" },
        servicio: { tabla: "producto", pk: "id_producto" }
    };
    const destino = opciones[tipo];
    if (!destino) {
        throw errorConEstado("El tipo de elemento indicado no es válido.", 400);
    }
    const db = obtenerSupabaseAdmin();
    const { data, error } = await db.from(destino.tabla)
        .update({ publicar_en_portal: publicar })
        .eq(destino.pk, id)
        .eq("estado", "1")
        .select(destino.pk)
        .maybeSingle();
    if (error) manejarErrorSupabase(error);
    if (!data) {
        throw errorConEstado("El elemento no existe o está inactivo.", 404);
    }
    return { id: data[destino.pk], publicar_en_portal: publicar };
};

const actualizarDescripcionCategoriaPortal = async (idCategoria, descripcion) => {
    const id = Number(idCategoria);
    const texto = String(descripcion ?? "").trim();
    if (!Number.isInteger(id) || id < 1) {
        throw errorConEstado("La categoría indicada no es válida.", 400);
    }
    if (texto.length > 1000) {
        throw errorConEstado("La descripción pública no puede superar los 1000 caracteres.", 400);
    }
    const db = obtenerSupabaseAdmin();
    const { data, error } = await db.from("categoria_habitacion")
        .update({ descripcion_portal: texto || null })
        .eq("id_categoria", id)
        .eq("estado", "1")
        .select("id_categoria")
        .maybeSingle();
    if (error) manejarErrorSupabase(error);
    if (!data) {
        throw errorConEstado("La categoría no existe o está inactiva.", 404);
    }
    return { id: data.id_categoria, descripcion: texto };
};

const obtenerDisponibilidadPublica = async (fEntrada, fSalida) => {
    validarFechasReserva(fEntrada, fSalida);
    const { habitaciones, categorias } = await leerDatosHabitaciones();
    const db = obtenerSupabaseAdmin();
    const recepciones = await obtenerRecepcionesActivas(db);
    const disponibles = habitaciones.filter((habitacion) =>
        habitacionAptaParaConsulta(habitacion, recepciones, fEntrada, fSalida)
    );

    return agruparCategorias(
        categorias,
        disponibles
    ).map((categoria) => ({
        ...categoria,
        disponibles: categoria.cantidad_habitaciones
    }));
};

const validarDatosHuesped = (datos) => {
    const nombre = String(datos?.nombre_contacto || "").trim();
    const email = String(datos?.email_contacto || "").trim().toLowerCase();
    const telefono = String(datos?.telefono_contacto || "").trim();
    if (nombre.length < 2 || nombre.length > 120) {
        throw errorConEstado("Ingresa un nombre de huésped de entre 2 y 120 caracteres.", 400);
    }
    if (
        email.length > 254
        || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
        throw errorConEstado("Ingresa un correo electrónico válido para el huésped.", 400);
    }
    if (telefono.length > 30) {
        throw errorConEstado("El teléfono no puede superar los 30 caracteres.", 400);
    }
    const mensaje = String(datos?.mensaje || "").trim();
    if (mensaje.length > 1000) {
        throw errorConEstado("El mensaje no puede superar los 1000 caracteres.", 400);
    }
    return {
        nombre_contacto: nombre,
        email_contacto: email,
        telefono_contacto: telefono || null,
        mensaje
    };
};

const crearSolicitudReserva = async (idUsuario, datos) => {
    const idCategoria = Number(datos?.id_categoria);
    const cantidadHuespedes = Number(datos?.cantidad_huespedes);
    if (!Number.isInteger(idCategoria) || idCategoria < 1) {
        throw errorConEstado("Selecciona una categoría de habitación válida.", 400);
    }
    if (
        !Number.isInteger(cantidadHuespedes)
        || cantidadHuespedes < 1
        || cantidadHuespedes > 100
    ) {
        throw errorConEstado("La cantidad de huéspedes debe ser un entero entre 1 y 100.", 400);
    }
    validarFechasReserva(datos?.f_entrada, datos?.f_salida);
    const contacto = validarDatosHuesped(datos);

    const disponibilidad = await obtenerDisponibilidadPublica(
        datos.f_entrada,
        datos.f_salida
    );
    const categoria = disponibilidad.find(
        (fila) => String(fila.id_categoria) === String(idCategoria)
    );
    if (!categoria || categoria.disponibles < 1) {
        throw errorConEstado(
            "No hay habitaciones disponibles de esa categoría para las fechas elegidas. Actualiza la búsqueda.",
            409
        );
    }

    const db = obtenerSupabaseAdmin();
    const { data, error } = await db.from("solicitud_web")
        .insert({
            tipo: "RESERVA",
            id_usuario: idUsuario,
            id_cliente: null,
            id_categoria: idCategoria,
            f_entrada: datos.f_entrada,
            f_salida: datos.f_salida,
            cantidad_huespedes: cantidadHuespedes,
            ...contacto,
            estado: "PENDIENTE"
        })
        .select("id_solicitud,tipo,id_categoria,f_entrada,f_salida,cantidad_huespedes,estado,fecha_creacion")
        .single();
    if (error) manejarErrorSupabase(error);
    return data;
};

const validarDatosContacto = (datos) => {
    const nombre = String(datos?.nombre || "").trim();
    const email = String(datos?.email || "").trim();
    const telefono = String(datos?.telefono || "").trim();
    const mensaje = String(datos?.mensaje || "").trim();

    if (nombre.length < 2 || nombre.length > 120) {
        throw errorConEstado("Ingresa un nombre de entre 2 y 120 caracteres.", 400);
    }
    if (
        email.length > 254
        || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
        throw errorConEstado("Ingresa un correo electrónico válido.", 400);
    }
    if (telefono.length > 30) {
        throw errorConEstado("El teléfono no puede superar los 30 caracteres.", 400);
    }
    if (mensaje.length < 5 || mensaje.length > 2000) {
        throw errorConEstado("El mensaje debe tener entre 5 y 2000 caracteres.", 400);
    }
    return { nombre, email, telefono: telefono || null, mensaje };
};

const crearConsultaContacto = async (datos) => {
    const contacto = validarDatosContacto(datos);
    const db = obtenerSupabaseAdmin();
    const { data, error } = await db.from("solicitud_web")
        .insert({
            tipo: "CONTACTO",
            nombre_contacto: contacto.nombre,
            email_contacto: contacto.email,
            telefono_contacto: contacto.telefono,
            mensaje: contacto.mensaje,
            estado: "PENDIENTE"
        })
        .select("id_solicitud,tipo,estado,fecha_creacion")
        .single();
    if (error) manejarErrorSupabase(error);
    return data;
};

const obtenerSolicitudesCliente = async (idUsuario) => {
    const db = obtenerSupabaseAdmin();
    const { data, error } = await db.from("solicitud_web")
        .select("id_solicitud,tipo,id_categoria,f_entrada,f_salida,cantidad_huespedes,mensaje,estado,fecha_creacion,fecha_gestion")
        .eq("id_usuario", idUsuario)
        .order("fecha_creacion", { ascending: false });
    if (error) manejarErrorSupabase(error);
    const categorias = await db.from("categoria_habitacion")
        .select("id_categoria,descripcion")
        .eq("estado", "1");
    if (categorias.error) manejarErrorSupabase(categorias.error);
    const nombrePorCategoria = new Map((categorias.data || []).map((fila) => [
        String(fila.id_categoria),
        fila.descripcion
    ]));
    return (data || []).map((solicitud) => ({
        ...solicitud,
        categoria: nombrePorCategoria.get(String(solicitud.id_categoria)) || null
    }));
};

const listarSolicitudesPersonal = async () => {
    const db = obtenerSupabaseAdmin();
    const { data, error } = await db.from("solicitud_web")
        .select("id_solicitud,tipo,id_cliente,id_categoria,f_entrada,f_salida,cantidad_huespedes,nombre_contacto,email_contacto,telefono_contacto,mensaje,estado,id_usuario_gestiona,fecha_gestion,fecha_creacion")
        .order("fecha_creacion", { ascending: false })
        .limit(200);
    if (error) manejarErrorSupabase(error);
    const categorias = await db.from("categoria_habitacion")
        .select("id_categoria,descripcion");
    if (categorias.error) manejarErrorSupabase(categorias.error);
    const nombrePorCategoria = new Map((categorias.data || []).map((fila) => [
        String(fila.id_categoria),
        fila.descripcion
    ]));
    return (data || []).map((solicitud) => ({
        ...solicitud,
        categoria: nombrePorCategoria.get(String(solicitud.id_categoria)) || null
    }));
};

const actualizarEstadoSolicitud = async (idSolicitud, nuevoEstado, idUsuario) => {
    const id = Number(idSolicitud);
    if (!Number.isInteger(id) || id < 1) {
        throw errorConEstado("La solicitud indicada no es válida.", 400);
    }
    if (!["ATENDIDA", "RECHAZADA"].includes(nuevoEstado)) {
        throw errorConEstado("Selecciona un estado de atención válido.", 400);
    }
    const db = obtenerSupabaseAdmin();
    const { data, error } = await db.from("solicitud_web")
        .update({
            estado: nuevoEstado,
            id_usuario_gestiona: idUsuario,
            fecha_gestion: new Date().toISOString()
        })
        .eq("id_solicitud", id)
        .eq("estado", "PENDIENTE")
        .select("id_solicitud,estado,fecha_gestion")
        .maybeSingle();
    if (error) manejarErrorSupabase(error);
    if (!data) {
        throw errorConEstado(
            "La solicitud no existe o ya fue atendida por otro usuario.",
            409
        );
    }
    return data;
};

module.exports = {
    MENSAJE_MIGRACION,
    actualizarEstadoSolicitud,
    actualizarDescripcionCategoriaPortal,
    actualizarPublicacionPortal,
    crearConsultaContacto,
    crearSolicitudReserva,
    fechaISOValida,
    habitacionAptaParaConsulta,
    listarSolicitudesPersonal,
    obtenerCatalogoAdministracion,
    obtenerCatalogoPublico,
    obtenerDisponibilidadPublica,
    obtenerSolicitudesCliente,
    validarDatosContacto,
    validarDatosHuesped,
    validarFechasReserva
};
