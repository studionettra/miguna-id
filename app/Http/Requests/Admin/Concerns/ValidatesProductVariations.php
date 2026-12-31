<?php

namespace App\Http\Requests\Admin\Concerns;

use App\Services\GoogleDrivePermissionService;
use Illuminate\Validation\Validator;

trait ValidatesProductVariations
{
    protected function prepareForValidation(): void
    {
        $variations = $this->input('variations');
        if (! is_array($variations)) {
            return;
        }

        foreach ($variations as $index => $variation) {
            if (! is_array($variation)) {
                continue;
            }

            $platformType = $variation['platform_type'] ?? 'gdrive';
            if (! in_array($platformType, ['gdrive', 'gsheet'], true)) {
                $variations[$index]['access_strategy'] = 'public_url';
            }
        }

        $this->merge(['variations' => $variations]);
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator): void {
            $variations = $this->input('variations');
            if (! is_array($variations)) {
                return;
            }

            $driveService = app(GoogleDrivePermissionService::class);

            foreach ($variations as $index => $variation) {
                if (! is_array($variation)) {
                    continue;
                }

                $platformType = $variation['platform_type'] ?? 'gdrive';
                $accessStrategy = $variation['access_strategy'] ?? 'public_url';
                $fileUrl = (string) ($variation['file_url'] ?? '');

                $price = isset($variation['price']) && is_numeric($variation['price']) ? (float) $variation['price'] : null;
                $compareAtPrice = isset($variation['compare_at_price']) && $variation['compare_at_price'] !== '' && is_numeric($variation['compare_at_price'])
                    ? (float) $variation['compare_at_price']
                    : null;

                if ($compareAtPrice !== null && $price !== null && $compareAtPrice < $price) {
                    $validator->errors()->add(
                        "variations.{$index}.compare_at_price",
                        'Harga coret harus lebih besar atau sama dengan harga jual.'
                    );
                }

                if ($accessStrategy === 'gdrive_restricted') {
                    if (! in_array($platformType, ['gdrive', 'gsheet'], true)) {
                        $validator->errors()->add(
                            "variations.{$index}.access_strategy",
                            'Strategi Google Drive Terbatas hanya dapat digunakan untuk platform Google Drive atau Google Sheet.'
                        );
                    } elseif ($driveService->extractFileId($fileUrl) === null) {
                        $validator->errors()->add(
                            "variations.{$index}.file_url",
                            'Tautan untuk Google Drive Terbatas harus berupa URL file, spreadsheet, atau folder Google Drive yang valid.'
                        );
                    }
                }
            }
        });
    }
}
