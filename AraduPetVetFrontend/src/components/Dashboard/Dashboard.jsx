import { useEffect, useState } from 'react';
import {
    Alert,
    Avatar,
    Box,
    Button,
    Chip,
    CircularProgress,
    Container,
    Grid,
    Paper,
    Stack,
    Typography
} from '@mui/material';
import PropTypes from 'prop-types';

import EventAvailableIcon from '@mui/icons-material/EventAvailable';
import PendingActionsIcon from '@mui/icons-material/PendingActions';
import PaymentsIcon from '@mui/icons-material/Payments';
import RequestQuoteIcon from '@mui/icons-material/RequestQuote';
import RefreshIcon from '@mui/icons-material/Refresh';
import TodayIcon from '@mui/icons-material/Today';
import Inventory2Icon from '@mui/icons-material/Inventory2';

import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import dayjs from 'dayjs';
import 'dayjs/locale/es';

import DashboardService from '../../services/DashboardService';
import { useAuth } from '../../context/AuthContext';
import { TarjetaIndicador } from './TarjetaIndicador';
import { GraficoBarras } from './GraficoBarras';
import { GraficoColumnas } from './GraficoColumnas';
import { TablaProximasCitas } from './TablaProximasCitas';
import {
    formatoColones,
    formatoUnidades,
    formatoCitas,
    textoSobreColor
} from './DashboardFormatos';

