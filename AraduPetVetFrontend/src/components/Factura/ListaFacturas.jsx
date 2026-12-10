import { useTranslation } from 'react-i18next';
import { traducirMensajeBackend } from '../../i18n/traducirMensajeBackend';
import i18n from '../../i18n/i18n';
import { useEffect, useState } from 'react';
import {
  Container,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  IconButton,
  CircularProgress,
  Alert,
  Chip,
  Box,
  TextField,
  MenuItem,
  Button,
  Grid
} from '@mui/material';
import { Link } from 'react-router-dom';
import VisibilityIcon from '@mui/icons-material/Visibility';
import FilterAltOffIcon from '@mui/icons-material/FilterAltOff';
import FacturaService from '../../services/FacturaService';
import { useAuth } from '../../context/AuthContext';

const formatoColones = (valor) => {
  return new Intl.NumberFormat('es-CR', {
    style: 'currency',
    currency: 'CRC',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(Number(valor));
};

const formatoFecha = (valor) => {
  if (!valor) return i18n.t('integracion.invoiceList.no_registrada');

  const fecha = new Date(String(valor).replace(' ', 'T'));

  if (Number.isNaN(fecha.getTime())) {
    return i18n.t('integracion.invoiceList.fecha_no_valida');
  }

  return new Intl.DateTimeFormat(i18n.resolvedLanguage === 'en' ? 'en-US' : 'es-CR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  }).format(fecha);
};

export function ListaFacturas() {
    const { t, i18n: reactI18n } = useTranslation('billing');
  const { token, usuario } = useAuth();

  const puedeFiltrarCliente =
    usuario?.rol === 'Administrador' ||
    usuario?.rol === 'Encargado';

  const puedeFiltrarEncargado = usuario?.rol !== 'Encargado';

  const [facturas, setFacturas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filtroCliente, setFiltroCliente] = useState('');
  const [filtroFecha, setFiltroFecha] = useState('');
  const [filtroReservacion, setFiltroReservacion] = useState('');
  const [filtroEncargado, setFiltroEncargado] = useState('');
  const [filtroEstadoPago, setFiltroEstadoPago] = useState('');

  useEffect(() => {
    if (!token) {
      setFacturas([]);
      setError(t('integracion.invoiceList.debe_iniciar_sesion'));
      setLoading(false);
      return;
    }

    let activo = true;

    setLoading(true);
    setError('');
    setFacturas([]);
    setFiltroCliente('');
    setFiltroFecha('');
    setFiltroReservacion('');
    setFiltroEncargado('');
    setFiltroEstadoPago('');

    FacturaService.getFacturas(token)
      .then((response) => {
        if (!activo) return;

        const resultado = response.data;

        if (Array.isArray(resultado)) {
          const ordenadas = [...resultado].sort((a, b) => {
            const fechaA = String(a.fecha).replace(' ', 'T');
            const fechaB = String(b.fecha).replace(' ', 'T');

            const diferencia =
              new Date(fechaB).getTime() -
              new Date(fechaA).getTime();

            return diferencia ||
              Number(b.id_factura) - Number(a.id_factura);
          });

          setFacturas(ordenadas);
        } else {
          setFacturas([]);
        }
      })
      .catch((error) => {
        if (!activo) return;

        setError(
          traducirMensajeBackend(error.response?.data?.result, reactI18n.language) ||
          t('listaFacturas.noSePudieronCargarLasFacturas')
        );
      })
      .finally(() => {
        if (activo) setLoading(false);
      });

    return () => {
      activo = false;
    };
  }, [token]);

  const clientesDisponibles = Array.from(
    new Map(
      facturas.map((factura) => [
        String(factura.id_cliente),
        {
          id: String(factura.id_cliente),
          nombre: factura.cliente
        }
      ])
    ).values()
  ).sort((a, b) =>
    a.nombre.localeCompare(b.nombre, 'es')
  );

  const encargadosDisponibles = Array.from(
    new Map(
      facturas
        .filter((factura) => factura.doctor)
        .map((factura) => [
          factura.doctor,
          {
            id: factura.doctor,
            nombre: factura.doctor
          }
        ])
    ).values()
  ).sort((a, b) =>
    a.nombre.localeCompare(b.nombre, 'es')
  );

  const estadosPagoDisponibles = Array.from(
    new Set(
      facturas
        .map((factura) => factura.estado_pago)
        .filter(Boolean)
    )
  ).sort((a, b) => a.localeCompare(b, 'es'));

  const facturasFiltradas = facturas.filter((factura) => {
    const coincideCliente =
      !puedeFiltrarCliente ||
      filtroCliente === '' ||
      String(factura.id_cliente) === filtroCliente;

    const coincideFecha =
      filtroFecha === '' ||
      String(factura.fecha).substring(0, 10) === filtroFecha;

    const coincideReservacion =
      filtroReservacion.trim() === '' ||
      String(factura.id_cita ?? '') === filtroReservacion.trim();

    const coincideEncargado =
      !puedeFiltrarEncargado ||
      filtroEncargado === '' ||
      factura.doctor === filtroEncargado;

    const coincideEstadoPago =
      filtroEstadoPago === '' ||
      factura.estado_pago === filtroEstadoPago;

    return coincideCliente &&
      coincideFecha &&
      coincideReservacion &&
      coincideEncargado &&
      coincideEstadoPago;
  });

  const hayFiltros = Boolean(
    filtroCliente ||
    filtroFecha ||
    filtroReservacion ||
    filtroEncargado ||
    filtroEstadoPago
  );

  const limpiarFiltros = () => {
    setFiltroCliente('');
    setFiltroFecha('');
    setFiltroReservacion('');
    setFiltroEncargado('');
    setFiltroEstadoPago('');
  };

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

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', mt: 8 }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ mt: 5, mb: 5 }}>
      <Typography
        variant="h4"
        component="h1"
        sx={{
          mb: 4,
          fontWeight: 'bold',
          color: '#174A5B',
          textAlign: 'left'
        }}
      >
        {t('integracion.invoiceList.listado_de_facturas')}
      </Typography>
      {puedeFiltrarCliente && (
        <Box sx={{
          display: 'flex',
          justifyContent: 'flex-end',
          mb: 3
        }}>
          <Button
            component={Link}
            to="/facturas/crear"
            variant="contained"
            color="success"
          >
            {t('integracion.invoiceList.registrar_factura')}
          </Button>
        </Box>
      )}

      {!error && facturas.length > 0 && (
        <Paper
          elevation={2}
          sx={{
            p: 3,
            mb: 3,
            borderRadius: 2
          }}
        >
          <Typography
            variant="h6"
            sx={{
              mb: 3,
              color: '#174A5B',
              fontWeight: 'bold'
            }}
          >
            {t('integracion.invoiceList.filtrar_facturas')}
          </Typography>

          <Grid container spacing={2} sx={{ alignItems: 'center' }}>

            {puedeFiltrarCliente && (
              <Grid size={{ xs: 12, md: 4 }}>
                <TextField
                  select
                  fullWidth
                  label={t('integracion.invoiceList.cliente')}
                  value={filtroCliente}
                  onChange={(event) =>
                    setFiltroCliente(event.target.value)
                  }
                  slotProps={{
                    inputLabel: {
                      shrink: true
                    },
                    select: {
                      displayEmpty: true
                    }
                  }}
                >
                  <MenuItem value="">
                    {t('integracion.invoiceList.todos_los_clientes')}
                  </MenuItem>

                  {clientesDisponibles.map((cliente) => (
                    <MenuItem
                      key={cliente.id}
                      value={cliente.id}
                    >
                      {cliente.nombre}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>
            )}

            {puedeFiltrarEncargado && (
              <Grid size={{ xs: 12, md: 4 }}>
                <TextField
                  select
                  fullWidth
                  label={t('integracion.invoiceList.encargado_veterinario')}
                  value={filtroEncargado}
                  onChange={(event) =>
                    setFiltroEncargado(event.target.value)
                  }
                  slotProps={{
                    inputLabel: {
                      shrink: true
                    },
                    select: {
                      displayEmpty: true
                    }
                  }}
                >
                  <MenuItem value="">
                    {t('integracion.invoiceList.todos_los_encargados')}
                  </MenuItem>

                  {encargadosDisponibles.map((encargado) => (
                    <MenuItem
                      key={encargado.id}
                      value={encargado.id}
                    >
                      {encargado.nombre}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>
            )}

            <Grid size={{ xs: 12, md: 4 }}>
              <TextField
                select
                fullWidth
                label={t('integracion.invoiceList.estado_de_pago')}
                value={filtroEstadoPago}
                onChange={(event) =>
                  setFiltroEstadoPago(event.target.value)
                }
                slotProps={{
                  inputLabel: {
                    shrink: true
                  },
                  select: {
                    displayEmpty: true
                  }
                }}
              >
                <MenuItem value="">
                  {t('integracion.invoiceList.todos_los_estados')}
                </MenuItem>

                {estadosPagoDisponibles.map((estado) => (
                  <MenuItem key={estado} value={estado}>
                    {t(`estados.${estado}`, { defaultValue: estado })}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>

            <Grid size={{ xs: 12, md: 4 }}>
              <TextField
                fullWidth
                label={t('integracion.invoiceList.n_o_de_reservacion')}
                placeholder={t('integracion.invoiceList.ej_12')}
                value={filtroReservacion}
                onChange={(event) =>
                  setFiltroReservacion(
                    event.target.value.replace(/\D/g, '')
                  )
                }
                slotProps={{
                  inputLabel: {
                    shrink: true
                  },
                  htmlInput: {
                    inputMode: 'numeric',
                    maxLength: 10
                  }
                }}
              />
            </Grid>

            <Grid size={{ xs: 12, md: 4 }}>
              <TextField
                fullWidth
                type="date"
                label={t('integracion.invoiceList.fecha')}
                value={filtroFecha}
                onChange={(event) =>
                  setFiltroFecha(event.target.value)
                }
                slotProps={{
                  inputLabel: {
                    shrink: true
                  }
                }}
              />
            </Grid>

            <Grid size={{ xs: 12, md: 4 }}>
              <Button
                fullWidth
                variant="outlined"
                color="success"
                startIcon={<FilterAltOffIcon />}
                onClick={limpiarFiltros}
                disabled={!hayFiltros}
                sx={{ height: 56 }}
              >
                {t('integracion.invoiceList.limpiar_filtros')}
              </Button>
            </Grid>

          </Grid>

          <Typography
            variant="body2"
            color="text.secondary"
            sx={{ mt: 2 }}
          >
            {t('integracion.invoiceList.mostrando')} {facturasFiltradas.length} {t('integracion.invoiceList.de')}{' '}
            {facturas.length} {t('integracion.invoiceList.facturas')}
          </Typography>

        </Paper>
      )}

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      {!error && facturas.length === 0 ? (
        <Alert severity="info">
          {t('integracion.invoiceList.no_hay_facturas_disponibles')}
        </Alert>
      ) : !error && facturasFiltradas.length === 0 ? (
        <Alert severity="info">
          {t('integracion.invoiceList.no_se_encontraron_facturas_con_los_filtros_seleccionados')}
        </Alert>
      ) : !error && (
        <TableContainer component={Paper} elevation={3}>
          <Table>
            <TableHead sx={{ backgroundColor: '#81D4FA' }}>
              <TableRow>
                <TableCell>
                  <strong>{t('integracion.invoiceList.n_o_factura')}</strong>
                </TableCell>

                <TableCell>
                  <strong>{t('integracion.invoiceList.fecha')}</strong>
                </TableCell>

                <TableCell>
                  <strong>{t('integracion.invoiceList.reservacion')}</strong>
                </TableCell>

                <TableCell>
                  <strong>{t('integracion.invoiceList.cliente')}</strong>
                </TableCell>

                <TableCell>
                  <strong>{t('integracion.invoiceList.encargado')}</strong>
                </TableCell>

                <TableCell>
                  <strong>{t('integracion.invoiceList.estado')}</strong>
                </TableCell>

                <TableCell>
                  <strong>{t('integracion.invoiceList.estado_de_pago')}</strong>
                </TableCell>

                <TableCell align="right">
                  <strong>{t('integracion.invoiceList.total')}</strong>
                </TableCell>

                <TableCell align="center">
                  <strong>{t('integracion.invoiceList.detalle')}</strong>
                </TableCell>
              </TableRow>
            </TableHead>

            <TableBody>
              {facturasFiltradas.map((factura) => (
                <TableRow hover key={factura.id_factura}>
                  <TableCell>
                    {factura.id_factura}
                  </TableCell>

                  <TableCell>
                    {formatoFecha(factura.fecha)}
                  </TableCell>

                  <TableCell>
                    {factura.id_cita
                      ? `N.º ${factura.id_cita}`
                      : t('integracion.invoiceList.sin_reservacion')}
                  </TableCell>

                  <TableCell>
                    {factura.cliente}
                  </TableCell>

                  <TableCell>
                    {factura.doctor || t('integracion.invoiceList.no_asignado')}
                  </TableCell>

                  <TableCell>
                    <Chip
                      label={t(`estados.${factura.estado}`, { defaultValue: factura.estado })}
                      color={colorEstado(factura.estado)}
                      size="small"
                      sx={{ fontWeight: 'bold' }}
                    />
                  </TableCell>

                  <TableCell>
                    <Chip
                      label={t(`estados.${factura.estado_pago}`, { defaultValue: factura.estado_pago || t('listaFacturas.noAplica') })}
                      color={colorEstado(factura.estado_pago)}
                      size="small"
                      sx={{ fontWeight: 'bold' }}
                    />
                  </TableCell>

                  <TableCell align="right">
                    {formatoColones(factura.total)}
                  </TableCell>

                  <TableCell align="center">
                    <IconButton
                      component={Link}
                      to={`/facturas/${factura.id_factura}`}
                      color="success"
                      aria-label={`Ver detalle de factura ${factura.id_factura}`}
                      title={t('integracion.invoiceList.ver_detalle')}
                    >
                      <VisibilityIcon />
                    </IconButton>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </Container>
  );
}