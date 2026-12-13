<?php

use PHPUnit\Framework\TestCase;

require_once __DIR__ . '/../services/LectorMangasService.php';

final class LectorMangasServiceTest extends TestCase
{
    public function testSearchKeepsOnlyCatalogCardsAndChecksPagination(): void
    {
        $html = '<aside><a href="/comics/popular" class="card-cover-link" title="Popular">Popular</a></aside>
            <div class="row manga-grid">
                <a href="/comics/mi-obra" class="card-cover-link" title="Mi obra"><img src="/cover.webp"></a>
                <a href="/comics/mi-obra" class="card-cover-link" title="Mi obra">Duplicada</a>
                <a href="https://example.com/comics/falsa" class="card-cover-link" title="Otra página">Externo</a>
            </div><nav class="v-pagination"><a href="/comics?search=obra&amp;page=2">2</a></nav>';
        $service = new LectorMangasService();
        $result = $service->parseSearch($html, 1);

        self::assertSame(['mi-obra'], array_column($result['data'], 'lector_mangas_slug'));
        self::assertSame('Mi obra', $result['data'][0]['title']);
        self::assertTrue($result['pagination']['has_next_page']);
        self::assertFalse($service->parseSearch($html, 2)['pagination']['has_next_page']);
        self::assertSame([], $service->parseSearch('<input id="manga-search-input">', 1)['data']);
    }

    public function testAcceptsOnlyLinksFromTheSupportedSite(): void
    {
        self::assertSame('mi-obra', LectorMangasService::slugFromUrl('https://www.lector-mangas.lat/comics/mi-obra/'));
        self::assertSame('mi-obra', LectorMangasService::slugFromUrl('https://lector-mangas.lat/comics/mi-obra/capitulo-90.5?from=reader'));
        self::assertNull(LectorMangasService::slugFromUrl('https://lector-mangas.lat.example/comics/mi-obra'));
        self::assertNull(LectorMangasService::slugFromUrl('https://lector-mangas.lat@other.example/comics/mi-obra'));
    }

    public function testExtractsAndSortsChaptersForTheRequestedWork(): void
    {
        $html = '<h1 class="info-title">Una obra</h1>
            <meta property="og:image" content="https://assets.example/cover.webp">
            <a href="/comics/mi-obra/capitulo-90.5">90.5</a>
            <a href="/comics/mi-obra/capitulo-7">7</a>
            <a href="/comics/mi-obra/capitulo-7">Duplicado</a>
            <a href="/comics/otra-obra/capitulo-70">Otra obra</a>';
        $work = (new LectorMangasService())->parseWork($html, 'mi-obra');
        self::assertSame('Una obra', $work['title']);
        self::assertSame('https://assets.example/cover.webp', $work['cover_image']);
        self::assertSame([7.0, 90.5], array_column($work['external_chapters'], 'chapter_number'));
        self::assertSame('https://lector-mangas.lat/comics/mi-obra/capitulo-90.5', $work['external_chapters'][1]['external_url']);
    }

    public function testExtractsOnlyReaderImages(): void
    {
        $html = '<img src="/cover.webp">
            <img class="rounded reader-page-img" src="https://media.lector-mangas.lat/capitulos/1/page_001.webp">
            <img class="reader-page-img" data-src="/capitulos/1/page_002.webp" src="/placeholder.webp">
            <img class="reader-page-img-overlay" src="/ad.webp">';
        self::assertSame([
            'https://media.lector-mangas.lat/capitulos/1/page_001.webp',
            'https://lector-mangas.lat/capitulos/1/page_002.webp',
        ], (new LectorMangasService())->parsePages($html));
    }
}
