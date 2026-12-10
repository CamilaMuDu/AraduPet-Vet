import { useTranslation } from 'react-i18next';
import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import * as yup from 'yup';
import {
    Alert,
    Box,
    Button,
    CircularProgress,
    Container,
    MenuItem,
    Paper,
    TextField,
    Typography,
    Grid
} from '@mui/material';

import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import SaveIcon from '@mui/icons-material/Save';
import ProductoService from '../../services/ProductoService';

const formularioInicial = {
    nombre: '',
    descripcion: '',
    id_categoria: '',
    precio: '',
    marca: '',
    presentacion: '',
    stock: "",
    imagen_url: ''
};

export function ProductoMantenimiento() {
    const { t } = useTranslation('catalog');
    const { id } = useParams();
    const navigate = useNavigate();
    const [producto, setProducto] = useState(formularioInicial);
    const [errores, setErrores] = useState({});

    //validación de campos con Yup
    const esquemaValidacion = yup.object().shape({
        nombre: yup
            .string()
            .trim()
            .required(t('products.validation.nameRequired'))
            .max(100, t('products.validation.max100')),

        descripcion: yup
            .string()
            .trim()
            .required(t('products.validation.descriptionRequired')),

        id_categoria: yup
            .number()
            .typeError(t('products.validation.categorySelect'))
            .required(t('products.validation.categoryRequired')),

        precio: yup
            .number()
            .typeError(t('products.validation.priceEnter'))
            .required(t('products.validation.priceRequired'))
            .min(0, t('products.validation.priceNonnegative')),

        stock: yup
            .number()
            .transform((valor, valorOriginal) =>
                valorOriginal === '' ? undefined : valor
            )
            .typeError(t('products.validation.stockEnter'))
            .required(t('products.validation.stockRequired'))
            .integer(t('products.validation.stockInteger')),

        marca: yup
            .string()
            .trim()
            .required(t('products.validation.brandRequired'))
            .max(50, t('products.validation.max50')),

        presentacion: yup
            .string()
            .trim()
            .required(t('products.validation.presentationRequired'))
            .max(50, t('products.validation.max50'))
    });
    const [imagenArchivo, setImagenArchivo] = useState(null);
    const [vistaPrevia, setVistaPrevia] = useState('');
    const [categorias, setCategorias] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [guardando, setGuardando] = useState(false);
    const [error, setError] = useState('');
    const [mensaje, setMensaje] = useState('');
    const modoEdicion = Boolean(id);

    useEffect(() => {
        if (imagenArchivo) {
            const url = URL.createObjectURL(imagenArchivo);
            setVistaPrevia(url);

            return () => URL.revokeObjectURL(url);
        }

        const imagenActual = producto.imagen_url || '';

        if (imagenActual.startsWith('http')) {
            setVistaPrevia(imagenActual);
        } else if (imagenActual) {
            setVistaPrevia(
                `${import.meta.env.VITE_BASE_URL}${imagenActual.replace(/^\/+/, '')}`
            );
        } else {
            setVistaPrevia('');
        }
    }, [imagenArchivo, producto.imagen_url]);

    useEffect(() => {
        const cargarDatos = async () => {
            try {
                setCargando(true);
                setError('');

                const respuestaCategorias =
                    await ProductoService.getCategorias();

                setCategorias(respuestaCategorias.data || []);

                if (modoEdicion) {
                    const respuestaProducto =
                        await ProductoService.getProductoById(id);

                    const datos = respuestaProducto.data;

                    if (!datos) {
                        throw new Error('Producto no encontrado');
                    }
                    setProducto({
                        nombre: datos.nombre || '',
                        descripcion: datos.descripcion || '',
                        id_categoria: datos.id_categoria || '',
                        precio: datos.precio || '',
                        marca: datos.marca || '',
                        presentacion: datos.presentacion || '',
                        stock: datos.stock ?? 0,
                        imagen_url: datos.imagen_url || ''

                    });
                }
            } catch (error) {
                console.error(error);
                setError('products.errors.loadOne');
            } finally {
                setCargando(false);
            }

        };
        cargarDatos();
    }, [id, modoEdicion]);

    const manejarCambio = (e) => {
        const { name, value } = e.target;

        setProducto((anterior) => ({
            ...anterior,
            [name]: value
        }));
    };


    const manejarEnvio = async (e) => {
        e.preventDefault();

        setError('');
        setMensaje('');
        setErrores({});

        try {
            await esquemaValidacion.validate(producto, {
                abortEarly: false
            });

            setGuardando(true);

            const datos = new FormData();

            datos.append('nombre', producto.nombre.trim());
            datos.append('descripcion', producto.descripcion.trim());
            datos.append('id_categoria', Number(producto.id_categoria));
            datos.append('precio', Number(producto.precio));
            datos.append('stock', Number(producto.stock));
            datos.append('marca', producto.marca || '');
            datos.append('presentacion', producto.presentacion || '');

            if (imagenArchivo) {
                datos.append('imagen', imagenArchivo);
            }

            let respuesta;

            if (modoEdicion) {
                datos.append('id_producto', id);
                respuesta = await ProductoService.updateProducto(id, datos);
            } else {
                respuesta = await ProductoService.createProducto(datos);
            }

            if (respuesta.data?.status === 'error' || respuesta.data?.success === false) {
                throw new Error(
                    respuesta.data?.message || 'products.errors.save'
                );
            }

            setMensaje(
                modoEdicion
                    ? 'products.messages.updated'
                    : 'products.messages.created'
            );

            setImagenArchivo(null);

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
                console.error('Error al guardar producto:', err);

                setError(
                    err.response?.data?.message ||
                    err.response?.data?.error ||
                    err.message ||
                    'products.errors.save'
                );
            }
        } finally {
            setGuardando(false);
        }
    };

    if (cargando) {
        return (
            <Box sx={{ display: 'flex', justifyContent: 'center', mt: 6 }}>
                <CircularProgress />
            </Box>
        );
    }

    return (
        <Container maxWidth="md" sx={{ py: 4 }}>

            <Typography
                variant="h4"
                component="h1"
                color="primary"
                sx={{ mb: 3 }}
            >
                {modoEdicion ? t('products.actions.modify') : t('products.actions.register')}
            </Typography>

            <Paper
                elevation={3}
                sx={{
                    p: { xs: 2, sm: 4 },
                    borderRadius: 3
                }}
            >
                {error && (
                    <Alert severity="error" sx={{ mb: 2 }}>
                        {t(error, { defaultValue: error })}
                    </Alert>
                )}

                {mensaje && (
                    <Alert severity="success" sx={{ mb: 2 }}>
                        {t(mensaje, { defaultValue: mensaje })}
                    </Alert>
                )}

                <Box component="form" onSubmit={manejarEnvio}>
                    <Grid container spacing={2}>

                        <Grid size={{ xs: 12 }}>
                            <TextField
                                fullWidth
                                label={t('products.fields.productName')}
                                name="nombre"
                                value={producto.nombre}
                                onChange={manejarCambio}
                                error={Boolean(errores.nombre)}
                                helperText={errores.nombre || ''}
                                slotProps={{ htmlInput: { maxLength: 100 } }}
                            />
                        </Grid>

                        <Grid size={{ xs: 12 }}>
                            <TextField
                                fullWidth
                                multiline
                                rows={3}
                                label={t('products.fields.description')}
                                name="descripcion"
                                value={producto.descripcion}
                                onChange={manejarCambio}
                                error={Boolean(errores.descripcion)}
                                helperText={errores.descripcion || ''}
                            />
                        </Grid>

                        <Grid size={{ xs: 12, sm: 6 }}>
                            <TextField
                                select
                                fullWidth
                                label={t('products.fields.category')}
                                name="id_categoria"
                                value={producto.id_categoria}
                                onChange={manejarCambio}
                                error={Boolean(errores.id_categoria)}
                                helperText={errores.id_categoria || ''}
                            >
                                {categorias.map((categoria) => (
                                    <MenuItem
                                        key={categoria.id_categoria}
                                        value={categoria.id_categoria}
                                    >
                                        {categoria.nombre}
                                    </MenuItem>
                                ))}
                            </TextField>
                        </Grid>

                        <Grid size={{ xs: 12, sm: 6 }}>
                            <TextField
                                fullWidth
                                type="number"
                                label={t('products.fields.priceColones')}
                                name="precio"
                                value={producto.precio}
                                onChange={manejarCambio}
                                slotProps={{ htmlInput: { min: 0, step: '0.01' } }}
                                error={Boolean(errores.precio)}
                                helperText={errores.precio || ''}
                            />
                        </Grid>

                        <Grid size={{ xs: 12, sm: 6 }}>
                            <TextField
                                fullWidth
                                label={t('products.fields.brand')}
                                name="marca"
                                value={producto.marca}
                                onChange={manejarCambio}
                                slotProps={{ htmlInput: { maxLength: 50 } }}
                                error={Boolean(errores.marca)}
                                helperText={errores.marca || ''}
                            />
                        </Grid>

                        <Grid size={{ xs: 12, sm: 6 }}>
                            <TextField
                                fullWidth
                                label={t('products.fields.presentation')}
                                name="presentacion"
                                value={producto.presentacion}
                                onChange={manejarCambio}
                                slotProps={{ htmlInput: { maxLength: 50 } }}
                                error={Boolean(errores.presentacion)}
                                helperText={errores.presentacion || ''}
                            />
                        </Grid>

                        <Grid size={{ xs: 12, sm: 6 }}>
                            <TextField
                                fullWidth
                                type="number"
                                label={t('products.fields.stock')}
                                name="stock"
                                value={producto.stock}
                                onChange={manejarCambio}
                                error={Boolean(errores.stock)}
                                helperText={errores.stock || ''}
                                slotProps={{
                                    htmlInput: {
                                        min: 0,
                                        step: 1
                                    }
                                }}
                            />
                        </Grid>

                        <Grid size={{ xs: 12 }}>
                            <Grid size={{ xs: 12 }}>
                                <Button
                                    variant="outlined"
                                    component="label"
                                >
                                    {t('products.form.selectImage')}
                                    <input
                                        type="file"
                                        accept="image/jpeg,image/png,image/webp"
                                        hidden
                                        onChange={(e) => {
                                            const archivo = e.target.files[0];
                                            if (archivo) {
                                                setImagenArchivo(archivo);
                                            }
                                        }}
                                    />
                                </Button>

                                {imagenArchivo && (
                                    <Typography variant="body2" sx={{ mt: 1 }}>
                                        {t('products.form.selectedFile', { file: imagenArchivo.name })}
                                    </Typography>
                                )}
                            </Grid>
                        </Grid>

                        {vistaPrevia && (
                            <Grid size={{ xs: 12 }}>
                                <Box sx={{ textAlign: 'center', mt: 2 }}>
                                    <Typography variant="subtitle2" sx={{ mb: 2 }}>
                                        {t('products.form.imagePreview')}
                                    </Typography>

                                    <Box
                                        component="img"
                                        src={vistaPrevia}
                                        alt={t('products.form.previewAlt')}
                                        sx={{
                                            width: 180,
                                            height: 180,
                                            objectFit: 'contain',
                                            borderRadius: 2
                                        }}
                                    />
                                </Box>
                            </Grid>
                        )}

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
                                    onClick={() => navigate('/productos/mantenimiento')}
                                >
                                    {t('common:general.cancel')}
                                </Button>

                                <Button
                                    type="submit"
                                    variant="contained"
                                    color="success"
                                    startIcon={<SaveIcon />}
                                    disabled={guardando}
                                >
                                    {guardando
                                        ? t('products.form.saving')
                                        : modoEdicion
                                            ? t('products.actions.update')
                                            : t('products.actions.registerShort')}
                                </Button>
                            </Box>
                        </Grid>

                    </Grid>
                </Box>
            </Paper>
        </Container>
    );
}