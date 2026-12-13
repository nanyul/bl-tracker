<?php

require_once __DIR__ . '/BaseController.php';
require_once __DIR__ . '/../models/Manhwa.php';
require_once __DIR__ . '/../services/ZonaTmoService.php';

class ZonaTmoController extends BaseController
{
    public function search(): void
    {
        (new AuthMiddleware())->requireAuth();
        $query = trim(is_string($_GET['q'] ?? null) ? $_GET['q'] : '');
        if ($query === '' || mb_strlen($query) > 120) {
            $this->error('Escribe un título de hasta 120 caracteres.', 400);
        }
        $page = max(1, (int)($_GET['page'] ?? 1));
        try {
            $this->success((new ZonaTmoService())->search($query, $page));
        } catch (RuntimeException $error) {
            error_log($error->getMessage());
            $this->error('No se pudo consultar ZonaTMO. Puedes guardar una obra pegando su enlace.', 502);
        }
    }

    public function getPages(): void
    {
        (new AuthMiddleware())->requireAuth();
        try {
            $pages = (new ZonaTmoService())->getPages($_GET['upload_id']);
            if (!$pages) {
                $this->error('ZonaTMO no publicó imágenes disponibles para este capítulo.', 404);
            }
            $this->success(['pages' => $pages]);
        } catch (RuntimeException $error) {
            error_log($error->getMessage());
            $this->error('No se pudieron cargar las páginas de ZonaTMO.', 502);
        }
    }

    public function getWork(): void
    {
        (new AuthMiddleware())->requireAuth();
        $work = ZonaTmoService::workReference(is_string($_GET['path'] ?? null) ? $_GET['path'] : '');
        if (!$work) {
            $this->error('El enlace debe corresponder a una ficha de ZonaTMO.', 400);
        }
        $saved = (new Manhwa())->findByZonaTmoId($work['zonatmo_id']);
        $source = new ZonaTmoService();
        try {
            $details = $source->getWork($work);
            $this->success($details + ($saved ?? []));
        } catch (RuntimeException $error) {
            error_log($error->getMessage());
            if ($saved) {
                $this->success($saved + ['external_chapters' => [], 'source_unavailable' => true]);
            }
            $this->success($work + [
                'title' => $source->titleFromPath($work['zonatmo_path']),
                'source_unavailable' => true,
                'external_chapters' => [],
            ]);
        }
    }
}
