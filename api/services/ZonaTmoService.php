<?php

class ZonaTmoService
{
    public const ORIGIN = 'https://zonatmo.org';
    private const WORK_PATH = '~^/library/(manga|manhwa|manhua|novel|one-shot|doujinshi)/([1-9]\d{0,17})/([a-z0-9-]{1,200})/?$~iD';

    public static function workReference(string $url): ?array
    {
        $parts = parse_url(trim($url));
        if (!$parts || isset($parts['user']) || isset($parts['pass']) || isset($parts['port'])
            || (isset($parts['host']) && !in_array(strtolower($parts['host']), ['zonatmo.org', 'www.zonatmo.org'], true))
            || (isset($parts['scheme']) && strtolower($parts['scheme']) !== 'https')
            || !preg_match(self::WORK_PATH, $parts['path'] ?? '', $match)) {
            return null;
        }
        return [
            'zonatmo_id' => $match[2],
            'zonatmo_path' => '/library/' . strtolower($match[1]) . '/' . $match[2] . '/' . $match[3],
            'format' => strtoupper($match[1]),
        ];
    }

    public function search(string $query, int $page): array
    {
        $path = '/biblioteca?' . http_build_query(['filter_by' => 'title', 'title' => $query, 'page' => $page]);
        return $this->parseSearch($this->fetch($path), $page);
    }

    public function parseSearch(string $html, int $page): array
    {
        $xpath = $this->xpath($html);
        $results = [];
        $hasNext = false;
        foreach ($xpath->query('//a[@href]') as $link) {
            $href = $link->getAttribute('href');
            $parts = parse_url($href);
            if (($parts['path'] ?? '') === '/biblioteca') {
                parse_str($parts['query'] ?? '', $params);
                $hasNext = $hasNext || (int)($params['page'] ?? 0) > $page;
            }
            $work = self::workReference($href);
            if (!$work || isset($results[$work['zonatmo_id']])) continue;

            $image = $xpath->query('.//img', $link)->item(0);
            $titleNode = $xpath->query('.//h2 | .//h3 | .//h4 | .//*[@data-title]', $link)->item(0);
            $title = $titleNode instanceof DOMElement
                ? ($titleNode->getAttribute('data-title') ?: trim($titleNode->textContent))
                : ($link->getAttribute('title') ?: ($image instanceof DOMElement ? $image->getAttribute('alt') : ''));
            $title = preg_replace('/^Portada de\s+/iu', '', trim($title));
            if (!$title) {
                $title = $this->titleFromPath($work['zonatmo_path']);
            }
            $cover = $image instanceof DOMElement ? ($image->getAttribute('data-src') ?: $image->getAttribute('src')) : '';
            $results[$work['zonatmo_id']] = $work + ['title' => $title, 'cover_image' => $this->imageUrl($cover)];
        }
        if (!$results && !str_contains(strtolower($xpath->evaluate('string(//title)')), 'biblioteca')) {
            throw new RuntimeException('ZonaTMO no devolvió el catálogo.');
        }
        return ['data' => array_values($results), 'pagination' => ['has_next_page' => $hasNext]];
    }

    public function getWork(array $work): array
    {
        return $this->parseWork($this->fetch($work['zonatmo_path']), $work);
    }

