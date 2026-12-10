import { traducirMensajeBackend } from '../../i18n/traducirMensajeBackend';
import { useTranslation } from 'react-i18next';
import 'dayjs/locale/en';
import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
    Alert,
    Box,
    Button,
    Container,
    Paper,
    TextField,
    Typography,
    Grid
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import SaveIcon from '@mui/icons-material/Save';
import DoctorService from '../../services/DoctorService';
import * as yup from 'yup';

import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import dayjs from 'dayjs';
import 'dayjs/locale/es';

const formularioInicial = {
    nombre: '',
    identificacion: '',
    telefono: '',
    correo: '',
    direccion: '',
    fecha_nacimiento: '',
    contrasena: '',
    especialidad: '',
    biografia: ''
};

const esquemaValidacion = (modoEdicion, t) => yup.object().shape({
    nombre: yup
        .string()
        .trim()
        .required(t('doctorMantenimiento.elNombreEsObligatorio'))
        .max(100, t('doctorMantenimiento.maximo100Caracteres')),

    identificacion: yup
        .string()
        .required(t('doctorMantenimiento.laIdentificacionEsObligatoria'))
        .matches(/^[0-9]+$/, t('doctorMantenimiento.useSoloNumerosSinGuionesNiEspacios'))
        .max(30, t('doctorMantenimiento.maximo30Caracteres')),

    telefono: yup
        .string()
        .required(t('doctorMantenimiento.elTelefonoEsObligatorio'))
        .matches(/^[0-9]+$/, t('doctorMantenimiento.useSoloNumerosSinGuionesNiEspacios'))
        .max(20, t('doctorMantenimiento.maximo20Caracteres')),

    correo: yup
        .string()
        .trim()
        .required(t('doctorMantenimiento.elCorreoEsObligatorio'))
        .email('Ingrese un correo electrónico válido')
        .max(150, t('doctorMantenimiento.maximo150Caracteres')),

    direccion: yup
        .string()
        .trim()
        .required(t('doctorMantenimiento.laDireccionEsObligatoria'))
        .max(100, t('doctorMantenimiento.maximo100Caracteres')),

    fecha_nacimiento: yup
        .string()
        .required(t('doctorMantenimiento.laFechaDeNacimientoEsObligatoria'))
        .test('fecha-valida', t('doctorMantenimiento.ingreseUnaFechaValida'), (valor) => {
            return valor && !isNaN(Date.parse(valor));
        })
        .test('fecha-no-futura', t('doctorMantenimiento.laFechaNoPuedeSerPosteriorAHoy'), (valor) => {
            if (!valor) return false;

            const hoy = new Date();
            const fechaHoy = [
                hoy.getFullYear(),
                String(hoy.getMonth() + 1).padStart(2, '0'),
                String(hoy.getDate()).padStart(2, '0')
            ].join('-');

            return valor <= fechaHoy;
        }),

    especialidad: yup
        .string()
        .trim()
        .required(t('doctorMantenimiento.laEspecialidadEsObligatoria'))
        .max(100, t('doctorMantenimiento.maximo100Caracteres')),

    biografia: yup
        .string()
        .trim()
        .required(t('doctorMantenimiento.laBiografiaProfesionalEsObligatoria'))
        .max(5000, t('doctorMantenimiento.maximo5000Caracteres')),

    contrasena: modoEdicion
        ? yup.string().test(
            'contrasena-minima',
            t('doctorMantenimiento.laContrasenaDebeTenerAlMenos8Caracteres'),
            (valor) => !valor || valor.length >= 8
        )
        : yup.string()
            .required(t('doctorMantenimiento.laContrasenaEsObligatoria'))
            .min(8, t('doctorMantenimiento.laContrasenaDebeTenerAlMenos8Caracteres'))
});

