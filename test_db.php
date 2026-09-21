<?php
$config = [
    'host' => 'localhost',
    'port' => '3306',
    'username' => 'root',
    'password' => '',
    'charset' => 'utf8mb4',
];
$dsn = "mysql:host={$config['host']};port={$config['port']};charset={$config['charset']}";
try {
    $pdo = new PDO($dsn, $config['username'], $config['password']);
    echo "Connected!\n";
    $pdo->exec("CREATE DATABASE IF NOT EXISTS bl_tracker CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");
    echo "Database created\n";
} catch (Exception $e) {
    echo "Error: " . $e->getMessage() . "\n";
}