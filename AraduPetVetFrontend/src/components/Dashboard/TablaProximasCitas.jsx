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
    if (!citas.length) {
        return (
            <Typography variant="body2" color="text.secondary" sx={{ py: 3 }}>
                No hay citas próximas pendientes de atención.
            </Typography>
        );
    }

    const columnas = [
        'Fecha',
        'Horario',
        'Cliente',
        'Mascota',
        'Servicio',
        ...(mostrarVeterinario ? ['Veterinario'] : []),
        'Estado',
        'Detalle'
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
                            <TableCell>{cita.fecha}</TableCell>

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
                                    label={cita.estado}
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
                                    aria-label={`Ver detalle de la cita ${cita.id_cita}`}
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