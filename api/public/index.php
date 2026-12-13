<?php
/**
 * Punto de entrada de la API
 */
ini_set('display_errors', '0');

try {
    require_once __DIR__ . '/../vendor/autoload.php';
    require_once __DIR__ . '/../routes/api.php';
} catch (Throwable $error) {
    error_log((string)$error);
    http_response_code(500);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['success' => false, 'message' => 'La API no pudo completar la solicitud.']);
}
