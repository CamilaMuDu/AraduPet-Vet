<?php

class DashboardModel
{
    private MySqlConnect $db;
    private const INVENTARIO_MINIMO = 10;
    private const ZONA_HORARIA = 'America/Costa_Rica';
    private const MESES = [
        1 => 'enero', 2 => 'febrero', 3 => 'marzo', 4 => 'abril',
        5 => 'mayo', 6 => 'junio', 7 => 'julio', 8 => 'agosto',
        9 => 'septiembre', 10 => 'octubre', 11 => 'noviembre', 12 => 'diciembre'
    ];
    private const DIAS = [
        1 => 'lunes', 2 => 'martes', 3 => 'miércoles', 4 => 'jueves',
        5 => 'viernes', 6 => 'sábado', 7 => 'domingo'
    ];

    public function __construct()
    {
        $this->db = new MySqlConnect();
    }

    private function consultar(string $sql): array
    {
        return $this->db->executeSQL($sql) ?? [];
    }

    private function uno(string $sql): ?object
    {
        return $this->consultar($sql)[0] ?? null;
    }

    private function fechaEnTexto(DateTimeImmutable $fecha): string
    {
        return self::DIAS[(int)$fecha->format('N')] . ' '
            . (int)$fecha->format('j') . ' de '
            . self::MESES[(int)$fecha->format('n')] . ' de '
            . $fecha->format('Y');
    }

    private function fechaCorta(string $fecha): string
    {
        return (new DateTimeImmutable($fecha))->format('d/m/Y');
    }

    private function horaEnTexto(string $hora): string
    {
        $valor = new DateTimeImmutable('2000-01-01 ' . $hora);
        $periodo = (int)$valor->format('G') < 12 ? 'a. m.' : 'p. m.';
        return $valor->format('g:i') . ' ' . $periodo;
    }

    private function fechaValida($valor): string
    {
        if (!is_string($valor) || !preg_match('/^\d{4}-\d{2}-\d{2}$/D', $valor)) {
            throw new InvalidArgumentException('Fecha inválida. Utilice el formato AAAA-MM-DD.');
        }
        $fecha = DateTimeImmutable::createFromFormat('!Y-m-d', $valor, new DateTimeZone(self::ZONA_HORARIA));
        if (!$fecha || $fecha->format('Y-m-d') !== $valor) {
            throw new InvalidArgumentException('La fecha indicada no existe en el calendario.');
        }
        return $valor;
    }

    private function filtroDoctor($actor, string $alias = 'd'): string
    {
        if ($actor->rol === 'Encargado') {
            return " AND $alias.id_usuario = " . (int)$actor->id_usuario;
        }
        return '';
    }

