import { traducirMensajeBackend } from '../../i18n/traducirMensajeBackend';
import { useTranslation } from 'react-i18next';
import 'dayjs/locale/en';
import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  TextField,
  Typography,
  Paper
} from '@mui/material';

import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';

import dayjs from 'dayjs';
import * as yup from 'yup';

import { useAuth } from '../../context/AuthContext';
import ReservaService from '../../services/ReservaService';
import ServiciosService from '../../services/ServiciosService';

const esquema = (t) => yup.object({
  id_cliente: yup
    .number()
    .integer()
    .positive()
    .required(t('reservaFormulario.seleccioneUnCliente')),

  id_mascota: yup
    .number()
    .integer()
    .positive()
    .required(t('reservaFormulario.seleccioneUnaMascota')),

  id_servicio: yup
    .number()
    .integer()
    .positive()
    .required(t('reservaFormulario.seleccioneUnServicio')),

  fecha: yup
    .string()
    .required(t('reservaFormulario.seleccioneUnaFecha'))
    .matches(/^\d{4}-\d{2}-\d{2}$/, t('reservaFormulario.fechaInvalida'))
    .test(
      'vigente',
      t('reservaFormulario.laFechaNoPuedeSerAnteriorAHoy'),
      (valor) => !valor || !dayjs(valor).isBefore(dayjs(), 'day')
    ),

  hora_inicio: yup
    .string()
    .required(t('reservaFormulario.seleccioneUnaHoraDisponible')),

  motivo_consulta: yup
    .string()
    .trim()
    .required(t('reservaFormulario.indiqueElMotivo'))
    .max(100),

  resp_vacunas_al_dia: yup
    .string()
    .required(t('reservaFormulario.indiqueSiTieneVacunasAlDia')),

  resp_sintomas: yup
    .string()
    .trim()
    .required(
      t('reservaFormulario.describaLosSintomasSiNoHayEscribaNinguno')
    )
    .max(100),

  resp_dieta_actual: yup
    .string()
    .trim()
    .required(t('reservaFormulario.indiqueLaDietaActual'))
    .max(150)
});

const lista = (response) => {
  const data = response.data?.result ?? response.data;
  return Array.isArray(data) ? data : [];
};

const mensajeError = (err, t) =>
  err.response?.data?.result?.mensaje ||
  err.response?.data?.mensaje ||
  err.message ||
  t('reservaFormulario.errorDeRegistro');

const formatoCRC = (valor) =>
  new Intl.NumberFormat('es-CR', {
    style: 'currency',
    currency: 'CRC'
  }).format(Number(valor));