const urlImagen = (ruta) => {
    if (!ruta) return undefined;
    if (/^https?:\/\//i.test(ruta)) return ruta;
    return `${import.meta.env.VITE_BASE_URL}${ruta.replace(/^\/+/, '')}`;
};

const mensajeDeError = (error) => {
    const resultado = error.response?.data?.result;

    if (typeof resultado === 'string') return resultado;
    if (resultado?.mensaje) return resultado.mensaje;

    return 'No se pudo cargar el dashboard. Intente nuevamente.';
};

function Seccion({ titulo, subtitulo, children }) {
    return (
        <Paper variant="outlined" sx={{ p: 2.5, height: '100%', borderRadius: 2 }}>
            <Typography variant="h6" color="primary">
                {titulo}
            </Typography>

            {subtitulo && (
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                    {subtitulo}
                </Typography>
            )}

            {children}
        </Paper>
    );
}

Seccion.propTypes = {
    titulo: PropTypes.string.isRequired,
    subtitulo: PropTypes.string,
    children: PropTypes.node
};

export function Dashboard() {
    const { usuario } = useAuth();
    const esAdministrador = usuario?.rol === 'Administrador';

    const hoy = dayjs().format('YYYY-MM-DD');

    const [fecha, setFecha] = useState(hoy);
    const [datos, setDatos] = useState(null);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState('');
    const [actualizar, setActualizar] = useState(0);

    useEffect(() => {
        let activo = true;

        setCargando(true);
        setError('');

        DashboardService.obtenerResumen(fecha)
            .then((respuesta) => {
                if (!activo) return;
                setDatos(respuesta.data?.result ?? null);
            })
            .catch((errorApi) => {
                if (!activo) return;
                setDatos(null);
                setError(mensajeDeError(errorApi));
            })
            .finally(() => {
                if (activo) setCargando(false);
            });

        return () => {
            activo = false;
        };
    }, [fecha, actualizar]);

    const indicadores = datos?.indicadores ?? {};
    const totalCitasDia = (datos?.citas_por_estado ?? []).reduce(
        (total, estado) => total + estado.total,
        0
    );
    const mesSeleccionado = datos?.ingresos_mensuales?.at(-1)?.nombre_mes ?? '';

    return (
        <Container maxWidth="lg" sx={{ py: 4, textAlign: 'left' }}>

            <Stack
                direction={{ xs: 'column', md: 'row' }}
                spacing={2}
                sx={{ mb: 3, alignItems: { xs: 'stretch', md: 'center' } }}
            >
                <Box sx={{ flex: 1 }}>
                    <Typography variant="h4" color="primary">
                        Dashboard
                    </Typography>

                    <Typography variant="body1" color="text.secondary">
                        {esAdministrador
                            ? 'Resumen general de la clínica'
                            : 'Resumen de sus citas y facturas'}
                        {datos?.fecha_texto && ` · ${datos.fecha_texto}`}
                    </Typography>
                </Box>

                <LocalizationProvider dateAdapter={AdapterDayjs} adapterLocale="es">
                    <DatePicker
                        label="Fecha"
                        format="DD/MM/YYYY"
                        value={dayjs(fecha)}
                        onChange={(nuevaFecha) => {
                            if (nuevaFecha?.isValid()) {
                                setFecha(nuevaFecha.format('YYYY-MM-DD'));
                            }
                        }}
                        slotProps={{
                            textField: {
                                sx: { width: { xs: '100%', md: 190 } }
                            }
                        }}
                    />
                </LocalizationProvider>

                <Button
                    variant="outlined"
                    startIcon={<TodayIcon />}
                    onClick={() => setFecha(hoy)}
                    disabled={fecha === hoy}
                    sx={{ height: 56 }}
                >
                    Hoy
                </Button>

                <Button
                    variant="contained"
                    startIcon={<RefreshIcon />}
                    onClick={() => setActualizar((valor) => valor + 1)}
                    sx={{ height: 56 }}
                >
                    Actualizar
                </Button>
            </Stack>

            {error && (
                <Alert severity="error" sx={{ mb: 3 }}>
                    {error}
                </Alert>
            )}

            {cargando && !datos && (
                <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
                    <CircularProgress />
                </Box>
            )}

            {datos && (
                <Grid container spacing={3} sx={{ opacity: cargando ? 0.6 : 1 }}>

                    <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                        <TarjetaIndicador
                            titulo="Citas del día"
                            valor={indicadores.citas_dia ?? 0}
                            detalle="Sin contar canceladas"
                            icono={<EventAvailableIcon />}
                        />
                    </Grid>

                    <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                        <TarjetaIndicador
                            titulo="Citas por atender"
                            valor={indicadores.citas_por_atender ?? 0}
                            detalle="Pendientes y confirmadas"
                            icono={<PendingActionsIcon />}
                        />
                    </Grid>

                    <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                        <TarjetaIndicador
                            titulo="Ingresos facturados"
                            valor={formatoColones(indicadores.ingresos_mes)}
                            detalle={mesSeleccionado}
                            icono={<PaymentsIcon />}
                        />
                    </Grid>

                    <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                        <TarjetaIndicador
                            titulo="Proformas pendientes"
                            valor={indicadores.proformas_pendientes ?? 0}
                            detalle={`Por facturar: ${formatoColones(indicadores.monto_proformas)}`}
                            icono={<RequestQuoteIcon />}
                        />
                    </Grid>

                    <Grid size={{ xs: 12, md: 6 }}>
                        <Seccion
                            titulo="Reservas por estado"
                            subtitulo={`${datos.fecha_texto} · ${formatoCitas(totalCitasDia)}`}
                        >
                            <GraficoBarras
                                descripcion="Cantidad de reservas por estado en la fecha seleccionada"
                                formatoValor={formatoCitas}
                                datos={datos.citas_por_estado.map((estado) => ({
                                    id: estado.id_estado,
                                    texto: estado.nombre,
                                    valor: estado.total,
                                    etiqueta: (
                                        <Chip
                                            size="small"
                                            label={estado.nombre}
                                            sx={{
                                                bgcolor: estado.color,
                                                color: textoSobreColor(estado.color)
                                            }}
                                        />
                                    )
                                }))}
                            />
                        </Seccion>
                    </Grid>

                    <Grid size={{ xs: 12, md: 6 }}>
                        <Seccion
                            titulo="Productos más pedidos"
                            subtitulo="Los 3 productos con más unidades facturadas"
                        >
                            <GraficoBarras
                                descripcion="Los tres productos con mayor cantidad de pedidos"
                                anchoEtiqueta={230}
                                formatoValor={formatoUnidades}
                                mensajeVacio="Todavía no hay productos facturados."
                                datos={datos.productos_mas_pedidos.map((producto) => ({
                                    id: producto.id_producto,
                                    texto: producto.nombre,
                                    valor: producto.cantidad,
                                    tooltip: `${producto.nombre}: ${formatoUnidades(producto.cantidad)} · ${formatoColones(producto.monto)}`,
                                    etiqueta: (
                                        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                                            <Avatar
                                                variant="rounded"
                                                src={urlImagen(producto.imagen_url)}
                                                alt={producto.nombre}
                                                sx={{ width: 32, height: 32 }}
                                            >
                                                <Inventory2Icon fontSize="small" />
                                            </Avatar>
                                            <Typography variant="body2" noWrap>
                                                {producto.nombre}
                                            </Typography>
                                        </Stack>
                                    )
                                }))}
                            />
                        </Seccion>
                    </Grid>

                    <Grid size={{ xs: 12, md: 7 }}>
                        <Seccion
                            titulo="Ingresos facturados por mes"
                            subtitulo="Últimos 6 meses (facturas en estado Facturado)"
                        >
                            <GraficoColumnas
                                descripcion="Ingresos facturados de los últimos seis meses"
                                formatoValor={formatoColones}
                                datos={datos.ingresos_mensuales.map((mes) => ({
                                    id: mes.mes,
                                    texto: mes.mes_corto,
                                    textoLargo: mes.nombre_mes,
                                    valor: mes.total
                                }))}
                            />
                        </Seccion>
                    </Grid>

                    <Grid size={{ xs: 12, md: 5 }}>
                        <Seccion
                            titulo="Servicios más solicitados"
                            subtitulo="Citas registradas (sin canceladas)"
                        >
                            <GraficoBarras
                                descripcion="Servicios con más citas registradas"
                                anchoEtiqueta={170}
                                formatoValor={formatoCitas}
                                mensajeVacio="Todavía no hay citas registradas."
                                datos={datos.servicios_solicitados.map((servicio) => ({
                                    id: servicio.id_servicio,
                                    texto: servicio.nombre,
                                    valor: servicio.total
                                }))}
                            />
                        </Seccion>
                    </Grid>

                    {esAdministrador && datos.citas_por_veterinario && (
                        <Grid size={{ xs: 12, md: 7 }}>
                            <Seccion
                                titulo="Citas por veterinario"
                                subtitulo={`Mes de ${mesSeleccionado} (sin canceladas)`}
                            >
                                <GraficoBarras
                                    descripcion="Cantidad de citas del mes por veterinario"
                                    anchoEtiqueta={230}
                                    formatoValor={formatoCitas}
                                    mensajeVacio="No hay veterinarios activos."
                                    datos={datos.citas_por_veterinario.map((veterinario) => ({
                                        id: veterinario.id_usuario,
                                        texto: veterinario.nombre,
                                        valor: veterinario.total
                                    }))}
                                />
                            </Seccion>
                        </Grid>
                    )}

                    {esAdministrador && datos.inventario_bajo && (
                        <Grid size={{ xs: 12, md: 5 }}>
                            <Seccion
                                titulo="Inventario bajo"
                                subtitulo={`Productos con ${datos.inventario_minimo} unidades o menos`}
                            >
                                {datos.inventario_bajo.length === 0 ? (
                                    <Typography variant="body2" color="text.secondary" sx={{ py: 3 }}>
                                        Todos los productos tienen inventario suficiente.
                                    </Typography>
                                ) : (
                                    <Stack spacing={1}>
                                        {datos.inventario_bajo.map((producto) => (
                                            <Stack
                                                key={producto.id_producto}
                                                direction="row"
                                                spacing={2}
                                                sx={{
                                                    alignItems: 'center',
                                                    justifyContent: 'space-between',
                                                    py: 0.75,
                                                    px: 1,
                                                    borderRadius: 1,
                                                    '&:hover': { bgcolor: 'action.hover' }
                                                }}
                                            >
                                                <Typography variant="body2" noWrap>
                                                    {producto.nombre}
                                                </Typography>
                                                <Chip
                                                    size="small"
                                                    color={producto.existencias <= 5 ? 'error' : 'warning'}
                                                    label={formatoUnidades(producto.existencias)}
                                                />
                                            </Stack>
                                        ))}
                                    </Stack>
                                )}
                            </Seccion>
                        </Grid>
                    )}

                    <Grid size={{ xs: 12 }}>
                        <Seccion
                            titulo="Próximas citas"
                            subtitulo="Pendientes y confirmadas a partir de este momento"
                        >
                            <TablaProximasCitas
                                citas={datos.proximas_citas}
                                mostrarVeterinario={esAdministrador}
                            />
                        </Seccion>
                    </Grid>

                </Grid>
            )}
        </Container>
    );
}