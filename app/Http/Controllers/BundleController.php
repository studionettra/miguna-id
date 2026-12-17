<?php

namespace App\Http\Controllers;

use App\Models\ProductBundle;
use App\Models\SiteSetting;
use App\Support\TitlebarHelper;
use Inertia\Inertia;
use Inertia\Response;

class BundleController extends Controller
{
    public function index(): Response
    {
        $bundles = ProductBundle::query()
            ->with([
                'products' => fn ($q) => $q->where('is_active', true)
                    ->select(['products.id', 'products.title', 'products.slug', 'products.cover_image', 'products.category_id', 'products.is_active']),
                'products.category:id,name',
                'products.variations' => fn ($q) => $q->where('is_active', true)->orderBy('price')->orderBy('id'),
            ])
            ->where('is_active', true)
            ->latest()
            ->get()
            ->filter(fn (ProductBundle $bundle): bool => $bundle->isAvailable())
            ->values();

        $siteName = SiteSetting::get('site_name', config('app.name', 'Miguna')) ?: 'Miguna';

        return Inertia::render('Bundles/Index', [
            'bundles' => $bundles,
        ])->withViewData(['meta' => [
            'title' => TitlebarHelper::format('Paket Bundle Hemat'),
            'description' => 'Dapatkan paket produk digital pilihan dengan harga lebih hemat di '.$siteName.'.',
            'canonical' => route('bundles.index'),
        ]]);
    }
}
