import React, { useEffect, useState } from 'react';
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
  if (!valor) return 'No registrada';

  const fecha = new Date(String(valor).replace(' ', 'T'));

  if (Number.isNaN(fecha.getTime())) {
    return 'Fecha no válida';
  }

  return new Intl.DateTimeFormat('es-CR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  }).format(fecha);
};

export function ListaFacturas() {
  const { token, usuario } = useAuth();

  const puedeFiltrarCliente =
    usuario?.rol === 'Administrador' ||
    usuario?.rol === 'Encargado';

  const [facturas, setFacturas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filtroCliente, setFiltroCliente] = useState('');
  const [filtroFecha, setFiltroFecha] = useState('');

  useEffect(() => {
    if (!token) {
      setFacturas([]);
      setError('Debe iniciar sesión.');
      setLoading(false);
      return;
    }

    let activo = true;

    setLoading(true);
    setError('');
    setFacturas([]);
    setFiltroCliente('');
    setFiltroFecha('');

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
          error.response?.data?.result ||
          'No se pudieron cargar las facturas.'
        );
      })
      .finally(() => {
        if (activo) setLoading(false);
      });

    return () => {
      activo = false;
    };
  }, [token]);

  // Obtener los clientes sin repetirlos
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

  // Aplicar los filtros seleccionados
  const facturasFiltradas = facturas.filter((factura) => {
    const coincideCliente =
      !puedeFiltrarCliente ||
      filtroCliente === '' ||
      String(factura.id_cliente) === filtroCliente;

    const coincideFecha =
      filtroFecha === '' ||
      String(factura.fecha).substring(0, 10) === filtroFecha;

    return coincideCliente && coincideFecha;
  });

  // Restablecer los filtros
  const limpiarFiltros = () => {
    setFiltroCliente('');
    setFiltroFecha('');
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
        Listado de Facturas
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
            Registrar factura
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
            Filtrar facturas
          </Typography>

          <Grid container spacing={2} alignItems="center">

            {puedeFiltrarCliente && (
              <Grid size={{ xs: 12, md: 4 }}>
                <TextField
                  select
                  fullWidth
                  label="Cliente"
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
                    Todos los clientes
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

            <Grid size={{
              xs: 12,
              md: puedeFiltrarCliente ? 4 : 6
            }}>
              <TextField
                fullWidth
                type="date"
                label="Fecha"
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

            <Grid size={{
              xs: 12,
              md: puedeFiltrarCliente ? 4 : 6
            }}>
              <Button
                fullWidth
                variant="outlined"
                color="success"
                startIcon={<FilterAltOffIcon />}
                onClick={limpiarFiltros}
                disabled={!filtroCliente && !filtroFecha}
                sx={{ height: 56 }}
              >
                Limpiar filtros
              </Button>
            </Grid>

          </Grid>

          <Typography
            variant="body2"
            color="text.secondary"
            sx={{ mt: 2 }}
          >
            Mostrando {facturasFiltradas.length} de{' '}
            {facturas.length} facturas.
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
          No hay facturas disponibles.
        </Alert>
      ) : !error && facturasFiltradas.length === 0 ? (
        <Alert severity="info">
          No se encontraron facturas con los filtros seleccionados.
        </Alert>
      ) : !error && (
        <TableContainer component={Paper} elevation={3}>
          <Table>
            <TableHead sx={{ backgroundColor: '#81D4FA' }}>
              <TableRow>
                <TableCell>
                  <strong>N.º Factura</strong>
                </TableCell>

                <TableCell>
                  <strong>Fecha</strong>
                </TableCell>

                <TableCell>
                  <strong>Cliente</strong>
                </TableCell>

                <TableCell>
                  <strong>Estado</strong>
                </TableCell>

                <TableCell>
                  <strong>Estado de pago</strong>
                </TableCell>

                <TableCell align="right">
                  <strong>Total</strong>
                </TableCell>

                <TableCell align="center">
                  <strong>Detalle</strong>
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
                    {factura.cliente}
                  </TableCell>

                  <TableCell>
                    <Chip
                      label={factura.estado}
                      color={colorEstado(factura.estado)}
                      size="small"
                      sx={{ fontWeight: 'bold' }}
                    />
                  </TableCell>

                  <TableCell>
                    <Chip
                      label={factura.estado_pago || 'No aplica'}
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
                      title="Ver detalle"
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