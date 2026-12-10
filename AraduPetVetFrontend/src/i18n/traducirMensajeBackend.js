// Solo traduce mensajes conocidos de la API en la interfaz.
// Los valores enviados a PHP y los datos de MariaDB no se modifican.
const mensajesEn = {
  'No se pudo procesar la solicitud.': 'Could not process the request.',
  'Cita no encontrada o sin permisos.': 'Appointment not found or access denied.',
  'Se requiere un JSON válido.': 'Valid JSON is required.',
  'No se pudo guardar la reserva y su proforma.': 'Could not save the reservation and its proforma.',
  'No tiene acceso a las mascotas de otro cliente.': 'You cannot access another customer’s pets.',
  'Solo el personal autorizado puede consultar clientes.': 'Only authorized staff can view customers.',
  'La mascota no pertenece al cliente o no está activa.': 'The pet does not belong to the customer or is inactive.',
  'El cliente no está habilitado.': 'The customer is not enabled.',
  'No se pudo bloquear la agenda. Vuelva a intentarlo.': 'Could not lock the schedule. Please try again.',
  'La hora seleccionada ya no está disponible.': 'The selected time is no longer available.',
  'No se pudo registrar la cita.': 'Could not register the appointment.',
  'No se pudo registrar la proforma.': 'Could not register the proforma.',
  'No se pudo registrar el detalle de la proforma.': 'Could not register the proforma details.',
  'El servicio seleccionado no está disponible.': 'The selected service is unavailable.',
  'La fecha debe ser válida y no anterior a hoy.': 'Enter a valid date that is not before today.',
  'Seleccione una hora disponible, en intervalos de 15 minutos.': 'Select an available time in 15-minute intervals.',
  'Fecha inválida. Utilice YYYY-MM-DD.': 'Invalid date. Use YYYY-MM-DD.',
  'Factura no encontrada': 'Invoice not found',
  'Método no permitido': 'Method not allowed',
  'Los datos enviados no son válidos': 'The submitted data is invalid',
  'Factura registrada correctamente': 'Invoice registered successfully',
  'No se pudo registrar la factura': 'Could not register the invoice',
  'Proforma facturada correctamente': 'Proforma invoiced successfully',
  'No se pudo facturar la proforma': 'Could not invoice the proforma',
  'El tipo de elemento no es válido': 'The item type is invalid',
  'El producto o servicio no existe o está inactivo': 'The product or service does not exist or is inactive',
  'El precio del elemento no es válido': 'The item price is invalid',
  'El porcentaje de IVA no está configurado': 'The VAT rate is not configured',
  'El porcentaje de IVA no es válido': 'The VAT rate is invalid',
  'El cliente no existe o no está activo': 'The customer does not exist or is inactive',
  'Rol no autorizado para registrar facturas': 'Role not authorized to register invoices',
  'El veterinario no existe, está inactivo o no está autorizado': 'The veterinarian does not exist, is inactive or is not authorized',
  'El ID del cliente no es válido': 'Invalid customer ID',
  'El ID del encargado no es válido': 'Invalid staff ID',
  'El ID de la factura no es válido': 'Invalid invoice ID',
  'Rol no autorizado': 'Unauthorized role',
  'El encargado no tiene un veterinario activo asociado': 'There is no active veterinarian associated with this staff account',
  'El veterinario no corresponde al asignado': 'The veterinarian does not match the assigned professional',
  'Debe agregar al menos un producto o servicio': 'Add at least one product or service',
  'El formato del detalle no es válido': 'Invalid invoice detail format',
  'El importe supera el máximo permitido': 'The amount exceeds the allowed maximum',
  'No se pudo registrar el detalle': 'Could not register the invoice detail',
  'La proforma no existe': 'The proforma does not exist',
  'La factura ya fue registrada o no es una proforma': 'The invoice is already registered or is not a proforma',
  'No se pudo actualizar la proforma': 'Could not update the proforma',
  'No se pudieron eliminar los detalles anteriores': 'Could not remove the previous details',
  'La fecha debe tener el formato YYYY-MM-DD.': 'Date must use the YYYY-MM-DD format.',
  'La fecha del bloqueo no es válida.': 'The block date is invalid.',
  'No se pueden registrar bloqueos en fechas anteriores a hoy.': 'Blocks cannot be registered for past dates.',
  'Las horas deben tener el formato HH:MM o HH:MM:SS.': 'Times must use HH:MM or HH:MM:SS format.',
  'La hora final debe ser mayor que la hora inicial.': 'The end time must be later than the start time.',
  'El motivo debe ser un texto.': 'The reason must be text.',
  'El motivo no puede superar los 150 caracteres.': 'The reason cannot exceed 150 characters.',
  'El veterinario no existe o se encuentra inactivo.': 'The veterinarian does not exist or is inactive.',
  'El bloqueo debe estar completamente dentro del horario de atención del veterinario.': 'The block must be entirely within the veterinarian’s working hours.',
  'Ya existe un bloqueo registrado que se superpone con el rango de horas seleccionado.': 'An existing block overlaps the selected time range.',
  'No se puede registrar el bloqueo porque existen citas pendientes o confirmadas en ese rango de horas.': 'The block cannot be registered because pending or confirmed appointments exist in that time range.',
  'No se pudo registrar el bloqueo.': 'Could not register the block.',
  'Bloqueo registrado correctamente.': 'Block registered successfully.',
  'El bloqueo seleccionado no existe.': 'The selected block does not exist.',
  'No se pudo eliminar el bloqueo.': 'Could not delete the block.',
  'Bloqueo eliminado correctamente.': 'Block deleted successfully.',
  'Pago registrado correctamente': 'Payment recorded successfully',
  'No se pudo registrar el pago': 'Could not record payment',
  'Solo se puede registrar el pago de una factura emitida': 'Payment can only be recorded for an issued invoice',
  'La factura ya está pagada': 'The invoice is already paid',
  'No puede registrar pagos de facturas de otro veterinario': 'You cannot record payments for another veterinarian’s invoices',
  'La factura no existe': 'The invoice does not exist',
  'Rol no autorizado para registrar pagos': 'Your role cannot record payments',
  'Seleccione un método de pago válido: Efectivo, Tarjeta o SINPE Móvil': 'Select a valid payment method: Cash, Card, or SINPE Móvil',
  'El monto recibido no cubre el total de la factura': 'The amount received does not cover the invoice total',
  'La reservación asociada no existe': 'The linked reservation does not exist',
  'El producto no existe': 'The product does not exist',
  'No se pudo actualizar el inventario': 'Could not update inventory',
  'Fecha inválida. Utilice el formato AAAA-MM-DD.': 'Invalid date. Use YYYY-MM-DD format.',
  'La fecha indicada no existe en el calendario.': 'The specified calendar date does not exist.',
  'Solo el personal autorizado puede consultar el dashboard.': 'Only authorized staff may view the dashboard.',
  'No se pudo cargar el dashboard.': 'Could not load the dashboard.',
  'El campo Descuento debe ser un número válido': 'The discount must be a valid number',
  'La fecha del bloqueo no es válida.': 'The block date is invalid.'

};