export function DoctorMantenimiento() {
  const { t, i18n } = useTranslation('management');

    const { id } = useParams();
    const navigate = useNavigate();

    const [doctor, setDoctor] = useState(formularioInicial);
    const [cargando, setCargando] = useState(false);
    const [error, setError] = useState('');

    const modoEdicion = Boolean(id);

    const [errores, setErrores] = useState({});
    const [mensajeExito, setMensajeExito] = useState('');

    useEffect(() => {
        const cargarDoctor = async () => {
            if (!modoEdicion) return;

            try {
                setCargando(true);
                setError('');

                const respuesta = await DoctorService.getDoctorById(id);
                console.log('ID recibido:', id);
                console.log('Respuesta completa:', respuesta);
                console.log('Datos del veterinario:', respuesta.data);
                const datos = respuesta.data;

                if (!datos || !datos.id_doctor) {
                    throw new Error('Veterinario no encontrado');
                }

                setDoctor({
                    nombre: datos.nombre || '',
                    identificacion: datos.identificacion || '',
                    telefono: datos.telefono || '',
                    correo: datos.correo || '',
                    direccion: datos.direccion || '',
                    fecha_nacimiento: datos.fecha_nacimiento || '',
                    contrasena: '',
                    especialidad: datos.especialidad || '',
                    biografia: datos.biografia || ''
                });

            } catch (err) {
                console.error('Error al cargar veterinario:', err);
                setError(t('doctorMantenimiento.noSePudieronCargarLosDatosDelVeterinario'));
            } finally {
                setCargando(false);
            }
        };

        cargarDoctor();
    }, [id, modoEdicion]);

    const manejarCambio = (e) => {
        const { name, value } = e.target;

        setDoctor((anterior) => ({
            ...anterior,
            [name]: value
        }));
    };

    const manejarEnvio = async (e) => {
        e.preventDefault();
        setErrores({});
        setError('');

        try {
            await esquemaValidacion(modoEdicion, t).validate(doctor, {
                abortEarly: false
            });

            const datosEnviar = { ...doctor };

            if (modoEdicion && !datosEnviar.contrasena) {
                delete datosEnviar.contrasena;
            }

            setCargando(true);

            if (modoEdicion) {
                await DoctorService.updateDoctor(id, datosEnviar);
                setMensajeExito('¡Veterinario actualizado correctamente!');
            } else {
                await DoctorService.createDoctor(datosEnviar);
                setMensajeExito('¡Veterinario registrado correctamente!');
            }

        } catch (err) {
            if (err instanceof yup.ValidationError) {
                const nuevosErrores = {};

                err.inner.forEach((validacion) => {
                    if (validacion.path && !nuevosErrores[validacion.path]) {
                        nuevosErrores[validacion.path] = validacion.message;
                    }
                });

                setErrores(nuevosErrores);
            } else {
                console.error('Error al guardar veterinario:', err);

                const mensaje =
                    err.response?.data?.message ||
                    err.response?.data?.error ||
                    t('doctorMantenimiento.noSePudoGuardarLaInformacionDelVeterinario');

                setError(mensaje);
            }
        } finally {
            setCargando(false);
        }
    };

    return (
        <Container maxWidth="md" sx={{ py: 4 }}>
            <Typography
                variant="h4"
                component="h1"
                color="primary"
                sx={{ mb: 3 }}
            >
                {modoEdicion
                    ? t('doctorMantenimiento.modificarVeterinario')
                    : t('doctorMantenimiento.registrarVeterinario')}
            </Typography>

            <Paper
                elevation={3}
                sx={{
                    p: { xs: 2, sm: 4 },
                    borderRadius: 3
                }}
            >
                <Alert severity="info" sx={{ mb: 3 }}>
                    {t('doctorMantenimiento.completaLaInformacionPersonalYProfesionalDelVeterinario')}
                </Alert>
                {mensajeExito && (
                    <Alert
                        severity="success"
                        variant="filled"
                        sx={{
                            mb: 3,
                            borderRadius: 2,
                            fontSize: '1rem',
                            alignItems: 'center'
                        }}
                    >
                        {mensajeExito}
                    </Alert>
                )}
                <Box component="form" onSubmit={manejarEnvio} noValidate>
                    <Grid container spacing={2}>

                        <Grid size={{ xs: 12 }}>
                            <TextField
                                fullWidth
                                required
                                label={t('doctorMantenimiento.nombreCompleto')}
                                name="nombre"
                                value={doctor.nombre}
                                onChange={manejarCambio}
                                error={Boolean(errores.nombre)}
                                helperText={errores.nombre || ''}
                                slotProps={{ htmlInput: { maxLength: 100 } }}
                            />
                        </Grid>

                        <Grid size={{ xs: 12, sm: 6 }}>
                            <TextField
                                fullWidth
                                required
                                label={t('doctorMantenimiento.identificacion')}
                                name="identificacion"
                                value={doctor.identificacion}
                                onChange={manejarCambio}
                                error={Boolean(errores.identificacion)}
                                helperText={errores.identificacion || ''}
                                slotProps={{ htmlInput: { maxLength: 30 } }}
                            />
                        </Grid>

                        <Grid size={{ xs: 12, sm: 6 }}>
                            <TextField
                                fullWidth
                                required
                                label={t('doctorMantenimiento.telefono')}
                                name="telefono"
                                value={doctor.telefono}
                                onChange={manejarCambio}
                                error={Boolean(errores.telefono)}
                                helperText={errores.telefono || ''}
                                slotProps={{ htmlInput: { maxLength: 20 } }}
                            />
                        </Grid>

                        <Grid size={{ xs: 12, sm: 6 }}>
                            <TextField
                                fullWidth
                                required
                                type="email"
                                label={t('doctorMantenimiento.correoElectronico')}
                                name="correo"
                                value={doctor.correo}
                                onChange={manejarCambio}
                                error={Boolean(errores.correo)}
                                helperText={errores.correo || ''}
                                slotProps={{ htmlInput: { maxLength: 150 } }}
                            />
                        </Grid>

                        <Grid size={{ xs: 12, sm: 6 }}>
                            <LocalizationProvider
                                dateAdapter={AdapterDayjs}
                                adapterLocale={i18n.resolvedLanguage === 'en' ? 'en' : 'es'}
                            >
                                <DatePicker
                                    label={t('doctorMantenimiento.fechaDeNacimiento')}
                                    value={
                                        doctor.fecha_nacimiento
                                            ? dayjs(doctor.fecha_nacimiento)
                                            : null
                                    }
                                    onChange={(nuevaFecha) => {
                                        setDoctor((anterior) => ({
                                            ...anterior,
                                            fecha_nacimiento: nuevaFecha && nuevaFecha.isValid()
                                                ? nuevaFecha.format('YYYY-MM-DD')
                                                : ''
                                        }));
                                    }}
                                    maxDate={dayjs()}
                                    format={i18n.resolvedLanguage === 'en' ? 'MM/DD/YYYY' : 'DD/MM/YYYY'}
                                    slotProps={{
                                        textField: {
                                            fullWidth: true,
                                            required: true,
                                            error: Boolean(errores.fecha_nacimiento),
                                            helperText: errores.fecha_nacimiento || ''
                                        }
                                    }}
                                />
                            </LocalizationProvider>
                        </Grid>

                        <Grid size={{ xs: 12 }}>
                            <TextField
                                fullWidth
                                required
                                label={t('doctorMantenimiento.direccion')}
                                name="direccion"
                                value={doctor.direccion}
                                onChange={manejarCambio}
                                error={Boolean(errores.direccion)}
                                helperText={errores.direccion || ''}
                                slotProps={{ htmlInput: { maxLength: 100 } }}
                            />
                        </Grid>

                        <Grid size={{ xs: 12, sm: 6 }}>
                            <TextField
                                fullWidth
                                required
                                label={t('doctorMantenimiento.especialidad')}
                                name="especialidad"
                                value={doctor.especialidad}
                                onChange={manejarCambio}
                                error={Boolean(errores.especialidad)}
                                helperText={errores.especialidad || ''}
                                slotProps={{ htmlInput: { maxLength: 100 } }}
                            />
                        </Grid>

                        <Grid size={{ xs: 12, sm: 6 }}>
                            <TextField
                                fullWidth
                                required={!modoEdicion}
                                type="password"
                                label={modoEdicion
                                    ? t('doctorMantenimiento.nuevaContrasena')
                                    : t('doctorMantenimiento.contrasena')}
                                name="contrasena"
                                value={doctor.contrasena}
                                onChange={manejarCambio}
                                error={Boolean(errores.contrasena)}
                                helperText={errores.contrasena || (modoEdicion
                                    ? t('doctorMantenimiento.dejalaVaciaSiNoDeseasCambiarla')
                                    : t('doctorMantenimiento.debeTenerAlMenos8Caracteres'))}
                            />
                        </Grid>

                        <Grid size={{ xs: 12 }}>
                            <TextField
                                fullWidth
                                required
                                multiline
                                rows={4}
                                label={t('doctorMantenimiento.biografiaProfesional')}
                                name="biografia"
                                value={doctor.biografia}
                                onChange={manejarCambio}
                                error={Boolean(errores.biografia)}
                                helperText={errores.biografia || ''}
                                slotProps={{ htmlInput: { maxLength: 5000 } }}
                            />
                        </Grid>

                        <Grid size={{ xs: 12 }}>
                            <Box
                                sx={{
                                    display: 'flex',
                                    justifyContent: 'flex-end',
                                    gap: 2,
                                    mt: 2
                                }}
                            >
                                <Button
                                    variant="outlined"
                                    color="inherit"
                                    startIcon={<ArrowBackIcon />}
                                    onClick={() =>
                                        navigate('/veterinarios/mantenimiento')
                                    }
                                >
                                    {t('doctorMantenimiento.cancelar')}
                                </Button>

                                <Button
                                    type="submit"
                                    variant="contained"
                                    color="success"
                                    startIcon={<SaveIcon />}
                                >
                                    {modoEdicion ? t('doctorMantenimiento.actualizar') : 'Registrar'}
                                </Button>
                                {mensajeExito && (
                                    <Button
                                        variant="contained"
                                        color="primary"
                                        onClick={() => navigate('/veterinarios/mantenimiento')}
                                    >
                                        {t('doctorMantenimiento.volverAlListado')}
                                    </Button>
                                )}
                            </Box>
                        </Grid>

                    </Grid>
                </Box>
            </Paper>
        </Container>
    );
}
