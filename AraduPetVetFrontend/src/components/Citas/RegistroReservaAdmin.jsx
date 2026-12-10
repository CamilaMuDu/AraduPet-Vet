import { useTranslation } from 'react-i18next';
import { useState } from 'react';
import { Alert, Box, Button, Container } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import ReservaFormulario from './ReservaFormulario';
export default function RegistroReservaAdmin() {
  const { t, i18n } = useTranslation('reservations');

  const navigate = useNavigate();
  const [mensaje, setMensaje] = useState('');
  return <Container maxWidth="lg" sx={{ py: 3 }}>
    {mensaje && <Alert severity="success">{mensaje}</Alert>}
    <ReservaFormulario administrativo alCancelar={() => navigate('/citas')}
      alCrear={datos => { setMensaje(t('registroReservaAdmin.registradaConProforma', { cita: datos.id_cita, factura: datos.id_factura })); navigate('/citas', { state: { mensaje: t('registroReservaAdmin.creadaCorrectamente', { cita: datos.id_cita }) } }); }} />
    <Box sx={{ textAlign: 'center' }}><Button onClick={() => navigate('/citas')}>{t('registroReservaAdmin.volverAlHistorial')}</Button></Box>
  </Container>;
}
