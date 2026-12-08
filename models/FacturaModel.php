<?php

class FacturaModel
{
    public $enlace;

    private const METODOS_PAGO = ['Efectivo', 'Tarjeta', 'SINPE Móvil'];

    private const ESTADOS_CITA_FACTURABLES = ['En proceso', 'Completada'];

    private const IVA_PRODUCTOS = 13;

    private const MONTO_MAXIMO = 99999999.99;

    public function __construct()
    {
        $this->enlace = new MySqlConnect();
    }

    private function validarEntero($valor, $campo)
    {
        $numero = filter_var($valor, FILTER_VALIDATE_INT);

        if ($numero === false || $numero <= 0) {
            throw new InvalidArgumentException(
                "El campo $campo debe ser un número entero positivo"
            );
        }

        return $numero;
    }

    private function validarDecimal($valor, $campo, $minimo, $maximo)
    {
        if ($valor === null || $valor === '' || !is_numeric($valor)) {
            throw new InvalidArgumentException(
                "El campo $campo debe ser un número válido"
            );
        }

        $numero = round((float) $valor, 2);

        if ($numero < $minimo || $numero > $maximo) {
            throw new InvalidArgumentException(
                "El campo $campo está fuera del rango permitido"
            );
        }

        return $numero;
    }

    private function textoOpcional($valor, $campo, $largoMaximo)
    {
        if ($valor === null) {
            return "NULL";
        }

        if (!is_string($valor)) {
            throw new InvalidArgumentException(
                "El campo $campo no es válido"
            );
        }

        $texto = trim(strip_tags($valor));

        if ($texto === '') {
            return "NULL";
        }

        if (mb_strlen($texto) > $largoMaximo) {
            throw new InvalidArgumentException(
                "El campo $campo admite como máximo $largoMaximo caracteres"
            );
        }

        return "'" . $this->enlace->escapeString($texto) . "'";
    }

    private function obtenerElementoFactura($tipo, $id)
    {
        $id = $this->validarEntero($id, "ID del elemento");

        if ($tipo === "Producto") {

            $ivaProductos = self::IVA_PRODUCTOS;

            $vSql = "SELECT
                        id_producto AS id,
                        nombre,
                        precio,
                        $ivaProductos AS porcentaje_iva
                    FROM producto
                    WHERE id_producto = $id
                        AND estado = 1";

        } elseif ($tipo === "Servicio") {

            $vSql = "SELECT
                        id_servicio AS id,
                        nombre,
                        precio,
                        porcentaje_iva
                    FROM servicio
                    WHERE id_servicio = $id
                        AND estado = 1";

        } else {
            throw new InvalidArgumentException(
                "El tipo de elemento no es válido"
            );
        }

        $resultado = $this->enlace->executeSQL($vSql);

        if (empty($resultado)) {
            throw new InvalidArgumentException(
                "El producto o servicio no existe o está inactivo"
            );
        }
        return $resultado[0];
    }

    private function calcularDetalle($detalle, $porcentajeDescuento)
    {
        $tipo = $detalle->tipo ?? '';

        $id = $this->validarEntero(
            $detalle->id ?? null,
            "ID del elemento"
        );

        $cantidad = $this->validarEntero(
            $detalle->cantidad ?? null,
            "Cantidad"
        );

        $elemento = $this->obtenerElementoFactura($tipo, $id);

        $precioUnitario = (float) $elemento->precio;

        if ($precioUnitario < 0) {
            throw new InvalidArgumentException(
                "El precio del elemento no es válido"
            );
        }

        if (!isset($elemento->porcentaje_iva) || !is_numeric($elemento->porcentaje_iva)) {
            throw new InvalidArgumentException("El porcentaje de IVA no está configurado");
        }

        $porcentajeIVA = (float) $elemento->porcentaje_iva;

        if ($porcentajeIVA < 0 || $porcentajeIVA > 13) {
            throw new InvalidArgumentException("El porcentaje de IVA no es válido");
        }

        $subtotal = round($precioUnitario * $cantidad, 2);
        $descuento = round($subtotal * $porcentajeDescuento / 100, 2);
        $baseImponible = round($subtotal - $descuento, 2);
        $impuesto = round($baseImponible * $porcentajeIVA / 100, 2);
        $total = round($baseImponible + $impuesto, 2);

        return [
            "id_producto" => $tipo === "Producto" ? $id : null,
            "id_servicio" => $tipo === "Servicio" ? $id : null,
            "cantidad" => $cantidad,
            "precio_unitario" => $precioUnitario,
            "subtotal" => $subtotal,
            "descuento" => $descuento,
            "impuesto" => $impuesto,
            "total" => $total,
            "observaciones" => $this->textoOpcional(
                $detalle->observaciones ?? null,
                "Observaciones del detalle",
                150
            )
        ];
    }

