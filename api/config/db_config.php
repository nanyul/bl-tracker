<?php
/**
 * Configuración de base de datos
 */
require_once __DIR__ . '/env.php';

$options = [
    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    PDO::ATTR_EMULATE_PREPARES => false,
];

if (filter_var(bl_env('DB_SSL', false), FILTER_VALIDATE_BOOLEAN)) {
    $caFile = bl_env('DB_SSL_CA') ?: '/etc/ssl/certs/ca-certificates.crt';
    if (!is_readable($caFile)) {
        throw new RuntimeException('DB_SSL requiere un certificado CA legible en DB_SSL_CA.');
    }
    $options[PDO::MYSQL_ATTR_SSL_CA] = $caFile;
    $options[PDO::MYSQL_ATTR_SSL_VERIFY_SERVER_CERT] = true;
}

return [
    'host' => bl_env('DB_HOST', 'localhost'),
    'port' => bl_env('DB_PORT', '3306'),
    'database' => bl_env('DB_NAME', 'bl_tracker'),
    'username' => bl_env('DB_USER', 'root'),
    'password' => bl_env('DB_PASS', ''),
    'charset' => 'utf8mb4',
    'options' => $options,
];
