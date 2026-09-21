<?php
/**
 * Controlador de Capítulos
 */
require_once __DIR__ . '/../models/Chapter.php';
require_once __DIR__ . '/../services/MangaDexService.php';
require_once __DIR__ . '/BaseController.php';

class ChapterController extends BaseController
{
    private Chapter $chapterModel;
    private MangaDexService $mangadex;

    public function __construct()
    {
        parent::__construct();
        $this->chapterModel = new Chapter();
        $this->mangadex = new MangaDexService();
    }

    public function getByManhwa(): void
    {
        $manhwaId = (int)($_GET['manhwa_id'] ?? 0);
        
        if (!$manhwaId) {
            $this->error('Manhwa ID requerido', 400);
        }

        $chapters = $this->chapterModel->getByManhwaId($manhwaId);
        $this->success($chapters);
    }

    public function getPages(): void
    {
        $auth = new AuthMiddleware();
        $auth->requireAuth();

        $chapterId = trim($_GET['chapter_id'] ?? '');
        if (!$chapterId) {
            $this->error('ID de capítulo requerido', 400);
        }

        try {
            $result = $this->mangadex->getChapterPages($chapterId);
            $this->success([
                'base_url' => $result['baseUrl'] ?? null,
                'hash' => $result['chapter']['hash'] ?? null,
                'pages' => $result['chapter']['data'] ?? [],
            ]);
        } catch (Exception $e) {
            $this->error('No se pudieron cargar las páginas: ' . $e->getMessage(), 502);
        }
    }

    public function updateChapters(): void
    {
        $auth = new AuthMiddleware();
        $payload = $auth->requireAuth();
        
        $manhwaId = (int)($_GET['manhwa_id'] ?? 0);
        
        if (!$manhwaId) {
            $this->error('Manhwa ID requerido', 400);
        }

        // This would typically call a service to fetch from MangaDex
        // For now, just return existing chapters
        $chapters = $this->chapterModel->getByManhwaId($manhwaId);
        $this->success(['chapters' => $chapters], 'Capítulos actualizados');
    }

    public function getNew(): void
    {
        $auth = new AuthMiddleware();
        $payload = $auth->requireAuth();
        
        $chapters = $this->chapterModel->getNewChapters((int)$payload['user_id']);
        $this->success($chapters);
    }

    public function markAsRead(): void
    {
        $auth = new AuthMiddleware();
        $payload = $auth->requireAuth();
        
        $chapterId = (int)($_GET['chapter_id'] ?? 0);
        
        if (!$chapterId) {
            $this->error('Chapter ID requerido', 400);
        }

        // This could update a user_chapter_read table if we had one
        // For now, just return success
        $this->success([], 'Marcado como leído');
    }
}