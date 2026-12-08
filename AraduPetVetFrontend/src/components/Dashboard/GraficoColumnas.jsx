import { Box, Stack, Tooltip, Typography } from '@mui/material';
import PropTypes from 'prop-types';

export function GraficoColumnas({
    datos,
    formatoValor = (valor) => valor,
    altura = 180,
    descripcion
}) {
    const maximo = Math.max(0, ...datos.map((dato) => Number(dato.valor) || 0));
    const ultimo = datos.length - 1;

    return (
        <Box role="list" aria-label={descripcion}>
            <Stack
                direction="row"
                spacing={1}
                sx={{
                    alignItems: 'flex-end',
                    height: altura,
                    borderBottom: 1,
                    borderColor: 'divider',
                    pt: 3
                }}
            >
                {datos.map((dato, indice) => {
                    const valor = Number(dato.valor) || 0;
                    const alto = maximo > 0 ? (valor / maximo) * 100 : 0;

                    return (
                        <Tooltip
                            key={dato.id}
                            title={`${dato.textoLargo ?? dato.texto}: ${formatoValor(valor)}`}
                            placement="top"
                            arrow
                        >
                            <Box
                                role="listitem"
                                aria-label={`${dato.textoLargo ?? dato.texto}: ${formatoValor(valor)}`}
                                sx={{
                                    flex: 1,
                                    height: '100%',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    justifyContent: 'flex-end',
                                    alignItems: 'center',
                                    borderRadius: 1,
                                    cursor: 'default',
                                    '&:hover': { bgcolor: 'action.hover' }
                                }}
                            >
                                {indice === ultimo && (
                                    <Typography
                                        variant="caption"
                                        sx={{ fontWeight: 'bold', mb: 0.5, whiteSpace: 'nowrap' }}
                                    >
                                        {formatoValor(valor)}
                                    </Typography>
                                )}

                                <Box
                                    sx={{
                                        width: '60%',
                                        maxWidth: 40,
                                        height: `${alto}%`,
                                        minHeight: valor > 0 ? 4 : 0,
                                        bgcolor: 'primary.main',
                                        borderRadius: '4px 4px 0 0',
                                        transition: 'height 0.4s ease'
                                    }}
                                />
                            </Box>
                        </Tooltip>
                    );
                })}
            </Stack>

            <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
                {datos.map((dato, indice) => (
                    <Typography
                        key={dato.id}
                        variant="caption"
                        color={indice === ultimo ? 'text.primary' : 'text.secondary'}
                        sx={{
                            flex: 1,
                            textAlign: 'center',
                            fontWeight: indice === ultimo ? 'bold' : 'normal',
                        }}
                    >
                        {dato.texto}
                    </Typography>
                ))}
            </Stack>
        </Box>
    );
}

GraficoColumnas.propTypes = {
    datos: PropTypes.arrayOf(
        PropTypes.shape({
            id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
            texto: PropTypes.string.isRequired,
            textoLargo: PropTypes.string,
            valor: PropTypes.number.isRequired
        })
    ).isRequired,
    formatoValor: PropTypes.func,
    altura: PropTypes.number,
    descripcion: PropTypes.string
};