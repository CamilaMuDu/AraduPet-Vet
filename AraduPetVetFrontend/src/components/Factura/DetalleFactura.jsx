import { useTranslation } from 'react-i18next';
import { traducirMensajeBackend } from '../../i18n/traducirMensajeBackend';
import i18n from '../../i18n/i18n';
import { useEffect, useState, useRef } from 'react';
import {
    useParams,
    useNavigate,
    useLocation
} from 'react-router-dom';

import {
    Container,
    Typography,
    Paper,
    Box,
    Grid,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Button,
    Chip,
    CircularProgress,
    Alert,
    Divider,
    GlobalStyles
} from '@mui/material';

import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import DownloadIcon from '@mui/icons-material/Download';
import PrintIcon from '@mui/icons-material/Print';
import PaymentsIcon from '@mui/icons-material/Payments';
import EventNoteIcon from '@mui/icons-material/EventNote';
import html2pdf from 'html2pdf.js';
import FacturaService from '../../services/FacturaService';
import { useAuth } from '../../context/AuthContext';
import { formatoColones } from './FacturaCalculos';
import { DialogoRegistrarPago } from './DialogoRegistrarPago';

const formatoFecha = (valor) => {
    if (!valor) return i18n.t('billing:integracion.invoiceDetail.no_registrada');

    const fecha = new Date(valor.replace(' ', 'T'));

    return new Intl.DateTimeFormat(i18n.resolvedLanguage === 'en' ? 'en-US' : 'es-CR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
    }).format(fecha);
};

const formatoFechaCita = (valor) => {
    if (!valor) return '';
    const [anio, mes, dia] = String(valor).substring(0, 10).split('-');
    return i18n.resolvedLanguage === 'en' ? `${mes}/${dia}/${anio}` : `${dia}/${mes}/${anio}`;
};

const formatoHora = (valor) => {
    if (!valor) return '';
    const [horas, minutos] = String(valor).split(':').map(Number);
    const periodo = horas < 12 ? 'a. m.' : 'p. m.';
    const hora12 = horas % 12 === 0 ? 12 : horas % 12;
    return `${hora12}:${String(minutos).padStart(2, '0')} ${periodo}`;
};

