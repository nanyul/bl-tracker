<?php

require_once __DIR__ . '/BaseController.php';
require_once __DIR__ . '/../models/Manhwa.php';
require_once __DIR__ . '/../services/LectorMangasService.php';

class LectorMangasController extends BaseController
{
    public function search(): void
    {
        (new AuthMiddleware())->requireAuth();
        $query = trim(is_string($_GET['q'] ?? null) ? $_GET['q'] : '');
        if (mb_strlen($query) < 2 || mb_strlen($query) > 120) {
            $this->error('Escribe un título de entre 2 y 120 caracteres.', 400);
        }
        $page = max(1, (int)($_GET['page'] ?? 1));
        try {
            $this->success((new LectorMangasService())->search($query, $page));
        } catch (RuntimeException $error) {
            error_log($error->getMessage());
            $this->error('No se pudo buscar en Lector Mangas.', 502);
        }
    }

    public function getWork(): void
    {
        $this->resolveWork($_GET['url'] ?? null);
    }

    public function importWork(): void
    {
        $this->resolveWork($this->getInput()['url'] ?? null, true);
    }

    private function resolveWork(mixed $url, bool $import = false): void
    {
        (new AuthMiddleware())->requireAuth();
        $slug = LectorMangasService::slugFromUrl(is_string($url) ? $url : '');
        if (!$slug) $this->error('Pega el enlace de una obra o capítulo de lector-mangas.lat.', 400);
        $manhwas = new Manhwa();
        $saved = $manhwas->findByLectorMangasSlug($slug);
        try {
            $work = (new LectorMangasService())->getWork($slug);
            if ($import) {
                $work['id'] = $saved ? (int)$saved['id'] : $manhwas->saveLectorMangasWork($work);
            }
            $this->success($work + ($saved ?? []));
        } catch (RuntimeException $error) {
            error_log($error->getMessage());
            if ($saved) $this->success($saved + ['external_chapters' => [], 'source_unavailable' => true]);
            $this->error('No se pudo cargar la ficha de Lector Mangas.', 502);
        }
    }

    public function getPages(): void
    {
        (new AuthMiddleware())->requireAuth();
        try {
            $pages = (new LectorMangasService())->getPages($_GET['slug'], $_GET['number']);
            if (!$pages) $this->error('Lector Mangas no devolvió imágenes para este capítulo.', 404);
            $this->success(['pages' => $pages]);
        } catch (InvalidArgumentException $error) {
            $this->error($error->getMessage(), 400);
        } catch (RuntimeException $error) {
            error_log($error->getMessage());
            $this->error('No se pudo cargar el capítulo de Lector Mangas.', 502);
        }
    }
}
