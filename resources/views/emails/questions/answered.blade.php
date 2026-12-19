<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Jawaban Pertanyaan Produk - {{ $siteName }}</title>
</head>
<body style="font-family: 'Plus Jakarta Sans', Arial, sans-serif; background-color: #f8f9fa; color: #18181b; margin: 0; padding: 24px;">
    <div style="max-width: 600px; margin: 0 auto; background: #ffffff; border: 1px solid #e4e4e7; border-radius: 16px; overflow: hidden;">
        <div style="background: #313A2E; color: #ffffff; padding: 24px 28px;">
            <h1 style="margin: 0; font-size: 20px; font-weight: 700;">{{ $siteName }}</h1>
            <p style="margin: 6px 0 0; font-size: 13px; color: #d4d4d8;">Tanya Jawab Produk</p>
        </div>
        <div style="padding: 28px;">
            <p style="margin: 0 0 12px; font-size: 15px;">Halo {{ $question->user?->name ?? $question->asker_name }},</p>
            <p style="margin: 0 0 16px; font-size: 14px; color: #3f3f46;">
                Tim kami telah menjawab pertanyaan Anda pada produk <strong>{{ $question->product?->title ?? 'produk kami' }}</strong>.
            </p>
            <div style="background: #fafafa; border: 1px solid #e4e4e7; border-radius: 12px; padding: 14px 16px; margin-bottom: 14px; font-size: 13px; color: #52525b;">
                <div style="font-weight: 600; color: #313A2E; margin-bottom: 4px;">Pertanyaan Anda:</div>
                {!! nl2br(e($question->question)) !!}
            </div>
            <div style="background: #f4f4f5; border-radius: 12px; padding: 16px; margin-bottom: 20px; font-size: 14px; line-height: 1.6; color: #27272a;">
                <div style="font-weight: 600; color: #313A2E; margin-bottom: 4px;">Jawaban Tim {{ $siteName }}:</div>
                {!! nl2br(e($question->answer ?? '')) !!}
            </div>
            <p style="margin: 0;">
                <a href="{{ $productUrl }}" style="display: inline-block; background-color: #ED2144; color: #ffffff; text-decoration: none; font-weight: 600; font-size: 14px; padding: 12px 22px; border-radius: 10px;">
                    Lihat Halaman Produk
                </a>
            </p>
        </div>
    </div>
</body>
</html>
