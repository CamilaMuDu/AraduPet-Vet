import 'dayjs/locale/es';
import { traducirMensajeBackend } from '../../i18n/traducirMensajeBackend';
import { useTranslation } from 'react-i18next';
import 'dayjs/locale/en';
import React, { useEffect, useState } from 'react';
import {
    Box, Typography, Button, Alert, CircularProgress,
    FormControl, InputLabel, Select, MenuItem,
    Table, TableHead, TableBody, TableRow, TableCell,
    TableContainer, Paper, IconButton, Card, CardContent,
    TextField, Stack, Tabs, Tab
} from '@mui/material';

import AddIcon from '@mui/icons-material/Add';
import VisibilityIcon from '@mui/icons-material/Visibility';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import SaveIcon from '@mui/icons-material/Save';
import CancelIcon from '@mui/icons-material/Cancel';

import { useNavigate, useLocation } from 'react-router-dom';

import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';

import dayjs from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat';
import * as yup from 'yup';

import HorarioService from '../../services/HorarioService';
import DoctorService from '../../services/DoctorService';
import ExcepcionesHorarioService from '../../services/ExcepcionesHorarioService';

dayjs.extend(customParseFormat);

const DIAS_SEMANA = [
    'Lunes', 'Martes', 'Miércoles', 'Jueves',
    'Viernes', 'Sábado', 'Domingo'
];

const extraerLista = (data, propiedad) => {
    const resultado = data?.results ?? data?.result ?? data;

    if (Array.isArray(resultado)) return resultado;

    if (Array.isArray(resultado?.[propiedad])) {
        return resultado[propiedad];
    }

    return [];
};

const formatearFecha = (fecha, idioma = 'es') => {
    if (!fecha) return '-';

    const partes = fecha.substring(0, 10).split('-');

    return partes.length === 3
        ? (idioma === 'en' ? `${partes[1]}/${partes[2]}/${partes[0]}` : `${partes[2]}/${partes[1]}/${partes[0]}`)
        : fecha;
};

const obtenerMensajeError = (error, t) => {
    const respuesta = error.response?.data;

    return respuesta?.mensaje ||
        respuesta?.message ||
        (typeof respuesta === 'string' ? respuesta : null) ||
        t('listaMantenimientoHorarios.ocurrioUnErrorAlProcesarLaSolicitud');
};

const esquemaHorario = (t) => yup.object({
    dia_semana: yup.number()
        .integer()
        .min(1)
        .max(7)
        .required(t('listaMantenimientoHorarios.debeSeleccionarUnDia')),

    hora_apertura: yup.string()
        .required(t('listaMantenimientoHorarios.debeIndicarLaHoraDeInicio')),

    hora_cierre: yup.string()
        .required(t('listaMantenimientoHorarios.debeIndicarLaHoraDeCierre'))
        .test(
            'hora-mayor',
            t('listaMantenimientoHorarios.laHoraDeCierreDebeSerPosteriorAlInicio'),
            function (valor) {
                if (!valor || !this.parent.hora_apertura) {
                    return true;
                }

                return valor > this.parent.hora_apertura;
            }
        )
});