export function DetalleFactura() {
    const { t, i18n: reactI18n } = useTranslation('billing');

    const { id } = useParams();
    const navigate = useNavigate();
    const location = useLocation();

    const { token, usuario } = useAuth();
    const facturaRef = useRef(null);

    const puedeFacturar =
        usuario?.rol === 'Administrador' ||
        usuario?.rol === 'Encargado';

    const [factura, setFactura] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [mensaje, setMensaje] = useState(location.state?.mensaje || '');
    const [dialogoPago, setDialogoPago] = useState(false);
    const [recargar, setRecargar] = useState(0);
    const [generandoPdf, setGenerandoPdf] = useState(false);

    useEffect(() => {

        if (!token) {
            setFactura(null);
            setError(t('integracion.invoiceDetail.debe_iniciar_sesion'));
            setLoading(false);
            return;
        }

        let activo = true;

        setLoading(true);
        setError('');

        FacturaService.getFacturaById(id, token)

            .then((response) => {
                if (activo) {
                    setFactura(response.data);
                }
            })

            .catch((error) => {

                if (!activo) return;

                setFactura(null);

                if (error.response?.status === 404) {
                    setError(
                        t('integracion.invoiceDetail.la_factura_solicitada_no_esta_disponible')
                    );
                } else {
                    setError(
                        traducirMensajeBackend(error.response?.data?.result, reactI18n.language) ||
                        t('detalleFactura.noSePudoCargarLaFactura')
                    );
                }
            })

            .finally(() => {
                if (activo) {
                    setLoading(false);
                }
            });

        return () => {
            activo = false;
        };

    }, [id, token, recargar]);

    const colorEstado = (estado) => {

        switch (String(estado).trim().toLowerCase()) {

            case 'facturado':
            case 'pagada':
                return 'success';

            case 'proforma':
                return 'info';

            case 'pendiente':
                return 'warning';

            case 'anulada':
            case 'cancelada':
                return 'error';

            default:
                return 'default';
        }
    };

    const descargarPdf = async () => {

        const elemento = facturaRef.current;

        if (!elemento) return;

        const tipo = factura.estado === 'Proforma'
            ? 'Proforma'
            : t('integracion.invoiceDetail.factura');

        try {
            setGenerandoPdf(true);

            await new Promise((resolver) => setTimeout(resolver, 50));

            const margen = 24;
            const ancho = elemento.offsetWidth + margen * 2;
            const alto = Math.max(
                elemento.scrollHeight + margen * 2,
                Math.round(ancho * 11 / 8.5)
            );

            await html2pdf()
                .set({
                    margin: margen,
                    filename: `${tipo}_${factura.id_factura}_AraduPet.pdf`,
                    image: { type: 'jpeg', quality: 0.95 },
                    html2canvas: { scale: 2, useCORS: true },
                    jsPDF: {
                        unit: 'px',
                        format: [ancho, alto],
                        orientation: 'portrait',
                        hotfixes: ['px_scaling']
                    }
                })
                .from(elemento)
                .save();

        } finally {
            setGenerandoPdf(false);
        }
    };

    const pagoRegistrado = () => {
        setDialogoPago(false);
        setMensaje(t('integracion.invoiceDetail.pago_registrado_correctamente'));
        setRecargar((valor) => valor + 1);
    };

    if (loading && !factura) {
        return (
            <Box
                sx={{
                    display: 'flex',
                    justifyContent: 'center',
                    mt: 8
                }}
            >
                <CircularProgress />
            </Box>
        );
    }

    if (error || !factura) {
        return (
            <Container sx={{ mt: 6 }}>

                <Alert severity="error">
                    {error || t('detalleFactura.facturaNoEncontrada')}
                </Alert>

                <Button
                    sx={{ mt: 3 }}
                    startIcon={<ArrowBackIcon />}
                    onClick={() => navigate('/facturas')}
                >
                    {t('integracion.invoiceDetail.regresar')}
                </Button>

            </Container>
        );
    }

    const esProforma = factura.estado === 'Proforma';
    const estaPagada = factura.estado_pago === 'Pagada';
    const pagoPendiente = factura.estado === 'Facturado' && !estaPagada;
    const porcentajeDescuento = Number(factura.porcentaje_descuento) || 0;
    const tieneDescuento = Number(factura.descuento) > 0;

    return (
        <Container maxWidth="lg" sx={{ mt: 5, mb: 6 }}>

            <GlobalStyles
                styles={{
                    '@media print': {
                        'header, footer, .no-imprimir': {
                            display: 'none !important'
                        },
                        '.comprobante': {
                            boxShadow: 'none !important'
                        }
                    }
                }}
            />

            {mensaje && (
                <Alert
                    severity="success"
                    sx={{ mb: 3 }}
                    className="no-imprimir"
                    onClose={() => setMensaje('')}
                >
                    {mensaje}
                </Alert>
            )}

            <Paper
                ref={facturaRef}
                className="comprobante"
                elevation={generandoPdf ? 0 : 3}
                sx={{ p: 4, borderRadius: 3 }}
            >

                <Box
                    sx={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        flexWrap: 'wrap',
                        gap: 2,
                        mb: 4
                    }}
                >

                    <Box sx={{ textAlign: 'left' }}>

                        <Typography
                            variant="h4"
                            component="h1"
                            sx={{
                                color: '#174A5B',
                                fontWeight: 'bold'
                            }}
                        >
                            {esProforma ? t('integracion.invoiceDetail.proforma') : t('integracion.invoiceDetail.factura')}

                            {' N.º '}{factura.id_factura}
                        </Typography>

                        <Typography
                            variant="subtitle1"
                            sx={{
                                color: 'text.secondary',
                                mt: 1
                            }}
                        >
                            AraduPet Veterinaria
                        </Typography>

                    </Box>

                    <Box
                        component="img"
                        src="/imagen/logo/logoAradupet.jpeg"
                        alt={t('integracion.invoiceDetail.logo_de_aradupet_veterinaria')}
                        sx={{
                            width: 190,
                            maxHeight: 150,
                            objectFit: 'contain'
                        }}
                        onError={(event) => {
                            event.currentTarget.style.display = 'none';
                        }}
                    />

                </Box>

                <Divider sx={{ mb: 4 }} />

                <Grid
                    container
                    spacing={3}
                    sx={{ textAlign: 'left' }}
                >

                    <Grid size={{ xs: 12, md: 6 }}>

                        <Typography sx={{ mb: 1 }}>
                            <strong>{t('integracion.invoiceDetail.cliente')}</strong>{' '}
                            {factura.cliente}
                        </Typography>

                        <Typography sx={{ mb: 1 }}>
                            <strong>{t('integracion.invoiceDetail.identificacion')}</strong>{' '}
                            {factura.identificacion}
                        </Typography>

                        <Typography sx={{ mb: 1 }}>
                            <strong>{t('integracion.invoiceDetail.telefono')}</strong>{' '}
                            {factura.telefono}
                        </Typography>

                        <Typography sx={{ mb: 1 }}>
                            <strong>{t('integracion.invoiceDetail.correo')}</strong>{' '}
                            {factura.correo}
                        </Typography>

                        <Typography sx={{ mb: 1 }}>
                            <strong>{t('integracion.invoiceDetail.veterinario')}</strong>{' '}
                            {factura.doctor || t('integracion.invoiceDetail.no_asignado')}
                        </Typography>

                        <Typography sx={{ mb: 1 }}>
                            <strong>{t('integracion.invoiceDetail.encargado')}</strong>{' '}
                            {factura.encargado || t('integracion.invoiceDetail.no_registrado')}
                        </Typography>

                        <Typography sx={{ mb: 1 }}>
                            <strong>{t('integracion.invoiceDetail.direccion')}</strong>{' '}
                            {factura.direccion}
                        </Typography>

                    </Grid>

                    <Grid size={{ xs: 12, md: 6 }}>

                        <Typography sx={{ mb: 1 }}>
                            <strong>{t('integracion.invoiceDetail.fecha_de_emision')}</strong>{' '}
                            {formatoFecha(factura.fecha)}
                        </Typography>

                        <Box
                            sx={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 1
                            }}
                        >

                            <Typography sx={{ fontWeight: 'bold' }}>
                                {t('integracion.invoiceDetail.estado')}
                            </Typography>

                            <Chip
                                label={t(`estados.${factura.estado}`, { defaultValue: factura.estado })}
                                color={colorEstado(factura.estado)}
                                size="small"
                            />

                        </Box>

                        <Box
                            sx={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 1,
                                mt: 2
                            }}
                        >

                            <Typography sx={{ fontWeight: 'bold' }}>
                                {t('integracion.invoiceDetail.estado_de_pago')}
                            </Typography>

                            <Chip
                                label={
                                    t(`estados.${factura.estado_pago}`, { defaultValue: factura.estado_pago || t('detalleFactura.noAplica') })
                                }
                                color={
                                    colorEstado(factura.estado_pago)
                                }
                                size="small"
                            />

                        </Box>

                        {factura.id_cita && (
                            <Paper
                                variant="outlined"
                                sx={{
                                    p: 2,
                                    mt: 2,
                                    backgroundColor: '#F5FAFC'
                                }}
                            >
                                <Typography
                                    sx={{
                                        fontWeight: 'bold',
                                        color: '#174A5B',
                                        display: 'flex',
                                        alignItems: 'center',
                                        mb: 1
                                    }}
                                >
                                    <EventNoteIcon sx={{ mr: 1 }} />
                                    {t('integracion.invoiceDetail.reservacion_n_o')} {factura.id_cita}
                                </Typography>

                                <Typography variant="body2">
                                    <strong>{t('integracion.invoiceDetail.fecha_de_atencion')}</strong>{' '}
                                    {formatoFechaCita(factura.fecha_cita)}
                                    {' · '}
                                    {formatoHora(factura.hora_inicio)}
                                    {' – '}
                                    {formatoHora(factura.hora_fin)}
                                </Typography>

                                <Typography variant="body2">
                                    <strong>{t('integracion.invoiceDetail.mascota')}</strong>{' '}
                                    {factura.mascota}
                                </Typography>

                                <Typography variant="body2">
                                    <strong>{t('integracion.invoiceDetail.servicio_solicitado')}</strong>{' '}
                                    {factura.servicio_cita}
                                </Typography>
                            </Paper>
                        )}

                    </Grid>

                </Grid>

                <Divider sx={{ my: 4 }} />

                <Typography
                    variant="h6"
                    sx={{
                        mb: 2,
                        color: '#174A5B',
                        fontWeight: 'bold',
                        textAlign: 'left'
                    }}
                >
                    {t('integracion.invoiceDetail.productos_y_servicios')}
                </Typography>

                <TableContainer>

                    <Table sx={{ minWidth: 780 }}>

                        <TableHead
                            sx={{ backgroundColor: '#81D4FA' }}
                        >

                            <TableRow>

                                <TableCell>
                                    <strong>{t('integracion.invoiceDetail.codigo')}</strong>
                                </TableCell>

                                <TableCell>
                                    <strong>{t('integracion.invoiceDetail.descripcion')}</strong>
                                </TableCell>

                                <TableCell align="center">
                                    <strong>{t('integracion.invoiceDetail.cantidad')}</strong>
                                </TableCell>

                                <TableCell align="right">
                                    <strong>{t('integracion.invoiceDetail.precio_unitario')}</strong>
                                </TableCell>

                                <TableCell align="right">
                                    <strong>{t('integracion.invoiceDetail.subtotal')}</strong>
                                </TableCell>

                                <TableCell align="right">
                                    <strong>{t('integracion.invoiceDetail.iva')}</strong>
                                </TableCell>

                                <TableCell align="right">
                                    <strong>{t('integracion.invoiceDetail.total')}</strong>
                                </TableCell>

                            </TableRow>

                        </TableHead>

                        <TableBody>

                            {Array.isArray(factura.detalles) &&
                                factura.detalles.length > 0 ? (

                                factura.detalles.map((detalle) => {

                                    const codigo =
                                        detalle.id_producto != null
                                            ? `P-${detalle.id_producto}`
                                            : `S-${detalle.id_servicio}`;

                                    return (

                                        <TableRow key={detalle.id_detalle}>

                                            <TableCell>
                                                {codigo}
                                            </TableCell>

                                            <TableCell>
                                                {detalle.nombre}

                                                {detalle.observaciones && (
                                                    <Typography
                                                        variant="caption"
                                                        color="text.secondary"
                                                        sx={{
                                                            display: 'block',
                                                            fontStyle: 'italic'
                                                        }}
                                                    >
                                                        {t('integracion.invoiceDetail.obs')} {detalle.observaciones}
                                                    </Typography>
                                                )}
                                            </TableCell>

                                            <TableCell align="center">
                                                {detalle.cantidad}
                                            </TableCell>

                                            <TableCell align="right">
                                                {formatoColones(
                                                    detalle.precio_unitario
                                                )}
                                            </TableCell>

                                            <TableCell align="right">
                                                {formatoColones(
                                                    detalle.subtotal
                                                )}
                                            </TableCell>

                                            <TableCell align="right">
                                                {formatoColones(
                                                    detalle.impuesto
                                                )}

                                                {detalle.porcentaje_iva != null && (
                                                    <Typography
                                                        variant="caption"
                                                        color="text.secondary"
                                                        sx={{ display: 'block' }}
                                                    >
                                                        {Number(detalle.porcentaje_iva)} %
                                                    </Typography>
                                                )}
                                            </TableCell>

                                            <TableCell align="right">
                                                {formatoColones(
                                                    detalle.total
                                                )}
                                            </TableCell>

                                        </TableRow>

                                    );
                                })

                            ) : (

                                <TableRow>

                                    <TableCell
                                        colSpan={7}
                                        align="center"
                                    >
                                        {t('integracion.invoiceDetail.no_hay_productos_o_servicios_registrados')}
                                    </TableCell>

                                </TableRow>

                            )}

                        </TableBody>

                    </Table>

                </TableContainer>

                {tieneDescuento && (
                    <Typography
                        variant="caption"
                        color="text.secondary"
                        sx={{ display: 'block', mt: 1, textAlign: 'left' }}
                    >
                        {t('dinamico.descuentoIncluido', { percent: porcentajeDescuento })}
                    </Typography>
                )}

                <Grid
                    container
                    spacing={4}
                    sx={{ mt: 1, textAlign: 'left' }}
                >

                    <Grid size={{ xs: 12, md: 7 }}>

                        {!esProforma && (
                            <>
                                <Typography
                                    variant="h6"
                                    sx={{
                                        mb: 1,
                                        color: '#174A5B',
                                        fontWeight: 'bold'
                                    }}
                                >
                                    {t('integracion.invoiceDetail.pago')}
                                </Typography>

                                {estaPagada ? (
                                    <>
                                        <Typography sx={{ mb: 0.5 }}>
                                            <strong>{t('integracion.invoiceDetail.metodo_de_pago')}</strong>{' '}
                                            {t(`metodosPago.${factura.metodo_pago}`, { defaultValue: factura.metodo_pago || t('integracion.invoiceDetail.no_registrado') })}
                                        </Typography>

                                        {factura.metodo_pago === 'Efectivo' && (
                                            <>
                                                <Typography sx={{ mb: 0.5 }}>
                                                    <strong>{t('integracion.invoiceDetail.monto_recibido')}</strong>{' '}
                                                    {formatoColones(factura.monto_recibido)}
                                                </Typography>

                                                <Typography sx={{ mb: 0.5 }}>
                                                    <strong>{t('integracion.invoiceDetail.vuelto')}</strong>{' '}
                                                    {formatoColones(factura.vuelto)}
                                                </Typography>
                                            </>
                                        )}

                                        {factura.referencia_pago && (
                                            <Typography sx={{ mb: 0.5 }}>
                                                <strong>
                                                    {factura.metodo_pago === 'Tarjeta'
                                                        ? t('integracion.invoiceDetail.n_o_de_autorizacion')
                                                        : t('integracion.invoiceDetail.n_o_de_comprobante')}
                                                </strong>{' '}
                                                {factura.referencia_pago}
                                            </Typography>
                                        )}
                                    </>
                                ) : (
                                    <Alert severity="warning">
                                        {t('integracion.invoiceDetail.esta_factura_tiene_el_pago_pendiente')}
                                    </Alert>
                                )}
                            </>
                        )}

                        {factura.observaciones && (
                            <Typography sx={{ mt: 2 }}>
                                <strong>{t('integracion.invoiceDetail.observaciones')}</strong>{' '}
                                {factura.observaciones}
                            </Typography>
                        )}

                    </Grid>

                    <Grid
                        size={{ xs: 12, md: 5 }}
                        sx={{ textAlign: 'right' }}
                    >

                        <Typography sx={{ mb: 1 }}>
                            <strong>{t('integracion.invoiceDetail.subtotalConDosPuntos')}</strong>{' '}
                            {formatoColones(factura.subtotal)}
                        </Typography>

                        {tieneDescuento && (
                            <Typography sx={{ mb: 1, color: 'error.main' }}>
                                <strong>
                                    {t('dinamico.descuentoPorcentaje', { percent: porcentajeDescuento })}
                                </strong>{' '}
                                -{formatoColones(factura.descuento)}
                            </Typography>
                        )}

                        <Typography sx={{ mb: 1 }}>
                            <strong>{t('integracion.invoiceDetail.ivaConDosPuntos')}</strong>{' '}
                            {formatoColones(factura.impuesto)}
                        </Typography>

                        <Divider sx={{ my: 2 }} />

                        <Typography
                            variant="h5"
                            sx={{
                                color: 'success.main',
                                fontWeight: 'bold'
                            }}
                        >
                            {t('integracion.invoiceDetail.totalConDosPuntos')} {formatoColones(factura.total)}
                        </Typography>

                    </Grid>

                </Grid>

            </Paper>

            <Box
                className="no-imprimir"
                sx={{
                    mt: 4,
                    display: 'flex',
                    justifyContent: 'center',
                    flexWrap: 'wrap',
                    gap: 2
                }}
            >

                <Button
                    variant="contained"
                    startIcon={<ArrowBackIcon />}
                    onClick={() => navigate('/facturas')}
                >
                    {t('integracion.invoiceDetail.regresar_a_facturas')}
                </Button>

                <Button
                    variant="outlined"
                    startIcon={<DownloadIcon />}
                    onClick={descargarPdf}
                    disabled={generandoPdf}
                >
                    {generandoPdf ? t('integracion.invoiceDetail.generando_pdf') : t('integracion.invoiceDetail.descargar_pdf')}
                </Button>

                <Button
                    variant="outlined"
                    startIcon={<PrintIcon />}
                    onClick={() => window.print()}
                >
                    {t('integracion.invoiceDetail.imprimir')}
                </Button>

                {puedeFacturar && esProforma && (

                    <Button
                        variant="contained"
                        color="success"
                        onClick={() =>
                            navigate(
                                `/facturas/proforma/${factura.id_factura}`
                            )
                        }
                    >
                        {t('integracion.invoiceDetail.registrar_factura')}
                    </Button>

                )}

                {puedeFacturar && pagoPendiente && (

                    <Button
                        variant="contained"
                        color="success"
                        startIcon={<PaymentsIcon />}
                        onClick={() => setDialogoPago(true)}
                    >
                        {t('integracion.invoiceDetail.registrar_pago')}
                    </Button>

                )}

            </Box>

            <DialogoRegistrarPago
                abierto={dialogoPago}
                factura={factura}
                token={token}
                onCerrar={() => setDialogoPago(false)}
                onPagoRegistrado={pagoRegistrado}
            />

        </Container>
    );
}