    private function calcularFactura($detalles, $porcentajeDescuento)
    {
        $lineas = [];
        $subtotal = 0;
        $descuento = 0;
        $impuesto = 0;
        $total = 0;

        foreach ($detalles as $detalle) {

            if (!is_object($detalle)) {
                throw new InvalidArgumentException(
                    "El formato del detalle no es válido"
                );
            }

            $linea = $this->calcularDetalle($detalle, $porcentajeDescuento);

            $lineas[] = $linea;

            $subtotal += $linea["subtotal"];
            $descuento += $linea["descuento"];
            $impuesto += $linea["impuesto"];
            $total += $linea["total"];
        }

        $totales = [
            "lineas" => $lineas,
            "subtotal" => round($subtotal, 2),
            "descuento" => round($descuento, 2),
            "impuesto" => round($impuesto, 2),
            "total" => round($total, 2)
        ];

        if (
            $totales["subtotal"] > self::MONTO_MAXIMO ||
            $totales["impuesto"] > self::MONTO_MAXIMO ||
            $totales["total"] > self::MONTO_MAXIMO
        ) {
            throw new InvalidArgumentException(
                "El importe supera el máximo permitido"
            );
        }

        return $totales;
    }

    private function validarPago($datos, $total)
    {
        $metodo = $datos->metodo_pago ?? null;

        if (!is_string($metodo) || !in_array($metodo, self::METODOS_PAGO, true)) {
            throw new InvalidArgumentException(
                "Seleccione un método de pago válido: Efectivo, Tarjeta o SINPE Móvil"
            );
        }

        if ($metodo === "Efectivo") {

            $montoRecibido = $this->validarDecimal(
                $datos->monto_recibido ?? null,
                "Monto recibido",
                0,
                self::MONTO_MAXIMO
            );

            if ($montoRecibido < $total) {
                throw new InvalidArgumentException(
                    "El monto recibido no cubre el total de la factura"
                );
            }

            $vuelto = round($montoRecibido - $total, 2);
            $referencia = "NULL";

        } else {

            $montoRecibido = $total;
            $vuelto = 0;
            $referencia = $this->textoOpcional(
                $datos->referencia_pago ?? null,
                "Referencia de pago",
                50
            );
        }

        return [
            "metodo" => "'" . $this->enlace->escapeString($metodo) . "'",
            "monto_recibido" => $montoRecibido,
            "vuelto" => $vuelto,
            "referencia" => $referencia
        ];
    }

    private function validarCitaFacturable($idCita)
    {
        if ($idCita === null) {
            return;
        }

        $idCita = $this->validarEntero($idCita, "Reservación");

        $vSql = "SELECT
                    ec.nombre AS estado
                FROM cita c
                INNER JOIN estado_cita ec
                    ON c.id_estado = ec.id_estado
                WHERE c.id_cita = $idCita";

        $resultado = $this->enlace->executeSQL($vSql);

        if (empty($resultado)) {
            throw new InvalidArgumentException(
                "La reservación asociada no existe"
            );
        }

        $estado = $resultado[0]->estado;

        if (!in_array($estado, self::ESTADOS_CITA_FACTURABLES, true)) {
            throw new InvalidArgumentException(
                "La reservación N.º $idCita está en estado \"$estado\". " .
                "Solo se puede facturar cuando está " .
                implode(" o ", self::ESTADOS_CITA_FACTURABLES)
            );
        }
    }