const esquemaBloqueo = (t) => yup.object({
    id_doctor: yup.number()
        .integer()
        .positive()
        .required(t('listaMantenimientoHorarios.debeSeleccionarUnVeterinario')),

    fecha: yup.string()
        .required(t('listaMantenimientoHorarios.debeSeleccionarUnaFecha'))
        .test(
            'fecha-valida',
            t('listaMantenimientoHorarios.laFechaNoEsValida'),
            (valor) => {
                return Boolean(
                    valor &&
                    dayjs(valor, 'YYYY-MM-DD', true).isValid()
                );
            }
        )
        .test(
            'fecha-vigente',
            t('listaMantenimientoHorarios.noSePermitenFechasAnterioresAHoy'),
            (valor) => {
                if (
                    !valor ||
                    !dayjs(valor, 'YYYY-MM-DD', true).isValid()
                ) {
                    return true;
                }

                return !dayjs(valor).isBefore(dayjs(), 'day');
            }
        ),

    hora_apertura: yup.string()
        .required(t('listaMantenimientoHorarios.debeIndicarLaHoraDeInicio'))
        .matches(
            /^([01]\d|2[0-3]):[0-5]\d$/,
            t('listaMantenimientoHorarios.laHoraDebeTenerElFormatoHhMm')
        ),

    hora_cierre: yup.string()
        .required(t('listaMantenimientoHorarios.debeIndicarLaHoraDeFinalizacion'))
        .matches(
            /^([01]\d|2[0-3]):[0-5]\d$/,
            t('listaMantenimientoHorarios.laHoraDebeTenerElFormatoHhMm')
        )
        .test(
            'hora-mayor',
            t('listaMantenimientoHorarios.laHoraFinalDebeSerPosteriorALaInicial'),
            function (valor) {
                if (!valor || !this.parent.hora_apertura) {
                    return true;
                }

                return valor > this.parent.hora_apertura;
            }
        ),

    motivo: yup.string()
        .max(150, t('listaMantenimientoHorarios.maximo150Caracteres'))
        .nullable()
});

const obtenerErroresYup = (error) => {
    const nuevosErrores = {};

    error.inner.forEach(item => {
        if (item.path && !nuevosErrores[item.path]) {
            nuevosErrores[item.path] = item.message;
        }
    });

    return nuevosErrores;
};

