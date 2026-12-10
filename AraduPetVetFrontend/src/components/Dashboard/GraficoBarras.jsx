import { useTranslation } from 'react-i18next';
import { Box, Stack, Tooltip, Typography } from '@mui/material';
import PropTypes from 'prop-types';

export function GraficoBarras({
    datos,
    formatoValor = (valor) => valor,
    mensajeVacio,
    descripcion,
    anchoEtiqueta = 150
}) {
    const { t } = useTranslation('dashboard');
    const mensajeVacioVisible = mensajeVacio ?? t('dinamico.sinDatos');
    const maximo = Math.max(0, ...datos.map((dato) => Number(dato.valor) || 0));

    if (!datos.length) {
        return (
            <Typography variant="body2" color="text.secondary" sx={{ py: 3 }}>
                {mensajeVacioVisible}
            </Typography>
        );
    }

    return (
        <Stack spacing={1} role="list" aria-label={descripcion}>
            {datos.map((dato) => {
                const valor = Number(dato.valor) || 0;
                const ancho = maximo > 0 ? (valor / maximo) * 100 : 0;

                return (
                    <Tooltip
                        key={dato.id}
                        title={dato.tooltip ?? `${dato.texto}: ${formatoValor(valor)}`}
                        placement="top"
                        arrow
                    >
                        <Box
                            role="listitem"
                            aria-label={`${dato.texto}: ${formatoValor(valor)}`}
                            sx={{
                                display: 'grid',
                                gridTemplateColumns: {
                                    xs: '110px 1fr 80px',
                                    sm: `${anchoEtiqueta}px 1fr 96px`
                                },
                                alignItems: 'center',
                                columnGap: 1.5,
                                py: 0.75,
                                px: 1,
                                borderRadius: 1,
                                '&:hover': { bgcolor: 'action.hover' }
                            }}
                        >
                            <Box sx={{ minWidth: 0 }}>
                                {dato.etiqueta ?? (
                                    <Typography variant="body2" noWrap>
                                        {dato.texto}
                                    </Typography>
                                )}
                            </Box>

                            <Box sx={{ height: 12, bgcolor: 'grey.100', borderRadius: '0 4px 4px 0' }}>
                                <Box
                                    sx={{
                                        height: '100%',
                                        width: `${ancho}%`,
                                        minWidth: valor > 0 ? 4 : 0,
                                        bgcolor: 'primary.main',
                                        borderRadius: '0 4px 4px 0',
                                        transition: 'width 0.4s ease'
                                    }}
                                />
                            </Box>

                            <Typography
                                variant="body2"
                                sx={{ fontWeight: 'bold', textAlign: 'right' }}
                            >
                                {formatoValor(valor)}
                            </Typography>
                        </Box>
                    </Tooltip>
                );
            })}
        </Stack>
    );
}

GraficoBarras.propTypes = {
    datos: PropTypes.arrayOf(
        PropTypes.shape({
            id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
            texto: PropTypes.string.isRequired,
            valor: PropTypes.number.isRequired,
            etiqueta: PropTypes.node,
            tooltip: PropTypes.string
        })
    ).isRequired,
    formatoValor: PropTypes.func,
    mensajeVacio: PropTypes.string,
    descripcion: PropTypes.string,
    anchoEtiqueta: PropTypes.number
};