    private function descontarInventario($lineas)
    {
        $cantidades = [];

        foreach ($lineas as $linea) {
            if ($linea["id_producto"] !== null) {
                $idProducto = $linea["id_producto"];
                $cantidades[$idProducto] =
                    ($cantidades[$idProducto] ?? 0) + $linea["cantidad"];
            }
        }

        foreach ($cantidades as $idProducto => $cantidad) {

            $vSql = "SELECT
                        nombre,
                        stock
                    FROM producto
                    WHERE id_producto = $idProducto
                    FOR UPDATE";

            $resultado = $this->enlace->executeSQL($vSql);

            if (empty($resultado)) {
                throw new InvalidArgumentException(
                    "El producto no existe"
                );
            }

            $producto = $resultado[0];

            if ((int) $producto->stock < $cantidad) {
                throw new InvalidArgumentException(
                    "No hay suficientes existencias de {$producto->nombre}. " .
                    "Disponibles: {$producto->stock}"
                );
            }

            $vSqlInventario = "UPDATE producto
                            SET stock = stock - $cantidad
                            WHERE id_producto = $idProducto
                                AND stock >= $cantidad";

            if ($this->enlace->executeSQL_DML($vSqlInventario) !== 1) {
                throw new RuntimeException(
                    "No se pudo actualizar el inventario"
                );
            }
        }
    }

