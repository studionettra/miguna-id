@php
    $og = $ogMeta ?? app(\App\Services\OpenGraphImageService::class)->normalizeMeta($meta ?? []);
@endphp
@if(!empty($og['description']))
    <meta name="description" content="{{ $og['description'] }}">
@endif
<meta property="og:site_name" content="{{ $og['site_name'] }}">
<meta property="og:locale" content="{{ $og['locale'] }}">
<meta property="og:title" content="{{ $og['title'] }}">
<meta property="og:description" content="{{ $og['description'] }}">
<meta property="og:type" content="{{ $og['type'] }}">
<meta property="og:url" content="{{ $og['url'] }}">
<meta property="og:image" content="{{ $og['image'] }}">
@if(str_starts_with($og['image'], 'https://'))
    <meta property="og:image:secure_url" content="{{ $og['image'] }}">
@endif
<meta property="og:image:type" content="{{ $og['image_type'] }}">
<meta property="og:image:width" content="{{ $og['image_width'] }}">
<meta property="og:image:height" content="{{ $og['image_height'] }}">
<meta property="og:image:alt" content="{{ $og['image_alt'] }}">
@if($og['type'] === 'product' && !empty($og['price_amount']) && !empty($og['price_currency']))
    <meta property="product:price:amount" content="{{ $og['price_amount'] }}">
    <meta property="product:price:currency" content="{{ $og['price_currency'] }}">
@endif
<meta name="twitter:card" content="{{ $og['twitter_card'] }}">
<meta name="twitter:title" content="{{ $og['title'] }}">
<meta name="twitter:description" content="{{ $og['description'] }}">
<meta name="twitter:image" content="{{ $og['image'] }}">
<meta name="twitter:image:alt" content="{{ $og['image_alt'] }}">
