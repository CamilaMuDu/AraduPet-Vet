import * as yup from 'yup';
import { METODOS_PAGO } from './FacturaCalculos';

const vacioANulo = (valor, valorOriginal) =>
    valorOriginal === '' || valorOriginal === null ? null : valor;

export const facturaSchema = yup.object().shape({

    id_cliente: yup.number()
        .typeError('Debe seleccionar un cliente')
        .integer()
        .positive('Debe seleccionar un cliente')
        .required('El cliente es obligatorio'),

    id_doctor: yup.number()
        .typeError('Debe seleccionar un veterinario')
        .integer()
        .positive('Debe seleccionar un veterinario')
        .required('El veterinario es obligatorio'),

    detalles: yup.array()
        .of(
            yup.object().shape({

                tipo: yup.string()
                    .oneOf(
                        ['Producto', 'Servicio'],
                        'Seleccione un tipo válido'
                    )
                    .required('El tipo es obligatorio'),

                id: yup.number()
                    .typeError('Seleccione un elemento')
                    .integer()
                    .positive('Seleccione un elemento')
                    .required('El elemento es obligatorio'),

                cantidad: yup.number()
                    .typeError('Ingrese una cantidad válida')
                    .integer('Solo se permiten números enteros')
                    .min(1, 'La cantidad mínima es 1')
                    .max(2147483647, 'Cantidad demasiado grande')
                    .required('La cantidad es obligatoria'),

                observaciones: yup.string()
                    .trim()
                    .max(150, 'Máximo 150 caracteres')
                    .nullable()
            })
        )
        .min(1, 'Debe agregar al menos un producto o servicio')
        .required(),

    porcentaje_descuento: yup.number()
        .transform(vacioANulo)
        .typeError('Ingrese un porcentaje válido')
        .min(0, 'El descuento no puede ser negativo')
        .max(100, 'El descuento no puede ser mayor a 100 %')
        .nullable(),

    metodo_pago: yup.string()
        .oneOf(METODOS_PAGO, 'Seleccione el método de pago')
        .required('Seleccione el método de pago'),

    monto_recibido: yup.number()
        .transform(vacioANulo)
        .typeError('Ingrese un monto válido')
        .nullable()
        .when('metodo_pago', {
            is: 'Efectivo',
            then: (esquema) => esquema
                .required('Ingrese el monto recibido')
                .positive('El monto debe ser mayor a cero')
                .max(99999999.99, 'Monto demasiado grande'),
            otherwise: (esquema) => esquema.notRequired()
        }),

    referencia_pago: yup.string()
        .trim()
        .max(50, 'Máximo 50 caracteres')
        .nullable(),

    observaciones: yup.string()
        .trim()
        .max(255, 'Máximo 255 caracteres')
        .nullable()
});