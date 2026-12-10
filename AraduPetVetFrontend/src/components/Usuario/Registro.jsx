import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    Box,
    Paper,
    Typography,
    TextField,
    Button,
    Alert,
    CircularProgress
} from "@mui/material";
import { useTranslation } from "react-i18next";
import { registrarUsuario } from "../../services/UsuarioService";
import { traducirMensajeAutenticacion } from "../../i18n/traducirMensajeAutenticacion";

export default function Registro() {
    const { t } = useTranslation('auth');
    const navigate = useNavigate();

    const [datos, setDatos] = useState({
        nombre: "",
        identificacion: "",
        telefono: "",
        correo: "",
        direccion: "",
        fecha_nacimiento: "",
        contrasena: "",
        confirmarContrasena: ""
    });

    const [error, setError] = useState("");
    const [exito, setExito] = useState("");
    const [cargando, setCargando] = useState(false);

    const handleChange = (event) => {
        const { name, value } = event.target;

        setDatos((anteriores) => ({
            ...anteriores,
            [name]: value
        }));
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        setError("");
        setExito("");

        if (datos.contrasena.length < 8) {
            setError("La contraseña debe tener al menos 8 caracteres");
            return;
        }

        if (datos.contrasena !== datos.confirmarContrasena) {
            setError("Las contraseñas no coinciden");
            return;
        }

        setCargando(true);

        try {
            const { confirmarContrasena, ...datosRegistro } = datos;
            const resultado = await registrarUsuario(datosRegistro);
            setExito(resultado);
        } catch (error) {
            setError(
                error.response?.data?.result ||
                "No se pudo registrar el usuario"
            );
        } finally {
            setCargando(false);
        }
    };

    return (
        <Box
            sx={{
                minHeight: "100vh",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                p: 3
            }}
        >
            <Paper
                elevation={4}
                sx={{
                    width: "100%",
                    maxWidth: 650,
                    p: 4,
                    borderRadius: 3
                }}
            >
                <Typography
                    variant="h4"
                    color="primary"
                    sx={{
                        textAlign: "center",
                        fontWeight: "bold"
                    }}
                >
                    AraduPet
                </Typography>

                <Typography
                    variant="h6"
                    sx={{ textAlign: "center", mb: 3 }}
                >
                    {t('register.title')}
                </Typography>

                {error && (
                    <Alert severity="error" sx={{ mb: 2 }}>
                        {traducirMensajeAutenticacion(error, t, 'feedback.registrationError')}
                    </Alert>
                )}

                {exito && (
                    <Alert severity="success" sx={{ mb: 2 }}>
                        {traducirMensajeAutenticacion(exito, t, 'feedback.registrationSuccess')}
                    </Alert>
                )}

                <Box component="form" onSubmit={handleSubmit}>
                    <TextField
                        label={t('fields.fullName')}
                        name="nombre"
                        value={datos.nombre}
                        onChange={handleChange}
                        fullWidth
                        required
                        margin="normal"
                    />

                    <TextField
                        label={t('fields.identification')}
                        name="identificacion"
                        value={datos.identificacion}
                        onChange={handleChange}
                        fullWidth
                        required
                        margin="normal"
                    />

                    <TextField
                        label={t('fields.phone')}
                        name="telefono"
                        type="tel"
                        value={datos.telefono}
                        onChange={handleChange}
                        fullWidth
                        required
                        margin="normal"
                    />

                    <TextField
                        label={t('fields.email')}
                        name="correo"
                        type="email"
                        value={datos.correo}
                        onChange={handleChange}
                        fullWidth
                        required
                        margin="normal"
                    />

                    <TextField
                        label={t('fields.address')}
                        name="direccion"
                        value={datos.direccion}
                        onChange={handleChange}
                        fullWidth
                        required
                        multiline
                        rows={2}
                        margin="normal"
                    />

                    <TextField
                        label={t('fields.birthDate')}
                        name="fecha_nacimiento"
                        type="date"
                        value={datos.fecha_nacimiento}
                        onChange={handleChange}
                        slotProps={{
                            inputLabel: { shrink: true }
                        }}
                        fullWidth
                        required
                        margin="normal"
                    />

                    <TextField
                        label={t('fields.password')}
                        name="contrasena"
                        type="password"
                        value={datos.contrasena}
                        onChange={handleChange}
                        fullWidth
                        required
                        margin="normal"
                        helperText={t('help.passwordMinimum')}
                    />

                    <TextField
                        label={t('fields.confirmPassword')}
                        name="confirmarContrasena"
                        type="password"
                        value={datos.confirmarContrasena}
                        onChange={handleChange}
                        fullWidth
                        required
                        margin="normal"
                    />

                    <Button
                        type="submit"
                        variant="contained"
                        fullWidth
                        disabled={cargando || Boolean(exito)}
                        sx={{ mt: 3, py: 1.5 }}
                    >
                        {cargando ? (
                            <CircularProgress
                                size={24}
                                color="inherit"
                            />
                        ) : (
                            t('register.submit')
                        )}
                    </Button>

                    <Button
                        fullWidth
                        sx={{ mt: 2 }}
                        onClick={() => navigate("/user/login")}
                    >
                        {t('register.loginPrompt')}
                    </Button>
                </Box>
            </Paper>
        </Box>
    );
}