export function traducirMensajeBackend(mensaje, idioma) {
  if (typeof mensaje !== 'string' || !idioma?.startsWith('en')) return mensaje;
  const original = mensaje.trim();
  if (mensajesEn[original]) return mensajesEn[original];

  // Traducción de errores con números o nombres variables, sin alterar la información.
  const stock = original.match(/^No hay suficientes existencias de (.+)\. Disponibles: (\d+)$/);
  if (stock) return `Not enough stock for ${stock[1]}. Available: ${stock[2]}`;

  const campoNumerico = original.match(/^El campo (.+) debe ser un número (entero positivo|válido)$/);
  if (campoNumerico) return `The field ${campoNumerico[1]} must be a valid ${campoNumerico[2] === 'entero positivo' ? 'positive integer' : 'number'}`;

  const rango = original.match(/^El campo (.+) está fuera del rango permitido$/);
  if (rango) return `The field ${rango[1]} is outside the allowed range`;

  const limite = original.match(/^El campo (.+) admite como máximo (\d+) caracteres$/);
  if (limite) return `The field ${limite[1]} allows at most ${limite[2]} characters`;

  const cita = original.match(/^La reservación N\.º (\d+) está en estado "([^"]+)"\. Solo se puede facturar cuando está (.+)$/);
  if (cita) return `Reservation No. ${cita[1]} is currently ${cita[2]}. Invoicing is only allowed when ${cita[3]}`;

  // Algunos errores incluyen el nombre del campo validado por el backend.
  if (original.endsWith(' inválido.')) return original.replace(' inválido.', ' is invalid.');
  return mensaje;
}
