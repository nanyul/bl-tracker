<?php

class RaventardService
{
    private const ORIGIN = 'https://raventard.xyz';
    private const SLUG = 'mercenario-norteno';
    private const CHAPTER_PATH = '/hz2/' . self::SLUG . '/';
    private const ALTERNATIVE_READER = 'https://manga-oni.com/lector/mercenary-enrollment/758547/cascada/';
    private const ALTERNATIVE_IMAGES = 'https://oni.ntr-files.online/public/archivos/mangas/mercenary-enrollment/758547/';

    public function getAlternativePages(): array
    {
        $curl = $this->client();
        try {
            $html = $this->request($curl, self::ALTERNATIVE_READER);
        } finally {
            curl_close($curl);
        }
        return $this->parseAlternativePages($html);
    }

    public function parseAlternativePages(string $html): array
    {
        if (!preg_match("~\bvar\s+unicap\s*=\s*'([A-Za-z0-9+/=]+)'~", $html, $match)) return [];
        $decoded = base64_decode($match[1], true);
        if ($decoded === false) return [];
        [$base, $json] = array_pad(explode('||', $decoded, 3), 2, null);
        if ($base !== self::ALTERNATIVE_IMAGES || $json === null) return [];
        $files = json_decode($json, true);
        if (!is_array($files) || !array_is_list($files)) return [];
        $pages = [];
        foreach ($files as $file) {
            if (!is_string($file) || !preg_match('~^\d+\.(?:webp|jpe?g|png)(?:\?up=\d+)?$~D', $file)) return [];
            $pages[] = $base . $file;
        }
        return $pages;
    }

    public function getChapters(): array
    {
        $curl = $this->client();
        try {
            return $this->parseChapters($this->request($curl, self::ORIGIN . '/sr2/' . self::SLUG));
        } finally {
            curl_close($curl);
        }
    }

    public function getPages(string $chapter): array
    {
        if (!preg_match('/^\d{1,5}(?:\.\d{1,2})?$/D', $chapter)) {
            throw new InvalidArgumentException('Número de capítulo inválido.');
        }
        $url = self::ORIGIN . self::CHAPTER_PATH . $chapter;
        $curl = $this->client();
        try {
            $document = $this->document($this->request($curl, $url));
            $form = $document->query('//form[@id="redirectForm"]')->item(0);
            if (!$form) throw new RuntimeException('Raventard no devolvió el visor.');
            $action = $form->getAttribute('action');
            if (!preg_match('~^https://brakeout\.xyz/ver/[0-9]+/[a-z0-9-]+/[0-9]+$~D', $action)) {
                throw new RuntimeException('Raventard devolvió un visor desconocido.');
            }
            $fields = [];
            foreach (['_token', 'project_slug', 'chapter_slug', 'page_url', 'page_api', 'page_name'] as $name) {
                $fields[$name] = $document->evaluate("string(.//input[@name='$name']/@value)", $form);
            }
            if ($fields['_token'] === '' || $fields['project_slug'] !== self::SLUG || $fields['chapter_slug'] !== $chapter
                || rtrim($fields['page_url'], '/') !== self::ORIGIN
                || $fields['page_api'] !== self::ORIGIN . '/api/fake/' . self::SLUG . '/' . $chapter) {
                throw new RuntimeException('Raventard devolvió datos de otra obra o capítulo.');
            }
            curl_setopt_array($curl, [
                CURLOPT_POST => true,
                CURLOPT_POSTFIELDS => http_build_query($fields),
                CURLOPT_REFERER => $url,
                CURLOPT_HTTPHEADER => ['Origin: ' . self::ORIGIN],
            ]);
            return $this->parsePages($this->request($curl, $action));
        } finally {
            curl_close($curl);
        }
    }

    public function parseChapters(string $html): array
    {
        $chapters = [];
        $chapterUrlPattern = '~^(?:' . preg_quote(self::ORIGIN, '~') . ')?'
            . preg_quote(self::CHAPTER_PATH, '~') . '(\d{1,5}(?:\.\d{1,2})?)$~D';
        foreach ($this->document($html)->query('//a[@data-chapter and @href]') as $link) {
            $number = $link->getAttribute('data-chapter');
            $url = $link->getAttribute('href');
            if (!preg_match('/^\d{1,5}(?:\.\d{1,2})?$/D', $number)
                || !preg_match($chapterUrlPattern, $url, $match)) {
                continue;
            }
            $slug = $match[1];
            $chapters[$slug] = [
                'id' => 'raventard:' . $slug,
                'chapter_number' => (float)$number,
                'external_id' => $slug,
                'external_source' => 'raventard',
                'external_url' => self::ORIGIN . self::CHAPTER_PATH . $slug,
            ];
        }
        $chapters = array_values($chapters);
        usort($chapters, static fn($a, $b) => $a['chapter_number'] <=> $b['chapter_number']);
        return $chapters;
    }

    public function parsePages(string $html): array
    {
        $pages = [];
        foreach ($this->document($html)->query('//main//img[@src and contains(concat(" ", normalize-space(@class), " "), " m-auto ")]') as $img) {
            $url = trim($img->getAttribute('src'));
            if (filter_var($url, FILTER_VALIDATE_URL) && parse_url($url, PHP_URL_SCHEME) === 'https') {
                $pages[] = $url;
            }
        }
        return $pages;
    }

    private function client(): CurlHandle
    {
        $curl = curl_init();
        curl_setopt_array($curl, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_CONNECTTIMEOUT => 5,
            CURLOPT_TIMEOUT => 12,
            CURLOPT_ENCODING => '',
            CURLOPT_COOKIEFILE => '',
            CURLOPT_USERAGENT => 'BL Tracker/1.0',
        ]);
        return $curl;
    }

    private function request(CurlHandle $curl, string $url): string
    {
        curl_setopt($curl, CURLOPT_URL, $url);
        $html = curl_exec($curl);
        $status = curl_getinfo($curl, CURLINFO_HTTP_CODE);
        if (!$html || $status !== 200) {
            throw new RuntimeException(parse_url($url, PHP_URL_HOST) . " no respondió correctamente (HTTP $status).");
        }
        return $html;
    }

    private function document(string $html): DOMXPath
    {
        $document = new DOMDocument();
        $document->loadHTML('<?xml encoding="UTF-8">' . $html, LIBXML_NONET | LIBXML_NOERROR | LIBXML_NOWARNING);
        return new DOMXPath($document);
    }
}