    private function guardarDetalles($idFactura, $lineas)
    {
        foreach ($lineas as $linea) {

            $idProducto = $linea["id_producto"] ?? "NULL";
            $idServicio = $linea["id_servicio"] ?? "NULL";

            $cantidad = $linea["cantidad"];
            $precio = $linea["precio_unitario"];
            $subtotal = $linea["subtotal"];
            $impuesto = $linea["impuesto"];
            $total = $linea["total"];
            $observaciones = $linea["observaciones"];

            $vSqlDetalle = "INSERT INTO detalle_factura (
                                id_factura,
                                id_producto,
                                id_servicio,
                                cantidad,
                                precio_unitario,
                                subtotal,
                                impuesto,
                                total,
                                observaciones
                            ) VALUES (
                                $idFactura,
                                $idProducto,
                                $idServicio,
                                $cantidad,
                                $precio,
                                $subtotal,
                                $impuesto,
                                $total,
                                $observaciones
                            )";

            $resultado = $this->enlace
                ->executeSQL_DML($vSqlDetalle);

            if ($resultado !== 1) {
                throw new RuntimeException(
                    "No se pudo registrar el detalle"
                );
            }
        }
    }

    private function validarCliente($idCliente)
    {
        $idCliente = $this->validarEntero(
            $idCliente,
            "Cliente"
        );

        $vSql = "SELECT
                    u.id_usuario,
                    u.nombre,
                    u.correo
                FROM usuario u
                INNER JOIN rol r
                    ON u.id_rol = r.id_rol
                INNER JOIN estado_usuario eu
                    ON u.id_estado_usuario = eu.id_estado_usuario
                WHERE u.id_usuario = $idCliente
                    AND r.nombre = 'Cliente'
                    AND eu.nombre = 'Activo'";

        $resultado = $this->enlace->executeSQL($vSql);

        if (empty($resultado)) {
            throw new InvalidArgumentException(
                "El cliente no existe o no está activo"
            );
        }
        return $resultado[0];
    }

    private function validarVeterinario(
        $idDoctor,
        $idEncargado,
        $rol
    ) {
        $idDoctor = $this->validarEntero(
            $idDoctor,
            "Veterinario"
        );

        $idEncargado = $this->validarEntero(
            $idEncargado,
            "Encargado"
        );

        if (!in_array(
            $rol,
            ["Administrador", "Encargado"],
            true
        )) {
            throw new InvalidArgumentException(
                "Rol no autorizado para registrar facturas"
            );
        }

        $condiciones = [
            "d.id_doctor = $idDoctor",
            "d.activo = 1",
            "r.nombre = 'Encargado'",
            "eu.nombre = 'Activo'"
        ];

        if ($rol === "Encargado") {
            $condiciones[] = "d.id_usuario = $idEncargado";
        }

        $where = implode(" AND ", $condiciones);

        $vSql = "SELECT
                    d.id_doctor,
                    d.id_usuario,
                    u.nombre,
                    d.especialidad
                FROM doctor d
                INNER JOIN usuario u
                    ON d.id_usuario = u.id_usuario
                INNER JOIN rol r
                    ON u.id_rol = r.id_rol
                INNER JOIN estado_usuario eu
                    ON u.id_estado_usuario = eu.id_estado_usuario
                WHERE $where";

        $resultado = $this->enlace->executeSQL($vSql);

        if (empty($resultado)) {
            throw new InvalidArgumentException(
                "El veterinario no existe, está inactivo o no está autorizado"
            );
        }

        return $resultado[0];
    }

    //getAll
    public function all($idCliente = null, $idEncargado = null)
    {
        try {
            $condiciones = [];

            if ($idCliente !== null) {
                $idCliente = filter_var($idCliente, FILTER_VALIDATE_INT);

                if ($idCliente === false || $idCliente <= 0) {
                    throw new InvalidArgumentException(
                        "El ID del cliente no es válido"
                    );
                }

                $condiciones[] = "f.id_cliente = $idCliente";
            }

            if ($idEncargado !== null) {
                $idEncargado = filter_var($idEncargado, FILTER_VALIDATE_INT);

                if ($idEncargado === false || $idEncargado <= 0) {
                    throw new InvalidArgumentException(
                        "El ID del encargado no es válido"
                    );
                }

                $condiciones[] = "d.id_usuario = $idEncargado";
                $condiciones[] = "d.activo = 1";
            }

            $where = "";

            if (!empty($condiciones)) {
                $where = "WHERE " . implode(" AND ", $condiciones);
            }

            $vSql = "SELECT
                        f.id_factura,
                        f.id_cliente,
                        f.id_doctor,
                        f.id_encargado,
                        f.id_cita,
                        f.fecha,
                        f.estado,
                        f.estado_pago,
                        f.subtotal,
                        f.porcentaje_descuento,
                        f.descuento,
                        f.impuesto,
                        f.total,
                        f.metodo_pago,
                        u.nombre AS cliente,
                        ud.nombre AS doctor,
                        ue.nombre AS encargado
                    FROM factura f
                    INNER JOIN usuario u
                        ON f.id_cliente = u.id_usuario
                    LEFT JOIN doctor d
                        ON f.id_doctor = d.id_doctor
                    LEFT JOIN usuario ud
                        ON d.id_usuario = ud.id_usuario
                    LEFT JOIN usuario ue
                        ON f.id_encargado = ue.id_usuario
                    $where
                    ORDER BY f.fecha DESC, f.id_factura DESC";

            return $this->enlace->executeSQL($vSql);

        } catch (Exception $e) {
            handleException($e);
        }
    }

    //getById
    public function get($id, $idCliente = null, $idEncargado = null)
    {
        try {
            $id = filter_var($id, FILTER_VALIDATE_INT);

            if ($id === false || $id <= 0) {
                throw new InvalidArgumentException(
                    "El ID de la factura no es válido"
                );
            }

            $condiciones = ["f.id_factura = $id"];

            if ($idCliente !== null) {
                $idCliente = filter_var($idCliente, FILTER_VALIDATE_INT);

                if ($idCliente === false || $idCliente <= 0) {
                    throw new InvalidArgumentException(
                        "El ID del cliente no es válido"
                    );
                }

                $condiciones[] = "f.id_cliente = $idCliente";
            }

            if ($idEncargado !== null) {
                $idEncargado = filter_var($idEncargado, FILTER_VALIDATE_INT);

                if ($idEncargado === false || $idEncargado <= 0) {
                    throw new InvalidArgumentException(
                        "El ID del encargado no es válido"
                    );
                }

                $condiciones[] = "d.id_usuario = $idEncargado";
                $condiciones[] = "d.activo = 1";
            }

            $where = "WHERE " . implode(" AND ", $condiciones);

            $vSql = "SELECT
                        f.id_factura,
                        f.id_cliente,
                        u.nombre AS cliente,
                        u.identificacion,
                        u.telefono,
                        u.correo,
                        u.direccion,
                        f.id_doctor,
                        ud.nombre AS doctor,
                        f.id_encargado,
                        ue.nombre AS encargado,
                        f.id_cita,
                        c.fecha_cita,
                        c.hora_inicio,
                        c.hora_fin,
                        m.nombre AS mascota,
                        sc.nombre AS servicio_cita,
                        ec.nombre AS estado_cita,
                        f.fecha,
                        f.estado,
                        f.estado_pago,
                        f.subtotal,
                        f.porcentaje_descuento,
                        f.descuento,
                        f.impuesto,
                        f.total,
                        f.metodo_pago,
                        f.monto_recibido,
                        f.vuelto,
                        f.referencia_pago,
                        f.observaciones
                    FROM factura f
                    INNER JOIN usuario u
                        ON f.id_cliente = u.id_usuario
                    LEFT JOIN doctor d
                        ON f.id_doctor = d.id_doctor
                    LEFT JOIN usuario ud
                        ON d.id_usuario = ud.id_usuario
                    LEFT JOIN usuario ue
                        ON f.id_encargado = ue.id_usuario
                    LEFT JOIN cita c
                        ON f.id_cita = c.id_cita
                    LEFT JOIN mascota m
                        ON c.id_mascota = m.id_mascota
                    LEFT JOIN servicio sc
                        ON c.id_servicio = sc.id_servicio
                    LEFT JOIN estado_cita ec
                        ON c.id_estado = ec.id_estado
                    $where";

            $resultado = $this->enlace->executeSQL($vSql);

            if (empty($resultado)) {
                return null;
            }

            $factura = $resultado[0];

            $ivaProductos = self::IVA_PRODUCTOS;

            $vSqlDetalle = "SELECT
                                df.id_detalle,
                                df.id_producto,
                                df.id_servicio,
                                CASE
                                    WHEN df.id_producto IS NOT NULL
                                        THEN p.nombre
                                    ELSE s.nombre
                                END AS nombre,
                                CASE
                                    WHEN df.id_producto IS NOT NULL
                                        THEN 'Producto'
                                    ELSE 'Servicio'
                                END AS tipo,
                                CASE
                                    WHEN df.id_producto IS NOT NULL
                                        THEN $ivaProductos
                                    ELSE s.porcentaje_iva
                                END AS porcentaje_iva,
                                df.cantidad,
                                df.precio_unitario,
                                df.subtotal,
                                df.impuesto,
                                df.total,
                                df.observaciones
                            FROM detalle_factura df
                            LEFT JOIN producto p
                                ON df.id_producto = p.id_producto
                            LEFT JOIN servicio s
                                ON df.id_servicio = s.id_servicio
                            WHERE df.id_factura = $id
                            ORDER BY df.id_detalle DESC";

            $factura->detalles = $this->enlace->executeSQL($vSqlDetalle) ?? [];

            return $factura;

        } catch (Exception $e) {
            handleException($e);
        }
    }

    public function obtenerVeterinarios($idUsuario, $rol)
    {
        $idUsuario = $this->validarEntero(
            $idUsuario,
            "Usuario"
        );

        $condiciones = [
            "d.activo = 1",
            "r.nombre = 'Encargado'",
            "eu.nombre = 'Activo'"
        ];

        if ($rol === "Encargado") {
            $condiciones[] = "d.id_usuario = $idUsuario";
        } elseif ($rol !== "Administrador") {
            throw new InvalidArgumentException(
                "Rol no autorizado"
            );
        }

        $where = implode(" AND ", $condiciones);

        $vSql = "SELECT
                    d.id_doctor,
                    d.id_usuario,
                    u.nombre,
                    d.especialidad
                FROM doctor d
                INNER JOIN usuario u
                    ON d.id_usuario = u.id_usuario
                INNER JOIN rol r
                    ON u.id_rol = r.id_rol
                INNER JOIN estado_usuario eu
                    ON u.id_estado_usuario = eu.id_estado_usuario
                WHERE $where
                ORDER BY d.id_doctor DESC";

        return $this->enlace->executeSQL($vSql) ?? [];
    }

    private function asignarVeterinario($idUsuario)
    {
        $veterinarios = $this->obtenerVeterinarios(
            $idUsuario,
            "Encargado"
        );

        if (empty($veterinarios)) {
            throw new InvalidArgumentException(
                "El encargado no tiene un veterinario activo asociado"
            );
        }

        $ids = array_map(
            fn($doctor) => (int) $doctor->id_doctor,
            $veterinarios
        );

        return min($ids);
    }

    public function registrarPago($id, $datos, $idEncargado, $rol)
    {
        $idFactura = $this->validarEntero(
            $id,
            "Factura"
        );

        $idEncargado = $this->validarEntero(
            $idEncargado,
            "Encargado"
        );

        if (!in_array(
            $rol,
            ["Administrador", "Encargado"],
            true
        )) {
            throw new InvalidArgumentException(
                "Rol no autorizado para registrar pagos"
            );
        }

        $this->enlace->beginTransaction();

        try {

            $vSql = "SELECT
                        id_factura,
                        id_doctor,
                        estado,
                        estado_pago,
                        total
                    FROM factura
                    WHERE id_factura = $idFactura
                    FOR UPDATE";

            $resultado = $this->enlace->executeSQL($vSql);

            if (empty($resultado)) {
                throw new InvalidArgumentException(
                    "La factura no existe"
                );
            }

            $factura = $resultado[0];

            if ($factura->estado !== "Facturado") {
                throw new InvalidArgumentException(
                    "Solo se puede registrar el pago de una factura emitida"
                );
            }

            if ($factura->estado_pago === "Pagada") {
                throw new InvalidArgumentException(
                    "La factura ya está pagada"
                );
            }

            if ($rol === "Encargado") {

                $idDoctor = (int) $factura->id_doctor;

                $vSqlDoctor = "SELECT id_doctor
                            FROM doctor
                            WHERE id_doctor = $idDoctor
                                AND id_usuario = $idEncargado";

                if (empty($this->enlace->executeSQL($vSqlDoctor))) {
                    throw new InvalidArgumentException(
                        "No puede registrar pagos de facturas de otro veterinario"
                    );
                }
            }

            $pago = $this->validarPago(
                $datos,
                round((float) $factura->total, 2)
            );

            $metodoPago = $pago["metodo"];
            $montoRecibido = $pago["monto_recibido"];
            $vuelto = $pago["vuelto"];
            $referencia = $pago["referencia"];

            $vSql = "UPDATE factura
                    SET
                        estado_pago = 'Pagada',
                        metodo_pago = $metodoPago,
                        monto_recibido = $montoRecibido,
                        vuelto = $vuelto,
                        referencia_pago = $referencia
                    WHERE id_factura = $idFactura
                        AND estado = 'Facturado'
                        AND (estado_pago IS NULL OR estado_pago <> 'Pagada')";

            if ($this->enlace->executeSQL_DML($vSql) !== 1) {
                throw new RuntimeException(
                    "No se pudo registrar el pago"
                );
            }

            $this->enlace->commit();

            return $idFactura;

        } catch (Throwable $e) {

            $this->enlace->rollback();

            throw $e;
        }
    }

    public function create($datos, $idEncargado, $rol)
    {
        $idCliente = $this->validarEntero(
            $datos->id_cliente ?? null,
            "Cliente"
        );

        if ($rol === "Encargado") {
            $idDoctor = $this->asignarVeterinario(
                $idEncargado
            );

            if (isset($datos->id_doctor)) {
                $idEnviado = $this->validarEntero(
                    $datos->id_doctor,
                    "Veterinario"
                );

                if ($idEnviado !== $idDoctor) {
                    throw new InvalidArgumentException(
                        "El veterinario no corresponde al asignado"
                    );
                }
            }

        } else {
            $idDoctor = $this->validarEntero(
                $datos->id_doctor ?? null,
                "Veterinario"
            );
        }

        $idEncargado = $this->validarEntero(
            $idEncargado,
            "Encargado"
        );

        if (
            !isset($datos->detalles) ||
            !is_array($datos->detalles) ||
            empty($datos->detalles)
        ) {
            throw new InvalidArgumentException(
                "Debe agregar al menos un producto o servicio"
            );
        }

        $porcentajeDescuento = $this->validarDecimal(
            $datos->porcentaje_descuento ?? 0,
            "Descuento",
            0,
            100
        );

        $this->enlace->beginTransaction();

        try {
            $this->validarCliente($idCliente);

            $this->validarVeterinario(
                $idDoctor,
                $idEncargado,
                $rol
            );

            $factura = $this->calcularFactura(
                $datos->detalles,
                $porcentajeDescuento
            );

            $pago = $this->validarPago($datos, $factura["total"]);

            $observaciones = $this->textoOpcional(
                $datos->observaciones ?? null,
                "Observaciones",
                255
            );

            $this->descontarInventario($factura["lineas"]);

            $subtotal = $factura["subtotal"];
            $descuento = $factura["descuento"];
            $impuesto = $factura["impuesto"];
            $total = $factura["total"];
            $metodoPago = $pago["metodo"];
            $montoRecibido = $pago["monto_recibido"];
            $vuelto = $pago["vuelto"];
            $referencia = $pago["referencia"];

            $vSql = "INSERT INTO factura (
                        id_cliente,
                        id_doctor,
                        id_encargado,
                        id_cita,
                        fecha,
                        estado,
                        estado_pago,
                        subtotal,
                        porcentaje_descuento,
                        descuento,
                        impuesto,
                        total,
                        metodo_pago,
                        monto_recibido,
                        vuelto,
                        referencia_pago,
                        observaciones
                    ) VALUES (
                        $idCliente,
                        $idDoctor,
                        $idEncargado,
                        NULL,
                        NOW(),
                        'Facturado',
                        'Pagada',
                        $subtotal,
                        $porcentajeDescuento,
                        $descuento,
                        $impuesto,
                        $total,
                        $metodoPago,
                        $montoRecibido,
                        $vuelto,
                        $referencia,
                        $observaciones
                    )";

            $idFactura = $this->enlace
                ->executeSQL_DML_last($vSql);

            if (!$idFactura || $idFactura <= 0) {
                throw new RuntimeException(
                    "No se pudo registrar la factura"
                );
            }

            $this->guardarDetalles($idFactura, $factura["lineas"]);

            $this->enlace->commit();

            return $idFactura;

        } catch (Throwable $e) {

            $this->enlace->rollback();

            throw $e;
        }
    }

    public function update($id, $datos, $idEncargado, $rol)
    {
        $idFactura = $this->validarEntero(
            $id,
            "Factura"
        );

        $idEncargado = $this->validarEntero(
            $idEncargado,
            "Encargado"
        );

        if (
            !isset($datos->detalles) ||
            !is_array($datos->detalles) ||
            empty($datos->detalles)
        ) {
            throw new InvalidArgumentException(
                "Debe agregar al menos un producto o servicio"
            );
        }

        $porcentajeDescuento = $this->validarDecimal(
            $datos->porcentaje_descuento ?? 0,
            "Descuento",
            0,
            100
        );

        $this->enlace->beginTransaction();

        try {

            $vSql = "SELECT
                        id_factura,
                        id_cliente,
                        id_doctor,
                        id_cita,
                        estado
                    FROM factura
                    WHERE id_factura = $idFactura
                    FOR UPDATE";

            $resultado = $this->enlace->executeSQL($vSql);

            if (empty($resultado)) {
                throw new InvalidArgumentException(
                    "La proforma no existe"
                );
            }

            $proforma = $resultado[0];

            if ($proforma->estado !== "Proforma") {
                throw new InvalidArgumentException(
                    "La factura ya fue registrada o no es una proforma"
                );
            }

            $idCliente = (int) $proforma->id_cliente;
            $idDoctor = (int) $proforma->id_doctor;

            $this->validarCliente($idCliente);

            $this->validarVeterinario(
                $idDoctor,
                $idEncargado,
                $rol
            );

            $this->validarCitaFacturable($proforma->id_cita);

            $factura = $this->calcularFactura(
                $datos->detalles,
                $porcentajeDescuento
            );

            $pago = $this->validarPago($datos, $factura["total"]);

            $observaciones = $this->textoOpcional(
                $datos->observaciones ?? null,
                "Observaciones",
                255
            );

            $this->descontarInventario($factura["lineas"]);

            $subtotal = $factura["subtotal"];
            $descuento = $factura["descuento"];
            $impuesto = $factura["impuesto"];
            $total = $factura["total"];
            $metodoPago = $pago["metodo"];
            $montoRecibido = $pago["monto_recibido"];
            $vuelto = $pago["vuelto"];
            $referencia = $pago["referencia"];

            $vSql = "UPDATE factura
                    SET
                        id_encargado = $idEncargado,
                        fecha = NOW(),
                        estado = 'Facturado',
                        estado_pago = 'Pagada',
                        subtotal = $subtotal,
                        porcentaje_descuento = $porcentajeDescuento,
                        descuento = $descuento,
                        impuesto = $impuesto,
                        total = $total,
                        metodo_pago = $metodoPago,
                        monto_recibido = $montoRecibido,
                        vuelto = $vuelto,
                        referencia_pago = $referencia,
                        observaciones = $observaciones
                    WHERE id_factura = $idFactura
                        AND estado = 'Proforma'";

            $resultado = $this->enlace
                ->executeSQL_DML($vSql);

            if ($resultado !== 1) {
                throw new RuntimeException(
                    "No se pudo actualizar la proforma"
                );
            }

            $vSqlEliminar = "DELETE FROM detalle_factura
                            WHERE id_factura = $idFactura";

            $resultadoEliminar = $this->enlace
                ->executeSQL_DML($vSqlEliminar);

            if ($resultadoEliminar === false) {
                throw new RuntimeException(
                    "No se pudieron eliminar los detalles anteriores"
                );
            }

            $this->guardarDetalles($idFactura, $factura["lineas"]);

            $this->enlace->commit();

            return $idFactura;

        } catch (Throwable $e) {

            $this->enlace->rollback();

            throw $e;
        }
    }
}