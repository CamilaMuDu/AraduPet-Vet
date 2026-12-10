// Traducimos mensajes conocidos sin cambiar las respuestas del backend.
// Los mensajes no reconocidos se muestran tal como llegaron de la API.
const clavesMensajes = {
  'Debe ingresar correo y contraseña': 'server.missingCredentials',
  'Correo o contraseña incorrectos': 'server.invalidCredentials',
  'Usuario no habilitado': 'server.disabledUser',
  'El correo electrónico no es válido': 'server.invalidEmail',
  'La contraseña debe tener entre 8 y 72 bytes': 'server.passwordLength',
  'El correo electrónico ya está registrado': 'server.duplicateEmail',
  'La identificación ya está registrada': 'server.duplicateIdentification',
  'No se pudo registrar el usuario': 'feedback.registrationError',
  'No se pudo iniciar sesión. Inténtalo nuevamente.': 'feedback.loginError',
  'Usuario registrado correctamente': 'feedback.registrationSuccess',
  'La contraseña debe tener al menos 8 caracteres': 'validation.minimumPassword',
  'Las contraseñas no coinciden': 'validation.passwordMismatch',
};

const clavesCampos = {
  nombre: 'fields.fullName',
  identificacion: 'fields.identification',
  telefono: 'fields.phone',
  correo: 'fields.email',
  direccion: 'fields.address',
  fecha_nacimiento: 'fields.birthDate',
  contrasena: 'fields.password',
};

export function traducirMensajeAutenticacion(mensaje, t, claveAlternativa) {
  if (typeof mensaje !== 'string' || !mensaje.trim()) {
    return t(claveAlternativa);
  }

  const clave = clavesMensajes[mensaje];
  if (clave) return t(clave);

  const coincidencia = /^El campo (.+) es obligatorio$/.exec(mensaje);
  if (coincidencia) {
    const campo = coincidencia[1];
    const claveCampo = clavesCampos[campo];
    const nombreCampo = claveCampo ? t(claveCampo) : campo;
    return t('server.requiredField', { field: nombreCampo });
  }

  return mensaje;
}