export function ListaMantenimientoHorarios() {
  const { t, i18n } = useTranslation('management');

    const navigate = useNavigate();
    const location = useLocation();

    const [vista, setVista] = useState(
        location.state?.vista === 'bloqueos' ? 1 : 0
    );

    const [doctores, setDoctores] = useState([]);
    const [horarios, setHorarios] = useState([]);
    const [bloqueos, setBloqueos] = useState([]);

    const [selectedDoctor, setSelectedDoctor] = useState(
        location.state?.idDoctor || ''
    );

    const [loading, setLoading] = useState(true);
    const [guardando, setGuardando] = useState(false);
    const [error, setError] = useState('');
    const [mensaje, setMensaje] = useState(
        location.state?.mensaje || ''
    );
    const [errores, setErrores] = useState({});

    const [showForm, setShowForm] = useState(null);
    const [editId, setEditId] = useState(null);

    const [formData, setFormData] = useState({
        dia_semana: 1,
        hora_apertura: '08:00',
        hora_cierre: '17:00'
    });

    const [formBloqueo, setFormBloqueo] = useState({
        id_doctor: '',
        fecha: '',
        hora_apertura: '',
        hora_cierre: '',
        motivo: ''
    });

    const cargarDatos = async () => {
        try {
            setLoading(true);
            setError('');

            const [resHorarios, resDoctores, resBloqueos] =
                await Promise.all([
                    HorarioService.getHorarios(),
                    DoctorService.getDoctores(),
                    ExcepcionesHorarioService.getBloqueos()
                ]);

            const listaHorarios = extraerLista(
                resHorarios.data, 'horarios'
            );

            const listaDoctores = extraerLista(
                resDoctores.data, 'doctores'
            );

            const listaBloqueos = extraerLista(
                resBloqueos.data, 'bloqueos'
            );

            setHorarios(listaHorarios);
            setDoctores(listaDoctores);
            setBloqueos(listaBloqueos);

            setSelectedDoctor(actual => {
                const existe = listaDoctores.some(
                    d => String(d.id_doctor) === String(actual)
                );

                if (existe) return actual;

                return listaDoctores.length > 0
                    ? String(listaDoctores[0].id_doctor)
                    : '';
            });

        } catch (err) {
            console.error('Error al cargar horarios:', err);
            setError(obtenerMensajeError(err, t));
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        cargarDatos();
    }, []);

    const doctorActual = doctores.find(
        d => String(d.id_doctor) === String(selectedDoctor)
    );

    const horariosFiltrados = horarios.filter(
        h => String(h.id_doctor) === String(selectedDoctor)
    );

    const bloqueosFiltrados = bloqueos.filter(
        b => String(b.id_doctor) === String(selectedDoctor)
    );

    const actualizarHorario = (campo, valor) => {
        setFormData(actual => ({
            ...actual,
            [campo]: valor
        }));

        setErrores(actual => ({
            ...actual,
            [campo]: ''
        }));
    };

    const actualizarBloqueo = (campo, valor) => {
        setFormBloqueo(actual => ({
            ...actual,
            [campo]: valor
        }));

        setErrores(actual => ({
            ...actual,
            [campo]: ''
        }));

        setError('');
    };

    const crearHorario = () => {
        setEditId(null);

        setFormData({
            dia_semana: 1,
            hora_apertura: '08:00',
            hora_cierre: '17:00'
        });

        setErrores({});
        setError('');
        setMensaje('');
        setShowForm('horario');
    };

    const editarHorario = (horario) => {
        setEditId(horario.id_horario);

        setFormData({
            dia_semana: Number(horario.dia_semana),
            hora_apertura: horario.hora_apertura.substring(0, 5),
            hora_cierre: horario.hora_cierre.substring(0, 5)
        });

        setErrores({});
        setError('');
        setMensaje('');
        setShowForm('horario');
    };

    const crearBloqueo = () => {
        setFormBloqueo({
            id_doctor: Number(selectedDoctor),
            fecha: '',
            hora_apertura: '',
            hora_cierre: '',
            motivo: ''
        });

        setErrores({});
        setError('');
        setMensaje('');
        setShowForm('bloqueo');
    };

    const cancelarFormulario = () => {
        setShowForm(null);
        setErrores({});
        setError('');
    };

    const guardarHorario = async (event) => {
        event.preventDefault();

        if (guardando) return;

        setError('');
        setErrores({});

        try {
            await esquemaHorario(t).validate(formData, {
                abortEarly: false
            });

            setGuardando(true);

            if (editId !== null) {
                await HorarioService.updateHorario(
                    editId,
                    formData
                );
            } else {
                await HorarioService.createHorario({
                    ...formData,
                    id_doctor: Number(selectedDoctor)
                });
            }

            await cargarDatos();

            setShowForm(null);
            setMensaje(t('listaMantenimientoHorarios.horarioGuardadoCorrectamente'));

        } catch (err) {
            if (err instanceof yup.ValidationError) {
                setErrores(obtenerErroresYup(err));
            } else {
                setError(obtenerMensajeError(err, t));
            }
        } finally {
            setGuardando(false);
        }
    };

    const guardarBloqueo = async (event) => {
        event.preventDefault();

        if (guardando) return;

        setError('');
        setErrores({});

        try {
            await esquemaBloqueo(t).validate(formBloqueo, {
                abortEarly: false
            });

            setGuardando(true);

            await ExcepcionesHorarioService.createBloqueo({
                ...formBloqueo,
                id_doctor: Number(selectedDoctor)
            });

            await cargarDatos();

            setShowForm(null);
            setVista(1);
            setMensaje(t('listaMantenimientoHorarios.bloqueoRegistradoCorrectamente'));

        } catch (err) {
            if (err instanceof yup.ValidationError) {
                setErrores(obtenerErroresYup(err));
            } else {
                setError(obtenerMensajeError(err, t));
            }
        } finally {
            setGuardando(false);
        }
    };

    const eliminarHorario = async (id) => {
        if (!window.confirm(t('listaMantenimientoHorarios.deseaEliminarEsteHorario'))) {
            return;
        }

        try {
            setError('');

            await HorarioService.deleteHorario(id);
            await cargarDatos();

            setMensaje(t('listaMantenimientoHorarios.horarioEliminadoCorrectamente'));

        } catch (err) {
            setError(obtenerMensajeError(err, t));
        }
    };

    const eliminarBloqueo = async (id) => {
        if (!window.confirm(
            t('listaMantenimientoHorarios.deseaEliminarEsteBloqueoDeHorario')
        )) {
            return;
        }

        try {
            setError('');

            await ExcepcionesHorarioService.deleteBloqueo(id);
            await cargarDatos();

            setMensaje(t('listaMantenimientoHorarios.bloqueoEliminadoCorrectamente'));

        } catch (err) {
            setError(obtenerMensajeError(err, t));
        }
    };

    const verDetalleBloqueo = (id) => {
        navigate(`/horarios/bloqueos/detalle/${id}`, {
            state: {
                idDoctor: selectedDoctor,
                vista: 'bloqueos'
            }
        });
    };

    if (loading) {
        return (
            <Box display="flex" justifyContent="center" my={5}>
                <CircularProgress />
            </Box>
        );
    }

    return (
        <Box sx={{ p: 3, mb: 4 }}>

            {/* Título principal del mantenimiento */}
            <Typography
                variant="h4"
                component="h1"
                color="primary"
                sx={{
                    mb: 4,
                    textAlign: 'left'
                }}
            >
                {t('listaMantenimientoHorarios.mantenimientoDeHorariosPorVeterinario')}
            </Typography>

            {error && (
                <Alert severity="error" sx={{ mb: 2 }}>
                    {traducirMensajeBackend(error, i18n.resolvedLanguage)}
                </Alert>
            )}

            {mensaje && (
                <Alert
                    severity="success"
                    sx={{ mb: 2 }}
                    onClose={() => setMensaje('')}
                >
                    {mensaje}
                </Alert>
            )}

            {showForm === null ? (
                <>
                    {/* Filtro de veterinarios */}
                    <Box sx={{ maxWidth: 400, mb: 4 }}>
                        <FormControl fullWidth size="small">
                            <InputLabel>
                                {t('listaMantenimientoHorarios.seleccionarVeterinarioDoctor')}
                            </InputLabel>

                            <Select
                                value={selectedDoctor}
                                label={t('listaMantenimientoHorarios.seleccionarVeterinarioDoctor')}
                                onChange={(e) => {
                                    setSelectedDoctor(String(e.target.value));
                                    setError('');
                                    setMensaje('');
                                }}
                            >
                                {doctores.map(doc => (
                                    <MenuItem
                                        key={doc.id_doctor}
                                        value={String(doc.id_doctor)}
                                    >
                                        {doc.nombre}
                                        {doc.especialidad
                                            ? ` (${doc.especialidad})`
                                            : ''}
                                    </MenuItem>
                                ))}
                            </Select>
                        </FormControl>
                    </Box>

                    {/* Pestañas compactas a la izquierda */}
                    <Box
                        sx={{
                            display: 'flex',
                            justifyContent: 'flex-start',
                            borderBottom: 1,
                            borderColor: 'divider',
                            mb: 3
                        }}
                    >
                        <Tabs
                            value={vista}
                            onChange={(_, nuevaVista) => {
                                setVista(nuevaVista);
                                setError('');
                                setMensaje('');
                            }}
                            variant="standard"
                            sx={{
                                width: 'fit-content',
                                maxWidth: '100%',
                                '& .MuiTab-root': {
                                    textTransform: 'none',
                                    fontWeight: 500
                                }
                            }}
                        >
                            <Tab label={t('listaMantenimientoHorarios.horariosDeAtencion')} />
                            <Tab label={t('listaMantenimientoHorarios.bloqueosDeHorario')} />
                        </Tabs>
                    </Box>

                    {/* Botón de creación alineado a la derecha */}
                    <Box
                        sx={{
                            display: 'flex',
                            justifyContent: 'flex-end',
                            mb: 3
                        }}
                    >
                        <Button
                            variant="contained"
                            color="primary"
                            startIcon={<AddIcon />}
                            disabled={!selectedDoctor}
                            onClick={
                                vista === 0
                                    ? crearHorario
                                    : crearBloqueo
                            }
                        >
                            {vista === 0
                                ? t('listaMantenimientoHorarios.nuevoHorario')
                                : t('listaMantenimientoHorarios.nuevoBloqueo')}
                        </Button>
                    </Box>

                    {/* Listado de horarios de atención */}
                    {vista === 0 && (
                        <TableContainer
                            component={Paper}
                            elevation={3}
                        >
                            <Table sx={{ minWidth: 650 }}>
                                <TableHead>
                                    <TableRow sx={{ bgcolor: '#E1F5FE' }}>
                                        {[
                                            t('listaMantenimientoHorarios.veterinario'),
                                            t('listaMantenimientoHorarios.especialidad'),
                                            t('listaMantenimientoHorarios.diaDeAtencion'),
                                            t('listaMantenimientoHorarios.horaInicio'),
                                            t('listaMantenimientoHorarios.horaCierre'),
                                            t('listaMantenimientoHorarios.acciones')
                                        ].map(columna => (
                                            <TableCell
                                                key={columna}
                                                align={
                                                    columna === t('listaMantenimientoHorarios.veterinario') ||
                                                    columna === t('listaMantenimientoHorarios.especialidad')
                                                        ? 'left'
                                                        : 'center'
                                                }
                                            >
                                                <strong>
                                                    {columna}
                                                </strong>
                                            </TableCell>
                                        ))}
                                    </TableRow>
                                </TableHead>

                                <TableBody>
                                    {horariosFiltrados.map(horario => (
                                        <TableRow
                                            key={horario.id_horario}
                                            hover
                                        >
                                            <TableCell>
                                                {doctorActual?.nombre ||
                                                    horario.nombre_doctor}
                                            </TableCell>

                                            <TableCell>
                                                {doctorActual?.especialidad ||
                                                    horario.especialidad}
                                            </TableCell>

                                            <TableCell align="center">
                                                {t('common:weekDays.' + (DIAS_SEMANA[Number(horario.dia_semana) - 1] || ''), { defaultValue: DIAS_SEMANA[Number(horario.dia_semana) - 1] || '-' })}
                                            </TableCell>

                                            <TableCell align="center">
                                                {horario.hora_apertura}
                                            </TableCell>

                                            <TableCell align="center">
                                                {horario.hora_cierre}
                                            </TableCell>

                                            <TableCell align="center">
                                                <IconButton
                                                    color="info"
                                                    title={t('listaMantenimientoHorarios.verDetalle')}
                                                    onClick={() =>
                                                        navigate(
                                                            `/horarios/detalle/${horario.id_horario}`
                                                        )
                                                    }
                                                >
                                                    <VisibilityIcon />
                                                </IconButton>

                                                <IconButton
                                                    color="primary"
                                                    title={t('listaMantenimientoHorarios.editarHorario')}
                                                    onClick={() =>
                                                        editarHorario(horario)
                                                    }
                                                >
                                                    <EditIcon />
                                                </IconButton>

                                                <IconButton
                                                    color="error"
                                                    title={t('listaMantenimientoHorarios.eliminarHorario')}
                                                    onClick={() =>
                                                        eliminarHorario(
                                                            horario.id_horario
                                                        )
                                                    }
                                                >
                                                    <DeleteIcon />
                                                </IconButton>
                                            </TableCell>
                                        </TableRow>
                                    ))}

                                    {horariosFiltrados.length === 0 && (
                                        <TableRow>
                                            <TableCell
                                                colSpan={6}
                                                align="center"
                                            >
                                                {t('listaMantenimientoHorarios.noHayHorariosRegistradosParaEsteVeterinario')}
                                            </TableCell>
                                        </TableRow>
                                    )}
                                </TableBody>
                            </Table>
                        </TableContainer>
                    )}

                    {/* Listado de bloqueos */}
                    {vista === 1 && (
                        <TableContainer
                            component={Paper}
                            elevation={3}
                        >
                            <Table sx={{ minWidth: 650 }}>
                                <TableHead>
                                    <TableRow sx={{ bgcolor: '#E1F5FE' }}>
                                        {[
                                            t('listaMantenimientoHorarios.veterinario'),
                                            t('listaMantenimientoHorarios.fecha'),
                                            t('listaMantenimientoHorarios.dia'),
                                            t('listaMantenimientoHorarios.horaInicio'),
                                            t('listaMantenimientoHorarios.horaFin'),
                                            t('listaMantenimientoHorarios.motivo'),
                                            t('listaMantenimientoHorarios.acciones')
                                        ].map(columna => (
                                            <TableCell
                                                key={columna}
                                                align="center"
                                            >
                                                <strong>
                                                    {columna}
                                                </strong>
                                            </TableCell>
                                        ))}
                                    </TableRow>
                                </TableHead>

                                <TableBody>
                                    {bloqueosFiltrados.map(bloqueo => (
                                        <TableRow
                                            key={
                                                bloqueo.id_excepciones_horario
                                            }
                                            hover
                                        >
                                            <TableCell align="center">
                                                {bloqueo.nombre_doctor}
                                            </TableCell>

                                            <TableCell align="center">
                                                {formatearFecha(
                                                    bloqueo.fecha, i18n.resolvedLanguage
                                                )}
                                            </TableCell>

                                            <TableCell align="center">
                                                {t('common:weekDays.' + (DIAS_SEMANA[Number(bloqueo.dia_semana) - 1] || ''), { defaultValue: DIAS_SEMANA[Number(bloqueo.dia_semana) - 1] || '-' })}
                                            </TableCell>

                                            <TableCell align="center">
                                                {bloqueo.hora_apertura}
                                            </TableCell>

                                            <TableCell align="center">
                                                {bloqueo.hora_cierre}
                                            </TableCell>

                                            <TableCell align="center">
                                                {bloqueo.motivo ||
                                                    t('listaMantenimientoHorarios.sinMotivo')}
                                            </TableCell>

                                            <TableCell align="center">
                                                <IconButton
                                                    color="info"
                                                    title={t('listaMantenimientoHorarios.verDetalle')}
                                                    onClick={() =>
                                                        verDetalleBloqueo(
                                                            bloqueo.id_excepciones_horario
                                                        )
                                                    }
                                                >
                                                    <VisibilityIcon />
                                                </IconButton>

                                                <IconButton
                                                    color="error"
                                                    title={t('listaMantenimientoHorarios.eliminarBloqueo')}
                                                    onClick={() =>
                                                        eliminarBloqueo(
                                                            bloqueo.id_excepciones_horario
                                                        )
                                                    }
                                                >
                                                    <DeleteIcon />
                                                </IconButton>
                                            </TableCell>
                                        </TableRow>
                                    ))}

                                    {bloqueosFiltrados.length === 0 && (
                                        <TableRow>
                                            <TableCell
                                                colSpan={7}
                                                align="center"
                                            >
                                                {t('listaMantenimientoHorarios.noHayBloqueosRegistradosParaEsteVeterinario')}
                                            </TableCell>
                                        </TableRow>
                                    )}
                                </TableBody>
                            </Table>
                        </TableContainer>
                    )}
                </>
            ) : (
                
                <Card
                    elevation={3}
                    sx={{
                        borderRadius:
                            showForm === 'horario' ? 2 : 3,
                        maxWidth:
                            showForm === 'horario'
                                ? '100%'
                                : 850,
                        mx: 'auto'
                    }}
                >
                    <CardContent
                        sx={{
                            p: 4,
                            '&:last-child': {
                                pb: 4
                            }
                        }}
                    >

                        {/* Título específico del formulario */}
                        <Typography
                            variant="h5"
                            sx={{
                                mb: showForm === 'horario' ? 2 : 3,
                                textAlign: 'center',
                                color:
                                    showForm === 'bloqueo'
                                        ? 'primary.main'
                                        : 'text.primary'
                            }}
                        >
                            {showForm === 'bloqueo'
                                ? t('listaMantenimientoHorarios.registrarNuevoBloqueo')
                                : editId !== null
                                    ? t('listaMantenimientoHorarios.modificarHorarioPara', { nombre: doctorActual?.nombre || '' })
                                    : t('listaMantenimientoHorarios.registrarNuevoHorarioPara', { nombre: doctorActual?.nombre || '' })}
                        </Typography>

                        {/* El bloqueo mantiene el nombre separado */}
                        {showForm === 'bloqueo' && (
                            <Typography
                                sx={{
                                    mb: 3,
                                    textAlign: 'center'
                                }}
                            >
                                <strong>{t('listaMantenimientoHorarios.veterinario2')}</strong>{' '}
                                {doctorActual?.nombre || '-'}
                            </Typography>
                        )}

                        {/* Formulario de horarios */}
                        {showForm === 'horario' && (
                            <Box
                                component="form"
                                onSubmit={guardarHorario}
                            >
                                <Stack
                                    direction="row"
                                    spacing={2}
                                    alignItems="center"
                                    flexWrap="wrap"
                                    useFlexGap
                                >
                                    <FormControl
                                        sx={{ width: 100 }}
                                        error={Boolean(
                                            errores.dia_semana
                                        )}
                                    >
                                        <InputLabel>
                                            {t('listaMantenimientoHorarios.diaDeLaSemana')}
                                        </InputLabel>

                                        <Select
                                            label={t('listaMantenimientoHorarios.diaDeLaSemana')}
                                            value={formData.dia_semana}
                                            onChange={(e) =>
                                                actualizarHorario(
                                                    'dia_semana',
                                                    Number(e.target.value)
                                                )
                                            }
                                        >
                                            {DIAS_SEMANA.map((dia, index) => (
                                                <MenuItem
                                                    key={index + 1}
                                                    value={index + 1}
                                                >
                                                    {t('common:weekDays.' + dia, { defaultValue: dia })}
                                                </MenuItem>
                                            ))}
                                        </Select>
                                    </FormControl>

                                    <TextField
                                        label={t('listaMantenimientoHorarios.horaDeInicio')}
                                        type="time"
                                        sx={{ width: 115 }}
                                        slotProps={{
                                            inputLabel: {
                                                shrink: true
                                            }
                                        }}
                                        value={formData.hora_apertura}
                                        onChange={(e) =>
                                            actualizarHorario(
                                                'hora_apertura',
                                                e.target.value
                                            )
                                        }
                                        error={Boolean(
                                            errores.hora_apertura
                                        )}
                                        helperText={
                                            errores.hora_apertura
                                        }
                                    />

                                    <TextField
                                        label={t('listaMantenimientoHorarios.horaDeCierre')}
                                        type="time"
                                        sx={{ width: 115 }}
                                        slotProps={{
                                            inputLabel: {
                                                shrink: true
                                            }
                                        }}
                                        value={formData.hora_cierre}
                                        onChange={(e) =>
                                            actualizarHorario(
                                                'hora_cierre',
                                                e.target.value
                                            )
                                        }
                                        error={Boolean(
                                            errores.hora_cierre
                                        )}
                                        helperText={
                                            errores.hora_cierre
                                        }
                                    />

                                    <Button
                                        variant="outlined"
                                        color="warning"
                                        startIcon={<CancelIcon />}
                                        onClick={cancelarFormulario}
                                        disabled={guardando}
                                    >
                                        {t('listaMantenimientoHorarios.cancelar')}
                                    </Button>

                                    <Button
                                        type="submit"
                                        variant="contained"
                                        startIcon={<SaveIcon />}
                                        disabled={guardando}
                                    >
                                        {t('listaMantenimientoHorarios.guardar')}
                                    </Button>
                                </Stack>
                            </Box>
                        )}

                        {/* Formulario de bloqueos */}
                        {showForm === 'bloqueo' && (
                            <Box
                                component="form"
                                onSubmit={guardarBloqueo}
                            >
                                <Stack spacing={3}>

                                    <LocalizationProvider
                                        dateAdapter={AdapterDayjs}
                                        adapterLocale={i18n.resolvedLanguage === 'en' ? 'en' : 'es'}
                                    >
                                        <DatePicker
                                            label={t('listaMantenimientoHorarios.fechaDelBloqueo')}
                                            format={i18n.resolvedLanguage === 'en' ? 'MM/DD/YYYY' : 'DD/MM/YYYY'}
                                            disablePast
                                            value={
                                                formBloqueo.fecha
                                                    ? dayjs(
                                                        formBloqueo.fecha
                                                    )
                                                    : null
                                            }
                                            onChange={(fecha) =>
                                                actualizarBloqueo(
                                                    'fecha',
                                                    fecha?.isValid()
                                                        ? fecha.format(
                                                            'YYYY-MM-DD'
                                                        )
                                                        : ''
                                                )
                                            }
                                            slotProps={{
                                                textField: {
                                                    fullWidth: true,
                                                    error: Boolean(
                                                        errores.fecha
                                                    ),
                                                    helperText:
                                                        errores.fecha
                                                }
                                            }}
                                        />
                                    </LocalizationProvider>

                                    <Stack
                                        direction={{
                                            xs: 'column',
                                            sm: 'row'
                                        }}
                                        spacing={2}
                                    >
                                        <TextField
                                            fullWidth
                                            type="time"
                                            label={t('listaMantenimientoHorarios.horaDeInicio')}
                                            slotProps={{
                                                inputLabel: {
                                                    shrink: true
                                                }
                                            }}
                                            value={
                                                formBloqueo.hora_apertura
                                            }
                                            onChange={(e) =>
                                                actualizarBloqueo(
                                                    'hora_apertura',
                                                    e.target.value
                                                )
                                            }
                                            error={Boolean(
                                                errores.hora_apertura
                                            )}
                                            helperText={
                                                errores.hora_apertura
                                            }
                                        />

                                        <TextField
                                            fullWidth
                                            type="time"
                                            label={t('listaMantenimientoHorarios.horaDeFinalizacion')}
                                            slotProps={{
                                                inputLabel: {
                                                    shrink: true
                                                }
                                            }}
                                            value={
                                                formBloqueo.hora_cierre
                                            }
                                            onChange={(e) =>
                                                actualizarBloqueo(
                                                    'hora_cierre',
                                                    e.target.value
                                                )
                                            }
                                            error={Boolean(
                                                errores.hora_cierre
                                            )}
                                            helperText={
                                                errores.hora_cierre
                                            }
                                        />
                                    </Stack>

                                    <TextField
                                        fullWidth
                                        multiline
                                        minRows={3}
                                        label={t('listaMantenimientoHorarios.motivoOpcional')}
                                        value={formBloqueo.motivo}
                                        onChange={(e) =>
                                            actualizarBloqueo(
                                                'motivo',
                                                e.target.value
                                            )
                                        }
                                        error={Boolean(
                                            errores.motivo
                                        )}
                                        helperText={
                                            errores.motivo ||
                                            t('listaMantenimientoHorarios.contadorCaracteres', { numero: formBloqueo.motivo.length })
                                        }
                                    />

                                    <Alert severity="info">
                                        {t('listaMantenimientoHorarios.avisoBloqueo')}
                                    </Alert>

                                    <Stack
                                        direction="row"
                                        justifyContent="flex-end"
                                        spacing={2}
                                    >
                                        <Button
                                            variant="outlined"
                                            startIcon={<CancelIcon />}
                                            onClick={cancelarFormulario}
                                            disabled={guardando}
                                        >
                                            {t('listaMantenimientoHorarios.cancelar')}
                                        </Button>

                                        <Button
                                            type="submit"
                                            variant="contained"
                                            startIcon={<SaveIcon />}
                                            disabled={guardando}
                                        >
                                            {guardando
                                                ? t('listaMantenimientoHorarios.guardando')
                                                : t('listaMantenimientoHorarios.guardarBloqueo')}
                                        </Button>
                                    </Stack>
                                </Stack>
                            </Box>
                        )}
                    </CardContent>
                </Card>
            )}
        </Box>
    );
}