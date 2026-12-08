<?php

class DashboardController
{
    private function actor()
    {
        return UsuarioAuth::verificar(['Administrador', 'Encargado']);
    }

    private function respuesta($datos, int $status = 200): void
    {
        (new Response())->status($status)->toJSON(['result' => $datos, 'status' => $status]);
    }

    private function ejecutar(callable $accion): void
    {
        header('Content-Type: application/json; charset=utf-8');
        try {
            $this->respuesta($accion(new DashboardModel(), $this->actor()));
        } catch (InvalidArgumentException $e) {
            $this->respuesta(['mensaje' => $e->getMessage()], 422);
        } catch (DomainException $e) {
            $this->respuesta(['mensaje' => $e->getMessage()], 403);
        } catch (Throwable $e) {
            error_log('Dashboard: ' . $e->getMessage());
            $this->respuesta(['mensaje' => 'No se pudo cargar el dashboard.'], 500);
        }
    }

    public function index(): void
    {
        $this->ejecutar(fn($modelo, $actor) => $modelo->resumen($actor));
    }

    public function resumen($fecha = null): void
    {
        $this->ejecutar(fn($modelo, $actor) => $modelo->resumen($actor, $fecha));
    }
}