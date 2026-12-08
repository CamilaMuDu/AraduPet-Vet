import { Box, Paper, Stack, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import PropTypes from 'prop-types';

export function TarjetaIndicador({ titulo, valor, detalle, icono }) {
    return (
        <Paper
            variant="outlined"
            sx={{ p: 2.5, height: '100%', borderRadius: 2 }}
        >
            <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
                <Box
                    sx={{
                        width: 48,
                        height: 48,
                        borderRadius: '50%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                        color: 'primary.main',
                        bgcolor: (theme) => alpha(theme.palette.primary.main, 0.12)
                    }}
                >
                    {icono}
                </Box>

                <Box sx={{ minWidth: 0 }}>
                    <Typography variant="body2" color="text.secondary">
                        {titulo}
                    </Typography>

                    <Typography
                        variant="h5"
                        sx={{ fontWeight: 'bold', lineHeight: 1.3 }}
                    >
                        {valor}
                    </Typography>

                    {detalle && (
                        <Typography
                            variant="caption"
                            color="text.secondary"
                            sx={{ display: 'block', lineHeight: 1.4 }}
                        >
                            {detalle}
                            {detalle}
                        </Typography>
                    )}
                </Box>
            </Stack>
        </Paper>
    );
}

TarjetaIndicador.propTypes = {
    titulo: PropTypes.string.isRequired,
    valor: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
    detalle: PropTypes.string,
    icono: PropTypes.node
};