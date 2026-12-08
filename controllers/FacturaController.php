<?php

class FacturaController
{
    //getAll
    public function index()
    {
        try {
            $response = new Response();
            $factura = new FacturaModel();

            $usuario = UsuarioAuth::verificar([
                'Administrador',
                'Encargado',
                'Cliente'
            ]);

            if ($usuario->rol === 'Cliente') {
                $result = $factura->all(
                    $usuario->id_usuario
                );

            } elseif ($usuario->rol === 'Encargado') {
                $result = $factura->all(
                    null,
                    $usuario->id_usuario
                );

            } else {
                $result = $factura->all();
            }

            if (empty($result)) {
                http_response_code(200);
                echo json_encode([]);
                return;
            }

            $response->toJSON($result);

        } catch (Exception $e) {
            handleException($e);
        }
    }

    //GetById
    public function get($id)
    {
        try {
            $response = new Response();
            $factura = new FacturaModel();

            $usuario = UsuarioAuth::verificar([
                'Administrador',
                'Encargado',
                'Cliente'
            ]);

            if ($usuario->rol === 'Cliente') {
                $result = $factura->get(
                    $id,
                    $usuario->id_usuario
                );

            } elseif ($usuario->rol === 'Encargado') {
                $result = $factura->get(
                    $id,
                    null,
                    $usuario->id_usuario
                );

            } else {
                $result = $factura->get($id);
            }

            if (!$result) {
                http_response_code(404);

                echo json_encode([
                    'status' => 404,
                    'result' => 'Factura no encontrada'
                ]);

                return;
            }

            $response->toJSON($result);

        } catch (Exception $e) {
            handleException($e);
        }
    }

    // Registrar factura
    public function create()
    {
        try {
            if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
                http_response_code(405);

                echo json_encode([
                    'status' => 405,
                    'result' => 'Método no permitido'
                ]);

                return;
            }

            $usuario = UsuarioAuth::verificar([
                'Administrador',
                'Encargado'
            ]);

            $datos = json_decode(
                file_get_contents('php://input')
            );

            if (
                json_last_error() !== JSON_ERROR_NONE ||
                !is_object($datos)
            ) {
                throw new InvalidArgumentException(
                    'Los datos enviados no son válidos'
                );
            }

            $factura = new FacturaModel();

            $idFactura = $factura->create(
                $datos,
                $usuario->id_usuario,
                $usuario->rol
            );

            http_response_code(201);

            echo json_encode([
                'status' => 201,
                'result' => [
                    'mensaje' => 'Factura registrada correctamente',
                    'id_factura' => $idFactura
                ]
            ]);

        } catch (InvalidArgumentException $e) {

            http_response_code(400);

            echo json_encode([
                'status' => 400,
                'result' => $e->getMessage()
            ]);

        } catch (Throwable $e) {

            error_log($e->getMessage());

            http_response_code(500);

            echo json_encode([
                'status' => 500,
                'result' => 'No se pudo registrar la factura'
            ]);
        }
    }

    // Convertir proforma en factura
    public function update($id)
    {
        try {
            if ($_SERVER['REQUEST_METHOD'] !== 'PUT') {
                http_response_code(405);

                echo json_encode([
                    'status' => 405,
                    'result' => 'Método no permitido'
                ]);

                return;
            }

            $usuario = UsuarioAuth::verificar([
                'Administrador',
                'Encargado'
            ]);

            $datos = json_decode(
                file_get_contents('php://input')
            );

            if (
                json_last_error() !== JSON_ERROR_NONE ||
                !is_object($datos)
            ) {
                throw new InvalidArgumentException(
                    'Los datos enviados no son válidos'
                );
            }

            $factura = new FacturaModel();

            $idFactura = $factura->update(
                $id,
                $datos,
                $usuario->id_usuario,
                $usuario->rol
            );

            http_response_code(200);

            echo json_encode([
                'status' => 200,
                'result' => [
                    'mensaje' => 'Proforma facturada correctamente',
                    'id_factura' => $idFactura
                ]
            ]);

        } catch (InvalidArgumentException $e) {

            http_response_code(400);

            echo json_encode([
                'status' => 400,
                'result' => $e->getMessage()
            ]);

        } catch (Throwable $e) {

            error_log($e->getMessage());

            http_response_code(500);

            echo json_encode([
                'status' => 500,
                'result' => 'No se pudo facturar la proforma'
            ]);
        }
    }

    public function pagar()
    {
        try {
            if ($_SERVER['REQUEST_METHOD'] !== 'PUT') {
                http_response_code(405);

                echo json_encode([
                    'status' => 405,
                    'result' => 'Método no permitido'
                ]);

                return;
            }

            $usuario = UsuarioAuth::verificar([
                'Administrador',
                'Encargado'
            ]);

            $datos = json_decode(
                file_get_contents('php://input')
            );

            if (
                json_last_error() !== JSON_ERROR_NONE ||
                !is_object($datos)
            ) {
                throw new InvalidArgumentException(
                    'Los datos enviados no son válidos'
                );
            }

            $factura = new FacturaModel();

            $idFactura = $factura->registrarPago(
                $datos->id_factura ?? null,
                $datos,
                $usuario->id_usuario,
                $usuario->rol
            );

            http_response_code(200);

            echo json_encode([
                'status' => 200,
                'result' => [
                    'mensaje' => 'Pago registrado correctamente',
                    'id_factura' => $idFactura
                ]
            ]);

        } catch (InvalidArgumentException $e) {

            http_response_code(400);

            echo json_encode([
                'status' => 400,
                'result' => $e->getMessage()
            ]);

        } catch (Throwable $e) {

            error_log($e->getMessage());

            http_response_code(500);

            echo json_encode([
                'status' => 500,
                'result' => 'No se pudo registrar el pago'
            ]);
        }
    }

    //veterinarios disponibles
    public function veterinarios()
    {
        if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
            http_response_code(405);

            echo json_encode([
                'status' => 405,
                'result' => 'Método no permitido'
            ]);

            return;
        }

        $usuario = UsuarioAuth::verificar([
            'Administrador',
            'Encargado'
        ]);

        $modelo = new FacturaModel();

        $resultado = $modelo->obtenerVeterinarios(
            $usuario->id_usuario,
            $usuario->rol
        );

        echo json_encode([
            'status' => 200,
            'result' => $resultado
        ]);
    }
}