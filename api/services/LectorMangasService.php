<?php

class LectorMangasService
{
    public const ORIGIN = 'https://lector-mangas.lat';
    private const SLUG = '[a-z0-9][a-z0-9-]{0,179}';
    private const NUMBER = '\d{1,4}(?:\.\d{1,2})?';

    public static function slugFromUrl(string $url): ?string
    {
        $url = trim($url);
        if (!preg_match('~^https://(?:www\.)?lector-mangas\.lat/comics/(' . self::SLUG
            . ')(?:/capitulo-' . self::NUMBER . ')?/?(?:[?#][^\s]*)?$~D', $url, $match)) {
            return null;
        }
        return $match[1];
    }

    public static function workUrl(string $slug): string
    {
        if (!preg_match('~^' . self::SLUG . '$~D', $slug)) {
            throw new InvalidArgumentException('Enlace de Lector Mangas inválido.');
        }
        return self::ORIGIN . '/comics/' . $slug;
    }

    public function getWork(string $slug): array
    {
        return $this->parseWork($this->fetch(self::workUrl($slug)), $slug);
    }

    public function search(string $query, int $page): array
    {
        $url = 'https://cdn.zerocomics.net/comics?' . http_build_query(['search' => $query, 'page' => $page]);
        return $this->parseSearch($this->fetch($url, ['X-Requested-With: fetch']), $page);
    }

    public function parseSearch(string $html, int $page): array
    {
        $xpath = $this->document($html);
        $grid = $xpath->query('//*[contains(concat(" ", normalize-space(@class), " "), " manga-grid ")]')->item(0);
        if (!$grid && !$xpath->query('//*[@id="manga-search-input"]')->length) {
            throw new RuntimeException('Lector Mangas no devolvió el catálogo.');
        }

        $results = [];
        if ($grid) {
            foreach ($xpath->query('.//a[@href and @title and contains(concat(" ", normalize-space(@class), " "), " card-cover-link ")]', $grid) as $link) {
                $href = $link->getAttribute('href');
                $url = str_starts_with($href, '/comics/') ? self::ORIGIN . $href : $href;
                $slug = self::slugFromUrl($url);
                $title = trim($link->getAttribute('title'));
                if (!$slug || $title === '') continue;
                $cover = $xpath->evaluate('string((.//img)[1]/@src)', $link);
                $results[$slug] = [
                    'lector_mangas_slug' => $slug,
                    'title' => $title,
                    'cover_image' => $this->imageUrl($cover),
                ];
            }
        }
        $hasNext = false;
        foreach ($xpath->query('//nav[contains(concat(" ", normalize-space(@class), " "), " v-pagination ")]//a[@href]') as $link) {
            parse_str(parse_url($link->getAttribute('href'), PHP_URL_QUERY) ?? '', $params);
            if (is_numeric($params['page'] ?? null) && (int)$params['page'] > $page) {
                $hasNext = true;
                break;
            }
        }
        return ['data' => array_values($results), 'pagination' => ['has_next_page' => $hasNext]];
    }

    public function getPages(string $slug, string $number): array
    {
        if (!preg_match('~^' . self::NUMBER . '$~D', $number)) {
            throw new InvalidArgumentException('Número de capítulo inválido.');
        }
        return $this->parsePages($this->fetch(self::workUrl($slug) . '/capitulo-' . $number));
    }

    public function parseWork(string $html, string $slug): array
    {
        $xpath = $this->document($html);
        $title = trim($xpath->evaluate('string((//h1[contains(concat(" ", normalize-space(@class), " "), " info-title ")])[1])'));
        if ($title === '') throw new RuntimeException('Lector Mangas no devolvió una ficha válida.');
        $cover = $xpath->evaluate('string((//meta[@property="og:image"])[1]/@content)');
        $description = trim($xpath->evaluate('string((//meta[@property="og:description"])[1]/@content)'));
        $workPath = '/comics/' . $slug;
        $pattern = '~^(?:' . preg_quote(self::ORIGIN, '~') . ')?' . preg_quote($workPath, '~')
            . '/capitulo-(' . self::NUMBER . ')/?(?:[?#][^\s]*)?$~D';

        $chapters = [];
        foreach ($xpath->query('//a[contains(@href, "/capitulo-")]') as $link) {
            if (!preg_match($pattern, $link->getAttribute('href'), $match)) continue;
            $number = $match[1];
            $chapters[$number] = [
                'id' => 'lector-mangas:' . $slug . ':' . $number,
                'chapter_number' => (float)$number,
                'external_source' => 'lector-mangas',
                'external_id' => $number,
                'external_slug' => $slug,
                'external_url' => self::ORIGIN . $workPath . '/capitulo-' . $number,
            ];
        }
        $chapters = array_values($chapters);
        usort($chapters, static fn($a, $b) => $a['chapter_number'] <=> $b['chapter_number']);
        return [
            'lector_mangas_slug' => $slug,
            'title' => $title,
            'description' => $description,
            'cover_image' => $this->imageUrl($cover),
            'external_chapters' => $chapters,
        ];
    }

    public function parsePages(string $html): array
    {
        $xpath = $this->document($html);
        $pages = [];
        foreach ($xpath->query('//img[contains(concat(" ", normalize-space(@class), " "), " reader-page-img ")]') as $img) {
            $url = $this->imageUrl($img->getAttribute('data-src')) ?? $this->imageUrl($img->getAttribute('src'));
            if ($url) $pages[$url] = $url;
        }
        return array_values($pages);
    }

    private function imageUrl(string $url): ?string
    {
        $url = trim($url);
        if (str_starts_with($url, '//')) $url = 'https:' . $url;
        elseif (str_starts_with($url, '/')) $url = self::ORIGIN . $url;
        return filter_var($url, FILTER_VALIDATE_URL) && parse_url($url, PHP_URL_SCHEME) === 'https' ? $url : null;
    }

    private function fetch(string $url, array $headers = []): string
    {
        $curl = curl_init($url);
        curl_setopt_array($curl, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_CONNECTTIMEOUT => 4,
            CURLOPT_TIMEOUT => 10,
            CURLOPT_ENCODING => '',
            CURLOPT_USERAGENT => 'BL Tracker/1.0',
            CURLOPT_HTTPHEADER => ['Accept: text/html', ...$headers],
        ]);
        try {
            $html = curl_exec($curl);
            $status = curl_getinfo($curl, CURLINFO_HTTP_CODE);
            if (!$html || $status !== 200) throw new RuntimeException("Lector Mangas respondió HTTP $status.");
            return $html;
        } finally {
            curl_close($curl);
        }
    }

    private function document(string $html): DOMXPath
    {
        $document = new DOMDocument();
        $document->loadHTML('<?xml encoding="UTF-8">' . $html, LIBXML_NONET | LIBXML_NOERROR | LIBXML_NOWARNING);
        return new DOMXPath($document);
    }
}