export default function ReservaFormulario({
  servicioInicial = null,
  alCrear,
  alCancelar,
  administrativo = false
}) {
  const { t, i18n } = useTranslation('reservations');

  const { usuario } = useAuth();

  const [clientes, setClientes] = useState([]);
  const [mascotas, setMascotas] = useState([]);
  const [servicios, setServicios] = useState([]);
  const [horas, setHoras] = useState([]);

  const [cargandoHoras, setCargandoHoras] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');
  const [errores, setErrores] = useState({});

  const [form, setForm] = useState({
    id_cliente:
      usuario?.rol === 'Cliente'
        ? Number(usuario.id_usuario)
        : '',

    id_mascota: '',
    id_servicio: servicioInicial?.id_servicio || '',
    fecha: '',
    hora_inicio: '',
    motivo_consulta: '',
    resp_vacunas_al_dia: '',
    resp_sintomas: '',
    resp_dieta_actual: ''
  });

  const actualizar = (campo, valor) => {
    setForm((actual) => ({
      ...actual,
      [campo]: valor,

      ...(campo === 'id_cliente'
        ? { id_mascota: '' }
        : {}),

      ...(['fecha', 'id_servicio'].includes(campo)
        ? { hora_inicio: '' }
        : {})
    }));

    setErrores((actual) => ({
      ...actual,
      [campo]: ''
    }));

    setError('');
  };

  useEffect(() => {
    if (administrativo) {
      ReservaService.clientes()
        .then((respuesta) => {
          setClientes(lista(respuesta));
        })
        .catch((err) => {
          setError(mensajeError(err, t));
        });
    }

    if (!servicioInicial) {
      ServiciosService.getServicios()
        .then((respuesta) => {
          const data =
            respuesta.data?.results ??
            respuesta.data?.result ??
            respuesta.data;

          setServicios(
            Array.isArray(data)
              ? data.filter((s) => Number(s.estado) === 1)
              : []
          );
        })
        .catch((err) => {
          setError(mensajeError(err, t));
        });
    }
  }, [administrativo, servicioInicial]);

  useEffect(() => {
    if (!form.id_cliente) {
      setMascotas([]);
      return;
    }

    let vigente = true;

    ReservaService.mascotas(form.id_cliente)
      .then((respuesta) => {
        if (vigente) {
          setMascotas(lista(respuesta));
        }
      })
      .catch((err) => {
        if (vigente) {
          setError(mensajeError(err, t));
        }
      });

    return () => {
      vigente = false;
    };
  }, [form.id_cliente]);

  useEffect(() => {
    if (!form.id_servicio || !form.fecha) {
      setHoras([]);
      return;
    }

    let vigente = true;

    setCargandoHoras(true);
    setHoras([]);

    ReservaService.disponibilidad(
      form.id_servicio,
      form.fecha
    )
      .then((respuesta) => {
        if (vigente) {
          setHoras(lista(respuesta));
        }
      })
      .catch((err) => {
        if (vigente) {
          setError(mensajeError(err, t));
        }
      })
      .finally(() => {
        if (vigente) {
          setCargandoHoras(false);
        }
      });

    return () => {
      vigente = false;
    };
  }, [form.id_servicio, form.fecha]);

  const servicio = useMemo(
    () =>
      servicioInicial ||
      servicios.find(
        (s) =>
          Number(s.id_servicio) ===
          Number(form.id_servicio)
      ),
    [servicioInicial, servicios, form.id_servicio]
  );

  const horaElegida = horas.find(
    (hora) => hora.hora_inicio === form.hora_inicio
  );

  async function guardar(event) {
    event.preventDefault();

    if (guardando) return;

    setErrores({});
    setError('');

    try {
      await esquema(t).validate(form, {
        abortEarly: false
      });

      setGuardando(true);

      const respuesta = await ReservaService.crear(form);

      alCrear?.(respuesta.data?.result);
    } catch (err) {
      if (err instanceof yup.ValidationError) {
        const nuevosErrores = {};

        err.inner.forEach((item) => {
          if (
            item.path &&
            !nuevosErrores[item.path]
          ) {
            nuevosErrores[item.path] = item.message;
          }
        });

        setErrores(nuevosErrores);
      } else {
        setError(mensajeError(err, t));
      }
    } finally {
      setGuardando(false);
    }
  }

  const campo = (nombre, etiqueta, multiline = false) => (
    <TextField
      label={etiqueta}
      fullWidth
      required
      multiline={multiline}
      minRows={multiline ? 2 : undefined}
      value={form[nombre]}
      onChange={(event) =>
        actualizar(nombre, event.target.value)
      }
      error={!!errores[nombre]}
      helperText={errores[nombre] || ''}
      inputProps={{
        maxLength:
          nombre === 'resp_dieta_actual'
            ? 150
            : 100
      }}
    />
  );

  return (
    <Paper
      elevation={2}
      sx={{
        p: { xs: 2, md: 3 },
        maxWidth: 850,
        mx: 'auto',
        my: 3
      }}
    >
      <Typography
        variant="h5"
        color="primary"
        sx={{ mb: 3 }}
      >
        {t('reservaFormulario.registrarNuevaReserva')}
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {traducirMensajeBackend(error, i18n.resolvedLanguage)}
        </Alert>
      )}

      <Box component="form" onSubmit={guardar}>
        <Stack spacing={2.5}>
          {administrativo ? (
            <FormControl
              fullWidth
              error={!!errores.id_cliente}
            >
              <InputLabel>{t('reservaFormulario.cliente')}</InputLabel>

              <Select
                value={form.id_cliente}
                label={t('reservaFormulario.cliente')}
                onChange={(event) =>
                  actualizar(
                    'id_cliente',
                    event.target.value
                  )
                }
              >
                {clientes.map((cliente) => (
                  <MenuItem
                    value={cliente.id_usuario}
                    key={cliente.id_usuario}
                  >
                    {cliente.nombre} — {cliente.correo}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          ) : (
            <TextField
              label={t('reservaFormulario.cliente')}
              value={`${usuario?.nombre || ''} (${usuario?.correo || ''})`}
              disabled
              fullWidth
            />
          )}

          <FormControl
            fullWidth
            error={!!errores.id_mascota}
          >
            <InputLabel>{t('reservaFormulario.mascota')}</InputLabel>

            <Select
              label={t('reservaFormulario.mascota')}
              value={form.id_mascota}
              onChange={(event) =>
                actualizar(
                  'id_mascota',
                  event.target.value
                )
              }
            >
              {mascotas.map((mascota) => (
                <MenuItem
                  key={mascota.id_mascota}
                  value={mascota.id_mascota}
                >
                  {mascota.nombre} ({mascota.especie})
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          {servicioInicial ? (
            <TextField
              label={t('reservaFormulario.servicio')}
              value={`${servicioInicial.nombre} — ${servicioInicial.duracion_minutos} min`}
              disabled
            />
          ) : (
            <FormControl
              fullWidth
              error={!!errores.id_servicio}
            >
              <InputLabel>{t('reservaFormulario.servicio')}</InputLabel>

              <Select
                label={t('reservaFormulario.servicio')}
                value={form.id_servicio}
                onChange={(event) =>
                  actualizar(
                    'id_servicio',
                    event.target.value
                  )
                }
              >
                {servicios.map((servicio) => (
                  <MenuItem
                    key={servicio.id_servicio}
                    value={servicio.id_servicio}
                  >
                    {servicio.nombre} — {servicio.duracion_minutos} {t('reservaFormulario.min')}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          )}

          {servicio && (
            <Alert severity="info">
              {t('reservaFormulario.duracion')} {servicio.duracion_minutos} {t('reservaFormulario.minutos')}
              {' · '}
              {t('reservaFormulario.precio')} {formatoCRC(servicio.precio)}
            </Alert>
          )}

          <LocalizationProvider dateAdapter={AdapterDayjs}>
            <DatePicker
              label={t('reservaFormulario.fechaDeLaCita')}
              disablePast
              format={i18n.resolvedLanguage === 'en' ? 'MM/DD/YYYY' : 'DD/MM/YYYY'}
              value={
                form.fecha
                  ? dayjs(form.fecha)
                  : null
              }
              onChange={(valor) =>
                actualizar(
                  'fecha',
                  valor?.isValid()
                    ? valor.format('YYYY-MM-DD')
                    : ''
                )
              }
              slotProps={{
                textField: {
                  fullWidth: true,
                  error: !!errores.fecha,
                  helperText: errores.fecha
                }
              }}
            />
          </LocalizationProvider>

          <FormControl
            fullWidth
            error={!!errores.hora_inicio}
            disabled={
              !form.fecha ||
              !form.id_servicio ||
              cargandoHoras
            }
          >
            <InputLabel>{t('reservaFormulario.horaDisponible')}</InputLabel>

            <Select
              label={t('reservaFormulario.horaDisponible')}
              value={form.hora_inicio}
              onChange={(event) =>
                actualizar(
                  'hora_inicio',
                  event.target.value
                )
              }
            >
              {horas.map((hora) => (
                <MenuItem
                  key={hora.hora_inicio}
                  value={hora.hora_inicio}
                >
                  {hora.hora_inicio} – {hora.hora_fin}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          {cargandoHoras && (
            <CircularProgress size={22} />
          )}

          {!!form.fecha &&
            !cargandoHoras &&
            !horas.length && (
              <Alert severity="warning">
                {t('reservaFormulario.noHayHorasDisponiblesParaEsteServicioYFecha')}
              </Alert>
            )}

          {horaElegida && (
            <Alert severity="success">
              {t('reservaFormulario.horaFinalCalculada')} {horaElegida.hora_fin}
            </Alert>
          )}

          {campo(
            'motivo_consulta',
            t('reservaFormulario.motivoDeConsulta')
          )}

          <FormControl
            fullWidth
            error={!!errores.resp_vacunas_al_dia}
          >
            <InputLabel>{t('reservaFormulario.vacunasAlDia')}</InputLabel>

            <Select
              label={t('reservaFormulario.vacunasAlDia')}
              value={form.resp_vacunas_al_dia}
              onChange={(event) =>
                actualizar(
                  'resp_vacunas_al_dia',
                  event.target.value
                )
              }
            >
              <MenuItem value="Sí">{t('reservaFormulario.si')}</MenuItem>
              <MenuItem value="No">{t('reservaFormulario.no')}</MenuItem>
              <MenuItem value="No sabe">{t('reservaFormulario.noSabe')}</MenuItem>
            </Select>
          </FormControl>

          {campo(
            'resp_sintomas',
            t('reservaFormulario.queSintomasPresenta'),
            true
          )}

          {campo(
            'resp_dieta_actual',
            t('reservaFormulario.cualEsSuDietaActual'),
            true
          )}

          <Stack
            direction="row"
            spacing={2}
            justifyContent="flex-end"
          >
            <Button
              variant="outlined"
              onClick={alCancelar}
              disabled={guardando}
            >
              {t('reservaFormulario.cancelar')}
            </Button>

            <Button
              type="submit"
              variant="contained"
              disabled={guardando || !horas.length}
            >
              {guardando
                ? t('reservaFormulario.registrando')
                : t('reservaFormulario.confirmarReserva')}
            </Button>
          </Stack>
        </Stack>
      </Box>
    </Paper>
  );
}