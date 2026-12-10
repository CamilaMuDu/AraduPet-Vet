import { traducirMensajeBackend } from '../../i18n/traducirMensajeBackend';
import { useTranslation } from 'react-i18next';
import { useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Divider,
  Paper,
  Typography
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { Link, useParams } from 'react-router-dom';
import ReservaService from '../../services/ReservaService';

export default function DetalleReserva() {
  const { t, i18n } = useTranslation('reservations');

  const { id } = useParams();

  const [cita, setCita] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let vigente = true;

    setCargando(true);
    setError('');

    ReservaService.detalle(id)
      .then((respuesta) => {
        if (vigente) {
          setCita(respuesta.data?.result || null);
        }
      })
      .catch((err) => {
        if (vigente) {
          setError(
            err.response?.data?.result?.mensaje ||
            t('detalleReserva.noSePudoConsultarElDetalleDeLaReserva')
          );
        }
      })
      .finally(() => {
        if (vigente) {
          setCargando(false);
        }
      });

    return () => {
      vigente = false;
    };
  }, [id]);

  const mostrarValor = (valor) => {
    if (valor === null || valor === undefined || valor === '') {
      return t('detalleReserva.noRegistrado');
    }

    return valor;
  };

  const formatoFecha = (fecha, idioma = 'es') => {
    if (!fecha) return t('detalleReserva.noRegistrada');

    const partes = fecha.substring(0, 10).split('-');

    if (partes.length !== 3) return fecha;

    return (idioma === 'en' ? `${partes[1]}/${partes[2]}/${partes[0]}` : `${partes[2]}/${partes[1]}/${partes[0]}`);
  };

  const formatoHora = (hora) => {
    return hora ? hora.substring(0, 5) : '--:--';
  };

  const campo = (etiqueta, valor, contenidoEspecial = null) => (
    <Box sx={{ textAlign: 'center' }}>
      <Typography
        variant="body2"
        color="text.secondary"
        sx={{ mb: 0.5 }}
      >
        {etiqueta}
      </Typography>

      {contenidoEspecial || (
        <Typography fontWeight="medium">
          {mostrarValor(valor)}
        </Typography>
      )}
    </Box>
  );

  const respuesta = (pregunta, valor) => (
    <Box sx={{ textAlign: 'center' }}>
      <Typography fontWeight="medium" sx={{ mb: 0.5 }}>
        {pregunta}
      </Typography>

      <Typography color="text.secondary">
        {valor || t('detalleReserva.sinRespuesta')}
      </Typography>
    </Box>
  );

  return (
    <Box sx={{ p: { xs: 2, md: 4 }, maxWidth: 1000, mx: 'auto' }}>
      <Button
        component={Link}
        to="/citas"
        startIcon={<ArrowBackIcon />}
        sx={{ mb: 3 }}
      >
        {t('detalleReserva.volverAlHistorial')}
      </Button>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {traducirMensajeBackend(error, i18n.resolvedLanguage)}
        </Alert>
      )}

      {cargando && (
        <Box sx={{ textAlign: 'center', py: 5 }}>
          <CircularProgress />
        </Box>
      )}

      {!cargando && !error && !cita && (
        <Alert severity="warning">
          {t('detalleReserva.noSeEncontroLaReservaSolicitada')}
        </Alert>
      )}

      {!cargando && cita && (
        <Paper
          elevation={3}
          sx={{
            p: { xs: 2, sm: 3, md: 4 },
            borderRadius: 2
          }}
        >
          <Typography
            variant="h4"
            color="primary"
            textAlign="center"
            sx={{ mb: 3 }}
          >
            {t('detalleReserva.detalleDeLaReservaNO')} {cita.id_cita}
          </Typography>

          <Divider sx={{ mb: 3 }} />

          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: {
                xs: '1fr',
                sm: 'repeat(2, minmax(0, 1fr))'
              },
              columnGap: 4,
              rowGap: 3
            }}
          >
            {campo(t('detalleReserva.cliente'), cita.cliente)}

            {campo(t('detalleReserva.correoElectronico'), cita.correo_cliente)}

            {campo(t('detalleReserva.veterinario'), cita.doctor)}

            {campo(t('detalleReserva.mascota'), cita.mascota)}

            {campo(t('detalleReserva.servicio'), cita.servicio)}

            {campo(t('detalleReserva.fecha'), formatoFecha(cita.fecha_cita, i18n.resolvedLanguage))}

            {campo(
              t('detalleReserva.horario'),
              `${formatoHora(cita.hora_inicio)} - ${formatoHora(cita.hora_fin)}`
            )}

            {campo(
              t('detalleReserva.estado'),
              null,
              <Chip
                label={t('common:states.' + (cita.estado || t('detalleReserva.sinEstado')), { defaultValue: cita.estado || t('detalleReserva.sinEstado') })}
                sx={{
                  bgcolor: cita.color || '#9e9e9e',
                  color: '#fff',
                  fontWeight: 'bold'
                }}
              />
            )}
          </Box>

          <Divider sx={{ my: 3 }} />

          <Typography
            variant="h6"
            color="primary"
            textAlign="center"
            sx={{ mb: 3 }}
          >
            {t('detalleReserva.informacionDeLaConsulta')}
          </Typography>

          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: {
                xs: '1fr',
                sm: 'repeat(2, minmax(0, 1fr))'
              },
              columnGap: 4,
              rowGap: 3
            }}
          >
            {campo(t('detalleReserva.motivoDeConsulta'), cita.motivo_consulta)}

            {campo('Observaciones', cita.observaciones)}
          </Box>

          <Divider sx={{ my: 3 }} />

          <Typography
            variant="h6"
            color="primary"
            textAlign="center"
            sx={{ mb: 3 }}
          >
            {t('detalleReserva.cuestionarioDeLaReserva')}
          </Typography>

          <Box
            sx={{
              display: 'flex',
              flexDirection: 'column',
              gap: 2.5
            }}
          >
            {respuesta(
              t('detalleReserva.laMascotaTieneLasVacunasAlDia'),
              cita.resp_vacunas_al_dia
            )}

            {respuesta(
              t('detalleReserva.queSintomasPresentaLaMascota'),
              cita.resp_sintomas
            )}

            {respuesta(
              t('detalleReserva.cualEsLaDietaActualDeLaMascota'),
              cita.resp_dieta_actual
            )}
          </Box>

          <Divider sx={{ my: 3 }} />

          <Typography
            variant="h6"
            color="primary"
            textAlign="center"
            sx={{ mb: 2 }}
          >
            {t('detalleReserva.informacionDeFacturacion')}
          </Typography>

          <Box sx={{ textAlign: 'center' }}>
            {campo(
              t('detalleReserva.proformaFactura'),
              cita.id_factura
                ? `${t('detalleReserva.numeroAbreviado')} ${cita.id_factura} - ${t('common:states.' + cita.estado_factura, { defaultValue: cita.estado_factura })}`
                : t('detalleReserva.sinFacturaAsociada')
            )}
          </Box>
        </Paper>
      )}
    </Box>
  );
}