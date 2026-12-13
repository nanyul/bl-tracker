<?php

use PHPUnit\Framework\TestCase;

require_once __DIR__ . '/../services/NewCatharsisService.php';

final class NewCatharsisServiceTest extends TestCase
{
    public function testPublicChaptersKeepTheirNumbersAndOriginalLinks(): void
    {
        $chapters = (new NewCatharsisService())->formatPublicChapters([
            'id' => 230,
            'capitulos' => [
                ['numero' => '12.50', 'titulo' => 'Extra'],
                ['numero' => '0', 'titulo' => 'Prólogo'],
                ['numero' => '12.5', 'titulo' => 'Extra'],
                ['numero' => '../123'],
            ],
        ]);

        self::assertSame([0.0, 12.5], array_column($chapters, 'chapter_number'));
        self::assertSame('Extra', $chapters[1]['title']);
        self::assertSame('https://newcatharsis.dig-it.info/manga/230/chapter/12.5', $chapters[1]['external_url']);
    }
}
