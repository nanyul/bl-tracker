<?php

require_once __DIR__ . '/BaseController.php';
require_once __DIR__ . '/../models/Manhwa.php';
require_once __DIR__ . '/../services/NewCatharsisService.php';

class CatharsisController extends BaseController
{
    public function chapters(): void
    {
        (new AuthMiddleware())->requireAuth();
        $work = (new Manhwa())->findById((int)($_GET['id'] ?? 0));
        if (($work['source_provider'] ?? null) !== 'newcatharsis' || empty($work['source_slug'])) {
            $this->error('No se encontró la ficha de Catharsis.', 404);
        }
        try {
            $chapters = (new NewCatharsisService())->getPublicChapters($work['source_slug']);
            $this->success(['chapters' => $chapters]);
        } catch (Exception $error) {
            error_log($error->getMessage());
            $this->error('No se pudo consultar la lista pública de capítulos de Catharsis.', 502);
        }
    }

    public function preview(): void
    {
        $this->resolve($_GET['slug'] ?? null, false);
    }

    public function importWork(): void
    {
        $this->resolve($this->getInput()['slug'] ?? null, true);
    }

    private function resolve(mixed $value, bool $import): void
    {
        (new AuthMiddleware())->requireAuth();
        $slug = is_string($value) ? strtolower(trim($value)) : '';
        if (strlen($slug) > 180 || !NewCatharsisService::isValidSlug($slug)) {
            $this->error('Pega un enlace o identificador válido de Catharsis.', 400);
        }
        $manhwas = new Manhwa();
        $existing = $manhwas->findCatharsisWork($slug, $slug);
        if ($import && $existing) $this->success($existing);

        $source = new NewCatharsisService();
        try {
            $preview = $source->getManga($slug);
            if (empty($preview['titulo'])) throw new RuntimeException('Catharsis no devolvió el título.');
        } catch (Exception $error) {
            if (!$existing) {
                error_log($error->getMessage());
                $this->error('No se pudo consultar la ficha pública de Catharsis.', $error->getCode() === 404 ? 404 : 502);
            }
            $this->success(['preview' => [
                'slug' => $existing['source_slug'],
                'titulo' => $existing['title'],
                'descripcion' => $existing['description'],
                'portada_url' => $existing['cover_image'],
                'n_capitulos' => $existing['chapters'],
            ], 'existing' => $existing]);
        }
        $identifier = filter_var($preview['id'], FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
        $identifier = $identifier ? (string)$identifier : $preview['slug'];
        $existing ??= $manhwas->findCatharsisWork($preview['slug'], $identifier);
        if (!$import) $this->success(['preview' => $preview, 'existing' => $existing]);
        if ($existing) $this->success($existing);
        $work = $source->formatForStorage($preview, $preview['slug']);
        $id = $manhwas->saveCatharsisWork($work, $identifier);
        $this->success($manhwas->findById($id), 'Ficha añadida al catálogo', 201);
    }
}
