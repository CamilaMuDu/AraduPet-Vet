import { useTranslation } from 'react-i18next';
import React, { useEffect, useState } from 'react';
import {
    Alert,
    Box,
    Button,
    CircularProgress,
    Container,
    Paper,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import IconButton from '@mui/material/IconButton';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogActions from '@mui/material/DialogActions';
import Snackbar from '@mui/material/Snackbar';
import DeleteIcon from '@mui/icons-material/Delete';
import { useNavigate } from 'react-router-dom';
import ProductoService from '../../services/ProductoService';

export function ListaMantenimientoProductos() {
    const { t } = useTranslation('catalog');
    const [productos, setProductos] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState('');

    const navigate = useNavigate();

    const cargarProductos = () => {
        setCargando(true);
        setError('');

        ProductoService.getProductos()
            .then((response) => {
                setProductos(response.data);
                setCargando(false);
            })
            .catch((err) => {
                console.error(err);
                setError('products.errors.load');
                setCargando(false);
            });
    };
    const [dialogoEliminar, setDialogoEliminar] = useState(false);
    const [productoSeleccionado, setProductoSeleccionado] = useState(null);

    const [notificacion, setNotificacion] = useState({
        abierto: false,
        mensaje: '',
        tipo: 'success'
    });

    const manejarEliminar = (id) => {
        setProductoSeleccionado(id);
        setDialogoEliminar(true);
    };

    const cancelarEliminar = () => {
        setDialogoEliminar(false);
        setProductoSeleccionado(null);
    };

    const confirmarEliminar = async () => {
        try {
            await ProductoService.deleteProducto(productoSeleccionado);

            setNotificacion({
                abierto: true,
                mensaje: 'products.messages.deleted',
                tipo: 'success'
            });

            setDialogoEliminar(false);
            setProductoSeleccionado(null);
            cargarProductos();

        } catch (error) {
            console.error('Error al eliminar producto:', error);

            setNotificacion({
                abierto: true,
                mensaje: 'products.errors.delete',
                tipo: 'error'
            });

            setDialogoEliminar(false);
            setProductoSeleccionado(null);
        }
    };

    const cerrarNotificacion = () => {
        setNotificacion((prev) => ({
            ...prev,
            abierto: false
        }));
    };

    useEffect(() => {
        cargarProductos();
    }, []);

    if (cargando) {
        return (
            <Box sx={{ display: 'flex', justifyContent: 'center', mt: 5 }}>
                <CircularProgress />
            </Box>
        );
    }

    return (
        <Container maxWidth="lg" sx={{ py: 4 }}>
            <Box
                sx={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    mb: 3,
                    flexWrap: 'wrap',
                    gap: 2,
                }}
            >
                <Typography variant="h4" component="h1" color="primary">
                    {t('products.maintenance.title')}
                </Typography>

                <Button
                    variant="contained"
                    startIcon={<AddIcon />}
                    onClick={() => navigate('/productos/crear')}
                >
                    {t('products.actions.register')}
                </Button>
            </Box>

            {error && (
                <Alert severity="error" sx={{ mb: 2 }}>
                    {t(error, { defaultValue: error })}
                </Alert>
            )}

            {!error && productos.length === 0 ? (
                <Alert severity="info">
                    {t('products.maintenance.empty')}
                </Alert>
            ) : (
                <TableContainer component={Paper}>
                    <Table>
                        <TableHead>
                            <TableRow sx={{ backgroundColor: '#E1F5FE' }}>
                                <TableCell><strong>ID</strong></TableCell>
                                <TableCell><strong>{t('products.fields.name')}</strong></TableCell>
                                <TableCell><strong>{t('products.fields.category')}</strong></TableCell>
                                <TableCell><strong>{t('products.fields.price')}</strong></TableCell>
                                <TableCell><strong>{t('products.fields.brand')}</strong></TableCell>
                                <TableCell><strong>{t('products.fields.stock')}</strong></TableCell>
                                <TableCell align="center"><strong>{t('products.fields.actions')}</strong></TableCell>
                            </TableRow>
                        </TableHead>

                        <TableBody>
                            {productos.map((producto) => (
                                <TableRow key={producto.id_producto} hover>
                                    <TableCell>{producto.id_producto}</TableCell>
                                    <TableCell>{producto.nombre}</TableCell>
                                    <TableCell>
                                        {producto.categoria?.nombre ||
                                            producto.nombre_categoria ||
                                            producto.categoria ||
                                            '—'}
                                    </TableCell>
                                    <TableCell>
                                        ₡{Number(producto.precio).toLocaleString('es-CR')}
                                    </TableCell>
                                    <TableCell>{producto.marca || '—'}</TableCell>
                                    <TableCell>{producto.stock}</TableCell>

                                    <TableCell align="center">
                                        <IconButton
                                            color="primary"
                                            onClick={() =>
                                                navigate(`/productos/editar/${producto.id_producto}`)
                                            }
                                            title={t('products.actions.edit')}
                                        >
                                            <EditIcon />
                                        </IconButton>

                                        <IconButton
                                            color="error"
                                            onClick={() => manejarEliminar(producto.id_producto)}
                                            title={t('products.actions.delete')}
                                        >
                                            <DeleteIcon />
                                        </IconButton>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </TableContainer>
            )}
            <Dialog
                open={dialogoEliminar}
                onClose={cancelarEliminar}
                maxWidth="xs"
                fullWidth
            >
                <DialogTitle>{t('products.confirm.title')}</DialogTitle>

                <DialogContent>
                    <DialogContentText>
                        {t('products.confirm.delete')}
                    </DialogContentText>
                </DialogContent>

                <DialogActions sx={{ px: 3, pb: 2 }}>
                    <Button onClick={cancelarEliminar} color="inherit">
                        {t('common:general.cancel')}
                    </Button>

                    <Button
                        onClick={confirmarEliminar}
                        color="error"
                        variant="contained"
                    >
                        {t('common:general.delete')}
                    </Button>
                </DialogActions>
            </Dialog>

            <Snackbar
                open={notificacion.abierto}
                autoHideDuration={4000}
                onClose={cerrarNotificacion}
                anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
            >
                <Alert
                    onClose={cerrarNotificacion}
                    severity={notificacion.tipo}
                    variant="filled"
                    sx={{ width: '100%' }}
                >
                    {t(notificacion.mensaje, { defaultValue: notificacion.mensaje })}
                </Alert>
            </Snackbar>
        </Container>
    );
}