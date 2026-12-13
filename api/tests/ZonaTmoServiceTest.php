<?php

use PHPUnit\Framework\TestCase;

require_once __DIR__ . '/../services/ZonaTmoService.php';

final class ZonaTmoServiceTest extends TestCase
{
    public function testOnlyExtractsImagesFromTheChapterReader(): void
    {
        $html = '<img src="/cover.webp"><div id="reader-wrap">
            <img class="reader-image first" src="/pages/1.webp">
            <img class="reader-image" data-src="https://images.example/2.webp">
            <img class="reader-image" src="javascript:void(0)">
            <img class="advertisement" src="/ad.webp">
            </div>';
        self::assertSame(['https://zonatmo.org/pages/1.webp', 'https://images.example/2.webp'],
            (new ZonaTmoService())->parsePages($html));
    }

    public function testAcceptsWorkLinksOnlyFromZonaTmo(): void
    {
        $work = ZonaTmoService::workReference('https://www.zonatmo.org/library/manhwa/178/jinx-p1?from=search');
        self::assertSame('/library/manhwa/178/jinx-p1', $work['zonatmo_path']);
        self::assertSame('178', $work['zonatmo_id']);
        self::assertSame('/library/manhwa/31720/codename-anastasia-4Of8Qm',
            ZonaTmoService::workReference('https://zonatmo.org/library/manhwa/31720/codename-anastasia-4Of8Qm')['zonatmo_path']);
        self::assertNull(ZonaTmoService::workReference('https://other.example/library/manhwa/178/jinx-p1'));
        self::assertNull(ZonaTmoService::workReference('https://zonatmo.org@other.example/library/manhwa/178/jinx-p1'));
        self::assertNull(ZonaTmoService::workReference('https://zonatmo.org/view_uploads/100'));
    }

    public function testParsesSearchResultsAndPagination(): void
    {
        $html = '<title>Biblioteca - ZonaTMO</title>
            <a href="/library/manhwa/178/jinx-p1"><img alt="Portada de Obra de prueba" src="/cover.webp"></a>
            <a href="/library/manhwa/178/jinx-p1">Duplicado</a>
            <a href="https://other.example/library/manhwa/1/another">Externo</a>
            <a href="/biblioteca?title=prueba&amp;page=2">Siguiente</a>';
        $result = (new ZonaTmoService())->parseSearch($html, 1);
        self::assertCount(1, $result['data']);
        self::assertSame('Obra de prueba', $result['data'][0]['title']);
        self::assertSame('https://zonatmo.org/cover.webp', $result['data'][0]['cover_image']);
        self::assertTrue($result['pagination']['has_next_page']);
    }

    public function testParsesExternalChaptersInReadingOrder(): void
    {
        $html = '<h1>Obra de prueba</h1>
            <h4><a href="#">Capítulo 12</a></h4>
            <a href="/view_uploads/102">Leer online</a>
            <h4>Capítulo 11.5</h4>
            <a href="https://other.example/view_uploads/101">Externo</a>
            <a href="/view_uploads/101">Leer online</a>';
        $work = ZonaTmoService::workReference('/library/manhwa/178/jinx-p1');
        $result = (new ZonaTmoService())->parseWork($html, $work);
        self::assertSame([11.5, 12.0], array_column($result['external_chapters'], 'chapter_number'));
        self::assertSame('https://zonatmo.org/view_uploads/101', $result['external_chapters'][0]['external_url']);
    }
}