    public function parseWork(string $html, array $work): array
    {
        $xpath = $this->xpath($html);
        $title = trim($xpath->evaluate('string((//h1)[1])'));
        if ($title === '') throw new RuntimeException('ZonaTMO no devolvió la ficha de la obra.');
        $cover = $xpath->evaluate('string((//meta[@property="og:image"])[1]/@content)');
        $description = $xpath->evaluate('string((//meta[@property="og:description"] | //meta[@name="description"])[1]/@content)');
        $chapters = [];
        $number = null;
        foreach ($xpath->query('//h2 | //h3 | //h4 | //h5 | //a[contains(@href, "/view_uploads/")]') as $node) {
            if ($node->tagName !== 'a') {
                $number = preg_match('/^\s*Cap(?:ítulo|\.)\s*(\d+(?:[.,]\d+)?)/iu', $node->textContent, $match)
                    ? (float)str_replace(',', '.', $match[1])
                    : null;
                continue;
            }
            $href = $node->getAttribute('href');
            $rowNumber = $xpath->evaluate('string(ancestor::li[@data-chapter-number][1]/@data-chapter-number)', $node);
            $chapterNumber = is_numeric(str_replace(',', '.', $rowNumber))
                ? (float)str_replace(',', '.', $rowNumber)
                : $number;
            if ($chapterNumber !== null && preg_match('~^(?:https://(?:www\.)?zonatmo\.org)?(/view_uploads/\d+)/?(?:[?#].*)?$~D', $href, $match)) {
                $chapters[$match[1]] = [
                    'id' => $match[1],
                    'chapter_number' => $chapterNumber,
                    'external_url' => self::ORIGIN . $match[1],
                ];
            }
        }
        $chapters = array_values($chapters);
        usort($chapters, static fn($a, $b) => $a['chapter_number'] <=> $b['chapter_number']);
        return $work + [
            'title' => $title,
            'cover_image' => $this->imageUrl($cover),
            'description' => $description,
            'external_chapters' => $chapters,
        ];
    }

    public function getPages(string $uploadId): array
    {
        if (!preg_match('/^[1-9][0-9]{0,17}$/D', $uploadId)) return [];
        return $this->parsePages($this->fetch('/view_uploads/' . $uploadId, 2));
    }

    public function parsePages(string $html): array
    {
        $xpath = $this->xpath($html);
        $pages = [];
        foreach ($xpath->query('//*[@id="reader-wrap"]//img[contains(concat(" ", normalize-space(@class), " "), " reader-image ")]') as $img) {
            $url = $this->imageUrl($img->getAttribute('src')) ?? $this->imageUrl($img->getAttribute('data-src'));
            if ($url) $pages[] = $url;
        }
        return $pages;
    }

    private function fetch(string $path, int $redirects = 0): string
    {
        $curl = curl_init(self::ORIGIN . $path);
        curl_setopt_array($curl, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_CONNECTTIMEOUT => 4,
            CURLOPT_TIMEOUT => 8,
            CURLOPT_ENCODING => '',
            CURLOPT_USERAGENT => 'BL Tracker/1.0',
            CURLOPT_HTTPHEADER => ['Accept: text/html'],
        ]);
        $html = curl_exec($curl);
        $status = curl_getinfo($curl, CURLINFO_HTTP_CODE);
        $redirect = curl_getinfo($curl, CURLINFO_REDIRECT_URL);
        curl_close($curl);
        if ($redirects > 0 && $status >= 300 && $status < 400 && is_string($redirect)
            && preg_match('~^https://(?:www\.)?zonatmo\.org(/[^\s\\\\]*)$~iD', $redirect, $match)) {
            return $this->fetch($match[1], $redirects - 1);
        }
        if (!$html || $status !== 200) {
            throw new RuntimeException("ZonaTMO no respondió correctamente (HTTP $status).");
        }
        return $html;
    }

    private function xpath(string $html): DOMXPath
    {
        $document = new DOMDocument();
        $document->loadHTML('<?xml encoding="UTF-8">' . $html, LIBXML_NONET | LIBXML_NOERROR | LIBXML_NOWARNING);
        return new DOMXPath($document);
    }

    private function imageUrl(string $url): ?string
    {
        return match (true) {
            str_starts_with($url, 'https://') => $url,
            str_starts_with($url, '//') => 'https:' . $url,
            str_starts_with($url, '/') => self::ORIGIN . $url,
            default => null,
        };
    }

    public function titleFromPath(string $path): string
    {
        $slug = preg_replace('/-(?:p\d+|(?=[A-Za-z0-9]*[A-Z])(?=[A-Za-z0-9]*\d)[A-Za-z0-9]{5,})$/', '', basename($path));
        return ucfirst(str_replace('-', ' ', $slug));
    }
}
