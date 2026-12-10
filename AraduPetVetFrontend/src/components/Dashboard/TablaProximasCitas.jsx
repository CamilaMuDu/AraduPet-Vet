import { useTranslation } from 'react-i18next';
import {
    Button,
    Chip,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Typography
} from '@mui/material';
import VisibilityIcon from '@mui/icons-material/Visibility';
import { Link } from 'react-router-dom';
import PropTypes from 'prop-types';
import { textoSobreColor } from './DashboardFormatos';

export function TablaProximasCitas({ citas, mostrarVeterinario = false }) {
    const { t, i18n } = useTranslation('dashboard');
    const fechaVisible = (fecha) => {
        if (i18n.resolvedLanguage !== 'en') return fecha;
        const partes = String(fecha ?? '').match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
        return partes ? `${partes[2]}/${partes[1]}/${partes[3]}` : fecha;
    };
    if (!citas.length) {
        return (
            <Typography variant="body2" color="text.secondary" sx={{ py: 3 }}>
                {t('dashboard:integracion.nextAppointments.no_hay_citas_proximas_pendientes_de_atencion')}
            </Typography>
        );
    }

    const columnas = [
        t('dashboard:integracion.nextAppointments.fecha'),
        t('dashboard:integracion.nextAppointments.horario'),
        t('dashboard:integracion.nextAppointments.cliente'),
        t('dashboard:integracion.nextAppointments.mascota'),
        t('dashboard:integracion.nextAppointments.servicio'),
        ...(mostrarVeterinario ? [t('dashboard:integracion.nextAppointments.veterinario')] : []),
        t('dashboard:integracion.nextAppointments.estado'),
        t('dashboard:integracion.nextAppointments.detalle')
    ];

    return (
        <TableContainer>
            <Table size="small">
                <TableHead>
                    <TableRow>
                        {columnas.map((columna) => (
                            <TableCell key={columna} sx={{ fontWeight: 'bold' }}>
                                {columna}
                            </TableCell>
                        ))}
                    </TableRow>
                </TableHead>

                <TableBody>
                    {citas.map((cita) => (
                        <TableRow key={cita.id_cita} hover>
                            <TableCell>{fechaVisible(cita.fecha)}</TableCell>

                            <TableCell sx={{ whiteSpace: 'nowrap' }}>
                                {cita.horario}
                            </TableCell>

                            <TableCell>{cita.cliente}</TableCell>
                            <TableCell>{cita.mascota}</TableCell>
                            <TableCell>{cita.servicio}</TableCell>

                            {mostrarVeterinario && (
                                <TableCell>{cita.veterinario}</TableCell>
                            )}

                            <TableCell>
                                <Chip
                                    size="small"
                                    label={t(`estados.${cita.estado}`, { defaultValue: cita.estado })}
                                    sx={{
                                        bgcolor: cita.color || '#9e9e9e',
                                        color: textoSobreColor(cita.color)
                                    }}
                                />
                            </TableCell>

                            <TableCell>
                                <Button
                                    size="small"
                                    component={Link}
                                    to={`/reservas/detalle/${cita.id_cita}`}
                                    aria-label={t('dinamico.verDetalleCita', { id: cita.id_cita })}
                                >
                                    <VisibilityIcon />
                                </Button>
                            </TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </TableContainer>
    );
}

TablaProximasCitas.propTypes = {
    citas: PropTypes.arrayOf(
        PropTypes.shape({
            id_cita: PropTypes.number.isRequired,
            fecha: PropTypes.string.isRequired,
            horario: PropTypes.string.isRequired,
            cliente: PropTypes.string,
            mascota: PropTypes.string,
            servicio: PropTypes.string,
            veterinario: PropTypes.string,
            estado: PropTypes.string,
            color: PropTypes.string
        })
    ).isRequired,
    mostrarVeterinario: PropTypes.bool
};