import { traducirMensajeBackend } from '../../i18n/traducirMensajeBackend';
import { useTranslation } from 'react-i18next';
import { useState, useEffect } from "react";
import {
    Box,
    Typography,
    Paper,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Select,
    MenuItem,
    Button,
    Alert,
    CircularProgress
} from "@mui/material";

import { useAuth } from "../../context/AuthContext";

import {
    obtenerUsuarios,
    actualizarRolUsuario
} from "../../services/UsuarioService";

export default function ListaUsuarios() {
  const { t, i18n } = useTranslation('management');


    const { token } = useAuth();

    const [usuarios, setUsuarios] = useState([]);
    const [roles, setRoles] = useState({});
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState("");
    const [exito, setExito] = useState("");
    const [guardando, setGuardando] = useState(null);
    useEffect(() => {

        const cargarUsuarios = async () => {
            try {
                setCargando(true);
                setError("");

                const resultado = await obtenerUsuarios(token);

                setUsuarios(resultado);

                const rolesIniciales = {};

                resultado.forEach((usuario) => {
                    rolesIniciales[usuario.id_usuario] = Number(usuario.id_rol);
                });

                setRoles(rolesIniciales);

            } catch (error) {
                setError(
                    error.response?.data?.result ||
                    t('listaUsuarios.noSePudieronCargarLosUsuarios')
                );
            } finally {
                setCargando(false);
            }
        };

        if (token) {
            cargarUsuarios();
        }

    }, [token]);

    const handleCambioRol = (id, nuevoRol) => {
        setRoles((prev) => ({
            ...prev,
            [id]: Number(nuevoRol)
        }));
    };

    const handleGuardarRol = async (id) => {
        try {
            setGuardando(id);
            setError("");
            setExito("");

            const nuevoRol = roles[id];

            const resultado = await actualizarRolUsuario(
                id,
                nuevoRol,
                token
            );

            setUsuarios((prev) =>
                prev.map((usuario) =>
                    usuario.id_usuario === id
                        ? {
                            ...usuario,
                            id_rol: nuevoRol,
                            rol: nuevoRol === 2
                                ? "Encargado"
                                : "Cliente"
                        }
                        : usuario
                )
            );

            setExito(resultado);

        } catch (error) {
            setError(
                error.response?.data?.result ||
                t('listaUsuarios.noSePudoActualizarElRol')
            );
        } finally {
            setGuardando(null);
        }
    };

    if (cargando) {
        return (
            <Box sx={{
                display: "flex",
                justifyContent: "center",
                mt: 5
            }}>
                <CircularProgress />
            </Box>
        );
    }

    return (
        <Box sx={{ p: 3 }}>

            <Typography variant="h4" gutterBottom>
                {t('listaUsuarios.mantenimientoDeUsuarios')}
            </Typography>

            <Typography color="text.secondary" sx={{ mb: 3 }}>
                {t('listaUsuarios.administracionDeUsuariosYAsignacionDeRoles')}
            </Typography>

            {error && (
                <Alert severity="error" sx={{ mb: 2 }}>
                    {traducirMensajeBackend(error, i18n.resolvedLanguage)}
                </Alert>
            )}

            {exito && (
                <Alert severity="success" sx={{ mb: 2 }}>
                    {traducirMensajeBackend(exito, i18n.resolvedLanguage)}
                </Alert>
            )}

            <TableContainer component={Paper} elevation={3}>
                <Table>

                    <TableHead>
                        <TableRow sx={{ backgroundColor: "#149c4f" }}>
                            {[
                                t('listaUsuarios.id'),
                                t('listaUsuarios.nombre'),
                                t('listaUsuarios.identificacion'),
                                t('listaUsuarios.correo'),
                                t('listaUsuarios.telefono'),
                                t('listaUsuarios.estado'),
                                "Rol",
                                t('listaUsuarios.acciones')
                            ].map((titulo) => (
                                <TableCell
                                    key={titulo}
                                    sx={{
                                        color: "white",
                                        fontWeight: "bold"
                                    }}
                                >
                                    {titulo}
                                </TableCell>
                            ))}
                        </TableRow>
                    </TableHead>

                    <TableBody>
                        {usuarios.map((usuario) => (
                            <TableRow key={usuario.id_usuario} hover>

                                <TableCell>
                                    {usuario.id_usuario}
                                </TableCell>

                                <TableCell>
                                    {usuario.nombre}
                                </TableCell>

                                <TableCell>
                                    {usuario.identificacion}
                                </TableCell>

                                <TableCell>
                                    {usuario.correo}
                                </TableCell>

                                <TableCell>
                                    {usuario.telefono}
                                </TableCell>

                                <TableCell>
                                    {t('common:states.' + usuario.estado, { defaultValue: usuario.estado })}
                                </TableCell>

                                <TableCell>
                                    {Number(usuario.id_rol) === 1 ? (
                                        <Typography fontWeight="bold">
                                            {t('listaUsuarios.administrador')}
                                        </Typography>
                                    ) : (
                                        <Select
                                            size="small"
                                            value={roles[usuario.id_usuario]}
                                            disabled={guardando !== null}
                                            onChange={(e) =>
                                                handleCambioRol(
                                                    usuario.id_usuario,
                                                    e.target.value
                                                )
                                            }
                                            sx={{ minWidth: 140 }}
                                        >
                                            <MenuItem value={2}>
                                                {t('listaUsuarios.encargado')}
                                            </MenuItem>

                                            <MenuItem value={3}>
                                                {t('listaUsuarios.cliente')}
                                            </MenuItem>
                                        </Select>
                                    )}
                                </TableCell>

                                <TableCell>
                                    {Number(usuario.id_rol) !== 1 && (
                                        <Button
                                            variant="contained"
                                            color="success"
                                            size="small"
                                            disabled={
                                                guardando !== null ||
                                                roles[usuario.id_usuario] ===
                                                Number(usuario.id_rol)
                                            }
                                            onClick={() =>
                                                handleGuardarRol(
                                                    usuario.id_usuario
                                                )
                                            }
                                        >
                                            {guardando === usuario.id_usuario
                                                ? t('listaUsuarios.guardando')
                                                : t('listaUsuarios.guardar')}
                                        </Button>
                                    )}
                                </TableCell>

                            </TableRow>
                        ))}
                    </TableBody>

                </Table>
            </TableContainer>
        </Box>
    );
}

