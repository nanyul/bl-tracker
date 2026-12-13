<?php

use PHPUnit\Framework\TestCase;

require_once __DIR__ . '/../services/RaventardService.php';

final class RaventardServiceTest extends TestCase
{
    public function testValidatesTheAlternativeChapterManifest(): void
    {
        $base = 'https://oni.ntr-files.online/public/archivos/mangas/mercenary-enrollment/758547/';
        $encode = static fn(string $manifest): string => "<script>var unicap = '" . base64_encode($manifest) . "';</script>";
        $service = new RaventardService();

        self::assertSame([$base . '1.webp?up=123', $base . '2.webp'],
            $service->parseAlternativePages($encode($base . '||["1.webp?up=123","2.webp"]||')));
        self::assertSame([], $service->parseAlternativePages($encode($base . '||["../1.webp"]||')));
        self::assertSame([], $service->parseAlternativePages($encode('https://example.com/||["1.webp"]||')));
    }

    public function testUsesTheViewerSlugSeparatelyFromTheChapterNumber(): void
    {
        $html = '<a href="/hz2/mercenario-norteno/2165" data-chapter="216.5">216.5</a>
            <a href="https://raventard.xyz/hz2/mercenario-norteno/2030" data-chapter="203">203</a>
            <a href="https://other.example/hz2/mercenario-norteno/5" data-chapter="5">Externo</a>';
        $chapters = (new RaventardService())->parseChapters($html);

        self::assertSame([203.0, 216.5], array_column($chapters, 'chapter_number'));
        self::assertSame(['2030', '2165'], array_column($chapters, 'external_id'));
        self::assertSame('https://raventard.xyz/hz2/mercenario-norteno/2165', $chapters[1]['external_url']);
    }

    public function testKeepsOnlyPageImagesInTheirOriginalOrder(): void
    {
        $html = '<main><img src="https://asset.example/cover.jpg">
            <img class="m-auto" src="https://asset.example/1.jpg ">
            <img class="m-auto" src="https://asset.example/2.jpg">
            <img class="m-auto" src="javascript:void(0)"></main>';

        self::assertSame(['https://asset.example/1.jpg', 'https://asset.example/2.jpg'],
            (new RaventardService())->parsePages($html));
    }
}
