<?php

// Composer autoloader
require_once 'vendor/autoload.php';

/*Encabezada de las solicitudes*/
/*CORS*/
header("Access-Control-Allow-Origin: * ");
header("Access-Control-Allow-Headers: *");
header("Access-Control-Allow-Methods: *");
header('Content-Type: application/json');

/*--- Requerimientos Clases o librerías*/
require_once "controllers/core/Config.php";
require_once "controllers/core/HandleException.php";
require_once "controllers/core/Logger.php";
require_once "controllers/core/MySqlConnect.php";
require_once "controllers/core/Request.php";
require_once "controllers/core/Response.php";

//Middleware
require_once "middleware/AuthMiddleware.php";
require_once 'middleware/UsuarioAuth.php';

/***--- Agregar todos los modelos*/
require_once __DIR__ . "/models/ProductoModel.php";
require_once __DIR__ . "/models/ServicioModel.php";
require_once __DIR__ . "/models/HorarioModel.php";
require_once __DIR__ . "/models/ExcepcionesHorarioModel.php";
require_once "models/FacturaModel.php";
require_once __DIR__ . "/models/DoctorModel.php";
require_once __DIR__ . "/models/UsuarioModel.php";
require_once __DIR__ . "/models/ReservaModel.php";
require_once __DIR__ . "/models/DashboardModel.php";


/***--- Agregar todos los controladores*/
require_once __DIR__ . "/controllers/ProductoController.php";
require_once __DIR__ . "/controllers/ServicioController.php";
require_once __DIR__ . "/controllers/HorarioController.php";
require_once __DIR__ . "/controllers/ExcepcionesHorarioController.php";
require_once "controllers/FacturaController.php";
require_once __DIR__ . "/controllers/DoctorController.php";
require_once __DIR__ . "/controllers/UsuarioController.php";
require_once __DIR__ . "/controllers/ReservaController.php";
require_once __DIR__ . "/controllers/DashboardController.php";   

//Enrutador
require_once "routes/RoutesController.php";
$index = new RoutesController();
$index->index();


