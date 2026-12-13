<?php

require_once __DIR__ . '/BaseController.php';
require_once __DIR__ . '/../services/RaventardService.php';

class RaventardController extends BaseController
{
    public function getAlternativePages(): void
    {
        (new AuthMiddleware())->requireAuth();
        try {
            $pages = (new RaventardService())->getAlternativePages();
            if (!$pages) throw new RuntimeException('MangaOni no devolvió imágenes del capítulo 280.');
            $this->success(['pages' => $pages]);
        } catch (RuntimeException $error) {
            error_log($error->getMessage());
            $this->error('No se pudieron cargar las imágenes de MangaOni.', 502);
        }
    }

    public function getChapters(): void
    {
        (new AuthMiddleware())->requireAuth();
        try {
            $chapters = (new RaventardService())->getChapters();
            if (!$chapters) throw new RuntimeException('Raventard no devolvió el listado de capítulos.');
            $this->success(['chapters' => $chapters]);
        } catch (RuntimeException $error) {
            error_log($error->getMessage());
            $this->error('No se pudieron cargar los capítulos de Raventard.', 502);
        }
    }

    public function getPages(): void
    {
        (new AuthMiddleware())->requireAuth();
        try {
            $pages = (new RaventardService())->getPages($_GET['number']);
            if (!$pages) throw new RuntimeException('Raventard no devolvió imágenes del capítulo.');
            $this->success(['pages' => $pages]);
        } catch (InvalidArgumentException $error) {
            $this->error($error->getMessage(), 400);
        } catch (RuntimeException $error) {
            error_log($error->getMessage());
            $this->error('No se pudieron cargar las páginas de Raventard.', 502);
        }
    }
}
