import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Box,
  Paper,
  Typography,
  TextField,
  Button,
  Alert,
  CircularProgress,
} from "@mui/material";
import { useTranslation } from "react-i18next";
import { loginUsuario } from "../../services/UsuarioService";
import { useAuth } from "../../context/AuthContext";
import { traducirMensajeAutenticacion } from "../../i18n/traducirMensajeAutenticacion";

export default function Login() {
  const { t } = useTranslation('auth');
  const navigate = useNavigate();
  const { login } = useAuth();

  const [correo, setCorreo] = useState("");
  const [contrasena, setContrasena] = useState("");
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setCargando(true);

    try {
      const resultado = await loginUsuario(correo, contrasena);
      login(resultado);
      navigate("/");
    } catch (error) {
      setError(
        error.response?.data?.result ||
        "No se pudo iniciar sesión. Inténtalo nuevamente."
      );
    } finally {
      setCargando(false);
    }
  };

  return (
    <Box
      sx={{
        minHeight: "80vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        p: 3,
      }}
    >
      <Paper
        elevation={4}
        sx={{
          width: "100%",
          maxWidth: 420,
          p: 4,
          borderRadius: 3,
        }}
      >
        <Typography
          variant="h4"
          textAlign="center"
          fontWeight="bold"
          color="primary"
          gutterBottom
        >
          AraduPet
        </Typography>

        <Typography
          variant="h6"
          textAlign="center"
          sx={{ mb: 3 }}
        >
          {t('login.title')}
        </Typography>

        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {traducirMensajeAutenticacion(error, t, 'feedback.loginError')}
          </Alert>
        )}

        <Box component="form" onSubmit={handleSubmit}>
          <TextField
            label={t('fields.email')}
            type="email"
            fullWidth
            required
            margin="normal"
            value={correo}
            onChange={(e) => setCorreo(e.target.value)}
          />

          <TextField
            label={t('fields.password')}
            type="password"
            fullWidth
            required
            margin="normal"
            value={contrasena}
            onChange={(e) => setContrasena(e.target.value)}
          />

          <Button
            type="submit"
            variant="contained"
            fullWidth
            disabled={cargando}
            sx={{ mt: 3, py: 1.5 }}
          >
            {cargando ? (
              <CircularProgress size={24} color="inherit" />
            ) : (
              t('login.submit')
            )}
          </Button>
          <Button
            type="button"
            fullWidth
            sx={{ mt: 2 }}
            onClick={() => navigate("/user/registro")}
          >
            {t('login.registerPrompt')}
          </Button>
        </Box>
      </Paper>
    </Box>
  );
}
