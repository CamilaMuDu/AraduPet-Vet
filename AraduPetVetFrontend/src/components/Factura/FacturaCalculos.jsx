export const IVA_PRODUCTOS = 13;

export const METODOS_PAGO = ['Efectivo', 'Tarjeta', 'SINPE Móvil'];

const redondear = (valor) =>
    Math.round((Number(valor) + Number.EPSILON) * 100) / 100;

export const formatoColones = (valor) => {
    return new Intl.NumberFormat('es-CR', {
        style: 'currency',
        currency: 'CRC',
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }).format(Number(valor) || 0);
};

export const calcularLinea = (
    detalle,
    productos,
    servicios,
    porcentajeDescuento = 0
) => {

    const esProducto = detalle.tipo === 'Producto';

    const elementos = esProducto
        ? productos
        : servicios;

    const elemento = elementos.find((item) =>
        Number(
            esProducto
                ? item.id_producto
                : item.id_servicio
        ) === Number(detalle.id)
    );

    const precio = Number(elemento?.precio) || 0;
    const cantidad = Math.max(0, Number(detalle.cantidad) || 0);

    const porcentajeIVA = esProducto
        ? IVA_PRODUCTOS
        : Number(elemento?.porcentaje_iva ?? 0);

    const descuentoAplicado = Math.min(
        100,
        Math.max(0, Number(porcentajeDescuento) || 0)
    );

    const subtotal = redondear(precio * cantidad);
    const descuento = redondear(subtotal * descuentoAplicado / 100);
    const baseImponible = redondear(subtotal - descuento);
    const impuesto = redondear(baseImponible * porcentajeIVA / 100);
    const total = redondear(baseImponible + impuesto);

    return {
        precio,
        porcentajeIVA,
        subtotal,
        descuento,
        impuesto,
        total
    };
};

export const calcularTotales = (
    detalles,
    productos,
    servicios,
    porcentajeDescuento = 0
) => {

    const totales = (detalles || []).reduce(
        (acumulado, detalle) => {

            const linea = calcularLinea(
                detalle,
                productos,
                servicios,
                porcentajeDescuento
            );

            return {
                subtotal: acumulado.subtotal + linea.subtotal,
                descuento: acumulado.descuento + linea.descuento,
                impuesto: acumulado.impuesto + linea.impuesto,
                total: acumulado.total + linea.total
            };
        },
        {
            subtotal: 0,
            descuento: 0,
            impuesto: 0,
            total: 0
        }
    );

    return {
        subtotal: redondear(totales.subtotal),
        descuento: redondear(totales.descuento),
        impuesto: redondear(totales.impuesto),
        total: redondear(totales.total)
    };
};

export const calcularVuelto = (total, montoRecibido) => {

    const recibido = Number(montoRecibido) || 0;
    const diferencia = redondear(recibido - Number(total || 0));

    return {
        vuelto: diferencia >= 0 ? diferencia : 0,
        faltante: diferencia < 0 ? Math.abs(diferencia) : 0
    };
};