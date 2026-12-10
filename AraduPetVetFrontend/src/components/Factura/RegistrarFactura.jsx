import i18nConfig from '../../i18n/i18n';
import { useTranslation } from 'react-i18next';
import { traducirMensajeBackend } from '../../i18n/traducirMensajeBackend';
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
    useForm,
    useFieldArray,
    useWatch,
    Controller
} from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import {
    Container,
    Paper,
    Typography,
    Grid,
    TextField,
    MenuItem,
    Button,
    Box,
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableRow,
    TableContainer,
    IconButton,
    Alert,
    Divider,
    CircularProgress,
    ToggleButton,
    ToggleButtonGroup,
    FormHelperText,
    InputAdornment
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import PaymentsIcon from '@mui/icons-material/Payments';
import CreditCardIcon from '@mui/icons-material/CreditCard';
import PhoneIphoneIcon from '@mui/icons-material/PhoneIphone';
import EventNoteIcon from '@mui/icons-material/EventNote';
import FacturaService from '../../services/FacturaService';
import ProductoService from '../../services/ProductoService';
import ServicioService from '../../services/ServiciosService.js';
import { obtenerClientes } from '../../services/UsuarioService';
import { useAuth } from '../../context/AuthContext';
import { facturaSchema } from './FacturaSchema';
import {
    formatoColones,
    calcularLinea,
    calcularTotales,
    calcularVuelto,
    METODOS_PAGO
} from './FacturaCalculos';

const ESTADOS_CITA_FACTURABLES = ['En proceso', 'Completada'];

const ICONOS_PAGO = {
    'Efectivo': <PaymentsIcon sx={{ mr: 1 }} />,
    'Tarjeta': <CreditCardIcon sx={{ mr: 1 }} />,
    'SINPE Móvil': <PhoneIphoneIcon sx={{ mr: 1 }} />
};

const formatoFechaCita = (valor) => {
    if (!valor) return '';
    const [anio, mes, dia] = String(valor).substring(0, 10).split('-');
    return i18nConfig.resolvedLanguage === 'en' ? `${mes}/${dia}/${anio}` : `${dia}/${mes}/${anio}`;
};

const formatoHora = (valor) => {
    if (!valor) return '';
    const [horas, minutos] = String(valor).split(':').map(Number);
    const periodo = horas < 12 ? 'a. m.' : 'p. m.';
    const hora12 = horas % 12 === 0 ? 12 : horas % 12;
    return `${hora12}:${String(minutos).padStart(2, '0')} ${periodo}`;
};

export function RegistrarFactura() {
    const { t, i18n } = useTranslation('billing');

    const navigate = useNavigate();
    const { id } = useParams();
    const { usuario, token } = useAuth();

    const esProforma = Boolean(id);
    const esEncargado = usuario?.rol === 'Encargado';

    const [clientes, setClientes] = useState([]);
    const [veterinarios, setVeterinarios] = useState([]);
    const [productos, setProductos] = useState([]);
    const [servicios, setServicios] = useState([]);
    const [reservacion, setReservacion] = useState(null);

    const [loading, setLoading] = useState(true);
    const [guardando, setGuardando] = useState(false);
    const [error, setError] = useState('');
    const [errorCarga, setErrorCarga] = useState(false);
    const [exito, setExito] = useState('');

    const {
        control,
        handleSubmit,
        setValue,
        reset,
        formState: { errors }
    } = useForm({
        resolver: yupResolver(facturaSchema(t)),
        mode: 'onChange',
        reValidateMode: 'onChange',
        defaultValues: {
            id_cliente: '',
            id_doctor: '',
            detalles: [],
            porcentaje_descuento: 0,
            metodo_pago: '',
            monto_recibido: '',
            referencia_pago: '',
            observaciones: ''
        }
    });

    const { fields, append, remove } = useFieldArray({
        control,
        name: 'detalles'
    });

    const detalles = useWatch({
        control,
        name: 'detalles'
    }) || [];

    const idCliente = useWatch({
        control,
        name: 'id_cliente'
    });

    const porcentajeDescuento = useWatch({
        control,
        name: 'porcentaje_descuento'
    });

    const metodoPago = useWatch({
        control,
        name: 'metodo_pago'
    });

    const montoRecibido = useWatch({
        control,
        name: 'monto_recibido'
    });

    const clienteSeleccionado = clientes.find(
        cliente =>
            Number(cliente.id_usuario) === Number(idCliente)
    );

    const reservacionNoFacturable =
        reservacion !== null &&
        !ESTADOS_CITA_FACTURABLES.includes(reservacion.estado_cita);

    useEffect(() => {

        let activo = true;

        const cargarDatos = async () => {
            try {
                setLoading(true);
                setError('');
                setErrorCarga(false);
                setReservacion(null);

                const [
                    listaClientes,
                    respuestaVeterinarios,
                    respuestaProductos,
                    respuestaServicios
                ] = await Promise.all([
                    obtenerClientes(token),
                    FacturaService.getVeterinarios(token),
                    ProductoService.getProductos(),
                    ServicioService.getServicios()
                ]);

                if (!activo) return;

                const doctores =
                    respuestaVeterinarios.data.result || [];

                const datosProductos =
                    respuestaProductos.data?.result ?? respuestaProductos.data;

                const productosActivos = Array.isArray(datosProductos)
                    ? datosProductos
                    : [];

                const datosServicios = respuestaServicios.data.results;

                const serviciosActivos = (
                    Array.isArray(datosServicios) ? datosServicios : []
                ).filter((servicio) => Number(servicio.estado) === 1);

                setClientes(listaClientes || []);
                setVeterinarios(doctores);
                setProductos(productosActivos);
                setServicios(serviciosActivos);

                if (esProforma) {

                    const respuesta =
                        await FacturaService.getFacturaById(
                            id,
                            token
                        );

                    if (!activo) return;

                    const proforma = respuesta.data;

                    if (proforma.estado !== 'Proforma') {
                        throw new Error(
                            'El registro no es una proforma pendiente'
                        );
                    }

                    if (proforma.id_cita) {
                        setReservacion({
                            id_cita: proforma.id_cita,
                            fecha_cita: proforma.fecha_cita,
                            hora_inicio: proforma.hora_inicio,
                            hora_fin: proforma.hora_fin,
                            mascota: proforma.mascota,
                            servicio: proforma.servicio_cita,
                            veterinario: proforma.doctor,
                            estado_cita: proforma.estado_cita
                        });
                    }

                    reset({
                        id_cliente: Number(proforma.id_cliente),
                        id_doctor: Number(proforma.id_doctor),
                        detalles: (proforma.detalles || []).map(
                            detalle => ({
                                tipo: detalle.tipo,
                                id: Number(
                                    detalle.id_producto ??
                                    detalle.id_servicio
                                ),
                                cantidad: Number(detalle.cantidad),
                                observaciones: detalle.observaciones || ''
                            })
                        ),
                        porcentaje_descuento: 0,
                        metodo_pago: '',
                        monto_recibido: '',
                        referencia_pago: '',
                        observaciones: ''
                    });

                } else {

                    let doctorAsignado = '';

                    if (esEncargado) {

                        if (doctores.length === 0) {
                            throw new Error(
                                t('integracion.invoiceForm.sin_veterinario')
                            );
                        }

                        doctorAsignado = Math.min(
                            ...doctores.map(
                                doctor => Number(doctor.id_doctor)
                            )
                        );
                    }

                    reset({
                        id_cliente: '',
                        id_doctor: doctorAsignado,
                        detalles: [],
                        porcentaje_descuento: 0,
                        metodo_pago: '',
                        monto_recibido: '',
                        referencia_pago: '',
                        observaciones: ''
                    });
                }

            } catch (error) {

                if (!activo) return;

                setError(
                    traducirMensajeBackend(error.response?.data?.result || error.message, i18n.language) ||
                    t('registrarFactura.noSePudieronCargarLosDatos')
                );

                setErrorCarga(true);

            } finally {
                if (activo) setLoading(false);
            }
        };

        cargarDatos();

        return () => {
            activo = false;
        };

    }, [id, token, esEncargado, esProforma, reset]);

    const totales = calcularTotales(
        detalles,
        productos,
        servicios,
        porcentajeDescuento
    );

    const pagoEfectivo = calcularVuelto(
        totales.total,
        montoRecibido
    );

    const agregarLinea = () => {
        append({
            tipo: 'Producto',
            id: '',
            cantidad: 1,
            observaciones: ''
        });
    };

    const registrarFactura = async (datos) => {

        if (
            datos.metodo_pago === 'Efectivo' &&
            Number(datos.monto_recibido) < totales.total
        ) {
            setError(
                t('dinamico.elMontoNoCubre', { amount: formatoColones(pagoEfectivo.faltante) })
            );
            return;
        }

        const datosFactura = {
            ...datos,
            porcentaje_descuento: datos.porcentaje_descuento || 0,
            monto_recibido: datos.metodo_pago === 'Efectivo'
                ? datos.monto_recibido
                : null,
            referencia_pago: datos.metodo_pago === 'Efectivo'
                ? null
                : datos.referencia_pago || null,
            observaciones: datos.observaciones || null,
            detalles: datos.detalles.map(detalle => ({
                ...detalle,
                observaciones: detalle.observaciones || null
            }))
        };

        try {
            setGuardando(true);
            setError('');

            const respuesta = esProforma
                ? await FacturaService.facturarProforma(
                    id,
                    datosFactura,
                    token
                )
                : await FacturaService.crearFactura(
                    datosFactura,
                    token
                );

            const resultado = respuesta.data.result;

            setExito(t('integracion.invoiceForm.factura_registrada_correctamente'));

            navigate(
                `/facturas/${resultado.id_factura}`,
                {
                    state: {
                        mensaje: t('integracion.invoiceForm.factura_registrada_correctamente')
                    }
                }
            );

        } catch (error) {

            setError(
                traducirMensajeBackend(error.response?.data?.result, i18n.language) ||
                t('registrarFactura.noSePudoRegistrarLaFactura')
            );

        } finally {
            setGuardando(false);
        }
    };

    if (loading) {
        return (
            <Box sx={{
                display: 'flex',
                justifyContent: 'center',
                mt: 8
            }}>
                <CircularProgress />
            </Box>
        );
    }

    if (errorCarga) {
        return (
            <Container sx={{ mt: 5 }}>
                <Alert severity="error">{error}</Alert>

                <Button
                    sx={{ mt: 3 }}
                    onClick={() => navigate('/facturas')}
                >
                    {t('integracion.invoiceForm.regresar')}
                </Button>
            </Container>
        );
    }

    return (
        <Container maxWidth="xl" sx={{ mt: 5, mb: 6, textAlign: 'left' }}>

            <Paper
                elevation={3}
                sx={{ p: 4, borderRadius: 3 }}
            >

                <Typography
                    variant="h4"
                    sx={{
                        color: '#174A5B',
                        fontWeight: 'bold',
                        mb: 3
                    }}
                >
                    {esProforma
                        ? `Facturar proforma N.º ${id}`
                        : t('integracion.invoiceForm.registrar_factura')}
                </Typography>

                {error && (
                    <Alert severity="error" sx={{ mb: 3 }}>
                        {error}
                    </Alert>
                )}

                {exito && (
                    <Alert severity="success" sx={{ mb: 3 }}>
                        {exito}
                    </Alert>
                )}

                {reservacion && (
                    <Paper
                        variant="outlined"
                        sx={{
                            p: 2,
                            mb: 3,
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
                            {t('integracion.invoiceForm.reservacion_n_o')} {reservacion.id_cita}
                        </Typography>

                        <Grid container spacing={1}>
                            <Grid size={{ xs: 12, md: 4 }}>
                                <Typography>
                                    <strong>{t('integracion.invoiceForm.fecha_de_atencion')}</strong>{' '}
                                    {formatoFechaCita(reservacion.fecha_cita)}
                                </Typography>
                            </Grid>
                            <Grid size={{ xs: 12, md: 4 }}>
                                <Typography>
                                    <strong>{t('integracion.invoiceForm.horario')}</strong>{' '}
                                    {formatoHora(reservacion.hora_inicio)}
                                    {' – '}
                                    {formatoHora(reservacion.hora_fin)}
                                </Typography>
                            </Grid>
                            <Grid size={{ xs: 12, md: 4 }}>
                                <Typography>
                                    <strong>{t('integracion.invoiceForm.estado')}</strong>{' '}
                                    {t(`estados.${reservacion.estado_cita}`, { defaultValue: reservacion.estado_cita })}
                                </Typography>
                            </Grid>
                            <Grid size={{ xs: 12, md: 4 }}>
                                <Typography>
                                    <strong>{t('integracion.invoiceForm.mascota')}</strong>{' '}
                                    {reservacion.mascota}
                                </Typography>
                            </Grid>
                            <Grid size={{ xs: 12, md: 4 }}>
                                <Typography>
                                    <strong>{t('integracion.invoiceForm.servicioConDosPuntos')}</strong>{' '}
                                    {reservacion.servicio}
                                </Typography>
                            </Grid>
                            <Grid size={{ xs: 12, md: 4 }}>
                                <Typography>
                                    <strong>{t('integracion.invoiceForm.veterinarioConDosPuntos')}</strong>{' '}
                                    {reservacion.veterinario}
                                </Typography>
                            </Grid>
                        </Grid>
                    </Paper>
                )}

                {reservacionNoFacturable && (
                    <Alert severity="warning" sx={{ mb: 3 }}>
                        {t('dinamico.reservacionNoFacturable', { state: t(`estados.${reservacion.estado_cita}`, { defaultValue: reservacion.estado_cita }) })}
                    </Alert>
                )}

                <Box
                    component="form"
                    noValidate
                    onSubmit={handleSubmit(registrarFactura)}
                >

                    <Grid container spacing={3}>

                        <Grid size={{ xs: 12, md: 6 }}>
                            <TextField
                                fullWidth
                                label={t('integracion.invoiceForm.fecha_de_facturacion')}
                                value={new Date().toLocaleDateString(
                                    i18n.language?.startsWith('en') ? 'en-CR' : 'es-CR'
                                )}
                                disabled
                            />
                        </Grid>

                        <Grid size={{ xs: 12, md: 6 }}>
                            <TextField
                                fullWidth
                                label={t('integracion.invoiceForm.encargado')}
                                value={usuario?.nombre || ''}
                                disabled
                            />
                        </Grid>

                        <Grid size={{ xs: 12, md: 6 }}>

                            <Controller
                                name="id_doctor"
                                control={control}
                                render={({ field }) => (
                                    <TextField
                                        {...field}
                                        select
                                        fullWidth
                                        label={t('integracion.invoiceForm.veterinario')}
                                        disabled={
                                            esEncargado ||
                                            esProforma ||
                                            guardando
                                        }
                                        error={Boolean(
                                            errors.id_doctor
                                        )}
                                        helperText={
                                            errors.id_doctor?.message
                                        }
                                    >

                                        {veterinarios.map(doctor => (
                                            <MenuItem
                                                key={doctor.id_doctor}
                                                value={Number(
                                                    doctor.id_doctor
                                                )}
                                            >
                                                {doctor.nombre}
                                                {' - '}
                                                {doctor.especialidad}
                                            </MenuItem>
                                        ))}

                                    </TextField>
                                )}
                            />

                        </Grid>

                        <Grid size={{ xs: 12, md: 6 }}>

                            <Controller
                                name="id_cliente"
                                control={control}
                                render={({ field }) => (
                                    <TextField
                                        {...field}
                                        select
                                        fullWidth
                                        label={t('integracion.invoiceForm.cliente')}
                                        disabled={
                                            esProforma || guardando
                                        }
                                        error={Boolean(
                                            errors.id_cliente
                                        )}
                                        helperText={
                                            errors.id_cliente?.message
                                        }
                                    >

                                        {clientes.map(cliente => (
                                            <MenuItem
                                                key={cliente.id_usuario}
                                                value={Number(
                                                    cliente.id_usuario
                                                )}
                                            >
                                                {cliente.nombre}
                                            </MenuItem>
                                        ))}

                                    </TextField>
                                )}
                            />

                        </Grid>

                        {clienteSeleccionado && (
                            <Grid size={12}>
                                <Paper
                                    variant="outlined"
                                    sx={{
                                        p: 2,
                                        backgroundColor: '#F5FAFC'
                                    }}
                                >
                                    <Typography sx={{ fontWeight: 'bold' }}>
                                        {t('integracion.invoiceForm.informacion_del_cliente')}
                                    </Typography>

                                    <Typography>
                                        {t('integracion.invoiceForm.nombre')} {clienteSeleccionado.nombre}
                                    </Typography>

                                    <Typography>
                                        {t('integracion.invoiceForm.correo')} {clienteSeleccionado.correo}
                                    </Typography>
                                </Paper>
                            </Grid>
                        )}

                    </Grid>

                    <Divider sx={{ my: 4 }} />

                    <Typography
                        variant="h6"
                        sx={{
                            color: '#174A5B',
                            fontWeight: 'bold',
                            mb: 2
                        }}
                    >
                        {t('integracion.invoiceForm.productos_y_servicios')}
                    </Typography>

                    <TableContainer>
                        <Table
                            size="small"
                            sx={{
                                minWidth: 860,
                                '& th, & td': { px: 1 }
                            }}
                        >

                            <TableHead
                                sx={{ backgroundColor: '#81D4FA' }}
                            >
                                <TableRow>
                                    <TableCell>{t('integracion.invoiceForm.tipo')}</TableCell>
                                    <TableCell>{t('integracion.invoiceForm.descripcion')}</TableCell>
                                    <TableCell>{t('integracion.invoiceForm.cantidad')}</TableCell>
                                    <TableCell>{t('integracion.invoiceForm.precio_unitario')}</TableCell>
                                    <TableCell>{t('integracion.invoiceForm.subtotal')}</TableCell>
                                    <TableCell>{t('integracion.invoiceForm.iva')}</TableCell>
                                    <TableCell>{t('integracion.invoiceForm.total')}</TableCell>
                                    <TableCell align="center">{t('integracion.invoiceForm.eliminar')}</TableCell>
                                </TableRow>
                            </TableHead>

                            <TableBody>

                                {fields.map((fila, index) => {

                                    const detalle =
                                        detalles[index] || {};

                                    const elementos =
                                        detalle.tipo === 'Producto'
                                            ? productos
                                            : servicios;

                                    const calculo = calcularLinea(
                                        detalle,
                                        productos,
                                        servicios,
                                        porcentajeDescuento
                                    );

                                    return (
                                        <TableRow key={fila.id}>

                                            <TableCell>
                                                <Controller
                                                    name={`detalles.${index}.tipo`}
                                                    control={control}
                                                    render={({ field }) => (
                                                        <TextField
                                                            {...field}
                                                            select
                                                            size="small"
                                                            disabled={guardando}
                                                            sx={{ width: 128 }}
                                                            onChange={event => {
                                                                field.onChange(
                                                                    event.target.value
                                                                );

                                                                setValue(
                                                                    `detalles.${index}.id`,
                                                                    '',
                                                                    {
                                                                        shouldValidate: true
                                                                    }
                                                                );
                                                            }}
                                                        >
                                                            <MenuItem value="Producto">
                                                                {t('integracion.invoiceForm.producto')}
                                                            </MenuItem>

                                                            <MenuItem value="Servicio">
                                                                {t('integracion.invoiceForm.servicio')}
                                                            </MenuItem>
                                                        </TextField>
                                                    )}
                                                />
                                            </TableCell>

                                            <TableCell>
                                                <Controller
                                                    name={`detalles.${index}.id`}
                                                    control={control}
                                                    render={({ field }) => (
                                                        <TextField
                                                            {...field}
                                                            select
                                                            size="small"
                                                            disabled={guardando}
                                                            sx={{ width: 215 }}
                                                            slotProps={{
                                                                select: {
                                                                    renderValue: (valor) => {
                                                                        const elegido = elementos.find(
                                                                            elemento => Number(
                                                                                elemento.id_producto ??
                                                                                elemento.id_servicio
                                                                            ) === Number(valor)
                                                                        );
                                                                        return elegido?.nombre ?? '';
                                                                    }
                                                                }
                                                            }}
                                                            error={Boolean(
                                                                errors.detalles?.[index]?.id
                                                            )}
                                                            helperText={
                                                                errors.detalles?.[index]?.id?.message
                                                            }
                                                        >
                                                            {elementos.map(elemento => {

                                                                const esProducto =
                                                                    elemento.id_producto !== undefined;

                                                                const idElemento =
                                                                    elemento.id_producto ??
                                                                    elemento.id_servicio;

                                                                const existencias =
                                                                    Number(elemento.stock) || 0;

                                                                return (
                                                                    <MenuItem
                                                                        key={idElemento}
                                                                        value={Number(idElemento)}
                                                                        disabled={
                                                                            esProducto &&
                                                                            existencias === 0
                                                                        }
                                                                    >
                                                                        {elemento.nombre}
                                                                        {esProducto &&
                                                                            ` (Disponibles: ${existencias})`}
                                                                    </MenuItem>
                                                                );
                                                            })}
                                                        </TextField>
                                                    )}
                                                />
                                                <Controller
                                                    name={`detalles.${index}.observaciones`}
                                                    control={control}
                                                    render={({ field }) => (
                                                        <TextField
                                                            {...field}
                                                            value={field.value ?? ''}
                                                            size="small"
                                                            placeholder={t('integracion.invoiceForm.observaciones_opcional')}
                                                            disabled={guardando}
                                                            sx={{ mt: 1, width: 215 }}
                                                            slotProps={{
                                                                htmlInput: {
                                                                    maxLength: 150
                                                                }
                                                            }}
                                                            error={Boolean(
                                                                errors.detalles?.[index]?.observaciones
                                                            )}
                                                            helperText={
                                                                errors.detalles?.[index]?.observaciones?.message
                                                            }
                                                        />
                                                    )}
                                                />
                                            </TableCell>

                                            <TableCell>
                                                <Controller
                                                    name={`detalles.${index}.cantidad`}
                                                    control={control}
                                                    render={({ field }) => (
                                                        <TextField
                                                            {...field}
                                                            type="number"
                                                            size="small"
                                                            disabled={guardando}
                                                            sx={{ width: 75 }}
                                                            slotProps={{
                                                                htmlInput: {
                                                                    min: 0,
                                                                    step: 1
                                                                }
                                                            }}
                                                            error={Boolean(
                                                                errors.detalles?.[index]?.cantidad
                                                            )}
                                                            helperText={
                                                                errors.detalles?.[index]?.cantidad?.message
                                                            }
                                                            onChange={event => {

                                                                const valor =
                                                                    event.target.value;

                                                                if (
                                                                    valor !== '' &&
                                                                    Number(valor) === 0
                                                                ) {
                                                                    remove(index);
                                                                } else {
                                                                    field.onChange(valor);
                                                                }
                                                            }}
                                                        />
                                                    )}
                                                />
                                            </TableCell>

                                            <TableCell>
                                                {formatoColones(calculo.precio)}
                                            </TableCell>

                                            <TableCell>
                                                {formatoColones(calculo.subtotal)}
                                            </TableCell>

                                            <TableCell>
                                                {formatoColones(calculo.impuesto)}
                                                <Typography
                                                    variant="caption"
                                                    color="text.secondary"
                                                    sx={{ display: 'block' }}
                                                >
                                                    {calculo.porcentajeIVA} %
                                                </Typography>
                                            </TableCell>

                                            <TableCell>
                                                {formatoColones(calculo.total)}
                                            </TableCell>

                                            <TableCell>
                                                <IconButton
                                                    color="error"
                                                    disabled={guardando}
                                                    onClick={() => remove(index)}
                                                    aria-label={t('integracion.invoiceForm.eliminar_linea')}
                                                >
                                                    <DeleteIcon />
                                                </IconButton>
                                            </TableCell>

                                        </TableRow>
                                    );
                                })}

                            </TableBody>
                        </Table>
                    </TableContainer>

                    {fields.length === 0 && (
                        <Alert severity="info" sx={{ mt: 2 }}>
                            {t('integracion.invoiceForm.agregue_productos_o_servicios_a_la_factura')}
                        </Alert>
                    )}

                    {errors.detalles?.message && (
                        <Alert severity="error" sx={{ mt: 2 }}>
                            {errors.detalles.message}
                        </Alert>
                    )}

                    <Button
                        variant="outlined"
                        color="success"
                        startIcon={<AddIcon />}
                        onClick={agregarLinea}
                        disabled={guardando}
                        sx={{ mt: 3 }}
                    >
                        {t('integracion.invoiceForm.agregar_linea')}
                    </Button>

                    <Divider sx={{ my: 4 }} />

                    <Grid container spacing={4}>

                        <Grid size={{ xs: 12, md: 7 }}>

                            <Typography
                                variant="h6"
                                sx={{
                                    color: '#174A5B',
                                    fontWeight: 'bold',
                                    mb: 2
                                }}
                            >
                                {t('integracion.invoiceForm.pago')}
                            </Typography>

                            <Controller
                                name="metodo_pago"
                                control={control}
                                render={({ field }) => (
                                    <ToggleButtonGroup
                                        exclusive
                                        color="success"
                                        value={field.value}
                                        disabled={guardando}
                                        onChange={(event, valor) => {
                                            if (valor !== null) {
                                                field.onChange(valor);
                                            }
                                        }}
                                        aria-label={t('integracion.invoiceForm.metodo_de_pago')}
                                        sx={{ flexWrap: 'wrap' }}
                                    >
                                        {METODOS_PAGO.map(metodo => (
                                            <ToggleButton
                                                key={metodo}
                                                value={metodo}
                                                sx={{ px: 3 }}
                                            >
                                                {ICONOS_PAGO[metodo]}
                                                {t(`metodosPago.${metodo}`, { defaultValue: metodo })}
                                            </ToggleButton>
                                        ))}
                                    </ToggleButtonGroup>
                                )}
                            />

                            {errors.metodo_pago && (
                                <FormHelperText error>
                                    {errors.metodo_pago.message}
                                </FormHelperText>
                            )}

                            <Grid container spacing={2} sx={{ mt: 1 }}>

                                {metodoPago === 'Efectivo' && (
                                    <>
                                        <Grid size={{ xs: 12, sm: 6 }}>
                                            <Controller
                                                name="monto_recibido"
                                                control={control}
                                                render={({ field }) => (
                                                    <TextField
                                                        {...field}
                                                        value={field.value ?? ''}
                                                        fullWidth
                                                        type="number"
                                                        label={t('integracion.invoiceForm.monto_recibido')}
                                                        disabled={guardando}
                                                        slotProps={{
                                                            htmlInput: {
                                                                min: 0,
                                                                step: 100
                                                            },
                                                            input: {
                                                                startAdornment: (
                                                                    <InputAdornment position="start">
                                                                        ₡
                                                                    </InputAdornment>
                                                                )
                                                            }
                                                        }}
                                                        error={Boolean(
                                                            errors.monto_recibido
                                                        )}
                                                        helperText={
                                                            errors.monto_recibido?.message
                                                        }
                                                    />
                                                )}
                                            />
                                        </Grid>

                                        <Grid size={{ xs: 12, sm: 6 }}>
                                            {montoRecibido !== '' &&
                                                montoRecibido !== null &&
                                                (pagoEfectivo.faltante > 0 ? (
                                                    <Alert severity="warning">
                                                        {t('integracion.invoiceForm.faltan')}{' '}
                                                        <strong>
                                                            {formatoColones(pagoEfectivo.faltante)}
                                                        </strong>
                                                    </Alert>
                                                ) : (
                                                    <Alert severity="success">
                                                        {t('integracion.invoiceForm.vuelto')}{' '}
                                                        <strong>
                                                            {formatoColones(pagoEfectivo.vuelto)}
                                                        </strong>
                                                    </Alert>
                                                ))}
                                        </Grid>
                                    </>
                                )}

                                {(metodoPago === 'Tarjeta' ||
                                    metodoPago === 'SINPE Móvil') && (
                                        <Grid size={{ xs: 12, sm: 6 }}>
                                            <Controller
                                                name="referencia_pago"
                                                control={control}
                                                render={({ field }) => (
                                                    <TextField
                                                        {...field}
                                                        value={field.value ?? ''}
                                                        fullWidth
                                                        label={
                                                            metodoPago === 'Tarjeta'
                                                                ? t('integracion.invoiceForm.n_o_de_autorizacion_opcional')
                                                                : t('integracion.invoiceForm.n_o_de_comprobante_sinpe_opcional')
                                                        }
                                                        disabled={guardando}
                                                        slotProps={{
                                                            htmlInput: {
                                                                maxLength: 50
                                                            }
                                                        }}
                                                        error={Boolean(
                                                            errors.referencia_pago
                                                        )}
                                                        helperText={
                                                            errors.referencia_pago?.message ||
                                                            t('dinamico.seCobraMontoExacto', { amount: formatoColones(totales.total) })
                                                        }
                                                    />
                                                )}
                                            />
                                        </Grid>
                                    )}

                                <Grid size={12}>
                                    <Controller
                                        name="observaciones"
                                        control={control}
                                        render={({ field }) => (
                                            <TextField
                                                {...field}
                                                value={field.value ?? ''}
                                                fullWidth
                                                multiline
                                                minRows={2}
                                                label={t('integracion.invoiceForm.observaciones_de_la_factura_opcional')}
                                                disabled={guardando}
                                                slotProps={{
                                                    htmlInput: {
                                                        maxLength: 255
                                                    }
                                                }}
                                                error={Boolean(
                                                    errors.observaciones
                                                )}
                                                helperText={
                                                    errors.observaciones?.message
                                                }
                                            />
                                        )}
                                    />
                                </Grid>

                            </Grid>
                        </Grid>

                        <Grid size={{ xs: 12, md: 5 }}>

                            <Controller
                                name="porcentaje_descuento"
                                control={control}
                                render={({ field }) => (
                                    <TextField
                                        {...field}
                                        value={field.value ?? ''}
                                        fullWidth
                                        type="number"
                                        label={t('integracion.invoiceForm.descuento')}
                                        disabled={guardando}
                                        slotProps={{
                                            htmlInput: {
                                                min: 0,
                                                max: 100,
                                                step: 1
                                            },
                                            input: {
                                                endAdornment: (
                                                    <InputAdornment position="end">
                                                        %
                                                    </InputAdornment>
                                                )
                                            }
                                        }}
                                        error={Boolean(
                                            errors.porcentaje_descuento
                                        )}
                                        helperText={
                                            errors.porcentaje_descuento?.message ||
                                            'Se aplica antes del IVA'
                                        }
                                    />
                                )}
                            />

                            <Box sx={{ mt: 3, textAlign: 'right' }}>

                                <Typography>
                                    {t('integracion.invoiceForm.subtotalConDosPuntos')} {formatoColones(totales.subtotal)}
                                </Typography>

                                {totales.descuento > 0 && (
                                    <Typography color="error.main">
                                        {t('dinamico.descuentoPorcentaje', { percent: Number(porcentajeDescuento) })}{' '}
                                        -{formatoColones(totales.descuento)}
                                    </Typography>
                                )}

                                <Typography>
                                    {t('integracion.invoiceForm.ivaConDosPuntos')} {formatoColones(totales.impuesto)}
                                </Typography>

                                <Divider sx={{ my: 2 }} />

                                <Typography
                                    variant="h5"
                                    color="success.main"
                                    sx={{ fontWeight: 'bold' }}
                                >
                                    {t('integracion.invoiceForm.totalConDosPuntos')} {formatoColones(totales.total)}
                                </Typography>

                            </Box>
                        </Grid>
                    </Grid>

                    <Box sx={{
                        display: 'flex',
                        justifyContent: 'flex-end',
                        gap: 2,
                        mt: 4
                    }}>

                        <Button
                            variant="outlined"
                            disabled={guardando}
                            onClick={() => navigate('/facturas')}
                        >
                            {t('integracion.invoiceForm.cancelar')}
                        </Button>

                        <Button
                            type="submit"
                            variant="contained"
                            color="success"
                            disabled={
                                guardando ||
                                Boolean(exito) ||
                                reservacionNoFacturable
                            }
                        >
                            {guardando
                                ? t('integracion.invoiceForm.registrando')
                                : t('integracion.invoiceForm.registrar_factura')}
                        </Button>

                    </Box>

                </Box>
            </Paper>
        </Container>
    );
}