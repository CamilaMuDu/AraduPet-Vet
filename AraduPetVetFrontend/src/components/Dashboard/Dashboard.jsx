import { useTranslation } from 'react-i18next';
import i18n from '../../i18n/i18n';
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
import 'dayjs/locale/en';
import { traducirMensajeBackend } from '../../i18n/traducirMensajeBackend';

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

    if (typeof resultado === 'string') return traducirMensajeBackend(resultado, i18n.language);
    if (resultado?.mensaje) return traducirMensajeBackend(resultado.mensaje, i18n.language);

    return i18n.t('dashboard:integracion.main.no_se_pudo_cargar_el_dashboard_intente_nuevamente');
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
    const { t, i18n: reactI18n } = useTranslation('dashboard');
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
    const idiomaFecha = reactI18n.resolvedLanguage === 'en' ? 'en' : 'es';
    const ultimoMes = datos?.ingresos_mensuales?.at(-1)?.mes;
    const mesSeleccionado = ultimoMes ? dayjs(`${ultimoMes}-01`).locale(idiomaFecha).format('MMMM YYYY') : '';

    return (
        <Container maxWidth="lg" sx={{ py: 4, textAlign: 'left' }}>

            <Stack
                direction={{ xs: 'column', md: 'row' }}
                spacing={2}
                sx={{ mb: 3, alignItems: { xs: 'stretch', md: 'center' } }}
            >
                <Box sx={{ flex: 1 }}>
                    <Typography variant="h4" color="primary">
                        {t('dashboard:integracion.main.dashboard')}
                    </Typography>

                    <Typography variant="body1" color="text.secondary">
                        {esAdministrador
                            ? t('dashboard:integracion.main.resumen_general_de_la_clinica')
                            : t('dashboard:integracion.main.resumen_de_sus_citas_y_facturas')}
                        {datos?.fecha_texto && ` · ${dayjs(fecha).locale(idiomaFecha).format(idiomaFecha === 'en' ? 'MMMM D, YYYY' : 'D [de] MMMM [de] YYYY')}`}
                    </Typography>
                </Box>

                <LocalizationProvider dateAdapter={AdapterDayjs} adapterLocale={idiomaFecha}>
                    <DatePicker
                        label={t('dashboard:integracion.main.fecha')}
                        format={idiomaFecha === 'en' ? 'MM/DD/YYYY' : 'DD/MM/YYYY'}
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
                    {t('dashboard:integracion.main.hoy')}
                </Button>

                <Button
                    variant="contained"
                    startIcon={<RefreshIcon />}
                    onClick={() => setActualizar((valor) => valor + 1)}
                    sx={{ height: 56 }}
                >
                    {t('dashboard:integracion.main.actualizar')}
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
                            titulo={t('dashboard:integracion.main.citas_del_dia')}
                            valor={indicadores.citas_dia ?? 0}
                            detalle={t('dashboard:integracion.main.sin_contar_canceladas')}
                            icono={<EventAvailableIcon />}
                        />
                    </Grid>

                    <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                        <TarjetaIndicador
                            titulo={t('dashboard:integracion.main.citas_por_atender')}
                            valor={indicadores.citas_por_atender ?? 0}
                            detalle={t('dashboard:integracion.main.pendientes_y_confirmadas')}
                            icono={<PendingActionsIcon />}
                        />
                    </Grid>

                    <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                        <TarjetaIndicador
                            titulo={t('dashboard:integracion.main.ingresos_facturados')}
                            valor={formatoColones(indicadores.ingresos_mes)}
                            detalle={mesSeleccionado}
                            icono={<PaymentsIcon />}
                        />
                    </Grid>

                    <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                        <TarjetaIndicador
                            titulo={t('dashboard:integracion.main.proformas_pendientes')}
                            valor={indicadores.proformas_pendientes ?? 0}
                            detalle={t('dinamico.porFacturar', { amount: formatoColones(indicadores.monto_proformas) })}
                            icono={<RequestQuoteIcon />}
                        />
                    </Grid>

                    <Grid size={{ xs: 12, md: 6 }}>
                        <Seccion
                            titulo={t('dashboard:integracion.main.reservas_por_estado')}
                            subtitulo={`${dayjs(fecha).locale(idiomaFecha).format('D MMMM YYYY')} · ${formatoCitas(totalCitasDia)}`}
                        >
                            <GraficoBarras
                                descripcion={t('dashboard:integracion.main.cantidad_de_reservas_por_estado_en_la_fecha_seleccionada')}
                                formatoValor={formatoCitas}
                                datos={datos.citas_por_estado.map((estado) => ({
                                    id: estado.id_estado,
                                    texto: t(`estados.${estado.nombre}`, { defaultValue: estado.nombre }),
                                    valor: estado.total,
                                    etiqueta: (
                                        <Chip
                                            size="small"
                                            label={t(`estados.${estado.nombre}`, { defaultValue: estado.nombre })}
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
                            titulo={t('dashboard:integracion.main.productos_mas_pedidos')}
                            subtitulo={t('dashboard:integracion.main.los_3_productos_con_mas_unidades_facturadas')}
                        >
                            <GraficoBarras
                                descripcion={t('dashboard:integracion.main.los_tres_productos_con_mayor_cantidad_de_pedidos')}
                                anchoEtiqueta={230}
                                formatoValor={formatoUnidades}
                                mensajeVacio={t('dashboard:integracion.main.todavia_no_hay_productos_facturados')}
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
                            titulo={t('dashboard:integracion.main.ingresos_facturados_por_mes')}
                            subtitulo={t('dashboard:integracion.main.ultimos_6_meses_facturas_en_estado_facturado')}
                        >
                            <GraficoColumnas
                                descripcion={t('dashboard:integracion.main.ingresos_facturados_de_los_ultimos_seis_meses')}
                                formatoValor={formatoColones}
                                datos={datos.ingresos_mensuales.map((mes) => ({
                                    id: mes.mes,
                                    texto: dayjs(`${mes.mes}-01`).locale(idiomaFecha).format('MMM'),
                                    textoLargo: dayjs(`${mes.mes}-01`).locale(idiomaFecha).format('MMMM YYYY'),
                                    valor: mes.total
                                }))}
                            />
                        </Seccion>
                    </Grid>

                    <Grid size={{ xs: 12, md: 5 }}>
                        <Seccion
                            titulo={t('dashboard:integracion.main.servicios_mas_solicitados')}
                            subtitulo={t('dashboard:integracion.main.citas_registradas_sin_canceladas')}
                        >
                            <GraficoBarras
                                descripcion={t('dashboard:integracion.main.servicios_con_mas_citas_registradas')}
                                anchoEtiqueta={170}
                                formatoValor={formatoCitas}
                                mensajeVacio={t('dashboard:integracion.main.todavia_no_hay_citas_registradas')}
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
                                titulo={t('dashboard:integracion.main.citas_por_veterinario')}
                                subtitulo={t('dinamico.mesDe', { month: mesSeleccionado })}
                            >
                                <GraficoBarras
                                    descripcion={t('dashboard:integracion.main.cantidad_de_citas_del_mes_por_veterinario')}
                                    anchoEtiqueta={230}
                                    formatoValor={formatoCitas}
                                    mensajeVacio={t('dashboard:integracion.main.no_hay_veterinarios_activos')}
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
                                titulo={t('dashboard:integracion.main.inventario_bajo')}
                                subtitulo={t('dinamico.productosInventario', { count: datos.inventario_minimo })}
                            >
                                {datos.inventario_bajo.length === 0 ? (
                                    <Typography variant="body2" color="text.secondary" sx={{ py: 3 }}>
                                        {t('dashboard:integracion.main.todos_los_productos_tienen_inventario_suficiente')}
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
                            titulo={t('dashboard:integracion.main.proximas_citas')}
                            subtitulo={t('dashboard:integracion.main.pendientes_y_confirmadas_a_partir_de_este_momento')}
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