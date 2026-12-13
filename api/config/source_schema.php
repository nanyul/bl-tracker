<?php

function ensureWorkSourceSchema(PDO $db): void
{
    $columns = $db->query('SHOW COLUMNS FROM manhwas')->fetchAll(PDO::FETCH_COLUMN);
    foreach ([
        'zonatmo_id' => 'VARCHAR(18)',
        'zonatmo_path' => 'VARCHAR(255)',
        'lector_mangas_slug' => 'VARCHAR(180)',
        'source_provider' => 'VARCHAR(20)',
        'source_slug' => 'VARCHAR(255)',
        'catharsis_ref' => 'VARCHAR(255)',
    ] as $column => $definition) {
        if (in_array($column, $columns, true)) continue;
        try {
            $db->exec("ALTER TABLE manhwas ADD COLUMN $column $definition NULL");
        } catch (PDOException $error) {
            if ((int)($error->errorInfo[1] ?? 0) !== 1060) throw $error;
        }
    }

    $uniqueIndexes = $db->query(
        "SELECT MIN(COLUMN_NAME) FROM information_schema.STATISTICS
         WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'manhwas' AND NON_UNIQUE = 0
         GROUP BY INDEX_NAME HAVING COUNT(*) = 1 AND MAX(SUB_PART) IS NULL"
    )->fetchAll(PDO::FETCH_COLUMN);
    foreach (['zonatmo_id', 'lector_mangas_slug', 'catharsis_ref'] as $column) {
        if (in_array($column, $uniqueIndexes, true)) continue;
        try {
            $db->exec("ALTER TABLE manhwas ADD UNIQUE INDEX uq_$column ($column)");
        } catch (PDOException $error) {
            if ((int)($error->errorInfo[1] ?? 0) !== 1061) throw $error;
        }
    }
}
