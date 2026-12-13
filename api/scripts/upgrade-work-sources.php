<?php

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../config/source_schema.php';

ensureWorkSourceSchema(Database::getInstance());
echo "Work source schema ready.\n";