    private function indicadores($actor, string $fecha): array
    {
        $filtro = $this->filtroDoctor($actor);

        $citasDia = $this->uno("SELECT COUNT(*) AS total FROM cita c
                INNER JOIN doctor d ON d.id_doctor=c.id_doctor
                WHERE c.fecha_cita='$fecha' AND c.id_estado<>4 $filtro");

        $porAtender = $this->uno("SELECT COUNT(*) AS total FROM cita c
                INNER JOIN doctor d ON d.id_doctor=c.id_doctor
                WHERE c.fecha_cita>='$fecha' AND c.id_estado IN (1,2) $filtro");

        $proformas = $this->uno("SELECT COUNT(*) AS total, COALESCE(SUM(f.total),0) AS monto FROM factura f
                INNER JOIN doctor d ON d.id_doctor=f.id_doctor
                WHERE f.estado='Proforma' $filtro");

        return [
            'citas_dia' => (int)($citasDia->total ?? 0),
            'citas_por_atender' => (int)($porAtender->total ?? 0),
            'proformas_pendientes' => (int)($proformas->total ?? 0),
            'monto_proformas' => round((float)($proformas->monto ?? 0), 2)
        ];
    }

    private function citasPorEstado($actor, string $fecha): array
    {
        $filtro = $this->filtroDoctor($actor);
        $sql = "SELECT ec.id_estado, ec.nombre, ec.color, COALESCE(x.total,0) AS total
                FROM estado_cita ec
                LEFT JOIN (
                    SELECT c.id_estado, COUNT(*) AS total
                    FROM cita c INNER JOIN doctor d ON d.id_doctor=c.id_doctor
                    WHERE c.fecha_cita='$fecha' $filtro
                    GROUP BY c.id_estado
                ) x ON x.id_estado=ec.id_estado";
        $resultado = $this->consultar($sql);
        usort($resultado, fn($a, $b) => (int)$a->id_estado <=> (int)$b->id_estado);
        return array_map(fn($estado) => [
            'id_estado' => (int)$estado->id_estado,
            'nombre' => $estado->nombre,
            'color' => $estado->color,
            'total' => (int)$estado->total
        ], $resultado);
    }

    private function productosMasPedidos($actor): array
    {
        $filtro = $this->filtroDoctor($actor);
        $sql = "SELECT p.id_producto, p.nombre, p.imagen_url,
                       SUM(df.cantidad) AS cantidad, SUM(df.total) AS monto
                FROM detalle_factura df
                INNER JOIN factura f ON f.id_factura=df.id_factura
                INNER JOIN doctor d ON d.id_doctor=f.id_doctor
                INNER JOIN producto p ON p.id_producto=df.id_producto
                WHERE df.id_producto IS NOT NULL $filtro
                GROUP BY p.id_producto, p.nombre, p.imagen_url
                ORDER BY cantidad DESC, monto DESC
                LIMIT 3";
        $resultado = $this->consultar($sql);
        usort($resultado, fn($a, $b) => ((int)$b->cantidad <=> (int)$a->cantidad) ?: ((float)$b->monto <=> (float)$a->monto));
        return array_map(fn($producto) => [
            'id_producto' => (int)$producto->id_producto,
            'nombre' => $producto->nombre,
            'imagen_url' => $producto->imagen_url,
            'cantidad' => (int)$producto->cantidad,
            'monto' => round((float)$producto->monto, 2)
        ], $resultado);
    }

    private function ingresosMensuales($actor, string $fecha): array
    {
        $filtro = $this->filtroDoctor($actor);
        $fin = (new DateTimeImmutable($fecha))->modify('first day of next month');
        $inicio = $fin->modify('-6 months');
        $desde = $inicio->format('Y-m-d');
        $hasta = $fin->format('Y-m-d');

        $sql = "SELECT DATE_FORMAT(f.fecha,'%Y-%m') AS mes, SUM(f.total) AS total
                FROM factura f INNER JOIN doctor d ON d.id_doctor=f.id_doctor
                WHERE f.estado='Facturado' AND f.fecha>='$desde' AND f.fecha<'$hasta' $filtro
                GROUP BY DATE_FORMAT(f.fecha,'%Y-%m')";
        $totales = [];
        foreach ($this->consultar($sql) as $fila) {
            $totales[$fila->mes] = round((float)$fila->total, 2);
        }

        $meses = [];
        for ($mes = $inicio; $mes < $fin; $mes = $mes->modify('+1 month')) {
            $clave = $mes->format('Y-m');
            $nombreMes = self::MESES[(int)$mes->format('n')];
            $meses[] = [
                'mes' => $clave,
                'mes_corto' => substr($nombreMes, 0, 3),
                'nombre_mes' => $nombreMes . ' ' . $mes->format('Y'),
                'total' => $totales[$clave] ?? 0
            ];
        }
        return $meses;
    }

    private function serviciosSolicitados($actor): array
    {
        $filtro = $this->filtroDoctor($actor);
        $sql = "SELECT s.id_servicio, s.nombre, COUNT(c.id_cita) AS total
                FROM cita c
                INNER JOIN servicio s ON s.id_servicio=c.id_servicio
                INNER JOIN doctor d ON d.id_doctor=c.id_doctor
                WHERE c.id_estado<>4 $filtro
                GROUP BY s.id_servicio, s.nombre
                ORDER BY total DESC
                LIMIT 5";
        $resultado = $this->consultar($sql);
        usort($resultado, fn($a, $b) => ((int)$b->total <=> (int)$a->total) ?: strcmp($a->nombre, $b->nombre));
        return array_map(fn($servicio) => [
            'id_servicio' => (int)$servicio->id_servicio,
            'nombre' => $servicio->nombre,
            'total' => (int)$servicio->total
        ], $resultado);
    }

    private function proximasCitas($actor): array
    {
        $filtro = $this->filtroDoctor($actor);
        $ahora = new DateTimeImmutable('now', new DateTimeZone(self::ZONA_HORARIA));
        $hoy = $ahora->format('Y-m-d');
        $horaActual = $ahora->format('H:i:s');

        $sql = "SELECT c.id_cita, c.fecha_cita, c.hora_inicio, c.hora_fin,
                       u.nombre AS cliente, m.nombre AS mascota, s.nombre AS servicio,
                       du.nombre AS doctor, ec.nombre AS estado, ec.color
                FROM cita c
                INNER JOIN usuario u ON u.id_usuario=c.id_cliente
                INNER JOIN mascota m ON m.id_mascota=c.id_mascota
                INNER JOIN servicio s ON s.id_servicio=c.id_servicio
                INNER JOIN doctor d ON d.id_doctor=c.id_doctor
                INNER JOIN usuario du ON du.id_usuario=d.id_usuario
                INNER JOIN estado_cita ec ON ec.id_estado=c.id_estado
                WHERE c.id_estado IN (1,2)
                  AND (c.fecha_cita>'$hoy' OR (c.fecha_cita='$hoy' AND c.hora_inicio>='$horaActual')) $filtro
                ORDER BY c.fecha_cita ASC, c.hora_inicio ASC
                LIMIT 5";
        $resultado = $this->consultar($sql);
        usort($resultado, fn($a, $b) => strcmp($a->fecha_cita . ' ' . $a->hora_inicio, $b->fecha_cita . ' ' . $b->hora_inicio));
        return array_map(fn($cita) => [
            'id_cita' => (int)$cita->id_cita,
            'fecha' => $this->fechaCorta($cita->fecha_cita),
            'horario' => $this->horaEnTexto($cita->hora_inicio) . ' – ' . $this->horaEnTexto($cita->hora_fin),
            'cliente' => $cita->cliente,
            'mascota' => $cita->mascota,
            'servicio' => $cita->servicio,
            'veterinario' => $cita->doctor,
            'estado' => $cita->estado,
            'color' => $cita->color
        ], $resultado);
    }

    private function citasPorVeterinario(string $fecha): array
    {
        $fechaBase = new DateTimeImmutable($fecha);
        $desde = $fechaBase->modify('first day of this month')->format('Y-m-d');
        $hasta = $fechaBase->modify('last day of this month')->format('Y-m-d');

        $sql = "SELECT u.id_usuario, u.nombre, COUNT(c.id_cita) AS total
                FROM usuario u
                INNER JOIN doctor d ON d.id_usuario=u.id_usuario AND d.activo=1
                LEFT JOIN cita c ON c.id_doctor=d.id_doctor
                     AND c.fecha_cita BETWEEN '$desde' AND '$hasta' AND c.id_estado<>4
                WHERE u.id_rol=2 AND u.id_estado_usuario=1
                GROUP BY u.id_usuario, u.nombre";
        $resultado = $this->consultar($sql);
        usort($resultado, fn($a, $b) => ((int)$b->total <=> (int)$a->total) ?: strcmp($a->nombre, $b->nombre));
        return array_map(fn($veterinario) => [
            'id_usuario' => (int)$veterinario->id_usuario,
            'nombre' => $veterinario->nombre,
            'total' => (int)$veterinario->total
        ], $resultado);
    }

    private function inventarioBajo(): array
    {
        $minimo = self::INVENTARIO_MINIMO;
        $sql = "SELECT id_producto, nombre, stock FROM producto
                WHERE estado=1 AND stock<=$minimo
                ORDER BY stock ASC, nombre ASC
                LIMIT 5";
        $resultado = $this->consultar($sql);
        usort($resultado, fn($a, $b) => ((int)$a->stock <=> (int)$b->stock) ?: strcmp($a->nombre, $b->nombre));
        return array_map(fn($producto) => [
            'id_producto' => (int)$producto->id_producto,
            'nombre' => $producto->nombre,
            'existencias' => (int)$producto->stock
        ], $resultado);
    }

    public function resumen($actor, $fecha = null): array
    {
        if (!in_array($actor->rol, ['Administrador', 'Encargado'], true)) {
            throw new DomainException('Solo el personal autorizado puede consultar el dashboard.');
        }

        $fecha = $fecha === null
            ? (new DateTimeImmutable('now', new DateTimeZone(self::ZONA_HORARIA)))->format('Y-m-d')
            : $this->fechaValida($fecha);

        $ingresos = $this->ingresosMensuales($actor, $fecha);
        $indicadores = $this->indicadores($actor, $fecha);
        $indicadores['ingresos_mes'] = end($ingresos)['total'] ?? 0;

        $datos = [
            'fecha' => $fecha,
            'fecha_texto' => $this->fechaEnTexto(new DateTimeImmutable($fecha)),
            'rol' => $actor->rol,
            'indicadores' => $indicadores,
            'citas_por_estado' => $this->citasPorEstado($actor, $fecha),
            'productos_mas_pedidos' => $this->productosMasPedidos($actor),
            'ingresos_mensuales' => $ingresos,
            'servicios_solicitados' => $this->serviciosSolicitados($actor),
            'proximas_citas' => $this->proximasCitas($actor)
        ];

        if ($actor->rol === 'Administrador') {
            $datos['citas_por_veterinario'] = $this->citasPorVeterinario($fecha);
            $datos['inventario_bajo'] = $this->inventarioBajo();
            $datos['inventario_minimo'] = self::INVENTARIO_MINIMO;
        }

        return $datos;
    }
}