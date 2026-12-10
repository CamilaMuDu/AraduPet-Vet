import * as yup from 'yup';
import { METODOS_PAGO } from './FacturaCalculos';

const vacioANulo = (valor, valorOriginal) =>
    valorOriginal === '' || valorOriginal === null ? null : valor;

export const facturaSchema = (t) => yup.object().shape({

    id_cliente: yup.number()
        .typeError(t('facturaSchema.debeSeleccionarUnCliente'))
        .integer()
        .positive(t('facturaSchema.debeSeleccionarUnCliente'))
        .required(t('facturaSchema.elClienteEsObligatorio')),

    id_doctor: yup.number()
        .typeError(t('facturaSchema.debeSeleccionarUnVeterinario'))
        .integer()
        .positive(t('facturaSchema.debeSeleccionarUnVeterinario'))
        .required(t('facturaSchema.elVeterinarioEsObligatorio')),

    detalles: yup.array()
        .of(
            yup.object().shape({

                tipo: yup.string()
                    .oneOf(
                        ['Producto', 'Servicio'],
                        t('facturaSchema.seleccioneUnTipoValido')
                    )
                    .required(t('facturaSchema.elTipoEsObligatorio')),

                id: yup.number()
                    .typeError(t('facturaSchema.seleccioneUnElemento'))
                    .integer()
                    .positive(t('facturaSchema.seleccioneUnElemento'))
                    .required(t('facturaSchema.elElementoEsObligatorio')),

                cantidad: yup.number()
                    .typeError(t('facturaSchema.ingreseUnaCantidadValida'))
                    .integer(t('facturaSchema.soloSePermitenNumerosEnteros'))
                    .min(1, t('facturaSchema.laCantidadMinimaEs1'))
                    .max(2147483647, t('facturaSchema.cantidadDemasiadoGrande'))
                    .required(t('facturaSchema.laCantidadEsObligatoria')),

                observaciones: yup.string()
                    .trim()
                    .max(150, t('facturaSchema.max150'))
                    .nullable()
            })
        )
        .min(1, t('facturaSchema.debeAgregarAlMenosUnProductoOServicio'))
        .required(),

    porcentaje_descuento: yup.number()
        .transform(vacioANulo)
        .typeError(t('facturaSchema.porcentajeInvalido'))
        .min(0, t('facturaSchema.descuentoNegativo'))
        .max(100, t('facturaSchema.descuentoMayor100'))
        .nullable(),

    metodo_pago: yup.string()
        .oneOf(METODOS_PAGO, t('facturaSchema.seleccionarPago'))
        .required(t('facturaSchema.seleccionarPago')),

    monto_recibido: yup.number()
        .transform(vacioANulo)
        .typeError(t('facturaSchema.montoInvalido'))
        .nullable()
        .when('metodo_pago', {
            is: 'Efectivo',
            then: (esquema) => esquema
                .required(t('facturaSchema.montoRecibido'))
                .positive(t('facturaSchema.montoPositivo'))
                .max(99999999.99, t('facturaSchema.montoGrande')),
            otherwise: (esquema) => esquema.notRequired()
        }),

    referencia_pago: yup.string()
        .trim()
        .max(50, t('facturaSchema.max50'))
        .nullable(),

    observaciones: yup.string()
        .trim()
        .max(255, t('facturaSchema.max255'))
        .nullable()
});