import { useTranslation } from 'react-i18next';
import React from 'react';
import {
    Card,
    CardContent,
    Typography,
    Box,
    IconButton, Button
} from '@mui/material';

import InfoIcon from '@mui/icons-material/Info';
import AddShoppingCartIcon from '@mui/icons-material/AddShoppingCart';
import { useCart } from '../../hooks/useCart';
import MedicalServicesIcon from '@mui/icons-material/MedicalServices';
import { useNavigate } from 'react-router-dom';

export const ListCardServicios = ({ servicio }) => {
    const { t } = useTranslation('catalog');
    const navigate = useNavigate();
    const { addItem } = useCart();

    const obtenerImagen = (ruta) => {
        if (!ruta) return null;

        if (/^https?:\/\//i.test(ruta)) {
            return ruta;
        }

        return `${import.meta.env.VITE_BASE_URL}${ruta.replace(/^\/+/, '')}`;
    };

    const imagenServicio = obtenerImagen(servicio.imagen_url);

    return (
        <Card
            elevation={3}
            sx={{
                height: 350,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                borderRadius: 1,
                overflow: 'hidden'
            }}
        >
            <Box
                sx={{
                    backgroundColor: '#81d4fa',
                    color: '#01579b',
                    p: 1.5,
                    textAlign: 'center',
                    height: 50,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                }}
            >
                <Typography
                    variant="h6"
                    component="div"
                    sx={{
                        fontWeight: 'bold',
                        fontSize: '1rem',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap'
                    }}
                >
                    {servicio.nombre}
                </Typography>
            </Box>

            <Box
                sx={{
                    height: 140,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: '#fafafa',
                    py: 1
                }}
            >
                {imagenServicio ? (
                    <Box
                        component="img"
                        src={imagenServicio}
                        alt={servicio.nombre}
                        sx={{
                            maxHeight: '100%',
                            maxWidth: '100%',
                            objectFit: 'contain'
                        }}
                        onError={(e) => {
                            console.error(
                                'Error al cargar imagen:',
                                imagenServicio
                            );
                            e.currentTarget.style.display = 'none';
                        }}
                    />
                ) : (
                    <MedicalServicesIcon
                        sx={{
                            fontSize: 60,
                            color: '#bdbdbd'
                        }}
                    />
                )}
            </Box>

            <CardContent
                sx={{
                    pt: 1,
                    pb: 1,
                    flexGrow: 1,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between'
                }}
            >
                <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                        height: 40,
                        fontSize: '0.85rem'
                    }}
                >
                    {servicio.descripcion}
                </Typography>

                <Box
                    sx={{
                        display: 'flex',
                        justifyContent: 'flex-end',
                        width: '100%',
                        mt: 1
                    }}
                >
                    <Typography
                        variant="body1"
                        sx={{
                            fontWeight: 'bold',
                            color: '#000000',
                            fontSize: '0.95rem',
                            textAlign: 'right'
                        }}
                    >
                        {t('services.fields.price')}: ₡{parseFloat(servicio.precio).toLocaleString(
                            'es-CR',
                            { minimumFractionDigits: 0 }
                        )}
                    </Typography>
                </Box>
            </CardContent>

            <Box
                sx={{
                    backgroundColor: '#e0e0e0',
                    display: 'flex',
                    justifyContent: 'flex-end',
                    px: 1,
                    py: 0.5
                }}
            >
                <Button
                    size="small"
                    color="primary"
                    startIcon={<AddShoppingCartIcon />}
                    onClick={() => addItem(servicio)}
                >
                    {t('services.actions.addCart')}
                </Button>
                <IconButton
                    size="small"
                    onClick={() =>
                        navigate(`/servicios/${servicio.id_servicio}`)
                    }
                    title={t('services.actions.viewDetail')}
                >
                    <InfoIcon
                        sx={{
                            color: '#616161',
                            fontSize: 20
                        }}
                    />
                </IconButton>
            </Box>
        </Card>
    );
};