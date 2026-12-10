import { useTranslation } from 'react-i18next';
import { traducirMensajeBackend } from '../../i18n/traducirMensajeBackend';
import { useState } from 'react';
import PropTypes from 'prop-types';
import {
    Alert,
    Box,
    Button,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    InputAdornment,
    TextField,
    ToggleButton,
    ToggleButtonGroup,
    Typography
} from '@mui/material';
import PaymentsIcon from '@mui/icons-material/Payments';
import CreditCardIcon from '@mui/icons-material/CreditCard';
import PhoneIphoneIcon from '@mui/icons-material/PhoneIphone';
import FacturaService from '../../services/FacturaService';
import {
    formatoColones,
    calcularVuelto,
    METODOS_PAGO
} from './FacturaCalculos';

const ICONOS_PAGO = {
    'Efectivo': <PaymentsIcon sx={{ mr: 1 }} />,
    'Tarjeta': <CreditCardIcon sx={{ mr: 1 }} />,
    'SINPE Móvil': <PhoneIphoneIcon sx={{ mr: 1 }} />
};

export function DialogoRegistrarPago({
    abierto,
    factura,
    token,
    onCerrar,
    onPagoRegistrado
}) {
    const { t, i18n } = useTranslation('billing');

    const [metodoPago, setMetodoPago] = useState('');
    const [montoRecibido, setMontoRecibido] = useState('');
    const [referencia, setReferencia] = useState('');
    const [guardando, setGuardando] = useState(false);
    const [error, setError] = useState('');

    const total = Number(factura?.total) || 0;
    const pagoEfectivo = calcularVuelto(total, montoRecibido);
    const hayMonto = montoRecibido !== '';

    const limpiar = () => {
        setMetodoPago('');
        setMontoRecibido('');
        setReferencia('');
        setError('');
    };

    const cerrar = () => {
        if (guardando) return;
        limpiar();
        onCerrar();
    };

    const confirmarPago = async () => {

        if (!metodoPago) {
            setError(t('integracion.paymentDialog.seleccione_el_metodo_de_pago'));
            return;
        }

        if (metodoPago === 'Efectivo') {

            if (!hayMonto || Number(montoRecibido) <= 0) {
                setError(t('integracion.paymentDialog.ingrese_el_monto_recibido'));
                return;
            }

            if (pagoEfectivo.faltante > 0) {
                setError(
                    t('dinamico.elMontoNoCubre', { amount: formatoColones(pagoEfectivo.faltante) })
                );
                return;
            }
        }

        try {
            setGuardando(true);
            setError('');

            await FacturaService.registrarPago(
                factura.id_factura,
                {
                    metodo_pago: metodoPago,
                    monto_recibido: metodoPago === 'Efectivo'
                        ? Number(montoRecibido)
                        : null,
                    referencia_pago: metodoPago === 'Efectivo'
                        ? null
                        : referencia.trim() || null
                },
                token
            );

            limpiar();
            onPagoRegistrado();

        } catch (errorApi) {

            setError(
                traducirMensajeBackend(errorApi.response?.data?.result, i18n.language) ||
                t('integracion.paymentDialog.no_se_pudo_registrar_el_pago')
            );

        } finally {
            setGuardando(false);
        }
    };

    return (
        <Dialog
            open={abierto}
            onClose={cerrar}
            fullWidth
            maxWidth="sm"
        >
            <DialogTitle sx={{ color: '#174A5B', fontWeight: 'bold' }}>
                {t('integracion.paymentDialog.registrar_pago_de_la_factura_n_o')} {factura?.id_factura}
            </DialogTitle>

            <DialogContent>

                <Typography variant="h5" sx={{ fontWeight: 'bold', mb: 2 }}>
                    {t('integracion.paymentDialog.total_a_pagar')} {formatoColones(total)}
                </Typography>

                {error && (
                    <Alert severity="error" sx={{ mb: 2 }}>
                        {error}
                    </Alert>
                )}

                <ToggleButtonGroup
                    exclusive
                    color="success"
                    value={metodoPago}
                    disabled={guardando}
                    onChange={(event, valor) => {
                        if (valor !== null) {
                            setMetodoPago(valor);
                            setError('');
                        }
                    }}
                    aria-label={t('integracion.paymentDialog.metodo_de_pago')}
                    sx={{ flexWrap: 'wrap', mb: 2 }}
                >
                    {METODOS_PAGO.map(metodo => (
                        <ToggleButton
                            key={metodo}
                            value={metodo}
                            sx={{ px: 2.5 }}
                        >
                            {ICONOS_PAGO[metodo]}
                            {t(`metodosPago.${metodo}`, { defaultValue: metodo })}
                        </ToggleButton>
                    ))}
                </ToggleButtonGroup>

                {metodoPago === 'Efectivo' && (
                    <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>

                        <TextField
                            type="number"
                            label={t('integracion.paymentDialog.monto_recibido')}
                            value={montoRecibido}
                            disabled={guardando}
                            onChange={(event) => setMontoRecibido(event.target.value)}
                            sx={{ flex: 1, minWidth: 200 }}
                            slotProps={{
                                htmlInput: { min: 0, step: 100 },
                                input: {
                                    startAdornment: (
                                        <InputAdornment position="start">
                                            ₡
                                        </InputAdornment>
                                    )
                                }
                            }}
                        />

                        {hayMonto && (
                            pagoEfectivo.faltante > 0 ? (
                                <Alert severity="warning" sx={{ flex: 1, minWidth: 200 }}>
                                    {t('integracion.paymentDialog.faltan')} <strong>{formatoColones(pagoEfectivo.faltante)}</strong>
                                </Alert>
                            ) : (
                                <Alert severity="success" sx={{ flex: 1, minWidth: 200 }}>
                                    {t('integracion.paymentDialog.vuelto')} <strong>{formatoColones(pagoEfectivo.vuelto)}</strong>
                                </Alert>
                            )
                        )}
                    </Box>
                )}

                {(metodoPago === 'Tarjeta' || metodoPago === 'SINPE Móvil') && (
                    <TextField
                        fullWidth
                        label={
                            metodoPago === 'Tarjeta'
                                ? t('integracion.paymentDialog.n_o_de_autorizacion_opcional')
                                : t('integracion.paymentDialog.n_o_de_comprobante_sinpe_opcional')
                        }
                        value={referencia}
                        disabled={guardando}
                        onChange={(event) => setReferencia(event.target.value)}
                        helperText={t('dinamico.seCobraMontoExacto', { amount: formatoColones(total) })}
                        slotProps={{ htmlInput: { maxLength: 50 } }}
                    />
                )}

            </DialogContent>

            <DialogActions sx={{ px: 3, pb: 2 }}>
                <Button
                    variant="outlined"
                    onClick={cerrar}
                    disabled={guardando}
                >
                    {t('integracion.paymentDialog.cancelar')}
                </Button>

                <Button
                    variant="contained"
                    color="success"
                    onClick={confirmarPago}
                    disabled={guardando}
                >
                    {guardando ? t('integracion.paymentDialog.registrando') : t('integracion.paymentDialog.confirmar_pago')}
                </Button>
            </DialogActions>
        </Dialog>
    );
}

DialogoRegistrarPago.propTypes = {
    abierto: PropTypes.bool.isRequired,
    factura: PropTypes.object,
    token: PropTypes.string,
    onCerrar: PropTypes.func.isRequired,
    onPagoRegistrado: PropTypes.func.isRequired
};
