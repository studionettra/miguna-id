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
            if ($platformType !== 'gdrive') {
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

                if ($accessStrategy === 'gdrive_restricted') {
                    if ($platformType !== 'gdrive') {
                        $validator->errors()->add(
                            "variations.{$index}.access_strategy",
                            'Strategi Google Drive Terbatas hanya dapat digunakan untuk platform Google Drive.'
                        );
                    } elseif ($driveService->extractFileId($fileUrl) === null) {
                        $validator->errors()->add(
                            "variations.{$index}.file_url",
                            'Tautan untuk Google Drive Terbatas harus berupa URL file atau folder Google Drive yang valid.'
                        );
                    }
                }
            }
        });
    }
}
